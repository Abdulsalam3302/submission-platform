import { prisma } from "@/lib/db";
import { readUpload } from "@/lib/storage";
import { extractFromDocx, extractFromPlainText, consortCompleteness } from "@packages/extraction";
import { verifyReferences } from "@packages/citation";
import { computeSrs } from "@packages/srs";
import { runIntegrityPreFlight } from "@packages/integrity";
import { computeVelocityStats } from "@packages/velocity";
import { matchFromAbstract } from "@packages/journal-finder";
import { buildWaterfall, type OptimizerMode } from "@packages/waterfall";
import { runEquatorCompliance } from "@packages/equator";
import { writePackageFiles } from "@/lib/services/packages";
import type { StudyType, SrsGate } from "@prisma/client";

export async function processManuscriptUpload(manuscriptId: string) {
  const manuscript = await prisma.manuscript.findUnique({
    where: { id: manuscriptId },
    include: { files: { where: { isPrimary: true }, take: 1 } },
  });
  if (!manuscript?.files[0]) throw new Error("No primary file");

  const buffer = await readUpload(manuscript.files[0].storagePath);
  let extracted;
  const mime = manuscript.files[0].mimeType;
  if (mime.includes("wordprocessingml") || manuscript.files[0].filename.endsWith(".docx")) {
    extracted = await extractFromDocx(buffer);
  } else {
    extracted = extractFromPlainText(buffer.toString("utf-8"));
  }

  const citationResult = await verifyReferences(extracted.references);
  // Always auto-detect study type from extraction (ignore any manual override)
  const studyType = (extracted.studyTypeHint as StudyType) || "OTHER";
  const textBlob = [extracted.abstract, JSON.stringify(extracted.declarations), buffer.toString("utf-8").slice(0, 50000)].join(
    "\n"
  );
  const consortPct = consortCompleteness(textBlob, studyType);
  const equator = runEquatorCompliance(studyType, textBlob);

  const journalMatches = await matchFromAbstract(extracted.abstract ?? extracted.title ?? "clinical medicine", {
    studyType,
  });

  const fitScore = journalMatches[0]?.fitScore ?? 70;

  const srs = computeSrs({
    title: extracted.title,
    abstract: extracted.abstract,
    authors: extracted.authors,
    references: citationResult.references,
    declarations: extracted.declarations,
    studyType,
    consortComplete: Math.max(consortPct, equator.score),
    journalFitScore: fitScore,
  });

  const integrity = runIntegrityPreFlight({
    referencesVerified: citationResult.passed,
    retractedCount: citationResult.references.filter((r) => r.retracted).length,
    ethicsPresent: !!extracted.declarations.ethicsApproval,
    trialRegPresent: !!extracted.declarations.trialRegistration,
    aiDisclosurePresent: true,
    journalFitScore: fitScore,
    abstractMatchesClaims: !!extracted.abstract && extracted.abstract.length > 100,
  });

  await prisma.author.deleteMany({ where: { manuscriptId } });
  for (const [i, a] of extracted.authors.entries()) {
    await prisma.author.create({
      data: {
        manuscriptId,
        name: a.name,
        affiliations: JSON.stringify(a.affiliations),
        orderIndex: i,
        isCorresponding: i === 0,
      },
    });
  }

  const velocity = computeVelocityStats({
    attemptCount: 0,
    packagesGenerated: 0,
    researcherActiveMinutes: 15,
  });

  await prisma.manuscript.update({
    where: { id: manuscriptId },
    data: {
      title: extracted.title,
      studyType,
      extractedJson: JSON.stringify({ ...extracted, equator }),
      citationReport: JSON.stringify(citationResult),
      srsScore: srs.score,
      srsGate: srs.gate as SrsGate,
      srsBreakdown: JSON.stringify(srs),
      integrityReport: JSON.stringify(integrity),
      velocityStats: JSON.stringify(velocity),
      status: srs.gate === "BLOCK" ? "needs_fixes" : "extracted",
    },
  });

  return { extracted, srs, citationResult, integrity, journalMatches, equator };
}

export async function buildPipelineForManuscript(
  manuscriptId: string,
  mode: OptimizerMode = "balanced"
) {
  const manuscript = await prisma.manuscript.findUnique({ where: { id: manuscriptId } });
  if (!manuscript?.extractedJson) throw new Error("Run extraction first");

  const extracted = JSON.parse(manuscript.extractedJson);
  const matches = await matchFromAbstract(extracted.abstract ?? manuscript.title ?? "clinical medicine", {
    studyType: manuscript.studyType,
  });

  const candidates = matches.map((m) => ({
    id: m.id,
    name: m.name,
    publisher: m.publisher,
    impactFactor: m.impactFactor,
    fitScore: m.fitScore,
    deskRejectRisk: Math.max(10, 100 - m.fitScore),
    openAccess: m.openAccess,
    timeToDecisionWeeks: 6,
  }));

  const waterfall = buildWaterfall(candidates, mode);

  await prisma.journalPipeline.deleteMany({ where: { manuscriptId } });
  // Parallel prep of packages; final submit remains sequential / approval-gated
  const pipeline = await prisma.journalPipeline.create({
    data: { manuscriptId, mode: "PARALLEL_APPROVED", optimizer: mode },
  });

  for (const item of waterfall) {
    let journal = await prisma.journal.findFirst({
      where: { name: item.journal.name },
    });
    if (!journal) {
      journal = await prisma.journal.create({
        data: {
          name: item.journal.name,
          publisher: item.journal.publisher,
          openAccess: item.journal.openAccess ?? false,
          impactFactor: item.journal.impactFactor,
          submissionUrl: matches.find((m) => m.name === item.journal.name)?.submissionUrl,
          systemType: matches.find((m) => m.name === item.journal.name)?.systemType,
          exclusivityPolicy: "exclusive_on_final_submit",
          metadataJson: JSON.stringify({ externalId: item.journal.id }),
        },
      });
    } else {
      const match = matches.find((m) => m.name === item.journal.name);
      if (match?.submissionUrl || match?.systemType) {
        await prisma.journal.update({
          where: { id: journal.id },
          data: {
            submissionUrl: match.submissionUrl ?? journal.submissionUrl,
            systemType: match.systemType ?? journal.systemType,
            publisher: match.publisher ?? journal.publisher,
          },
        });
      }
    }

    await prisma.submissionPipelineItem.create({
      data: {
        pipelineId: pipeline.id,
        journalId: journal.id,
        tier: item.tier,
        orderIndex: item.orderIndex,
        fitScore: item.journal.fitScore,
        deskRisk: item.journal.deskRejectRisk,
      },
    });
  }

  return { pipeline, waterfall };
}

export async function generatePackagesForPipeline(manuscriptId: string) {
  const pipeline = await prisma.journalPipeline.findFirst({
    where: { manuscriptId },
    include: { items: { include: { journal: true }, orderBy: { orderIndex: "asc" } } },
  });
  if (!pipeline) throw new Error("No pipeline");

  const manuscript = await prisma.manuscript.findUnique({ where: { id: manuscriptId } });
  const extracted = manuscript?.extractedJson ? JSON.parse(manuscript.extractedJson) : {};
  const studyType = manuscript?.studyType ?? "OTHER";

  for (const [index, item] of pipeline.items.entries()) {
    let attempt = await prisma.submissionAttempt.findFirst({
      where: { manuscriptId, journalId: item.journalId },
    });

    if (!attempt) {
      attempt = await prisma.submissionAttempt.create({
        data: {
          manuscriptId,
          journalId: item.journalId,
          tier: item.tier,
          status: "AI_FORMATTING",
        },
      });
    }

    const registryId = (() => {
      try {
        return JSON.parse(item.journal.metadataJson ?? "{}").externalId as string | undefined;
      } catch {
        return undefined;
      }
    })();

    const files = await writePackageFiles({
      manuscriptId,
      attemptId: attempt.id,
      journalName: item.journal.name,
      publisher: item.journal.publisher,
      tier: item.tier,
      studyType,
      extracted,
      registryId,
    });

    await prisma.submissionPackage.deleteMany({ where: { attemptId: attempt.id } });
    await prisma.submissionPackage.createMany({
      data: files.map((f) => ({
        attemptId: attempt!.id,
        packageType: f.packageType,
        storagePath: f.storagePath,
        contentJson: f.contentJson,
      })),
    });

    // Parallel prep: all packages ready for user review; only first is "active" for final submit
    const status = index === 0 ? "AWAITING_RESEARCHER_PROOF" : "DRAFT";
    await prisma.submissionAttempt.update({
      where: { id: attempt.id },
      data: { status },
    });
  }

  await prisma.manuscript.update({
    where: { id: manuscriptId },
    data: {
      status: "packages_ready",
      velocityStats: JSON.stringify(
        computeVelocityStats({
          attemptCount: 0,
          packagesGenerated: pipeline.items.length,
          researcherActiveMinutes: 20,
        })
      ),
    },
  });

  return pipeline.items.length;
}

/** Activate only the first non-submitted journal for user approval / final submit */
export async function activateFirstPipelineJournal(manuscriptId: string) {
  const pipeline = await prisma.journalPipeline.findFirst({
    where: { manuscriptId },
    include: { items: { orderBy: { orderIndex: "asc" } } },
  });
  if (!pipeline) return;

  for (const item of pipeline.items) {
    const attempt = await prisma.submissionAttempt.findFirst({
      where: { manuscriptId, journalId: item.journalId },
    });
    if (!attempt) continue;
    if (["SUBMITTED", "ACCEPTED", "REJECTED"].includes(attempt.status)) continue;
    await prisma.submissionAttempt.update({
      where: { id: attempt.id },
      data: { status: "AWAITING_RESEARCHER_PROOF" },
    });
    break;
  }
}

/** After rejection: advance to next queued journal */
export async function advancePipelineAfterRejection(manuscriptId: string, rejectedAttemptId: string) {
  const pipeline = await prisma.journalPipeline.findFirst({
    where: { manuscriptId },
    include: { items: { orderBy: { orderIndex: "asc" }, include: { journal: true } } },
  });
  if (!pipeline) return null;

  const attempts = await prisma.submissionAttempt.findMany({
    where: { manuscriptId },
    orderBy: { createdAt: "asc" },
  });

  const rejectedAttempt = attempts.find((a) => a.id === rejectedAttemptId);
  if (!rejectedAttempt) return null;

  const rejectedIndex = pipeline.items.findIndex((i) => i.journalId === rejectedAttempt.journalId);
  const nextItem = pipeline.items[rejectedIndex + 1];
  if (!nextItem) return null;

  const nextAttempt = attempts.find((a) => a.journalId === nextItem.journalId);
  if (!nextAttempt) return null;

  await prisma.submissionAttempt.update({
    where: { id: nextAttempt.id },
    data: { status: "AWAITING_RESEARCHER_PROOF" },
  });

  return {
    attemptId: nextAttempt.id,
    journalName: nextItem.journal.name,
  };
}

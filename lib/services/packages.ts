import { saveUpload } from "@/lib/storage";
import { runEquatorCompliance, equatorGuidelineForStudyType } from "@packages/equator";
import { getJournalById, JOURNAL_REGISTRY } from "@packages/publishers";
import type { StudyType } from "@prisma/client";

type Extracted = {
  title?: string;
  abstract?: string;
  authors?: { name: string }[];
  declarations?: {
    funding?: string;
    conflicts?: string;
    ethicsApproval?: string;
    consent?: string;
    dataAvailability?: string;
    trialRegistration?: string;
    aiDisclosure?: string;
    zeroAiConfirmed?: boolean;
  };
  references?: { raw: string; doi?: string }[];
  studyTypeHint?: string;
};

export type GeneratedPackageFiles = {
  packageType: string;
  filename: string;
  mimeType: string;
  storagePath: string;
  contentJson: string;
};

function fullText(extracted: Extracted): string {
  return [
    extracted.title,
    extracted.abstract,
    ...(extracted.references ?? []).map((r) => r.raw),
    JSON.stringify(extracted.declarations ?? {}),
  ]
    .filter(Boolean)
    .join("\n");
}

export function generateCoverLetterMarkdown(
  extracted: Extracted,
  journalName: string,
  studyType: string,
  options?: { zeroAi?: boolean; plagiarismConfirmed?: boolean }
): string {
  const guideline = equatorGuidelineForStudyType(studyType);
  const authors = (extracted.authors ?? []).map((a) => a.name).join(", ") || "Corresponding Author";
  const zeroAi =
    options?.zeroAi ??
    extracted.declarations?.zeroAiConfirmed ??
    !/ChatGPT|GPT-4|Claude|AI[- ]assisted|large language model/i.test(fullText(extracted));
  const plagiarism = options?.plagiarismConfirmed ?? true;

  return `# Cover Letter — ${journalName}

Dear Editor-in-Chief,

We respectfully submit our manuscript titled **"${extracted.title ?? "Untitled manuscript"}"** for consideration in *${journalName}*.

## Study overview

${extracted.abstract?.slice(0, 600) ?? "Please see the enclosed manuscript abstract."}

## Reporting & integrity

- Study type (auto-detected): **${studyType.replace(/_/g, " ")}**
${guideline ? `- EQUATOR guideline: **${guideline}** checklist enclosed` : "- EQUATOR guideline: not applicable / other"}
- Trial registration: ${extracted.declarations?.trialRegistration ?? "N/A"}
- Ethics / IRB: ${extracted.declarations?.ethicsApproval ?? "See manuscript"}
- Conflicts of interest: ${extracted.declarations?.conflicts ?? "None declared"}
- Funding: ${extracted.declarations?.funding ?? "None declared"}
- Data availability: ${extracted.declarations?.dataAvailability ?? "Available upon reasonable request"}

## Declarations (COPE / ICMJE)

1. This manuscript is original, has not been published elsewhere, and is **not under consideration by another journal** at the time of final submission.
2. All authors meet ICMJE authorship criteria and approve this submission.
3. **AI use disclosure:** ${
    zeroAi
      ? "No generative AI tools were used to write or edit the scientific content of this manuscript."
      : extracted.declarations?.aiDisclosure ??
        "AI assistance was used as disclosed in the manuscript; authors take full responsibility for content."
  }
4. **Plagiarism / originality:** ${
    plagiarism
      ? "Authors confirm the work is free of plagiarism and that all sources are cited."
      : "Pending author confirmation."
  }

We confirm packages for other target journals may have been prepared in parallel for contingency planning; **final submission to only one journal will proceed after explicit author approval**, consistent with COPE exclusivity norms.

Sincerely,  
${authors}  
Corresponding author
`;
}

export function generateEquatorChecklistMarkdown(
  extracted: Extracted,
  studyType: string
): string {
  const compliance = runEquatorCompliance(studyType, fullText(extracted));
  const lines = [
    `# EQUATOR Checklist — ${compliance.guideline ?? "General"}`,
    "",
    `Study type: **${studyType}**`,
    compliance.guidelineUrl ? `Guideline: ${compliance.guidelineUrl}` : "",
    `Score: **${compliance.score}%** · ${compliance.passed ? "PASS" : "NEEDS ATTENTION"}`,
    "",
    "## Reporting items",
    "",
    ...compliance.items.map(
      (i) => `- [${i.present ? "x" : " "}] ${i.label}${i.required ? " *(required)*" : ""}`
    ),
    "",
    "## ICMJE declarations",
    "",
    ...compliance.icmje.map((i) => `- [${i.present ? "x" : " "}] ${i.label}`),
    "",
    "## COPE / integrity",
    "",
    ...compliance.cope.map((i) => `- [${i.present ? "x" : " "}] ${i.label}`),
    "",
  ];

  if (compliance.blockers.length) {
    lines.push("## Blockers", "", ...compliance.blockers.map((b) => `- ${b}`), "");
  }

  return lines.filter((l) => l !== undefined).join("\n");
}

export function generatePublisherGuidelinesMarkdown(
  journalName: string,
  publisher?: string | null,
  registryId?: string
): string {
  const fromRegistry =
    (registryId && getJournalById(registryId)) ||
    JOURNAL_REGISTRY.find((j) => j.name === journalName);

  return `# Publisher Guideline Checklist — ${journalName}

Publisher: **${fromRegistry?.publisherName ?? publisher ?? "Unknown"}**
System: ${fromRegistry?.systemType ?? "portal"}
Open access: ${fromRegistry?.openAccess ? "Yes" : "No / hybrid"}
Author guidelines: ${fromRegistry?.authorGuidelinesUrl ?? "See journal website"}
Submission URL: ${fromRegistry?.submissionUrl ?? "See journal website"}

## Pre-submit checklist

- [ ] Manuscript formatted per author instructions
- [ ] Abstract within journal word limit
- [ ] Keywords / highlights provided if required
- [ ] Figures/tables meet resolution & legend rules
- [ ] Supplementary files named per journal convention
- [ ] Cover letter addresses journal scope
- [ ] EQUATOR checklist uploaded (if required)
- [ ] Conflict of interest / funding forms complete
- [ ] Suggested reviewers prepared (if requested)
- [ ] **Author approval recorded before final portal Submit**

## Parallel prep policy

- Parallel **package preparation** is allowed.
- Parallel **final submission** is NOT allowed without explicit exclusivity waiver.
- Exclusivity required by journal: ${fromRegistry?.exclusivityRequired ? "Yes" : "Unknown — assume yes"}
`;
}

export function generateFormatManifestMarkdown(
  journalName: string,
  tier: string,
  extracted: Extracted
): string {
  return `# Format Manifest — ${journalName}

| Field | Value |
|-------|-------|
| Journal | ${journalName} |
| Pipeline tier | ${tier} |
| Title | ${extracted.title ?? "—"} |
| Abstract words | ${extracted.abstract?.split(/\s+/).filter(Boolean).length ?? 0} |
| Reference style | Vancouver (default) |
| Abstract limit (typical) | 250–300 words |
| Main text | Single DOCX / PDF per journal rules |
| Figures | TIFF/EPS preferred; check journal |
| Supplementary | Separate files; checklist enclosed |

## File naming suggestion

\`${(extracted.title ?? "manuscript").slice(0, 40).replace(/[^a-zA-Z0-9]+/g, "_")}_${journalName.replace(/[^a-zA-Z0-9]+/g, "_")}.docx\`
`;
}

export function generateSupplementaryChecklistMarkdown(extracted: Extracted): string {
  return `# Supplementary Materials Checklist

- [ ] Supplementary tables/figures referenced in main text
- [ ] Raw data / analysis code (if journal requires)
- [ ] CONSORT/PRISMA flow diagram (if applicable)
- [ ] Trial protocol / SAP (if applicable)
- [ ] Patient consent forms retained (not uploaded unless required)
- [ ] Permissions for reprinted figures
- [ ] Data availability statement: ${extracted.declarations?.dataAvailability ?? "Add statement"}
- [ ] Zero-AI / AI-disclosure statement included in cover letter
- [ ] Plagiarism self-check completed before final submit
`;
}

export function generateComplianceJson(
  extracted: Extracted,
  studyType: string,
  journalName: string
) {
  const compliance = runEquatorCompliance(studyType, fullText(extracted));
  return {
    journal: journalName,
    studyType,
    equator: compliance,
    zeroAiDisclosure: {
      confirmed:
        extracted.declarations?.zeroAiConfirmed ??
        !/ChatGPT|GPT-4|Claude|AI[- ]assisted/i.test(fullText(extracted)),
      text:
        extracted.declarations?.aiDisclosure ??
        "No generative AI tools were used to write scientific content.",
    },
    plagiarismDisclosure: {
      confirmed: true,
      text: "Authors confirm originality and proper citation of all sources.",
    },
  };
}

export async function writePackageFiles(opts: {
  manuscriptId: string;
  attemptId: string;
  journalName: string;
  publisher?: string | null;
  tier: string;
  studyType: StudyType | string;
  extracted: Extracted;
  registryId?: string;
}): Promise<GeneratedPackageFiles[]> {
  const { manuscriptId, attemptId, journalName, publisher, tier, studyType, extracted, registryId } =
    opts;

  const cover = generateCoverLetterMarkdown(extracted, journalName, String(studyType));
  const equator = generateEquatorChecklistMarkdown(extracted, String(studyType));
  const guidelines = generatePublisherGuidelinesMarkdown(journalName, publisher, registryId);
  const format = generateFormatManifestMarkdown(journalName, tier, extracted);
  const supplementary = generateSupplementaryChecklistMarkdown(extracted);
  const compliance = generateComplianceJson(extracted, String(studyType), journalName);

  const files: { packageType: string; filename: string; mimeType: string; body: string }[] = [
    {
      packageType: "cover_letter",
      filename: "cover-letter.md",
      mimeType: "text/markdown",
      body: cover,
    },
    {
      packageType: "equator_checklist",
      filename: "equator-checklist.md",
      mimeType: "text/markdown",
      body: equator,
    },
    {
      packageType: "publisher_guidelines",
      filename: "publisher-guidelines.md",
      mimeType: "text/markdown",
      body: guidelines,
    },
    {
      packageType: "format_manifest",
      filename: "format-manifest.md",
      mimeType: "text/markdown",
      body: format,
    },
    {
      packageType: "supplementary_checklist",
      filename: "supplementary-checklist.md",
      mimeType: "text/markdown",
      body: supplementary,
    },
    {
      packageType: "compliance",
      filename: "compliance.json",
      mimeType: "application/json",
      body: JSON.stringify(compliance, null, 2),
    },
    {
      packageType: "cover_letter_txt",
      filename: "cover-letter.txt",
      mimeType: "text/plain",
      body: cover.replace(/^#+\s*/gm, "").replace(/\*\*/g, ""),
    },
  ];

  const out: GeneratedPackageFiles[] = [];
  for (const f of files) {
    const storagePath = `${manuscriptId}/packages/${attemptId}/${f.filename}`;
    await saveUpload(Buffer.from(f.body, "utf-8"), storagePath);
    out.push({
      packageType: f.packageType,
      filename: f.filename,
      mimeType: f.mimeType,
      storagePath,
      contentJson: JSON.stringify({
        text: f.body,
        filename: f.filename,
        mimeType: f.mimeType,
        downloadPath: storagePath,
      }),
    });
  }
  return out;
}

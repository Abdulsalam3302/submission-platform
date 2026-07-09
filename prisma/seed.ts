import { PrismaClient } from "@prisma/client";
import { JOURNAL_REGISTRY } from "../packages/publishers";

const prisma = new PrismaClient();

async function main() {
  const researcher = await prisma.user.upsert({
    where: { email: "researcher@demo.com" },
    update: { role: "RESEARCHER", name: "Demo Researcher" },
    create: {
      email: "researcher@demo.com",
      name: "Demo Researcher",
      role: "RESEARCHER",
    },
  });

  let seeded = 0;
  for (const j of JOURNAL_REGISTRY) {
    const existing = await prisma.journal.findFirst({ where: { name: j.name } });
    if (existing) {
      await prisma.journal.update({
        where: { id: existing.id },
        data: {
          issn: j.issn,
          publisher: j.publisherName,
          submissionUrl: j.submissionUrl,
          systemType: j.systemType,
          exclusivityPolicy: j.exclusivityRequired ? "exclusive_on_final_submit" : "unknown",
          openAccess: j.openAccess,
          impactFactor: j.impactFactor,
          scopeKeywords: JSON.stringify(j.scopeKeywords),
          metadataJson: JSON.stringify({
            externalId: j.id,
            editorEmail: j.editorEmail,
            authorGuidelinesUrl: j.authorGuidelinesUrl,
            allowsParallelPrep: j.allowsParallelPrep,
          }),
        },
      });
    } else {
      await prisma.journal.create({
        data: {
          name: j.name,
          issn: j.issn,
          publisher: j.publisherName,
          submissionUrl: j.submissionUrl,
          systemType: j.systemType,
          exclusivityPolicy: j.exclusivityRequired ? "exclusive_on_final_submit" : "unknown",
          openAccess: j.openAccess,
          impactFactor: j.impactFactor,
          scopeKeywords: JSON.stringify(j.scopeKeywords),
          metadataJson: JSON.stringify({
            externalId: j.id,
            editorEmail: j.editorEmail,
            authorGuidelinesUrl: j.authorGuidelinesUrl,
            allowsParallelPrep: j.allowsParallelPrep,
          }),
        },
      });
    }
    seeded += 1;
  }

  console.log("Seeded user:", researcher.email);
  console.log(`Seeded journals: ${seeded} (MDPI, Springer, Wiley, Medknow, Elsevier)`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

import { requireRoleSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { PhysicianQueue } from "@/components/physician-queue";

export default async function PhysicianPage() {
  await requireRoleSession(["PHYSICIAN", "ADMIN"]);

  const attempts = await prisma.submissionAttempt.findMany({
    where: {
      status: {
        in: [
          "AWAITING_PHYSICIAN_REVIEW",
          "PHYSICIAN_SUBMITTING",
          "CHECKPOINT",
          "AWAITING_RESEARCHER_PROOF",
        ],
      },
    },
    include: {
      manuscript: { include: { authors: true } },
      journal: true,
      packages: true,
    },
    orderBy: { updatedAt: "asc" },
    take: 20,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Physician queue</h1>
        <p className="text-muted-foreground">Review medical QA, approve ethics, submit via agent-prepared portal.</p>
      </div>
      <PhysicianQueue attempts={JSON.parse(JSON.stringify(attempts))} />
    </div>
  );
}

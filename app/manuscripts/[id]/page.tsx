import { notFound, redirect } from "next/navigation";
import { requireSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { ManuscriptWorkspace } from "@/components/manuscript-workspace";

export default async function ManuscriptPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const { id } = await params;

  const manuscript = await prisma.manuscript.findUnique({
    where: { id },
    include: {
      authors: { orderBy: { orderIndex: "asc" } },
      files: true,
      pipelines: {
        include: {
          items: { include: { journal: true }, orderBy: { orderIndex: "asc" } },
        },
      },
      attempts: {
        include: {
          journal: true,
          packages: true,
          reviews: true,
          agentRuns: { orderBy: { createdAt: "desc" }, take: 3 },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!manuscript) notFound();
  if (manuscript.userId !== session.user.id && session.user.role === "RESEARCHER") {
    redirect("/");
  }

  return (
    <ManuscriptWorkspace
      manuscript={JSON.parse(JSON.stringify(manuscript))}
      userRole={session.user.role}
    />
  );
}

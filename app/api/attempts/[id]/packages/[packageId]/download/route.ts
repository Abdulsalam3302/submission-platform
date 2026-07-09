import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readUpload } from "@/lib/storage";
import path from "path";

/**
 * Download a generated package file (cover letter, EQUATOR checklist, etc.).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; packageId: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: attemptId, packageId } = await params;

  const pkg = await prisma.submissionPackage.findFirst({
    where: { id: packageId, attemptId },
    include: { attempt: { include: { manuscript: true, journal: true } } },
  });

  if (!pkg || pkg.attempt.manuscript.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let buffer: Buffer;
  let filename = `${pkg.packageType}.txt`;
  let mime = "text/plain";

  if (pkg.storagePath) {
    buffer = await readUpload(pkg.storagePath);
    filename = path.basename(pkg.storagePath);
    if (filename.endsWith(".md")) mime = "text/markdown";
    if (filename.endsWith(".json")) mime = "application/json";
  } else if (pkg.contentJson) {
    const parsed = JSON.parse(pkg.contentJson);
    const text = typeof parsed.text === "string" ? parsed.text : JSON.stringify(parsed, null, 2);
    buffer = Buffer.from(text, "utf-8");
    filename = parsed.filename ?? filename;
    mime = parsed.mimeType ?? mime;
  } else {
    return NextResponse.json({ error: "Empty package" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": mime,
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

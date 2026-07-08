import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { saveUpload } from "@/lib/storage";
import { processManuscriptUpload } from "@/lib/services/manuscript";
import path from "path";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const studyType = (formData.get("studyType") as string) || "OTHER";

  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });

  const manuscript = await prisma.manuscript.create({
    data: {
      userId: session.user.id,
      studyType: studyType as "RCT" | "COHORT" | "OTHER",
      status: "uploading",
    },
  });

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = path.extname(file.name) || ".docx";
  const storagePath = `${manuscript.id}/primary${ext}`;
  await saveUpload(buffer, storagePath);

  await prisma.manuscriptFile.create({
    data: {
      manuscriptId: manuscript.id,
      filename: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: buffer.length,
      storagePath,
      isPrimary: true,
    },
  });

  try {
    const result = await processManuscriptUpload(manuscript.id);
    return NextResponse.json({
      manuscriptId: manuscript.id,
      srs: result.srs,
      integrity: result.integrity,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Processing failed", manuscriptId: manuscript.id },
      { status: 500 }
    );
  }
}

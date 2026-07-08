import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { saveUpload } from "@/lib/storage";
import {
  processManuscriptUpload,
  buildPipelineForManuscript,
  generatePackagesForPipeline,
  activateFirstPipelineJournal,
} from "@/lib/services/manuscript";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.redirect(new URL("/login", process.env.NEXTAUTH_URL ?? "http://localhost:3000"));
  }

  const samplePath = path.join(process.cwd(), "evals/datasets/sample-manuscript.txt");
  const buffer = await readFile(samplePath);

  const manuscript = await prisma.manuscript.create({
    data: { userId: session.user.id, status: "uploading", studyType: "RCT" },
  });

  const storagePath = `${manuscript.id}/sample-manuscript.txt`;
  await saveUpload(buffer, storagePath);
  await prisma.manuscriptFile.create({
    data: {
      manuscriptId: manuscript.id,
      filename: "sample-manuscript.txt",
      mimeType: "text/plain",
      sizeBytes: buffer.length,
      storagePath,
      isPrimary: true,
    },
  });

  await processManuscriptUpload(manuscript.id);
  await buildPipelineForManuscript(manuscript.id, "balanced");
  await generatePackagesForPipeline(manuscript.id);
  await activateFirstPipelineJournal(manuscript.id);

  return NextResponse.redirect(
    new URL(`/manuscripts/${manuscript.id}`, process.env.NEXTAUTH_URL ?? "http://localhost:3000")
  );
}

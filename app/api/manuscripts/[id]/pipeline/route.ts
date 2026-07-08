import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  buildPipelineForManuscript,
  generatePackagesForPipeline,
} from "@/lib/services/manuscript";
import type { OptimizerMode } from "@packages/waterfall";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const mode = (body.mode as OptimizerMode) || "balanced";
  const action = body.action as string;

  if (action === "generate_packages") {
    const count = await generatePackagesForPipeline(id);
    return NextResponse.json({ packages: count });
  }

  const { waterfall } = await buildPipelineForManuscript(id, mode);
  return NextResponse.json({ waterfall });
}

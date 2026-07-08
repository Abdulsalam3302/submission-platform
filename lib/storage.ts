import { mkdir, writeFile, readFile } from "fs/promises";
import path from "path";

const UPLOAD_ROOT = path.join(process.cwd(), "uploads");

export async function saveUpload(
  buffer: Buffer,
  relativePath: string
): Promise<string> {
  const fullPath = path.join(UPLOAD_ROOT, relativePath);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, buffer);
  return relativePath;
}

export async function readUpload(relativePath: string): Promise<Buffer> {
  return readFile(path.join(UPLOAD_ROOT, relativePath));
}

export function uploadUrl(relativePath: string): string {
  return `/api/files/${encodeURIComponent(relativePath)}`;
}

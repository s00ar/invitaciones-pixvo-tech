import { readFile } from "node:fs/promises";
import path from "node:path";
import { localMode } from "@/server/db";
import { isaPhotoKeys } from "@/domain/isa";
export const dynamic = "force-dynamic";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  if (!localMode()) return new Response(null, { status: 404 });
  const { key } = await params;
  if (!isaPhotoKeys.includes(key as (typeof isaPhotoKeys)[number]))
    return new Response(null, { status: 404 });
  try {
    return new Response(
      await readFile(path.join(process.cwd(), ".data", "isa", `${key}.webp`)),
      {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch {
    return new Response(null, { status: 404 });
  }
}

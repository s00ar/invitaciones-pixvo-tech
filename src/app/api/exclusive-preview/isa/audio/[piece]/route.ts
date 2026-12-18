import { readFile } from "node:fs/promises";
import path from "node:path";
import { localMode } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ piece: string }> },
) {
  if (!localMode()) return new Response(null, { status: 404 });
  const { piece } = await params;
  if (piece !== "invitation" && piece !== "save-the-date")
    return new Response(null, { status: 404 });
  let bytes: Buffer;
  try {
    bytes = await readFile(
      path.join(process.cwd(), ".data", "isa", `${piece}.mp3`),
    );
  } catch {
    return new Response(null, { status: 404 });
  }
  const range = request.headers.get("range");
  let start = 0,
    end = bytes.length - 1,
    status = 200;
  if (range) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(range);
    if (!match)
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${bytes.length}` },
      });
    start = Number(match[1]);
    end = match[2] ? Number(match[2]) : end;
    if (start > end || end >= bytes.length)
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${bytes.length}` },
      });
    status = 206;
  }
  return new Response(new Uint8Array(bytes.subarray(start, end + 1)), {
    status,
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "private, no-store",
      "Accept-Ranges": "bytes",
      "Content-Length": String(end - start + 1),
      ...(status === 206
        ? { "Content-Range": `bytes ${start}-${end}/${bytes.length}` }
        : {}),
    },
  });
}

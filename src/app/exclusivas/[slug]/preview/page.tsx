import { AzulInvitation } from "@/components/azul-invitation";
import { IsaInvitation } from "@/components/isa-invitation";
import { documentSchema } from "@/domain/document";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { localMode } from "@/server/db";
import { currentUser } from "@/server/auth";
import { LoginRedirect } from "@/components/auth";
import { notFound } from "next/navigation";
import { exclusiveDraft } from "@/server/exclusives";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Vista previa · Invitación exclusiva",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ piece?: string }>;
}) {
  const { slug } = await params;
  if (slug === "isa-xv") {
    const saveDate = (await searchParams).piece === "save-the-date";
    if (localMode()) {
      const d = documentSchema.parse(JSON.parse(await readFile(path.join(process.cwd(), ".data/isa/brief.json"), "utf8")));
      return <IsaInvitation document={d} preview localPhotos saveDate={saveDate} audioUrl={`/api/exclusive-preview/isa/audio/${saveDate ? "save-the-date" : "invitation"}`} mirrorVideoUrl="/api/exclusive-preview/isa/video/mirror" clubVideoUrl="/api/exclusive-preview/isa/video/club" />;
    }
    const user = await currentUser();
    if (!user) return <LoginRedirect />;
    const { draft_json: d } = await exclusiveDraft(user, slug);
    const music = d.blocks.find((b) => b.type === "music" && b.enabled)?.props;
    const hero = d.blocks.find((b) => b.type === "hero" && b.enabled)?.props;
    const audio = saveDate ? music?.saveAudioId : music?.audioId;
    const mediaUrl = (id?: string) => id ? `/api/media/${id}` : undefined;
    return <IsaInvitation document={d} preview saveDate={saveDate} audioUrl={mediaUrl(audio)} mirrorVideoUrl={mediaUrl(hero?.videoId)} clubVideoUrl={mediaUrl(hero?.saveVideoId)} />;
  }
  if (slug !== "azul-xv" && slug !== "exclusive-fixture") notFound();
  if (localMode()) {
    const d = documentSchema.parse(
      JSON.parse(
        await readFile(
          path.join(process.cwd(), ".data/azul/brief.json"),
          "utf8",
        ),
      ),
    );
    return (
      <AzulInvitation document={d} audioUrl="/api/exclusive-preview/audio" />
    );
  }
  const user = await currentUser();
  if (!user) return <LoginRedirect />;
  const { draft_json: d } = await exclusiveDraft(user, slug);
  const audio = d.blocks.find((b) => b.type === "music" && b.enabled)?.props
    .audioId;
  return (
    <AzulInvitation
      document={d}
      audioUrl={audio ? `/api/media/${audio}` : undefined}
    />
  );
}

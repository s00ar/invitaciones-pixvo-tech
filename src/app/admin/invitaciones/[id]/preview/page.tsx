import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { currentUser } from "@/server/auth";
import { transaction } from "@/server/db";
import type { Invitation } from "@/server/services";
import { documentSchema } from "@/domain/document";
import { LoginRedirect } from "@/components/auth";
import { InvitationRenderer } from "@/components/invitation";
import { IsaInvitation } from "@/components/isa-invitation";
import { AzulInvitation } from "@/components/azul-invitation";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Vista previa administrativa",
  robots: { index: false, follow: false },
};

export default async function AdminPreview({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ piece?: string }>;
}) {
  const user = await currentUser();
  if (!user) return <LoginRedirect />;
  if (user.role !== "admin") notFound();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const event = await transaction(
    async (db) =>
      (
        await db.query<Invitation>(
          "select i.*, e.design as exclusive_design from invitations i left join exclusive_events e on e.event_id=i.id where i.id=$1",
          [id.data],
        )
      ).rows[0],
  );
  if (!event) notFound();
  const document = documentSchema.parse(event.draft_json);
  const saveDate =
    event.exclusive_design === "isa" &&
    (await searchParams).piece === "save-the-date";
  const music = document.blocks.find(
    (block) => block.type === "music" && block.enabled,
  )?.props;
  const hero = document.blocks.find(
    (block) => block.type === "hero" && block.enabled,
  )?.props;
  const mediaUrl = (id?: string) => (id ? `/api/media/${id}` : undefined);
  return (
    <>
      <div className="preview-toolbar">
        <Link href="/admin">← Invitaciones</Link>
        <div>
          <strong>{document.event.title}</strong>
          <span>
            Vista previa privada ·{" "}
            {saveDate
              ? "Save the Date"
              : `Borrador (revisión ${event.revision})`}
          </span>
        </div>
      </div>
      {event.exclusive_design === "isa" ? (
        <IsaInvitation
          document={document}
          preview
          saveDate={saveDate}
          audioUrl={mediaUrl(saveDate ? music?.saveAudioId : music?.audioId)}
          mirrorVideoUrl={mediaUrl(hero?.videoId)}
          clubVideoUrl={mediaUrl(hero?.saveVideoId)}
        />
      ) : event.exclusive_design === "azul" ? (
        <AzulInvitation
          document={document}
          audioUrl={mediaUrl(music?.audioId)}
        />
      ) : (
        <InvitationRenderer document={document} />
      )}
    </>
  );
}

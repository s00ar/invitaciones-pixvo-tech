import { notFound } from "next/navigation";
import { IsaInvitation } from "@/components/isa-invitation";
import { getPublic } from "@/server/services";
import { exclusiveBySlug } from "@/server/exclusives";
import { AppError } from "@/server/errors";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Save the Date · Isa",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if ((await exclusiveBySlug(slug))?.design !== "isa") notFound();
  const d = await getPublic(slug).catch((e) => {
    if (e instanceof AppError && e.status === 404) notFound();
    throw e;
  });
  const audio = d.blocks.find((b) => b.type === "music" && b.enabled)?.props
    .saveAudioId;
  return (
    <IsaInvitation
      document={d}
      slug={slug}
      saveDate
      audioUrl={
        audio
          ? `/api/media/${audio}?slug=${encodeURIComponent(slug)}`
          : undefined
      }
    />
  );
}

import sharp from "sharp";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { isaPhotoKeys } from "../src/domain/isa";
import { documentSchema } from "../src/domain/document";
import { provisionIsa } from "../src/server/exclusives";
import { transaction, localMode } from "../src/server/db";
import { upload } from "../src/server/media";
import { getInvitation, saveDraft } from "../src/server/services";

const target = path.join(process.cwd(), ".data", "isa");
await mkdir(target, { recursive: true });
const manifestPath =
  process.env.ISA_PHOTO_MANIFEST || path.join(target, "manifest.json");
const names = JSON.parse(await readFile(manifestPath, "utf8")) as string[];
if (
  names.length !== isaPhotoKeys.length ||
  names.some((n) => !path.isAbsolute(n))
)
  throw new Error("El manifiesto privado necesita cinco rutas absolutas");
const files: string[] = [];
for (let i = 0; i < names.length; i++) {
  const output = path.join(target, `${isaPhotoKeys[i]}.webp`);
  await sharp(await readFile(names[i]))
    .rotate()
    .resize({ width: 1800, withoutEnlargement: true })
    .webp({ quality: 82, effort: 5 })
    .toFile(output);
  files.push(output);
}
if (process.env.ISA_OWNER_EMAIL) {
  const email = process.env.ISA_OWNER_EMAIL;
  const briefPath =
    process.env.ISA_BRIEF_FILE || path.join(target, "brief.json");
  const document = documentSchema.parse(
    JSON.parse(await readFile(briefPath, "utf8")),
  );
  const id = await provisionIsa(
    email,
    document,
    process.env.ISA_NOTIFY_WHATSAPP || "",
  );
  const owner = await transaction(
    async (db) =>
      (
        await db.query<{ id: string }>(
          "select owner_id as id from invitations where id=$1",
          [id],
        )
      ).rows[0],
  );
  const user = { id: owner.id, email, role: "owner" as const, displayName: "" };
  const invitation = await getInvitation(user, id);
  const d = invitation.draft_json;
  const gallery = d.blocks.find((b) => b.type === "gallery");
  if (!gallery) throw new Error("Falta bloque de fotos");
  if (!gallery.props.photos?.length) {
    gallery.props.photos = [];
    for (let i = 0; i < files.length; i++) {
      const bytes = await readFile(files[i]);
      const media = await upload(
        user,
        id,
        new File([bytes], `${isaPhotoKeys[i]}.webp`, { type: "image/webp" }),
        true,
      );
      gallery.props.photos.push({
        mediaId: media.id,
        alt:
          i === 4
            ? "Isa con globos plateados del número 15"
            : `Fotografía ${i + 1} de Isa en Puerto Madero`,
      });
    }
    await saveDraft(user, id, d, invitation.revision);
  }
  if (process.env.ISA_AUDIO_FILE || process.env.ISA_SAVE_AUDIO_FILE) {
    const current = await getInvitation(user, id);
    const updated = current.draft_json;
    let music = updated.blocks.find((b) => b.type === "music");
    let changed = false;
    async function addAudio(
      filePath: string,
      field: "audioId" | "saveAudioId",
    ) {
      const ext = path.extname(filePath).toLowerCase();
      if (ext !== ".mp3" && ext !== ".m4a")
        throw new Error("Audio autorizado: usá MP3 o M4A");
      const media = await upload(
        user,
        id,
        new File([await readFile(filePath)], `isa-${field}${ext}`, {
          type: ext === ".mp3" ? "audio/mpeg" : "audio/mp4",
        }),
        true,
      );
      if (!music) {
        music = { id: "isa-audio", type: "music", enabled: true, props: {} };
        updated.blocks.push(music);
      }
      music.enabled = true;
      music.props[field] = media.id;
      changed = true;
    }
    if (process.env.ISA_AUDIO_FILE && !music?.props.audioId)
      await addAudio(process.env.ISA_AUDIO_FILE, "audioId");
    if (process.env.ISA_SAVE_AUDIO_FILE && !music?.props.saveAudioId)
      await addAudio(process.env.ISA_SAVE_AUDIO_FILE, "saveAudioId");
    if (changed) await saveDraft(user, id, updated, current.revision);
  }
  if (process.env.ISA_MIRROR_VIDEO_FILE || process.env.ISA_CLUB_VIDEO_FILE) {
    const current = await getInvitation(user, id);
    const updated = current.draft_json;
    const hero = updated.blocks.find((b) => b.type === "hero");
    if (!hero) throw new Error("Falta bloque de portada");
    let changed = false;
    for (const [filePath, field] of [
      [process.env.ISA_MIRROR_VIDEO_FILE, "videoId"],
      [process.env.ISA_CLUB_VIDEO_FILE, "saveVideoId"],
    ] as const) {
      if (!filePath || hero.props[field]) continue;
      if (path.extname(filePath).toLowerCase() !== ".mp4")
        throw new Error("Usá los bucles MP4 preparados para Isa");
      const media = await upload(
        user,
        id,
        new File([await readFile(filePath)], `isa-${field}.mp4`, { type: "video/mp4" }),
        true,
      );
      hero.props[field] = media.id;
      changed = true;
    }
    if (changed) await saveDraft(user, id, updated, current.revision);
  }
  console.log(
    "Borrador de Isa preparado con fotos privadas. No publicado ni cobrado.",
  );
} else {
  console.log(
    "Fotos optimizadas en .data/isa para vista previa local. No publicadas.",
  );
}
if (localMode()) await (await globalThis.pixvoDb)?.close();
await globalThis.pixvoPool?.end();

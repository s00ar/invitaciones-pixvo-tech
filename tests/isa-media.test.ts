import { expect, it } from "vitest";
import { documentSchema, makeDocument, referencedMedia, validatePlan, defaultPlans, entitlementsSchema } from "../src/domain/document";
import { publicProjection } from "../src/domain/public-projection";

it("conserva los medios de las dos piezas en el snapshot y exige plan con audio y video", () => {
  const d = makeDocument("pixvo-free-xv");
  const hero = d.blocks.find((b) => b.type === "hero")!;
  const music = d.blocks.find((b) => b.type === "music")!;
  hero.props.videoId = "11111111-1111-4111-8111-111111111111";
  hero.props.saveVideoId = "22222222-2222-4222-8222-222222222222";
  music.enabled = true;
  music.props.audioId = "33333333-3333-4333-8333-333333333333";
  music.props.saveAudioId = "44444444-4444-4444-8444-444444444444";
  const parsed = documentSchema.parse(d);
  expect(referencedMedia(parsed)).toEqual([
    hero.props.videoId,
    hero.props.saveVideoId,
    music.props.audioId,
    music.props.saveAudioId,
  ]);
  const projected = publicProjection(parsed);
  expect(projected.blocks.find((b) => b.type === "hero")?.props.saveVideoId).toBe(hero.props.saveVideoId);
  expect(projected.blocks.find((b) => b.type === "music")?.props.saveAudioId).toBe(music.props.saveAudioId);
  expect(() => validatePlan(parsed, entitlementsSchema.parse(defaultPlans[0].entitlements))).toThrow();
  expect(() => validatePlan(parsed, entitlementsSchema.parse(defaultPlans[1].entitlements))).not.toThrow();
});

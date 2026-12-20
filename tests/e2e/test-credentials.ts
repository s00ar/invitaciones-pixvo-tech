import { randomBytes, randomUUID } from "node:crypto";
// Test accounts exist only in the isolated local fixture database.
export const fixturePassword =
  (process.env.PIXVO_E2E_PASSWORD ??= "E2E-" + randomUUID());
export const changedFixturePassword =
  "E2E-" + randomBytes(18).toString("base64url");

import { randomBytes, randomUUID } from "node:crypto";
import { createClient, type User as Identity } from "@supabase/supabase-js";
import { z } from "zod";
import { localPasswordHash, type User } from "./auth";
import { localMode, transaction, type DB } from "./db";
import { fail } from "./errors";
import { audit, rateLimit } from "./services";

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const target = { id: z.uuid(), email };
const requestSchema = z.union([
  z.strictObject({ action: z.literal("lookup"), email }),
  z.strictObject({ action: z.literal("lookup"), eventId: z.uuid() }),
  z.strictObject({
    action: z.literal("create"),
    email,
    confirmed: z.literal(true),
  }),
  z.strictObject({
    action: z.enum(["activate", "reset"]),
    ...target,
    version: z.string(),
    confirmed: z.literal(true),
  }),
  z.strictObject({
    action: z.literal("link"),
    ...target,
    eventId: z.uuid(),
    confirmed: z.literal(true),
  }),
]);

type Account = { id: string; email: string; active: boolean; version: string };
type Event = {
  id: string;
  title: string;
  slug: string;
  design: string | null;
  status: string;
};
export type AccessResult = {
  email: string;
  account: Account | null;
  events: Event[];
  drafts: Event[];
  password?: string;
};

function provider() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) fail(503, "Configuración pendiente de Supabase Auth");
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  }).auth.admin;
}
function identity(user: Identity): Account {
  if (
    !user.email ||
    user.is_anonymous ||
    user.is_sso_user ||
    (user.banned_until && Date.parse(user.banned_until) > Date.now())
  )
    fail(409, "Esta cuenta requiere revisión en Supabase.");
  return {
    id: user.id,
    email: user.email.toLowerCase(),
    active: !!user.email_confirmed_at,
    version: user.updated_at ?? user.created_at,
  };
}
async function find(
  db: DB,
  by: { id: string } | { email: string },
): Promise<Account | null> {
  if (localMode()) {
    return (
      (
        await db.query<Account>(
          `select u.id,u.email,l.id is not null as active, coalesce(l.xmin::text,'') as version
   from auth.users u left join local_dev.users l on u.id=l.id where ${"id" in by ? "u.id" : "lower(u.email)"}=$1`,
          ["id" in by ? by.id : by.email],
        )
      ).rows[0] ?? null
    );
  }
  const admin = provider();
  if ("id" in by) {
    const { data, error } = await admin.getUserById(by.id);
    if (error) fail(503, "No se pudo verificar la cuenta en Supabase.");
    return identity(data.user);
  }
  // Auth's admin API keeps auth.users private to the provider.
  for (let page = 1; ; page++) {
    const { data, error } = await admin.listUsers({ page, perPage: 200 });
    if (error) fail(503, "No se pudo buscar la cuenta en Supabase.");
    const user = data.users.find((u) => u.email?.toLowerCase() === by.email);
    if (user) return identity(user);
    if (!data.nextPage || !data.users.length) return null;
  }
}

async function provision(
  db: DB,
  existing: Account | null,
  address: string,
  password: string,
) {
  if (localMode()) {
    const id = existing?.id ?? randomUUID();
    if (!existing)
      await db.query("insert into auth.users(id,email) values($1,$2)", [
        id,
        address,
      ]);
    await db.query(
      `insert into local_dev.users(id,email,password_hash) values($1,$2,$3)
     on conflict(id) do update set password_hash=excluded.password_hash`,
      [id, address, localPasswordHash(password)],
    );
    await db.query("delete from local_dev.sessions where user_id=$1", [id]);
    return (await find(db, { id }))!;
  }
  const admin = provider();
  const { data, error } = existing
    ? await admin.updateUserById(
        existing.id,
        existing.active ? { password } : { password, email_confirm: true },
      )
    : await admin.createUser({ email: address, password, email_confirm: true });
  if (
    error ||
    !data.user.email_confirmed_at ||
    data.user.email?.toLowerCase() !== address ||
    (existing && data.user.id !== existing.id)
  )
    fail(
      409,
      "No se pudo confirmar el cambio en Supabase. Volvé a consultar el correo antes de reintentar.",
    );
  return identity(data.user);
}

// A transfer may never move another customer's data, orders or private files.
const transferable = `i.owner_id=$1 and i.status='draft' and i.entitlement is null
 and not exists(select 1 from orders where invitation_id=i.id)
 and not exists(select 1 from invitation_versions where invitation_id=i.id)
 and not exists(select 1 from media where event_id=i.id)
 and not exists(select 1 from guest_parties where event_id=i.id)
 and not exists(select 1 from song_requests where event_id=i.id)
 and not exists(select 1 from exclusive_events where event_id=i.id)`;
const fields =
  "i.id,i.slug,i.status,i.draft_json->'event'->>'title' as title";
export async function manageAccess(
  actor: User,
  input: unknown,
): Promise<AccessResult> {
  if (actor.role !== "admin") fail(403, "Acceso reservado a administración");
  const req = requestSchema.parse(input);
  await transaction((db) => rateLimit(db, "access:" + actor.id, 30, 300));
  return transaction(async (db) => {
    const check = await db.query(
      "select id from profiles where id=$1 and role='admin' for share",
      [actor.id],
    );
    if (!check.rows.length) fail(403, "Acceso reservado a administración");
    let id = "id" in req ? req.id : undefined;
    if (req.action === "lookup" && "eventId" in req) {
      id = (
        await db.query<{ owner_id: string }>(
          "select owner_id from invitations where id=$1",
          [req.eventId],
        )
      ).rows[0]?.owner_id;
      if (!id) fail(404, "Invitación no encontrada");
    }
    if (id && !localMode() && req.action !== "lookup")
      await db.query("select pg_advisory_xact_lock(hashtext($1))", [
        "client-access:" + id,
      ]);
    let account = await find(
      db,
      id ? { id } : { email: "email" in req ? req.email : "" },
    );
    const address = "email" in req ? req.email : account?.email;
    if (
      !address ||
      (id && (!account || account.email !== address || account.id !== id))
    )
      fail(409, "La cuenta cambió. Volvé a buscarla.");
    if (account) {
      const profile = (
        await db.query<{ role: string }>(
          "select role from profiles where id=$1 for share",
          [account.id],
        )
      ).rows[0];
      if (account.id === actor.id || (profile && profile.role !== "owner"))
        fail(403, "Solo se pueden gestionar cuentas de clientes.");
    }
    let password: string | undefined;
    if (req.action === "link") {
      if (!account?.active) fail(409, "Primero activá la cuenta.");
      await db.query(
        "select id from invitations where id=$1 and owner_id=$2 for update",
        [req.eventId, actor.id],
      );
      const linked = await db.query(
        `update invitations i set owner_id=$2,updated_at=now(),revision=revision+1 where i.id=$3 and ${transferable} returning id`,
        [actor.id, account.id, req.eventId],
      );
      if (!linked.rows.length)
        fail(409, "Ese borrador no está disponible para vincular.");
      await audit(db, actor.id, "access.link", req.eventId, {
        ownerId: account.id,
      });
    } else if (req.action !== "lookup") {
      if (
        req.action === "create"
          ? !!account
          : !account ||
            account.active !== (req.action === "reset") ||
            account.version !== req.version
      )
        fail(409, "El estado de la cuenta cambió. Volvé a buscarla.");
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      password =
        Array.from(randomBytes(18), (b) => alphabet[b % alphabet.length]).join(
          "",
        ) + "a9!";
      account = await provision(db, account, address, password);
      await db.query(
        "insert into profiles(id) values($1) on conflict(id) do nothing",
        [account.id],
      );
      await audit(db, actor.id, "access." + req.action, account.id);
    }
    const events = account
      ? (
          await db.query<Event>(
            `select ${fields},e.design from invitations i left join exclusive_events e on e.event_id=i.id where i.owner_id=$1 order by i.updated_at desc`,
            [account.id],
          )
        ).rows
      : [];
    const drafts = (
      await db.query<Event>(
        `select ${fields},null as design from invitations i where ${transferable} order by i.updated_at desc`,
        [actor.id],
      )
    ).rows;
    return { email: address, account, events, drafts, password };
  });
}

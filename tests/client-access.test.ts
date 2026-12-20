import { it, expect, vi, beforeEach } from "vitest";
import { randomUUID } from "node:crypto";
import { manageAccess } from "../src/server/client-access";
const { auth, query } = vi.hoisted(() => ({
  auth: {
    getUserById: vi.fn(),
    updateUserById: vi.fn(),
    listUsers: vi.fn(),
    createUser: vi.fn(),
  },
  query: vi.fn(),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: { admin: auth } }),
}));
vi.mock("../src/server/db", () => ({
  localMode: () => false,
  transaction: (work: (db: unknown) => unknown) => work({ query }),
}));
const actor = {
  id: randomUUID(),
  email: "operator@example.test",
  displayName: "",
  role: "admin",
};
const owner = {
  id: randomUUID(),
  email: "client@example.test",
  updated_at: "v1",
};
const pending = {
  action: "activate",
  id: owner.id,
  email: owner.email,
  version: "v1",
  confirmed: true,
};
const active = { ...owner, email_confirmed_at: "2026-01-01", updated_at: "v2" };
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", randomUUID());
  query.mockImplementation(async (sql: string) => ({
    rows: sql.includes("select id from profiles")
      ? [actor]
      : sql.includes("select role from profiles")
        ? [{ role: "owner" }]
        : sql.includes("rate_limits")
          ? [{ hits: 1 }]
          : [],
  }));
  auth.getUserById.mockResolvedValue({ data: { user: owner }, error: null });
});
it("activa en Supabase solo la identidad verificada, sin persistir la clave en SQL", async () => {
  auth.updateUserById.mockResolvedValue({
    data: { user: active },
    error: null,
  });
  const result = await manageAccess(actor, pending);
  expect(result.account?.active).toBe(true);
  expect(auth.updateUserById).toHaveBeenCalledWith(owner.id, {
    password: expect.any(String),
    email_confirm: true,
  });
  expect(auth.createUser).not.toHaveBeenCalled();
  expect(JSON.stringify(query.mock.calls).includes(result.password!)).toBe(
    false,
  );
});
it("no activa si el cliente ya ingresó ni cambia la clave de un administrador", async () => {
  auth.getUserById.mockResolvedValue({ data: { user: active }, error: null });
  await expect(manageAccess(actor, pending)).rejects.toMatchObject({
    status: 409,
  });
  auth.getUserById.mockResolvedValue({ data: { user: owner }, error: null });
  query.mockImplementation(async (sql: string) => ({
    rows: [sql.includes("rate_limits") ? { hits: 1 } : { role: "admin" }],
  }));
  await expect(manageAccess(actor, pending)).rejects.toMatchObject({
    status: 403,
  });
  expect(auth.updateUserById).not.toHaveBeenCalled();
});
it("no devuelve una clave ni confirma el cambio si el proveedor falla", async () => {
  auth.updateUserById.mockResolvedValue({
    data: { user: null },
    error: { message: "provider error" },
  });
  await expect(manageAccess(actor, pending)).rejects.toMatchObject({
    status: 409,
  });
  expect(JSON.stringify(query.mock.calls)).not.toContain("access.activate");
});
it("la búsqueda paginada no crea duplicados ni entrega contraseñas", async () => {
  auth.listUsers
    .mockResolvedValueOnce({ data: { users: [actor], nextPage: 2 } })
    .mockResolvedValueOnce({ data: { users: [owner], nextPage: null } });
  const match = await manageAccess(actor, {
    action: "lookup",
    email: owner.email,
  });
  expect(match.account?.id).toBe(owner.id);
  expect(match.password).toBeUndefined();
  expect(auth.createUser).not.toHaveBeenCalled();
});

"use client";
import { useEffect, useState } from "react";
import type { AccessResult } from "@/server/client-access";
import { accessMessage } from "@/domain/access-message";
import { api } from "./auth";
import { Notice } from "./ui";

const access = (body: unknown) =>
  api<AccessResult>("/api/admin/access", "POST", body);
export function ClientAccess({ eventId }: { eventId?: string }) {
  const [result, setResult] = useState<AccessResult>();
  const [email, setEmail] = useState("");
  const [selected, setSelected] = useState(eventId ?? "");
  const [busy, setBusy] = useState(!!eventId);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [password, setPassword] = useState("");
  const [draft, setDraft] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [transfer, setTransfer] = useState(false);
  useEffect(() => {
    if (!eventId) return;
    let ignore = false;
    access({ action: "lookup", eventId })
      .then((data) => {
        if (ignore) return;
        setResult(data);
        setEmail(data.email);
      })
      .catch((e) => {
        if (!ignore) setError(e.message);
      })
      .finally(() => {
        if (!ignore) setBusy(false);
      });
    return () => {
      ignore = true;
    };
  }, [eventId]);
  useEffect(() => {
    if (!password) return;
    const clear = () => setPassword("");
    const timer = setTimeout(clear, 300000);
    window.addEventListener("pagehide", clear);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", clear);
    };
  }, [password]);
  const account = result?.account;
  const action = !account ? "create" : account.active ? "reset" : "activate";
  const label = {
    create: "Crear y activar cuenta",
    activate: "Activar cuenta",
    reset: "Restablecer contraseña",
  }[action];
  const current = result?.events.find((i) => i.id === selected);
  const message =
    password && result
      ? accessMessage(window.location.origin, result.email, password, current)
      : "";
  async function submit(body: {
    action: string;
    eventId?: string;
    [key: string]: unknown;
  }) {
    setError("");
    setConfirmed(false);
    setTransfer(false);
    setCopied(false);
    setBusy(true);
    try {
      const { password: generated, ...data } = await access(body);
      setResult(data);
      setEmail(data.email);
      setDraft("");
      if (generated) setPassword(generated);
      if (body.action === "link" && body.eventId) setSelected(body.eventId);
      else if (
        body.action === "lookup" ||
        !data.events.some((i) => i.id === selected)
      )
        setSelected(data.events[0]?.id ?? "");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="panel form-grid narrow"
      style={{ maxWidth: 720, overflowWrap: "anywhere" }}
    >
      <h2>Accesos de clientes</h2>
      {!password && (
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            void submit({ action: "lookup", email });
          }}
        >
          <label className="field">
            Correo del cliente
            <input
              type="email"
              required
              autoComplete="off"
              disabled={busy}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setResult(undefined);
                setError("");
                setDraft("");
              }}
            />
          </label>
          <button className="button ghost" disabled={busy}>
            Buscar cuenta
          </button>
        </form>
      )}
      {busy && <p role="status">Procesando…</p>}
      {error && <Notice error>{error}</Notice>}
      {result && (
        <>
          <Notice>
            {result.email} ·{" "}
            {account
              ? account.active
                ? "Cuenta activa"
                : "Activación pendiente"
              : "Sin cuenta"}
          </Notice>
          {account &&
            (result.events.length ? (
              <label className="field">
                Invitación para el mensaje
                <select
                  value={selected}
                  disabled={busy}
                  onChange={(e) => {
                    setSelected(e.target.value);
                    setCopied(false);
                  }}
                >
                  {result.events.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.title} · {i.slug}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p>Sin invitaciones vinculadas.</p>
            ))}
          {account?.active && result.drafts.length > 0 && (
            <details>
              <summary>Vincular un borrador propio</summary>
              <p>
                Solo podés transferir borradores comunes sin pedidos,
                publicaciones, archivos ni invitados. Dejarás de ser su titular.
              </p>
              <label className="field">
                Borrador
                <select
                  disabled={busy}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    setTransfer(false);
                  }}
                >
                  <option value="">Elegí un borrador</option>
                  {result.drafts.map((i) => (
                    <option value={i.id} key={i.id}>
                      {i.title} · {i.slug}
                    </option>
                  ))}
                </select>
              </label>
              {draft && (
                <label className="check-field">
                  <input
                    type="checkbox"
                    checked={transfer}
                    disabled={busy}
                    onChange={(e) => setTransfer(e.target.checked)}
                  />
                  Confirmo la transferencia a {result.email}
                </label>
              )}
              <button
                className="button ghost"
                disabled={!draft || !transfer || busy}
                onClick={() => {
                  void submit({
                    action: "link",
                    email: result.email,
                    id: account.id,
                    eventId: draft,
                    confirmed: true,
                  });
                }}
              >
                Vincular invitación
              </button>
            </details>
          )}
          {!password ? (
            <>
              <p>
                {account?.active
                  ? "La clave anterior dejará de funcionar. Restablecela solo si el cliente lo pidió."
                  : "Verificá que el correo pertenezca al cliente. Podrá entrar sin abrir un correo de confirmación."}{" "}
                Se generará una contraseña exclusiva.
              </p>
              <label className="check-field">
                <input
                  type="checkbox"
                  checked={confirmed}
                  disabled={busy}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                {account?.active
                  ? "Confirmo que quiero reemplazar la contraseña de "
                  : "Confirmo que verifiqué el correo y quiero activar el acceso de "}
                {result.email}
              </label>
              <button
                disabled={busy || !confirmed}
                className="button primary"
                onClick={() => {
                  void submit({
                    action,
                    email: result.email,
                    ...(account
                      ? { id: account.id, version: account.version }
                      : {}),
                    confirmed: true,
                  });
                }}
              >
                {label}
              </button>
            </>
          ) : (
            <>
              <h3>Mensaje para WhatsApp</h3>
              <p>
                Copialo ahora y compartilo solo con la persona indicada. La
                clave se oculta al salir o en cinco minutos.
              </p>
              <label className="field">
                Mensaje privado
                <textarea
                  readOnly
                  autoComplete="off"
                  rows={14}
                  value={message}
                  onFocus={(e) => e.target.select()}
                />
              </label>
              <button
                className="button primary"
                disabled={busy}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(message);
                    setCopied(true);
                    setError("");
                  } catch {
                    setError("Seleccioná el texto y copialo manualmente.");
                  }
                }}
              >
                {copied ? "Mensaje copiado" : "Copiar mensaje para WhatsApp"}
              </button>
              <button
                className="button ghost"
                disabled={busy}
                onClick={() => setPassword("")}
              >
                Ocultar y descartar clave
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}

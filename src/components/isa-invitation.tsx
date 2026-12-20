"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { InvitationDocument } from "@/domain/document";
import { isaPhotoKeys } from "@/domain/isa";
import "./isa-invitation.css";

type Props = {
  document: InvitationDocument;
  slug?: string;
  preview?: boolean;
  localPhotos?: boolean;
  saveDate?: boolean;
  audioUrl?: string;
  mirrorVideoUrl?: string;
  clubVideoUrl?: string;
};
const labels = ["DÍAS", "HORAS", "MINUTOS", "SEGUNDOS"];
export function IsaInvitation({
  document: d,
  slug,
  preview = false,
  localPhotos = false,
  saveDate = false,
  audioUrl,
  mirrorVideoUrl,
  clubVideoUrl,
}: Props) {
  const name = d.event.hosts[0] || "Invitación";
  const day = d.event.startsAt.slice(8, 10),
    month = d.event.startsAt.slice(5, 7),
    year = d.event.startsAt.slice(0, 4);
  const weekday = [
    "DOMINGO",
    "LUNES",
    "MARTES",
    "MIÉRCOLES",
    "JUEVES",
    "VIERNES",
    "SÁBADO",
  ][new Date(`${year}-${month}-${day}T12:00:00Z`).getUTCDay()];
  const monthName = [
    "ENERO",
    "FEBRERO",
    "MARZO",
    "ABRIL",
    "MAYO",
    "JUNIO",
    "JULIO",
    "AGOSTO",
    "SEPTIEMBRE",
    "OCTUBRE",
    "NOVIEMBRE",
    "DICIEMBRE",
  ][Number(month) - 1];
  const startTime = d.event.startsAt.slice(11, 16),
    endTime = d.event.endsAt?.slice(11, 16) || "";
  const [remaining, setRemaining] = useState<number | null>(null),
    [playing, setPlaying] = useState(false),
    [copied, setCopied] = useState(false),
    [audioError, setAudioError] = useState(""),
    [ambientVideo, setAmbientVideo] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const page = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!audioUrl || !audio.current) return;
    // Request autoplay by default. Browsers may defer audible autoplay until
    // the visitor interacts; the same control then starts it manually.
    void audio.current.play().catch(() => {
      setPlaying(false);
    });
  }, [audioUrl]);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAmbientVideo(!preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    const tick = () =>
      setRemaining(Math.max(0, Date.parse(d.event.startsAt) - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [d.event.startsAt]);
  useEffect(() => {
    const root = page.current;
    if (!root) return;
    const targets = [
      ...root.querySelectorAll<HTMLElement>("[data-isa-reveal]"),
    ];
    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
      },
      { threshold: 0.12, rootMargin: "0px 0px -5% 0px" },
    );
    targets.forEach((el) => observer.observe(el));
    root.classList.add("isa-motion-ready");
    return () => observer.disconnect();
  }, [saveDate]);
  const photos = d.blocks.find((b) => b.type === "gallery")?.props.photos || [];
  const photo = (key: (typeof isaPhotoKeys)[number], index: number) =>
    localPhotos
      ? `/api/exclusive-preview/isa/photo/${key}`
      : photos[index]?.mediaId
        ? `/api/media/${photos[index].mediaId}${slug ? `?slug=${encodeURIComponent(slug)}` : ""}`
        : "";
  const hero = photo(saveDate ? "save-the-date" : "0162", saveDate ? 4 : 0);
  const venue = d.blocks.find((b) => b.type === "venues")?.props.items?.[0];
  const alias = d.blocks.find((b) => b.type === "gifts")?.props.alias || "";
  const dress = d.blocks.find((b) => b.type === "dressCode")?.props;
  const close = d.blocks.find((b) => b.type === "rsvp")?.props.closesAt;
  const deadline = close
    ? (() => {
        const date = new Date(
          Date.UTC(
            Number(close.slice(0, 4)),
            Number(close.slice(5, 7)) - 1,
            Number(close.slice(8, 10)) - 1,
          ),
        );
        return `${date.getUTCDate()} de ${["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"][date.getUTCMonth()]} de ${date.getUTCFullYear()}`;
      })()
    : "la fecha indicada";
  const values =
    remaining === null
      ? ["—", "—", "—", "—"]
      : [
          Math.floor(remaining / 86400000),
          Math.floor(remaining / 3600000) % 24,
          Math.floor(remaining / 60000) % 60,
          Math.floor(remaining / 1000) % 60,
        ].map((n) => String(n).padStart(2, "0"));
  async function toggleAudio() {
    if (!audio.current) return;
    try {
      if (playing) audio.current.pause();
      else await audio.current.play();
      setAudioError("");
    } catch {
      setAudioError("No se pudo reproducir el audio autorizado.");
    }
  }
  async function copyAlias() {
    if (!alias) return;
    try {
      if (navigator.clipboard?.writeText)
        await navigator.clipboard.writeText(alias);
      else {
        const field = window.document.createElement("textarea");
        field.value = alias;
        field.style.position = "fixed";
        field.style.opacity = "0";
        window.document.body.appendChild(field);
        field.select();
        const ok = window.document.execCommand("copy");
        field.remove();
        if (!ok) throw new Error("Copia no disponible");
      }
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <main className="isa-page" ref={page}>
      {preview && (
        <div className="isa-preview">
          VISTA PREVIA · Las confirmaciones se habilitan al publicar.
        </div>
      )}
      {audioUrl && (
        <audio
          ref={audio}
          src={audioUrl}
          autoPlay
          preload="auto"
          loop
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() =>
            setAudioError("No se pudo cargar el audio autorizado.")
          }
        />
      )}
      <div className="isa-topbar">
        <span>
          PIXVO <i>×</i> {name.toUpperCase()}
        </span>
        {audioUrl ? (
          <button
            onClick={() => void toggleAudio()}
            aria-label={playing ? "Silenciar música" : "Activar música"}
          >
            {playing ? "SILENCIAR" : "ACTIVAR MÚSICA"}{" "}
            <span aria-hidden="true">{playing ? "◼" : "▶"}</span>
          </button>
        ) : (
          <span className="isa-audio-pending">
            MÚSICA PENDIENTE DE AUTORIZACIÓN
          </span>
        )}
      </div>
      {audioError && (
        <p role="status" className="isa-audio-error">
          {audioError}
        </p>
      )}
      {!saveDate && (
        <section className="isa-opening" aria-label={`Abrir invitación de ${name}`}>
          {ambientVideo && clubVideoUrl && (
            <video
              className="isa-opening-video"
              src={clubVideoUrl}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden="true"
            />
          )}
          <div className="isa-opening-shade" aria-hidden="true" />
          <div className="isa-opening-disc isa-opening-disc-one" aria-hidden="true" />
          <div className="isa-opening-disc isa-opening-disc-two" aria-hidden="true" />
          <div className="isa-opening-disc isa-opening-disc-three" aria-hidden="true" />
          <div className="isa-opening-content">
            <span className="isa-overline">MIS XV</span>
            <a className="isa-opening-play" href="#isa-portada" aria-label="Abrir invitación de Isa">
              <span aria-hidden="true">▶</span>
            </a>
            <p className="isa-opening-name">{name}</p>
            <p>UNA NOCHE PARA RECORDAR</p>
          </div>
          <a className="isa-opening-scroll" href="#isa-portada">DESLIZÁ PARA ENTRAR <span aria-hidden="true">↓</span></a>
        </section>
      )}
      <section id="isa-portada" className={`isa-cover ${saveDate ? "isa-save-cover" : ""}`}>
        {hero ? (
          <Image
            src={hero}
            alt={
              saveDate
                ? `${name} con globos plateados del número 15`
                : `${name} en su sesión fotográfica`
            }
            fill
            priority
            unoptimized
            sizes="100vw"
            className="isa-cover-photo"
          />
        ) : (
          <div className="isa-photo-pending">
            Fotografía pendiente de cargar en la biblioteca privada
          </div>
        )}
        <div className="isa-cover-shade" />
        {ambientVideo && clubVideoUrl && (
          <video className="isa-cover-ambient" src={clubVideoUrl} autoPlay muted loop playsInline preload="none" aria-hidden="true" />
        )}
        {ambientVideo && mirrorVideoUrl && (
          <video className="isa-mirror-video" src={mirrorVideoUrl} autoPlay muted loop playsInline preload="none" aria-hidden="true" />
        )}
        <div className="isa-light-sweep" aria-hidden="true" />
        <div className="isa-disc isa-disc-one" aria-hidden="true" />
        <div className="isa-disc isa-disc-two" aria-hidden="true" />
        <div className="isa-cover-copy">
          <span className="isa-overline">
            {saveDate ? "SAVE THE DATE" : `MIS XV · ${year}`}
          </span>
          <h1>
            {name.toUpperCase()}
          </h1>
          <p>
            {saveDate ? `${day}.${month}.${year}` : "UNA NOCHE PARA RECORDAR"}
          </p>
          {saveDate && (
            <span className="isa-cover-time">
              {startTime}
              {endTime ? `—${endTime}` : ""} · {dress?.title?.toUpperCase()}{" "}
              {dress?.text?.toUpperCase()}
            </span>
          )}
        </div>
        {!saveDate && (
          <a href="#isa-fecha" className="isa-scroll">
            DESLIZÁ PARA DESCUBRIR <span>↓</span>
          </a>
        )}
      </section>
      {saveDate ? (
        <>
          <section className="isa-save-date isa-panel" data-isa-reveal>
            {ambientVideo && clubVideoUrl && (
              <video className="isa-club-video" src={clubVideoUrl} autoPlay muted loop playsInline preload="none" aria-hidden="true" />
            )}
            <div className="isa-mirror-orb" aria-hidden="true" />
            <span className="isa-overline">RESERVÁ LA FECHA</span>
            <p>{weekday}</p>
            <strong>{day}</strong>
            <h2>
              {monthName} <span>{year}</span>
            </h2>
            <p>
              {startTime}
              {endTime ? ` — ${endTime}` : ""}
            </p>
          </section>
          <section className="isa-save-dress isa-panel" data-isa-reveal>
            <span className="isa-overline">EL LOOK DE LA NOCHE</span>
            <h2>{dress?.title?.toUpperCase()}</h2>
            <p>{dress?.text?.toUpperCase()}</p>
          </section>
          <footer className="isa-save-footer" data-isa-reveal>
            <strong>{name.toUpperCase()} · MIS XV</strong>
            <span>
              {day}.{month}.{year}
            </span>
            <a href="https://invitaciones.pixvo.tech" target="_blank" rel="noreferrer">
              invitaciones.pixvo.tech
            </a>
          </footer>
        </>
      ) : (
        <>
          <section className="isa-intro isa-panel" data-isa-reveal>
            <span className="isa-overline">01 / LA NOCHE</span>
            <h2>
              MIS <em>XV</em>
            </h2>
            <p>Un momento único. Una noche para compartir.</p>
            {photo("0150", 1) && (
              <div className="isa-portrait">
                <Image
                  src={photo("0150", 1)}
                  alt={`Retrato de ${name}`}
                  fill
                  unoptimized
                  sizes="(max-width: 700px) 90vw, 45vw"
                />
              </div>
            )}
          </section>
          <section
            id="isa-fecha"
            className="isa-date isa-panel"
            data-isa-reveal
          >
            <div className="isa-mirror-orb isa-date-orb" aria-hidden="true" />
            <span className="isa-overline">02 / CUÁNDO</span>
            <p className="isa-date-day">{weekday}</p>
            <div className="isa-date-number">{day}</div>
            <h2>
              {monthName} <span>{year}</span>
            </h2>
            <div className="isa-date-line">
              <span>{startTime}</span>
              <i /> <span>{endTime}</span>
            </div>
            <p>Del {weekday.toLowerCase()} a la madrugada del día siguiente</p>
          </section>
          <section className="isa-countdown isa-panel" data-isa-reveal>
            {ambientVideo && clubVideoUrl && (
              <video className="isa-club-video" src={clubVideoUrl} autoPlay muted loop playsInline preload="none" aria-hidden="true" />
            )}
            <div className="isa-mirror-orb isa-count-orb" aria-hidden="true" />
            <span className="isa-overline">CUENTA REGRESIVA</span>
            <h2>LA NOCHE SE ACERCA</h2>
            <div className="isa-count-grid">
              {values.map((v, i) => (
                <div key={i}>
                  <strong>{v}</strong>
                  <small>{labels[i]}</small>
                </div>
              ))}
            </div>
          </section>
          <section className="isa-location isa-panel" data-isa-reveal>
            <span className="isa-overline">03 / EL LUGAR</span>
            <h2>{venue?.name}</h2>
            <p>{venue?.address}</p>
            {venue?.url && (
              <a
                className="isa-button"
                href={venue.url}
                target="_blank"
                rel="noreferrer"
              >
                ABRIR GOOGLE MAPS ↗
              </a>
            )}
          </section>
          <section className="isa-dress isa-panel" data-isa-reveal>
            <span className="isa-overline">04 / EL LOOK</span>
            <h2>
              {dress?.title?.toUpperCase()}
              <span>.</span>
            </h2>
            <p>{dress?.text?.toUpperCase()}</p>
            {photo("0158", 2) && (
              <div className="isa-wide-photo">
                <Image
                  src={photo("0158", 2)}
                  alt={`Retrato de ${name} durante su sesión`}
                  fill
                  unoptimized
                  sizes="100vw"
                />
              </div>
            )}
          </section>
          <section className="isa-rsvp isa-panel" id="isa-rsvp" data-isa-reveal>
            <span className="isa-overline">05 / CONFIRMÁ TU ASISTENCIA</span>
            <h2>¿VENÍS?</h2>
            <p>Respondé hasta el {deadline}.</p>
            <IsaRSVP slug={slug} />
          </section>
          <section className="isa-gifts isa-panel" data-isa-reveal>
            <span className="isa-overline">06 / REGALOS</span>
            <h2>UN DETALLE PARA {name.toUpperCase()}</h2>
            <p>Si querés hacerme un regalo, podés usar este alias:</p>
            <strong>{alias}</strong>
            <button className="isa-button" onClick={() => void copyAlias()}>
              {copied ? "ALIAS COPIADO ✓" : "COPIAR ALIAS"}
            </button>
          </section>
          <footer className="isa-end" data-isa-reveal>
            {photo("0113", 3) && (
              <Image
                src={photo("0113", 3)}
                alt={`Retrato de ${name}`}
                fill
                unoptimized
                sizes="100vw"
              />
            )}
            <div className="isa-end-shade" />
            <div>
              <span className="isa-overline">NOS VEMOS PRONTO</span>
              <h2>{d.event.message.toUpperCase()}</h2>
              <b>{name.toUpperCase()}</b>
              <Link href="/">UNA INVITACIÓN PIXVO</Link>
            </div>
          </footer>
        </>
      )}
    </main>
  );
}

function IsaRSVP({ slug }: { slug?: string }) {
  const [response, setResponse] = useState("yes"),
    [count, setCount] = useState(1),
    [busy, setBusy] = useState(false),
    [feedback, setFeedback] = useState(""),
    [error, setError] = useState(false),
    [whatsapp, setWhatsapp] = useState("");
  const receipt = useRef<string | null>(null);
  useEffect(() => {
    try {
      receipt.current = slug
        ? localStorage.getItem(`pixvo-rsvp:${slug}`)
        : null;
    } catch {}
  }, [slug]);
  return (
    <form
      className="isa-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!slug || busy) return;
        setBusy(true);
        setFeedback("");
        setWhatsapp("");
        const f = new FormData(e.currentTarget);
        try {
          const r = await fetch(`/api/public/${slug}/rsvp`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: f.get("name"),
              response,
              attendees: response === "yes" ? count : 0,
              diet: "",
              message: f.get("members") || "",
              website: f.get("website") || "",
              ...(receipt.current ? { token: receipt.current } : {}),
            }),
          });
          const data = await r.json();
          if (!r.ok)
            throw new Error(data.error || "No se pudo guardar la respuesta");
          receipt.current = data.token;
          try {
            localStorage.setItem(`pixvo-rsvp:${slug}`, data.token);
          } catch {}
          setWhatsapp(data.whatsappUrl || "");
          setFeedback(data.message);
          setError(false);
        } catch (err) {
          setFeedback(
            err instanceof Error ? err.message : "No se pudo guardar",
          );
          setError(true);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        NOMBRE Y APELLIDO
        <input name="name" autoComplete="name" required maxLength={120} />
      </label>
      <fieldset>
        <legend>¿Vas a asistir?</legend>
        <label>
          <input
            type="radio"
            name="attendance"
            checked={response === "yes"}
            onChange={() => setResponse("yes")}
          />{" "}
          Sí, voy
        </label>
        <label>
          <input
            type="radio"
            name="attendance"
            checked={response === "no"}
            onChange={() => setResponse("no")}
          />{" "}
          No puedo asistir
        </label>
      </fieldset>
      {response === "yes" && (
        <>
          <label>
            PERSONAS DEL GRUPO, INCLUYÉNDOTE
            <input
              type="number"
              min="1"
              step="1"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              required
            />
          </label>
          <label>
            INTEGRANTES {count > 1 ? "(REQUERIDO)" : "(OPCIONAL)"}
            <textarea
              name="members"
              maxLength={1000}
              rows={3}
              required={count > 1}
              placeholder="Nombres y apellidos de quienes asistirán"
            />
          </label>
        </>
      )}
      <input
        className="isa-honeypot"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-label="Sitio web"
      />
      <button className="isa-button" disabled={!slug || busy}>
        {busy
          ? "GUARDANDO…"
          : slug
            ? "GUARDAR MI RESPUESTA"
            : "DISPONIBLE AL PUBLICAR"}
      </button>
      <small>
        La respuesta se guarda en Pixvo y puede consultarse desde el panel del
        organizador.
      </small>
      {feedback && <p role={error ? "alert" : "status"}>{feedback}</p>}
      {whatsapp && (
        <a href={whatsapp} target="_blank" rel="noreferrer">
          También podés avisar por WhatsApp ↗
        </a>
      )}
    </form>
  );
}

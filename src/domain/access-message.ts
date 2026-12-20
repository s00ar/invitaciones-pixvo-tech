import type { AccessResult } from "../server/client-access";

export function accessMessage(
  origin: string,
  email: string,
  password: string,
  event?: AccessResult["events"][number],
) {
  const lines = [
    event?.design === "isa"
      ? "¡Hola! 👋 Ya tenés tu cuenta de Pixvo activa para ver las dos propuestas de los XV de Isa."
      : "¡Hola! 👋 Ya tenés tu cuenta de Pixvo activa.",
    "",
    "1. Entrá a " + origin + "/login",
    "2. Iniciá sesión con estos datos",
    "Correo: " + email,
    "Contraseña: " + password,
    "",
    "Podés entrar directamente, sin registrarte ni confirmar el correo.",
  ];
  if (event) {
    const path = origin + "/app/invitaciones/" + event.id;
    lines.push(
      "",
      "Con la sesión abierta, usá estos enlaces privados en el mismo navegador.",
    );
    if (event.design) {
      const preview =
        origin + "/exclusivas/" + encodeURIComponent(event.slug) + "/preview";
      if (event.design === "isa") {
        const saveDate =
          event.status === "published"
            ? origin + "/exclusivas/" + encodeURIComponent(event.slug) + "/save-the-date"
            : preview + "?piece=save-the-date";
        lines.push("Save the Date · " + saveDate);
      }
      lines.push("Invitación · " + preview);
    } else lines.push("Editar invitación · " + path + "/editar");
    lines.push(
      "Ver confirmaciones · " + path + "/respuestas",
      "",
      "Estos enlaces son para vos. No los reenvíes a los invitados.",
    );
  }
  lines.push(
    "",
    "Te recomiendo cambiar tu contraseña desde Mi perfil → Cambiar contraseña cuando ingreses.",
  );
  return lines.join("\n");
}

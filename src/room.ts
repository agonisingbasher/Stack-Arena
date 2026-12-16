export function invitation() {
  const code =
    new URL(location.href).searchParams.get("room")?.trim().toUpperCase() ?? "";
  return /^[A-F0-9]{10}$/.test(code) ? code : "";
}
export function inviteURL(code: string, lang: string) {
  const u = new URL(location.pathname, location.origin);
  u.searchParams.set("room", code);
  u.searchParams.set("lang", lang);
  return u.href;
}
export const copy = {
  "pt-BR": [
    "Copiar convite",
    "Copiado",
    "Online",
    "Ausente",
    "Sala cheia",
    "Sala expirada",
    "Partida em andamento",
    "Jogar solo",
    "Rodada",
    "Classificação",
    "Próxima em",
    "Pódio",
    "Anfitrião",
    "Aguarde 10 segundos para criar outra sala.",
    "A sala precisa de duas pessoas online.",
    "Convite",
    "Expira em",
  ],
  en: [
    "Copy invite",
    "Copied",
    "Online",
    "Away",
    "Room full",
    "Room expired",
    "Match in progress",
    "Play solo",
    "Round",
    "Ranking",
    "Next in",
    "Podium",
    "Host",
    "Wait 10 seconds before creating another room.",
    "Two people must be online.",
    "Invite",
    "Expires in",
  ],
  es: [
    "Copiar enlace",
    "Copiado",
    "En línea",
    "Ausente",
    "Sala llena",
    "Sala caducada",
    "Partida en curso",
    "Jugar solo",
    "Ronda",
    "Clasificación",
    "Siguiente en",
    "Podio",
    "Anfitrión",
    "Espera 10 segundos para crear otra sala.",
    "Se necesitan dos personas en línea.",
    "Invitación",
    "Caduca en",
  ],
  fr: [
    "Copier le lien",
    "Copié",
    "En ligne",
    "Absent",
    "Salle complète",
    "Salle expirée",
    "Partie en cours",
    "Jouer en solo",
    "Manche",
    "Classement",
    "Suite dans",
    "Podium",
    "Hôte",
    "Attends 10 secondes avant de créer une autre salle.",
    "Deux personnes doivent être en ligne.",
    "Invitation",
    "Expire dans",
  ],
};

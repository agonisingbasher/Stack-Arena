import type { Locale } from "../shared/contracts";

type Guide = {
  local: string;
  web: string;
  room: string;
  result: string;
  limits: string;
  fallback: string;
};
export const guide = {
  "pt-BR": {
    local: "Solo no navegador",
    web: "O GitHub Pages serve os arquivos do jogo. Depois que a página carrega, o solo roda no seu dispositivo, sem conta. Nova, Pixel e Byte são bots, identificados como BOT no placar.",
    room: "Sala ao vivo",
    result:
      "Compartilhe o código ou link com 2 a 6 jogadores no total. O Supabase Realtime avisa quando a sala muda. As regras de acesso por linha (RLS) restringem a leitura da sala aos participantes. O servidor registra o horário, confere a resposta e calcula os pontos. A resposta certa e o placar só aparecem quando a rodada fecha.",
    limits: "Se a sala não abrir",
    fallback:
      "O plano gratuito do Supabase limita conexões simultâneas e mensagens. Se o serviço estiver indisponível, escolha Jogar solo para começar uma partida local. A pontuação da sala não é transferida.",
  },
  en: {
    local: "Solo in your browser",
    web: "GitHub Pages serves the game files. Once loaded, solo runs on your device without an account. Nova, Pixel and Byte are bots, marked BOT on the scoreboard.",
    room: "Live room",
    result:
      "Share the code or link for 2 to 6 players in total. Supabase Realtime signals room changes. Row-level security (RLS) limits room reads to participants. The server timestamps answers, checks them and calculates points. The correct answer and scores appear only when the round closes.",
    limits: "If the room won’t open",
    fallback:
      "The free Supabase plan limits simultaneous connections and messages. If the service is unavailable, choose Play solo to start a local game. Room scores do not transfer.",
  },
  es: {
    local: "Partida individual en el navegador",
    web: "GitHub Pages sirve los archivos del juego. Tras la carga, el modo individual funciona en tu dispositivo sin cuenta. Nova, Pixel y Byte son bots, marcados como BOT en la clasificación.",
    room: "Sala en vivo",
    result:
      "Comparte el código o enlace para reunir de 2 a 6 jugadores en total. Supabase Realtime avisa de los cambios. La seguridad por filas (RLS) limita la lectura de la sala a sus participantes. El servidor registra la hora, verifica las respuestas y calcula los puntos. La respuesta correcta y la clasificación solo aparecen al cerrar la ronda.",
    limits: "Si la sala no se abre",
    fallback:
      "El plan gratuito de Supabase limita las conexiones simultáneas y los mensajes. Si el servicio no está disponible, elige Jugar solo para iniciar una partida local. Los puntos de la sala no se transfieren.",
  },
  fr: {
    local: "En solo dans le navigateur",
    web: "GitHub Pages fournit les fichiers du jeu. Après le chargement, le mode solo fonctionne sur ton appareil sans compte. Nova, Pixel et Byte sont des bots, signalés par la mention BOT au classement.",
    room: "Salle en direct",
    result:
      "Partage le code ou le lien pour réunir 2 à 6 joueurs au total. Supabase Realtime signale les changements. La sécurité au niveau des lignes (RLS) réserve la lecture de la salle aux participants. Le serveur horodate et vérifie les réponses, puis calcule les points. La bonne réponse et le classement ne sont révélés qu’à la fin de la manche.",
    limits: "Si la salle ne s’ouvre pas",
    fallback:
      "L’offre gratuite de Supabase limite les connexions simultanées et les messages. En cas d’indisponibilité, choisis Jouer en solo pour lancer une partie locale. Les points de la salle ne sont pas transférés.",
  },
} satisfies Record<Locale, Guide>;

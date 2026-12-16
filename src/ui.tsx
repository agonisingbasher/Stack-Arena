import type { Locale } from "../shared/contracts";
export const ui = {
  "pt-BR": {
    speed: "5 s por pergunta",
    count: "5 rodadas",
    detail:
      "Acerte rápido e dispute o primeiro lugar no quiz de arquitetura de sistemas.",
    loading: "Conectando…",
    room: "Sala ao vivo",
    join: "Crie uma sala ou entre com o código de um amigo.",
    waiting:
      "Compartilhe o convite para começar. São necessários 2 a 6 jogadores.",
    solo: "Jogar solo",
    failed: "Sala indisponível. O solo funciona sem conexão com o servidor.",
    right: "Acertou!",
    wrong: "Não foi dessa vez",
    hits: "acertos",
    pause: "Pausar avanço",
    resume: "Continuar",
    ranking: "Classificação",
    language: "Idioma",
    soloTag: "Solo",
    title: "Quiz de tecnologia",
  },
  en: {
    speed: "5 s per question",
    count: "5 rounds",
    detail:
      "Answer fast and compete for first place in a system architecture quiz.",
    loading: "Connecting…",
    room: "Live room",
    join: "Create a room or enter a friend's code.",
    waiting: "Share the invite to start. You need 2 to 6 players.",
    solo: "Play solo",
    failed: "Room unavailable. Solo works without a server connection.",
    right: "Correct!",
    wrong: "Not quite",
    hits: "correct",
    pause: "Pause advance",
    resume: "Continue",
    ranking: "Standings",
    language: "Language",
    soloTag: "Solo",
    title: "Tech quiz",
  },
  es: {
    speed: "5 s por pregunta",
    count: "5 rondas",
    detail:
      "Responde rápido y compite por el primer puesto en el quiz de arquitectura de sistemas.",
    loading: "Conectando…",
    room: "Sala en vivo",
    join: "Crea una sala o introduce el código de un amigo.",
    waiting: "Comparte la invitación. Se necesitan de 2 a 6 jugadores.",
    solo: "Jugar solo",
    failed: "Sala no disponible. Puedes jugar solo sin conexión al servidor.",
    right: "¡Correcto!",
    wrong: "Respuesta incorrecta",
    hits: "aciertos",
    pause: "Pausar avance",
    resume: "Continuar",
    ranking: "Clasificación",
    language: "Idioma",
    soloTag: "Individual",
    title: "Quiz de tecnología",
  },
  fr: {
    speed: "5 s par question",
    count: "5 manches",
    detail:
      "Réponds vite et vise la première place au quiz d’architecture des systèmes.",
    loading: "Connexion…",
    room: "Salle en direct",
    join: "Crée une salle ou saisis le code d’un ami.",
    waiting: "Partage l’invitation pour commencer. Il faut 2 à 6 joueurs.",
    solo: "Jouer en solo",
    failed:
      "Salle indisponible. Le mode solo fonctionne sans connexion au serveur.",
    right: "Bravo !",
    wrong: "Réponse incorrecte",
    hits: "bonnes réponses",
    pause: "Suspendre la suite",
    resume: "Continuer",
    ranking: "Classement",
    language: "Langue",
    soloTag: "Solo",
    title: "Quiz de technologie",
  },
} satisfies Record<Locale, Record<string, string>>;
const paths = {
  layers: "M2 7 12 2 22 7 12 12Z M2 12 12 17 22 12 M2 17 12 22 22 17",
  time: "M9 2h6 M12 6a8 8 0 1 0 .01 0 M12 10v4l3 2",
  bot: "M12 3v4 M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2 M8 12v2 M16 12v2 M1 12v4 M23 12v4",
  people:
    "M9 3a4 4 0 1 0 .01 0 M2 21v-2q0-5 7-5t7 5v2 M16 4q6 3 0 7 M18 15q4 0 4 6",
  trophy:
    "M6 3H18V9a6 6 0 0 1-12 0Z M6 5H2Q2 12 7 12 M18 5h4q0 7-5 7 M12 15v5 M7 21h10",
  help: "M12 2a10 10 0 1 0 .01 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17h.01",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="icon">
      <path d={paths[name]} />
    </svg>
  );
}
export function Stack() {
  return (
    <svg className="stack" aria-hidden="true" viewBox="0 0 480 440" fill="none">
      <defs>
        <pattern id="grid" width="48" height="24" patternUnits="userSpaceOnUse">
          <path
            d="M0 12 24 0 48 12 24 24Z"
            stroke="#52caff"
            strokeOpacity=".16"
          />
          <circle cx="24" r="1.3" fill="#9cf1ff" />
        </pattern>
        <linearGradient id="slab" x2="1" y2=".25">
          <stop stopColor="#186389" />
          <stop offset=".49" stopColor="#10395e" />
          <stop offset=".5" stopColor="#072043" />
          <stop offset="1" stopColor="#0e3b6a" />
        </linearGradient>
        <linearGradient id="glass" x2=".9" y2="1">
          <stop stopColor="#aeffff" />
          <stop offset=".43" stopColor="#4fe6ff" />
          <stop offset="1" stopColor="#2a98ee" />
        </linearGradient>
        <filter id="bloom" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="11" />
        </filter>
        <path
          id="plate"
          d="M84 142 Q72 135 85 128 L227 57 Q240 51 253 57 L395 128 Q408 135 396 142 L253 214 Q240 220 227 214Z"
        />
      </defs>
      <g transform="translate(0 145)">
        <use
          href="#plate"
          transform="translate(-64 -31) scale(1.27)"
          fill="url(#grid)"
          stroke="#3587a3"
          strokeDasharray="4 5"
        />
      </g>
      {[122, 61, 0].map((y, i) => (
        <g key={y} transform={"translate(0 " + y + ")"}>
          <use
            href="#plate"
            y="24"
            stroke="#3edfff"
            strokeWidth="15"
            opacity=".6"
            filter="url(#bloom)"
          />
          <path
            d="M79 135v22q0 6 7 10l141 72q13 6 26 0l141-72q7-4 7-10v-22"
            fill="url(#slab)"
            stroke="#68d5ff"
            strokeWidth="1.4"
          />
          <use
            href="#plate"
            fill={i === 2 ? "url(#glass)" : "#103f63"}
            stroke="#adfaff"
            strokeWidth="2"
          />
          {i < 2 && <use href="#plate" fill="url(#grid)" />}
          <use
            href="#plate"
            transform="translate(24 13.5) scale(.9)"
            stroke="#bafaff"
            opacity=".62"
          />
          {[0, 1, 2].map((j) => (
            <circle
              key={j}
              cx={103 + 11 * j}
              cy={163 + 5.5 * j}
              r="2.7"
              fill="#83faff"
            />
          ))}
          <path
            d="M312 197l64-32"
            stroke="#41e7ff"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      ))}
      <path
        d="M211 118 173 136 211 155 M269 118 307 136 269 155 M255 106 225 165"
        stroke="#062238"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g stroke="#70eaff" strokeWidth="2">
        <path d="M92 58h18m-9-9v18m290 10h12m-6-6v12M356 360h18m-9-9v18M43 207h10m-5-5v10" />
        <circle cx="315" cy="46" r="4" />
        <circle cx="430" cy="272" r="4" />
        <circle cx="121" cy="332" r="4" />
      </g>
    </svg>
  );
}

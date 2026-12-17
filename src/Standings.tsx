import type { Locale } from "../shared/contracts";

export type RoundResult = {
  gain?: number;
  outcome?: "hit" | "miss" | "timeout";
  arrival?: number;
};
type Player = RoundResult & {
  name: string;
  points: number;
  mine: boolean;
  id: number;
};
const text = {
  "pt-BR": {
    hit: "Acerto",
    miss: "Erro",
    timeout: "Sem resposta",
    arrival: "Chegada",
    round: "Rodada",
    total: "Total",
  },
  en: {
    hit: "Correct",
    miss: "Incorrect",
    timeout: "No answer",
    arrival: "Finish",
    round: "Round",
    total: "Total",
  },
  es: {
    hit: "Acierto",
    miss: "Error",
    timeout: "Sin respuesta",
    arrival: "Llegada",
    round: "Ronda",
    total: "Total",
  },
  fr: {
    hit: "Correct",
    miss: "Incorrect",
    timeout: "Sans réponse",
    arrival: "Arrivée",
    round: "Manche",
    total: "Total",
  },
};
function calculation(lang: Locale, place: number, gain: number) {
  const bonus = gain - 500;
  switch (lang) {
    case "pt-BR":
      return `+500 acerto +${bonus} (${place}º a acertar)`;
    case "en":
      return `+500 correct +${bonus} (${place}${["st", "nd", "rd"][place - 1] ?? "th"} correct)`;
    case "es":
      return `+500 acierto +${bonus} (${place}.º en acertar)`;
    case "fr":
      return `+500 bonne réponse +${bonus} (${place}${place === 1 ? "er" : "e"} à réussir)`;
  }
}
export function Standings({
  positionScoring = false,
  players,
  lang,
  final,
  title,
  stage,
}: {
  positionScoring?: boolean;
  players: Player[];
  lang: Locale;
  final: boolean;
  title: string;
  stage: number;
}) {
  const t = text[lang];
  const sorted = [...players].sort(
    (a, b) => b.points - a.points || a.id - b.id,
  );
  return (
    <ol
      data-ranking="yes"
      aria-label={title}
      className={final ? "steps" : "scores"}
    >
      {sorted.map((p, i) => {
        const place =
          1 + sorted.findIndex((other) => other.points === p.points);
        const step = final && i < 3;
        return (
          <li
            key={p.id}
            data-place={place}
            className={(step ? "step" : "row") + (p.mine ? " mine" : "")}
          >
            <span className="identity">
              {step && (
                <b className="avatar" aria-hidden="true">
                  {p.name
                    .split(" ·")[0]
                    .split("-")
                    .at(-1)
                    ?.slice(0, p.name.startsWith("Dev-") ? 3 : 2)
                    .toUpperCase()}
                </b>
              )}
              <em>
                {final && place <= 3 && (
                  <b aria-hidden="true">{["🥇", "🥈", "🥉"][place - 1]}</b>
                )}
                #{place}
              </em>{" "}
              {p.name}
            </span>{" "}
            <strong aria-label={t.total + " " + p.points}>
              {p.points} pts
            </strong>
            {p.outcome && p.gain !== undefined && (
              <div className={"delta outcome-" + p.outcome}>
                <span>
                  {t.round} {stage} · {t[p.outcome]}
                </span>{" "}
                {positionScoring && p.arrival != null ? (
                  <span className="calculation">
                    {calculation(lang, p.arrival, p.gain)} =
                  </span>
                ) : (
                  p.arrival != null && (
                    <span>
                      {t.arrival} #{p.arrival}
                    </span>
                  )
                )}
                <b>+{p.gain} pts</b>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

import { modes, type Seconds, type Locale } from "../shared/contracts";

const copy = {
  "pt-BR": [
    "Solo · tempo por pergunta",
    "Nova sala · tempo por pergunta",
    "Tempo da sala por pergunta",
  ],
  en: [
    "Solo · time per question",
    "New room · time per question",
    "Room time per question",
  ],
  es: [
    "Individual · tiempo por pregunta",
    "Nueva sala · tiempo por pregunta",
    "Tiempo por pregunta en la sala",
  ],
  fr: [
    "Solo · temps par question",
    "Nouvelle salle · temps par question",
    "Temps par question dans la salle",
  ],
};
export function Timing({
  lang,
  seconds,
  change,
  live = false,
  disabled = false,
}: {
  lang: Locale;
  seconds: Seconds;
  change?: (n: Seconds) => void;
  live?: boolean;
  disabled?: boolean;
}) {
  if (!change)
    return (
      <p className="room-time">
        {copy[lang][2]} · <strong data-seconds={seconds}>{seconds} s</strong>
      </p>
    );
  return (
    <label className="timing">
      {copy[lang][live ? 1 : 0]}
      <select
        name="seconds"
        value={seconds}
        disabled={disabled}
        onChange={(e) => {
          const value = modes.find((n) => n === Number(e.target.value));
          if (value) change(value);
        }}
      >
        {modes.map((n) => (
          <option key={n} value={n}>
            {n} s
          </option>
        ))}
      </select>
    </label>
  );
}

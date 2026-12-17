import { useEffect, useRef, useState } from "react";
import { Synth, type Settings } from "./audio";
import type { Locale } from "../shared/contracts";
import type { RoundResult } from "./Standings";

const synth = new Synth();
const copy = {
  "pt-BR": ["Efeitos", "Música", "Volume", "Ligado", "Desligado"],
  en: ["Effects", "Music", "Volume", "On", "Off"],
  es: ["Efectos", "Música", "Volumen", "Activado", "Desactivado"],
  fr: ["Effets", "Musique", "Volume", "Activé", "Désactivé"],
};
export function Sound({ lang }: { lang: Locale }) {
  const [prefs, set] = useState(synth.settings);
  const t = copy[lang];
  useEffect(() => {
    const activate = () => synth.unlock();
    const visibility = () => synth.sync();
    window.addEventListener("click", activate, true);
    window.addEventListener("keydown", activate, true);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("click", activate, true);
      window.removeEventListener("keydown", activate, true);
      document.removeEventListener("visibilitychange", visibility);
      synth.dispose();
    };
  }, []);
  function change(next: Partial<Settings>) {
    const p = { ...prefs, ...next };
    synth.configure(p);
    set(p);
  }
  return (
    <div className="sound">
      {(["effects", "music"] as const).map((key, i) => (
        <button
          type="button"
          key={key}
          data-audio={key}
          aria-label={t[i]}
          aria-pressed={prefs[key]}
          onClick={() => change({ [key]: !prefs[key] })}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d={
                i
                  ? "M9 18V5l12-3v13M9 18a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0"
                  : "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14"
              }
            />
            {!prefs[key] && <path d="M2 2L22 22" />}
          </svg>
          <span>
            {t[i]}
            <small>{t[prefs[key] ? 3 : 4]}</small>
          </span>
        </button>
      ))}
      <label>
        <span>
          {t[2]} {prefs.volume}%
        </span>
        <input
          type="range"
          min="0"
          max="100"
          aria-label={t[2]}
          aria-valuetext={prefs.volume + "%"}
          value={prefs.volume}
          onChange={(e) => change({ volume: e.currentTarget.valueAsNumber })}
        />
      </label>
    </div>
  );
}

export function useRoundSound(
  round: string | undefined,
  seconds: number,
  outcome?: RoundResult["outcome"],
) {
  const last = useRef({ round: "", lowest: 4, revealed: false });
  useEffect(() => {
    if (!round || round !== last.current.round)
      last.current = { round: round ?? "", lowest: 4, revealed: false };
    const state = last.current;
    if (!round || state.revealed) return;
    if (outcome) {
      state.revealed = true;
      synth.play(outcome === "hit" ? "hit" : "miss");
    } else if (seconds >= 1 && seconds < state.lowest) {
      state.lowest = seconds;
      synth.play("tick");
    }
  }, [round, seconds, outcome]);
}

import { useState } from "react";
import type { Locale } from "../shared/contracts";

export type Profile = { name: string; avatar_id: number };
export const empty: Profile = { name: "", avatar_id: 1 };
export const storageKey = "stack-arena.profile.v1";
export function cleanName(raw: string) {
  const value = raw.normalize("NFC").replace(/^ +| +$/g, "");
  if (!value) return "";
  const letter = /[A-Za-z0-9À-ÖØ-öø-ÿŒœŸ]/;
  return value.length >= 2 &&
    value.length <= 16 &&
    letter.test(value) &&
    !/[^A-Za-z0-9À-ÖØ-öø-ÿŒœŸ ._-]/.test(value)
    ? value
    : null;
}
function validId(id: unknown): id is number {
  return typeof id === "number" && Number.isInteger(id) && id >= 1 && id <= 12;
}
export function loadProfile(): Profile {
  try {
    const x = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (typeof x?.name === "string" && validId(x.avatar_id)) {
      const name = cleanName(x.name);
      if (name !== null) return { name, avatar_id: x.avatar_id };
    }
  } catch {
    /* Storage may be disabled. */
  }
  return empty;
}
export function storeProfile(profile: Profile) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(profile));
  } catch {
    /* Keep the in-memory selection. */
  }
}
const icons = [
  ["#67e8ff", "M7 11l5 5-5 5m7 0h10"],
  [
    "#cfacff",
    "M9 9h14v14H9z M13 13h6v6h-6z M12 5v4m8-4v4M12 23v4m8-4v4M5 12h4m-4 8h4m14-8h4m-4 8h4",
  ],
  ["#ffc775", "M12 10l-6 6 6 6m8-12 6 6-6 6M18 7l-4 18"],
  ["#7df5b8", "M16 6l11 6-11 6-11-6zM5 17l11 6 11-6M5 22l11 6 11-6"],
  ["#ff99c1", "M16 5l10 4v7q0 6-10 11Q6 22 6 16V9zM11 15l4 4 6-7"],
  ["#89bcff", "M7 11h18v13H7zM16 6v5m-5 5v2m10-2v2m-7 3h4M4 15v5m24-5v5"],
  ["#fce477", "M18 4L7 18h8l-1 10 11-15h-8z"],
  ["#69ecd9", "M6 16h5l3-9 4 18 3-9h5"],
  ["#fea384", "M8 8h6v6H8zM18 8h6v6h-6zM8 18h6v6H8zM18 18h6v6h-6z"],
  [
    "#b4a4ff",
    "M7 10a9 4 0 1 0 18 0a9 4 0 1 0-18 0v12a9 4 0 0 0 18 0V10M7 16a9 4 0 0 0 18 0",
  ],
  ["#93ebff", "M5 12q11-10 22 0M9 16q7-6 14 0M13 20q3-3 6 0M16 24v1"],
  [
    "#ffafe7",
    "M8 22l14-14m-4 0h4v4M12 24H7v-5M6 9l5-3 3 4-5 3zM18 22l5-3 3 4-5 3z",
  ],
] as const;
const words = {
  "pt-BR": [
    "Nome e avatar",
    "Nome opcional",
    "Salvar",
    "Cancelar",
    "Use 2 a 16 caracteres com letras ou números. Espaços, ponto, _ e - são permitidos.",
    "Terminal|Chip|Código|Camadas|Escudo|Robô|Energia|Pulso|Pixels|Banco de dados|Rede|Conexão",
    "Não foi possível salvar. Confira a sala e tente novamente.",
  ],
  en: [
    "Name and avatar",
    "Optional name",
    "Save",
    "Cancel",
    "Use 2–16 characters with letters or numbers. Spaces, periods, _ and - are allowed.",
    "Terminal|Chip|Code|Layers|Shield|Robot|Power|Pulse|Pixels|Database|Network|Connection",
    "Could not save. Check the room and try again.",
  ],
  es: [
    "Nombre y avatar",
    "Nombre opcional",
    "Guardar",
    "Cancelar",
    "Usa de 2 a 16 caracteres con letras o números. Se permiten espacios, punto, _ y -.",
    "Terminal|Chip|Código|Capas|Escudo|Robot|Energía|Pulso|Píxeles|Base de datos|Red|Conexión",
    "No se pudo guardar. Comprueba la sala e inténtalo de nuevo.",
  ],
  fr: [
    "Nom et avatar",
    "Nom facultatif",
    "Enregistrer",
    "Annuler",
    "Utilisez 2 à 16 caractères avec lettres ou chiffres. Espaces, points, _ et - sont permis.",
    "Terminal|Puce|Code|Couches|Bouclier|Robot|Énergie|Impulsion|Pixels|Base de données|Réseau|Connexion",
    "Enregistrement impossible. Vérifiez la salle et réessayez.",
  ],
};
export function Badge({ id }: { id?: number }) {
  const [color, d] = icons[validId(id) ? id - 1 : 0];
  return (
    <svg
      aria-hidden="true"
      data-avatar={validId(id) ? id : 1}
      viewBox="0 0 32 32"
      className="tech-icon"
      style={{ color }}
    >
      <path
        d={d}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
export function ProfileEditor({
  profile,
  lang,
  save,
  disabled = false,
}: {
  profile: Profile;
  lang: Locale;
  save: (p: Profile) => boolean | Promise<boolean>;
  disabled?: boolean;
}) {
  const [open, toggle] = useState(false);
  const [raw, input] = useState("");
  const [icon, choose] = useState(1);
  const [failure, fail] = useState(false);
  const name = cleanName(raw);
  const t = words[lang];
  return (
    <div className="profile">
      <button
        className="customize"
        type="button"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => {
          input(profile.name);
          choose(profile.avatar_id);
          fail(false);
          toggle(!open);
        }}
      >
        <Badge id={profile.avatar_id} />
        <span>{profile.name || t[0]}</span>
        <span aria-hidden="true">✎</span>
      </button>
      {open && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (name === null || disabled) return;
            const ok = await save({ name, avatar_id: icon });
            if (ok) toggle(false);
            else fail(true);
          }}
        >
          <label>
            {t[1]}
            <input
              value={raw}
              placeholder="Dev-1"
              aria-invalid={name === null}
              onChange={(e) => {
                input(e.target.value);
                fail(false);
              }}
            />
          </label>
          {name === null && <p role="alert">{t[4]}</p>}
          <div className="icons" role="group" aria-label={t[0]}>
            {icons.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={t[5].split("|")[i]}
                aria-pressed={icon === i + 1}
                onClick={() => choose(i + 1)}
              >
                <Badge id={i + 1} />
              </button>
            ))}
          </div>
          {failure && <p role="alert">{t[6]}</p>}
          <div className="editor-actions">
            <button className="primary" disabled={disabled || name === null}>
              {t[2]}
            </button>
            <button type="button" onClick={() => toggle(false)}>
              {t[3]}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

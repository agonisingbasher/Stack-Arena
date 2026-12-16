import { useEffect, useState, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import type { Locale, Options } from "../shared/contracts";
const url = "https://zyifekjjkmunsbltsylq.supabase.co";
const key =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_vVQssnDwB3N8zlCS1IiLdA_mnvvxCUF";
const db = /^sb_publishable_[\w-]+$/.test(key)
  ? createClient(url, key, { auth: { storage: window.sessionStorage } })
  : null;
type State = {
  code: string;
  host: boolean;
  players: { seat: number; mine: boolean; points?: number }[];
  round?: string;
  opens?: string;
  deadline?: string;
  now: string;
  closed?: string;
  answered: boolean;
  pt?: string;
  en?: string;
  options?: Options;
  correct?: number;
};
const words = {
  "pt-BR": [
    "Criar sala",
    "Código",
    "Entrar",
    "Iniciar",
    "Aguardando",
    "Você",
    "Resposta enviada",
    "Resultado",
    "Sala indisponível. Verifique a configuração ou o código. O modo solo continua disponível.",
    "Sair",
    "Pergunta em inglês",
  ],
  en: [
    "Create room",
    "Code",
    "Join",
    "Start",
    "Waiting",
    "You",
    "Answer sent",
    "Result",
    "Room unavailable. Check setup or code. Solo is still available.",
    "Leave",
    "Question in English",
  ],
  es: [
    "Crear sala",
    "Código",
    "Entrar",
    "Iniciar",
    "Esperando",
    "Tú",
    "Respuesta enviada",
    "Resultado",
    "Sala no disponible. Comprueba la configuración o el código. Puedes jugar solo.",
    "Salir",
    "Pregunta en inglés",
  ],
  fr: [
    "Créer une salle",
    "Code",
    "Rejoindre",
    "Démarrer",
    "En attente",
    "Toi",
    "Réponse envoyée",
    "Résultat",
    "Salle indisponible. Vérifie la configuration ou le code. Le mode solo reste disponible.",
    "Quitter",
    "Question en anglais",
  ],
};
type Action = "create" | "join" | "start" | "answer" | "read" | "close";
export default function Live({
  lang,
  exit,
}: {
  lang: Locale;
  exit: () => void;
}) {
  const t = words[lang];
  const [pin, setPin] = useState("");
  const [s, set] = useState<State>();
  const [error, fail] = useState(false);
  const [channelState, report] = useState("CONNECTING");
  const [events, count] = useState(0);
  const [busy, pending] = useState(false);
  const [now, tick] = useState(0);
  const gate = useRef<Action | null>(null);
  const serial = useRef(0);
  const offset = useRef(0);
  const current = useRef<State | undefined>(undefined);
  async function send(action: Action, pick?: number) {
    if (!db) return;
    const active = !["read", "close"].includes(action);
    // User input can supersede a pending poll. Discard its late response.
    if (gate.current && !(active && gate.current === "read")) return;
    const ticket = ++serial.current;
    if (active) pending(true);
    gate.current = action;
    try {
      if (action === "create" || action === "join") {
        const { data, error } = await db.auth.getSession();
        if (error) throw error;
        if (!data.session) {
          const signed = await db.auth.signInAnonymously();
          if (signed.error) throw signed.error;
        }
      }
      const previous = current.current;
      const { data, error } = await db
        .rpc("arena_play", {
          action,
          pin: previous?.code ?? pin,
          rid: previous?.round ?? null,
          pick: pick ?? null,
        })
        .abortSignal(AbortSignal.timeout(15000));
      if (ticket !== serial.current) return;
      if (error || !data) throw error;
      offset.current = Date.parse(data.now) - performance.now();
      current.current = data;
      tick(Date.parse(data.now));
      set(data);
      fail(false);
    } catch {
      if (ticket === serial.current) fail(true);
    } finally {
      if (ticket === serial.current) gate.current = null;
      if (active) pending(false);
    }
  }
  const code = s?.code;
  useEffect(() => {
    if (!code || !db || s?.closed) return;
    const client = db;
    const sync = () => {
      const r = current.current;
      if (!r || r.closed) return;
      const clock = performance.now() + offset.current;
      void send(
        r.deadline && clock >= Date.parse(r.deadline) ? "close" : "read",
      );
    };
    let live = true;
    const channel = client
      .channel("arena-" + code)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "rooms",
          filter: "code=eq." + code,
        },
        () => {
          count((v) => v + 1);
          sync();
        },
      )
      .subscribe((status) => {
        if (live) report(status);
      });
    // Realtime only wakes the client. Read authoritative state on timer boundaries
    // and periodically in case of a missed event.
    const poll = setInterval(sync, s?.round ? 1000 : 2000);
    const clock = setInterval(
      () => tick(performance.now() + offset.current),
      100,
    );
    const timers = [s?.opens, s?.deadline].map((at) =>
      at
        ? setTimeout(
            sync,
            Math.max(
              0,
              Date.parse(at) - performance.now() - offset.current + 25,
            ),
          )
        : undefined,
    );
    return () => {
      live = false;
      timers.forEach(clearTimeout);
      clearInterval(clock);
      clearInterval(poll);
      void client.removeChannel(channel);
    };
  }, [code, s?.round, s?.closed]);
  const left = s?.deadline
    ? Math.ceil((Date.parse(s.deadline) - now) / 1000)
    : 0;
  return (
    <section>
      <div className="row">
        <small>Stack Arena / Q3</small>
        <button onClick={exit}>{t[9]}</button>
      </div>
      {(!db || error) && <p role="alert">{t[8]}</p>}
      {!s && db && (
        <>
          <button
            className="primary"
            disabled={busy}
            onClick={() => send("create")}
          >
            {t[0]}
          </button>
          <p>
            <label>
              {t[1]}{" "}
              <input
                maxLength={10}
                autoComplete="off"
                value={pin}
                onChange={(e) => setPin(e.target.value.trim().toUpperCase())}
              />
            </label>
            <button
              disabled={busy || !/^([A-F0-9]{10})$/.test(pin)}
              onClick={() => send("join")}
            >
              {t[2]}
            </button>
          </p>
        </>
      )}
      {s && (
        <>
          <h2>{s.closed ? t[7] : s.code}</h2>
          <small data-channel={channelState} data-events={events}>
            Realtime · {channelState === "SUBSCRIBED" ? "●" : "○"} {events}
          </small>
          <ol>
            {s.players.map((p) => (
              <li key={p.seat} className="row">
                Dev-{p.seat} {p.mine ? "· " + t[5] : ""}{" "}
                {p.points !== undefined && <strong>{p.points} pts</strong>}
              </li>
            ))}
          </ol>
          {!s.round && s.host ? (
            <button
              className="primary"
              disabled={busy || s.players.length < 2}
              onClick={() => send("start")}
            >
              {t[3]}
            </button>
          ) : null}
          {!s.options ? (
            <p>{t[4]}…</p>
          ) : (
            <>
              {["fr", "es"].includes(lang) && <small>{t[10]}</small>}
              <h2 lang={lang === "pt-BR" ? lang : "en"}>
                {lang === "pt-BR" ? s.pt : s.en}
              </h2>
              {!s.closed && (
                <p>
                  {s.answered ? t[6] : ""} {Math.max(0, left)} s
                </p>
              )}
              <div className="grid">
                {s.options.map((o, i) => (
                  <button
                    key={i}
                    className={s.closed && s.correct === i ? "right" : ""}
                    disabled={busy || s.answered || !!s.closed || left <= 0}
                    onClick={() => send("answer", i)}
                  >
                    {s.closed && s.correct === i ? "✓ " : ""}
                    {o}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}

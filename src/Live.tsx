import { safeSnapshot } from "./livePayload";
import { useRoundSound } from "./Sound";
import { Badge, ProfileEditor, empty, type Profile } from "./Profile";
import { rule } from "./i18n";
import { Standings, type RoundResult } from "./Standings";
import { ui as displayText, Icon } from "./ui";
import { invitation, inviteURL, copy } from "./room";
import { useImperativeHandle, useEffect, useState, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  modes,
  type Seconds,
  type Locale,
  type Options,
} from "../shared/contracts";
import { TopicPicker } from "./Topic";
import { topics, type Topic } from "../shared/contracts";
import { Timing } from "./Timing";
import { CountPicker, type Count } from "./Count";
const url =
  import.meta.env.VITE_SUPABASE_URL ??
  "https://zyifekjjkmunsbltsylq.supabase.co";
const key =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_vVQssnDwB3N8zlCS1IiLdA_mnvvxCUF";
const db = /^sb_publishable_[\w-]+$/.test(key)
  ? createClient(url, key, { auth: { storage: window.sessionStorage } })
  : null;
const delayNotice = {
  "pt-BR":
    "A sala está demorando para conectar. Você pode aguardar ou jogar solo.",
  en: "The room is taking a while to connect. You can wait or play solo.",
  es: "La sala tarda en conectarse. Puedes esperar o jugar solo.",
  fr: "La connexion à la salle prend du temps. Tu peux patienter ou jouer en solo.",
};
type State = {
  positionScoring?: boolean;
  seconds?: Seconds;
  total?: number;
  topic?: Topic;
  stage?: number;
  next?: string;
  expires: string;
  version: number;
  code: string;
  host: boolean;
  players: (RoundResult & {
    seat: number;
    name?: string;
    avatar_id?: number;
    online: boolean;
    mine: boolean;
    points?: number;
  })[];
  round?: string;
  opens?: string;
  deadline?: string;
  closeAt?: string;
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
    "Resposta enviada. Pontos no fim da rodada.",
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
    "Answer sent. Points appear when the round ends.",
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
    "Respuesta enviada. Puntos al terminar la ronda.",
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
    "Réponse envoyée. Points à la fin de la manche.",
    "Résultat",
    "Salle indisponible. Vérifie la configuration ou le code. Le mode solo reste disponible.",
    "Quitter",
    "Question en anglais",
  ],
};
type Action =
  "profile" | "create" | "join" | "start" | "answer" | "read" | "close";
export default function Live({
  lang,
  exit,
  solo,
  homeAction,
  profile = empty,
  onSave,
}: {
  lang: Locale;
  exit: () => void;
  solo?: () => void;
  profile?: Profile;
  onSave?: (value: Profile) => boolean;
  homeAction?: { current: (() => void) | null };
}) {
  const t = words[lang];
  const ui = copy[lang];
  const [topic, setTopic] = useState<Topic>("mixed");
  const [seconds, setSeconds] = useState<Seconds>(5); const [qcount, setQcount] = useState<Count>(5);
  const [pin, setPin] = useState(invitation);
  const [copied, mark] = useState(false);
  const [problem, warn] = useState<number | null>(null);
  const [s, set] = useState<State>();
  const [error, fail] = useState(false);
  const [channelState, report] = useState("CONNECTING");
  const [events, count] = useState(0);
  const [busy, pending] = useState(false);
  const [now, tick] = useState(0);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy || s) {
      setSlow(false);
      return;
    }
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, [busy, s]);
  const gate = useRef<Action | null>(null);
  const serial = useRef(0);
  const offset = useRef(0);
  const current = useRef<State | undefined>(undefined);
  async function send(action: Action, pick?: number, identity = profile) {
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
      if (ticket !== serial.current) return;
      const previous = current.current;
      const operation =
        action === "create"
          ? "create" +
            (seconds === 5 ? "" : "_" + seconds) + (qcount === 5 ? "" : "x" + qcount) +
            (topic === "mixed" ? "" : ":" + topic)
          : action;
      const roomPin = previous?.code ?? pin;
      const custom =
        action === "profile" ||
        ((action === "create" || action === "join") &&
          (identity.name !== "" || identity.avatar_id !== 1));
      const rpc = custom
        ? db.rpc("arena_identity", {
            action: operation,
            pin: roomPin,
            nickname: identity.name,
            icon: identity.avatar_id,
          })
        : db.rpc("arena_play", {
            action: operation,
            pin: roomPin,
            rid: previous?.round ?? null,
            pick: pick ?? null,
          });
      const { data, error } = await rpc.abortSignal(AbortSignal.timeout(15000));
      if (ticket !== serial.current) return;
      if (
        error ||
        !data ||
        data.version !== 4 ||
        !safeSnapshot(data) ||
        !topics.includes(data.topic ?? "mixed") ||
        (action === "create" && (data.topic ?? "mixed") !== topic) ||
        !modes.includes(data.seconds ?? 5) ||
        (action === "create" && ((data.seconds ?? 5) !== seconds || (data.total ?? 5) !== qcount))
      ) {
        const reason: Record<string, number> = {
          "session already joined": 17,
          "room full": 4,
          "room expired": 5,
          "already started": 6,
          "try again later": 13,
          "cannot start": 14,
        };
        warn(reason[error?.message ?? ""] ?? null);
        throw error;
      }
      warn(null);
      offset.current = Date.parse(data.now) - performance.now();
      current.current = data;
      tick(Date.parse(data.now));
      set(data);
      fail(false);
      return true;
    } catch {
      if (ticket === serial.current && action !== "profile") fail(true);
      return false;
    } finally {
      if (ticket === serial.current) gate.current = null;
      if (active) pending(false);
    }
  }
  const code = s?.code;
  const final = !!s?.closed && s.stage === (s.total ?? 5);
  // Never infer a departure from visibility, unload or loss of Realtime.
  function depart(next: () => void) {
    const room = current.current;
    if (db && room?.round && !final && problem !== 5) {
      ++serial.current;
      void db.rpc("arena_play", { action: "leave", pin: room.code }).then(
        () => {},
        () => {},
      );
    }
    next();
  }
  useImperativeHandle(homeAction, () => () => depart(exit));
  const expired = problem === 5 && !!code;
  useEffect(
    () => () => {
      serial.current++;
      const room = current.current;
      if (db && room && !room.round)
        void db.rpc("arena_play", { action: "leave", pin: room.code }).then(
          () => {},
          () => {
            /* Offline lobby exits expire via presence timeout. */
          },
        );
    },
    [],
  );
  useEffect(() => {
    if (!code || !db || final || expired) return;
    const client = db;
    const sync = () => {
      const r = current.current;
      if (!r || (r.closed && !r.next)) return;
      const clock = performance.now() + offset.current;
      void send(
        (r.next || r.closeAt || r.deadline) &&
          clock >= Date.parse(r.next || r.closeAt || r.deadline!)
          ? "close"
          : "read",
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
          if (!live) return;
          count((v) => v + 1);
          sync();
        },
      )
      .subscribe((status) => {
        if (live) report(status);
      });
    return () => {
      live = false;
      void client.removeChannel(channel);
    };
  }, [code, final, expired]);
  useEffect(() => {
    if (!code || !db || final || expired) return;
    const sync = () => {
      const r = current.current;
      if (!r || (r.closed && !r.next)) return;
      const edge = r.next || r.closeAt || r.deadline;
      void send(
        edge && performance.now() + offset.current >= Date.parse(edge)
          ? "close"
          : "read",
      );
    };
    // Realtime only wakes the client. Read authoritative state on timer boundaries
    // and periodically in case of a missed event.
    const poll = setInterval(sync, s?.round ? 1000 : 2000);
    const clock = setInterval(
      () => tick(performance.now() + offset.current),
      100,
    );
    const timers = s?.closed
      ? [s?.next]
      : [s?.opens, s?.closeAt ?? s?.deadline];
    const scheduled = timers.map((at) =>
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
      scheduled.forEach(clearTimeout);
      clearInterval(clock);
      clearInterval(poll);
    };
  }, [code, s?.round, s?.closed, s?.closeAt, expired, final]);
  const left = s?.deadline
    ? Math.ceil((Date.parse(s.closeAt ?? s.deadline) - now) / 1000)
    : 0;
  useEffect(() => mark(false), [lang, code]);
  const link = code ? inviteURL(code, lang) : "";
  const online = s?.players.filter((p) => p.online).length ?? 0;
  const ranking = !!s?.closed;
  useRoundSound(
    expired ? undefined : s?.round,
    s?.options && !s.answered && !ranking ? left : 0,
    ranking ? s?.players.find((p) => p.mine)?.outcome : undefined,
  );
  const remaining = (iso: string) =>
    Math.max(0, Math.ceil((Date.parse(iso) - now) / 1000));
  return (
    <section className="arena">
      <div className="row">
        <small>
          Stack Arena / {s?.stage ? ui[8] + " " + s.stage + "/5" : t[1]}
        </small>
        <button onClick={() => depart(exit)}>{t[9]}</button>
      </div>
      {busy && <p role="status">{displayText[lang].loading}</p>}
      {!s && (
        <>
          <h2>
            <Icon name="people" /> {displayText[lang].room}
          </h2>
          <p>{displayText[lang].join}</p>
          {["es", "fr"].includes(lang) && <p>{t[10]}</p>}
        </>
      )}
      {(!db || error || (busy && slow && !s)) && (
        <div role="alert">
          <p>
            {busy && slow && !s
              ? delayNotice[lang]
              : problem !== null
                ? ui[problem]
                : t[8]}
          </p>
          <button onClick={() => depart(solo ?? exit)} className="primary">
            {ui[7]} →
          </button>
        </div>
      )}
      {!s && db && onSave && (
        <ProfileEditor
          lang={lang}
          profile={profile}
          save={onSave}
          disabled={busy}
        />
      )}
      {!s && db && (
        <div className="entry">
          <label>
            {t[1]}{" "}
            <input
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="characters"
              maxLength={10}
              value={pin}
              onChange={(e) => setPin(e.target.value.trim().toUpperCase())}
            />
          </label>
          <button
            className="primary"
            disabled={busy || !/^[A-F0-9]{10}$/.test(pin)}
            onClick={() => send("join")}
          >
            {t[2]}
          </button>
          <Timing
            lang={lang}
            live
            seconds={seconds}
            change={setSeconds}
            disabled={busy}
          />
          <CountPicker lang={lang} value={qcount} onChange={setQcount} />
          <TopicPicker
            lang={lang}
            topic={topic}
            disabled={busy}
            change={setTopic}
          />
          <button disabled={busy} onClick={() => send("create")}>
            {t[0]}
          </button>
        </div>
      )}
      {s && !expired && (
        <>
          <small data-channel={channelState} data-events={events}>
            Realtime · {channelState === "SUBSCRIBED" ? "●" : "○"} {events}
          </small>
          <Timing lang={lang} seconds={s.seconds ?? 5} />
          <TopicPicker lang={lang} topic={s.topic ?? "mixed"} />
          {!s.round && (
            <>
              {onSave && (
                <ProfileEditor
                  lang={lang}
                  profile={profile}
                  disabled={busy}
                  save={async (v) =>
                    (await send("profile", undefined, v)) ? onSave(v) : false
                  }
                />
              )}
              {s.positionScoring && <p className="rule rule-note">{rule[lang]}</p>}
              {online < 2 && <p>{displayText[lang].waiting}</p>}
              <h2 data-code={code}>{code}</h2>
              <div className="row">
                <input
                  readOnly
                  aria-label={ui[15]}
                  value={link}
                  onFocus={(e) => e.target.select()}
                />
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(link);
                      mark(true);
                    } catch {
                      document
                        .querySelector<HTMLInputElement>(".arena input")
                        ?.focus();
                    }
                  }}
                >
                  {copied ? ui[1] : ui[0]}
                </button>
              </div>
              <div className="row">
                <strong>
                  {online}/6 · {ui[2]}
                </strong>
                <span>
                  {ui[16]} {Math.ceil(remaining(s.expires) / 60)} min
                </span>
              </div>
            </>
          )}
          {ranking && <h2 aria-live="polite">{final ? ui[11] : ui[9]}</h2>}
          {ranking ? (
            <Standings
              positionScoring={s.positionScoring === true}
              lang={lang}
              stage={s.stage ?? 1}
              title={final ? ui[11] : ui[9]}
              final={final}
              players={s.players.map((p) => ({
                ...p,
                id: p.seat,
                name:
                  (p.name ?? "Dev-" + p.seat) + (p.mine ? " · " + t[5] : ""),
                points: p.points ?? 0,
              }))}
            />
          ) : (
            !s.round && (
              <ol data-ranking="no">
                {s.players.map((p) => (
                  <li className="row" key={p.seat}>
                    <span className="identity">
                      <Badge id={p.avatar_id} />
                      {p.name ?? "Dev-" + p.seat}
                      {p.mine ? " · " + t[5] : ""}
                      {p.seat === 1 ? " · " + ui[12] : ""}
                    </span>
                    <span>{p.online ? "● " + ui[2] : "○ " + ui[3]}</span>
                  </li>
                ))}
              </ol>
            )
          )}
          {!s.round &&
            (s.host ? (
              <button
                className="primary"
                disabled={busy || online < 2}
                onClick={() => send("start")}
              >
                {t[3]}
              </button>
            ) : (
              <p>{t[4]}…</p>
            ))}
          {s.round && !s.options && <p>{t[4]}…</p>}
          {s.options && !(ranking && (s.stage ?? 0) >= (s.total ?? 5)) && (
            <>
              {s.next && (
                <strong>
                  {ui[10]} {remaining(s.next)} s
                </strong>
              )}
              {ranking ? (
                <p className="answer" lang={lang === "pt-BR" ? lang : "en"}>
                  {s.correct !== undefined && <>✓ {s.options[s.correct]}</>}
                </p>
              ) : (
                <>
                  {["fr", "es"].includes(lang) && <p>{t[10]}</p>}
                  <h2 lang={lang === "pt-BR" ? lang : "en"}>
                    {lang === "pt-BR" ? s.pt : s.en}
                  </h2>
                  <p role="status">
                    {s.answered ? t[6] : ""} {Math.max(0, left)} s
                  </p>
                  <div
                    key={s.round}
                    lang={lang === "pt-BR" ? lang : "en"}
                    className="grid"
                  >
                    {s.options.map((o, i) => (
                      <button
                        key={i}
                        disabled={busy || s.answered || left <= 0}
                        onClick={() => send("answer", i)}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}

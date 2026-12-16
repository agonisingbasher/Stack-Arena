import { invitation } from "./room";
import { lazy, Suspense } from "react";
const Live = lazy(() => import("./Live"));
import { useState, useEffect, useRef } from "react";
import { labels, locale } from "./i18n";
import type { Locale } from "../shared/contracts";
import { questions, draw, language } from "./solo/bank";
import { duration, score } from "./solo/score";

function ArenaArt() {
  return (
    <svg viewBox="0 0 340 310" aria-hidden="true">
      <defs>
        <linearGradient id="ice" x2="1" y2="1">
          <stop stopColor="#80f5ff" />
          <stop offset="1" stopColor="#276bdf" />
        </linearGradient>
        <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#4685a4" />
        </pattern>
      </defs>
      <circle cx="170" cy="155" r="149" fill="url(#dots)" opacity=".65" />
      {[80, 40, 0].map((y, i) => (
        <g key={y} transform={"translate(0 " + y + ")"}>
          <path
            d="M40 107L170 44 300 107V123L170 188 40 123Z"
            fill="#15365e"
            stroke="#57d7f5"
          />
          <path
            d="M40 107L170 44 300 107 170 171Z"
            fill={i === 2 ? "url(#ice)" : "#19527c"}
            stroke="#95f4ff"
          />
          <circle cx="78" cy="134" r="3" fill="#78faff" />
        </g>
      ))}
      <path
        d="M144 92L109 108 144 124M196 92L231 108 196 124M181 84L159 132"
        stroke="#0b2338"
        strokeWidth="9"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
export default function App() {
  const [lang, setLang] = useState(locale);
  const [page, show] = useState<"live" | "home" | "rules" | "game" | "end">(
    () => (invitation() ? "live" : "home"),
  );
  const [ids, setIds] = useState<number[]>([]);
  const [round, setRound] = useState(0);
  const [remaining, tick] = useState(duration);
  const [result, reveal] = useState<{ choice: number; points: number } | null>(
    null,
  );
  const [points, update] = useState([0, 0, 0, 0]);
  const [alias, name] = useState("");
  const start = useRef(0),
    locked = useRef(true);
  const t = labels[lang],
    q = questions(lang)[ids[round]];
  const names = [
    alias + " · " + t[10],
    "Nova · BOT",
    "Pixel · BOT",
    "Byte · BOT",
  ];
  useEffect(() => {
    document.documentElement.lang = lang;
    const u = new URL(location.href);
    u.searchParams.set("lang", lang);
    if (page !== "live") u.searchParams.delete("room");
    history.replaceState(null, "", u);
  }, [lang, page]);
  function play() {
    name("Dev-" + Math.floor(100 + Math.random() * 900));
    setIds(draw());
    update([0, 0, 0, 0]);
    setRound(0);
    tick(duration);
    reveal(null);
    show("game");
  }
  function answer(choice: number) {
    if (locked.current) return;
    locked.current = true;
    const elapsed = Math.floor(performance.now() - start.current);
    if (elapsed >= duration) choice = -1;
    const earned = score(choice === q.correct, elapsed) ?? 0;
    const gains = [
      earned,
      ...[0.75, 0.55, 0.4].map(
        (skill) =>
          score(
            Math.random() < skill,
            1000 + Math.floor(Math.random() * 4000),
          ) ?? 0,
      ),
    ];
    update((prev) => prev.map((v, i) => v + gains[i]));
    tick(Math.max(0, duration - elapsed));
    reveal({ choice, points: earned });
  }
  useEffect(() => {
    if (page !== "game") return;
    if (result) {
      const timer = setTimeout(() => {
        if (round === 4) show("end");
        else {
          tick(duration);
          setRound(round + 1);
          reveal(null);
        }
      }, 1400);
      return () => clearTimeout(timer);
    }
    start.current = performance.now();
    locked.current = false;
    const timer = setInterval(() => {
      const left = duration - (performance.now() - start.current);
      if (left <= 0) answer(-1);
      else tick(left);
    }, 50);
    return () => {
      locked.current = true;
      clearInterval(timer);
    };
  }, [page, round, result]);
  return (
    <div className="shell">
      <header>
        <button className="logo" onClick={() => show("home")}>
          <b>≋</b> Stack <em>Arena</em>
        </button>
        <nav>
          {(Object.keys(labels) as Locale[]).map((l) => (
            <button
              key={l}
              aria-pressed={l === lang}
              onClick={() => setLang(l)}
            >
              {l.slice(0, 2).toUpperCase()}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {page === "live" && (
          <Suspense fallback={<p>…</p>}>
            <Live solo={play} lang={lang} exit={() => show("home")} />
          </Suspense>
        )}
        {page === "home" && (
          <section className="intro">
            <div>
              <small>{t[0]}</small>
              <h1>{t[1]}</h1>
              <p>{t[2]}</p>
              <strong>{t[4]}</strong>
              {t[16] && <p>{t[16]}</p>}
              <div className="actions">
                <button className="primary" onClick={play}>
                  {t[3]} →
                </button>
                <button onClick={() => show("live")}>{t[6]}</button>
                <button onClick={() => show("rules")}>{t[5]}</button>
              </div>
            </div>
            <ArenaArt />
          </section>
        )}
        {page === "rules" && (
          <section>
            <small>Stack Arena</small>
            <h2>{t[5]}</h2>
            <p>{t[7]}</p>
            <button onClick={() => show("home")}>← {t[8]}</button>
          </section>
        )}
        {page === "game" && q && (
          <section>
            <div className="row">
              <small>
                {t[9]} {round + 1}/5
              </small>
              <strong>{points[0]} pts</strong>
              <button onClick={() => show("home")}>{t[15]}</button>
            </div>
            <progress max={duration} value={remaining} aria-label={t[9]} />{" "}
            <b>{Math.ceil(remaining / 1000)} s</b>
            {t[16] && <p>{t[16]}</p>}
            <div lang={language(lang)}>
              <h2 aria-live="polite">{q.text}</h2>
              <div className="grid">
                {q.options.map((option, i) => (
                  <button
                    key={i}
                    disabled={!!result}
                    className={
                      result
                        ? q.correct === i
                          ? "right"
                          : result.choice === i
                            ? "wrong"
                            : ""
                        : ""
                    }
                    onClick={() => answer(i)}
                  >
                    <em>{"ABCD"[i]}</em> {option}
                  </button>
                ))}
              </div>
            </div>
            <p role="status">
              {result
                ? [
                    result.choice < 0 ? t[11] + " · " : "",
                    t[12],
                    " · ",
                    q.options[q.correct],
                    " · +",
                    result.points,
                  ]
                : alias + " · " + t[4]}
            </p>
          </section>
        )}
        {page === "end" && (
          <section>
            <small>Stack Arena / Solo</small>
            <h2>{t[13]}</h2>
            <ol>
              {points
                .map((value, i) => ({ value, i }))
                .sort((a, b) => b.value - a.value)
                .map(({ value, i }, pos) => (
                  <li className="row" key={i}>
                    <em>0{pos + 1}</em> {names[i]} <strong>{value} pts</strong>
                  </li>
                ))}
            </ol>
            <button className="primary" onClick={play}>
              {t[14]} ↻
            </button>
            <button onClick={() => show("home")}>{t[8]}</button>
          </section>
        )}
      </main>
      <footer>Stack Arena · Q4</footer>
    </div>
  );
}

import { Architecture } from "./Architecture";
import { Sound, useRoundSound } from "./Sound";
import {
  ProfileEditor,
  loadProfile,
  storeProfile,
  type Profile,
} from "./Profile";
import { Standings, type RoundResult } from "./Standings";
import { invitation } from "./room";
import { guide } from "./guide";
import { lazy, Suspense, useMemo } from "react";
const Live = lazy(() => import("./Live"));
import { useState, useEffect, useRef } from "react";
import { labels, locale } from "./i18n";
import type { Locale } from "../shared/contracts";
import { questions, draw, language, markSeen } from "./solo/bank";
import { TopicPicker } from "./Topic";
import { type Topic } from "../shared/contracts";
import { Timing } from "./Timing";
import { CountPicker, type Count } from "./Count";
import type { Seconds } from "../shared/contracts";
import { awardRound } from "./solo/score";

import { Icon, Stack, ui } from "./ui";
import "@fontsource-variable/space-grotesk";
import { Component, type ReactNode } from "react";
class LiveBoundary extends Component<{
  children: ReactNode;
  fallback: ReactNode;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
export default function App() {
  const [lang, setLang] = useState(locale);
  const [page, show] = useState<"live" | "home" | "rules" | "game" | "end">(
    () => (invitation() ? "live" : "home"),
  );
  const [ids, setIds] = useState<number[]>([]);
  const [round, setRound] = useState(0);
  const [topic, setTopic] = useState<Topic>("mixed"); const [qcount, setQcount] = useState<Count>(5);
  const [seconds, setSeconds] = useState<Seconds>(5);
  const duration = seconds * 1000;
  const [remaining, tick] = useState(duration);
  const [result, reveal] = useState<{
    choice: number;
    points: number;
    details: RoundResult[];
  } | null>(null);
  const [points, update] = useState([0, 0, 0, 0]);
  const [profile, setProfile] = useState(loadProfile);
  const alias = profile.name || "Dev-1";
  function save(p: Profile) {
    setProfile(p);
    storeProfile(p);
    return true;
  }
  const start = useRef(0),
    locked = useRef(true);
  const t = labels[lang],
    info = guide[lang],
    q = useMemo(() => questions(lang), [lang])[ids[round]];
  useEffect(() => {
    if (page === "game") markSeen(ids[round]);
  }, [page, ids, round]);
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
  const u = ui[lang];
  const [paused, pause] = useState(false);
  const [hits, count] = useState(0);
  const homeAction = useRef<(() => void) | null>(null);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    if (page === "rules") {
      main.current?.querySelector("h1")?.focus();
      return;
    }
    main.current?.focus();
  }, [page, round, result]);
  function play() {
    pause(false);
    count(0);

    setIds(draw(topic, qcount));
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
    const bots = [0.75, 0.55, 0.4].map((skill) => ({
      correct: Math.random() < skill,
      ms: Math.floor(duration * (0.2 + Math.random() * 0.8)),
    }));
    const awards = awardRound(
      [{ correct: choice === q.correct, ms: elapsed }, ...bots],
      duration,
    );
    const earned = awards[0].gain;
    if (earned) count((n) => n + 1);
    const details: RoundResult[] = awards.map((a, i) => ({
      ...a,
      outcome: a.gain ? "hit" : i === 0 && choice < 0 ? "timeout" : "miss",
    }));
    update((prev) => prev.map((v, i) => v + awards[i].gain));
    tick(Math.max(0, duration - elapsed));
    reveal({ choice, points: earned, details });
  }
  useEffect(() => {
    if (page !== "game") return;
    if (result) {
      if (paused) return;
      const timer = setTimeout(() => {
        if (round === ids.length - 1) show("end");
        else {
          tick(duration);
          setRound(round + 1);
          reveal(null);
        }
      }, 4000);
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
  }, [page, round, result, paused]);
  useRoundSound(
    page === "game" ? String(round) : undefined,
    result ? 0 : Math.ceil(remaining / 1000),
    result?.details[0].outcome,
  );
  const standings = (
    <Standings
      positionScoring
      lang={lang}
      stage={round + 1}
      final={page === "end"}
      title={u.ranking}
      players={points.map((value, i) => ({
        id: i,
        avatar_id: [profile.avatar_id, 6, 9, 2][i],
        mine: i === 0,
        name: names[i],
        points: value,
        ...result?.details[i],
      }))}
    />
  );
  const portfolio = (
    <a
      href={"https://agonisingbasher.github.io/personal-website/?lang=" + lang}
    >
      ←{" "}
      {
        {
          "pt-BR": "Portfólio",
          en: "Portfolio",
          es: "Portafolio",
          fr: "Portfolio",
        }[lang]
      }
    </a>
  );
  return (
    <div className="shell">
      <header>
        <button
          className="logo"
          onClick={() =>
            homeAction.current ? homeAction.current() : show("home")
          }
        >
          <Icon name="layers" /> Stack <em>Arena</em>
        </button>
        <nav aria-label={u.language}>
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
      <Sound lang={lang} />
      <main ref={main} tabIndex={-1}>
        {page === "live" && (
          <LiveBoundary
            fallback={
              <section role="alert">
                <p>{u.failed}</p>
                <button className="primary" onClick={play}>
                  {u.solo} →
                </button>
              </section>
            }
          >
            <Suspense fallback={<p role="status">{u.loading}</p>}>
              <Live
                profile={profile}
                onSave={save}
                homeAction={homeAction}
                solo={play}
                lang={lang}
                exit={() => show("home")}
              />
            </Suspense>
          </LiveBoundary>
        )}
        {page === "home" && (
          <section className="intro">
            <div>
              <small>{t[0]}</small>
              <h1>{t[1]}</h1>
              <p>{u.detail}</p>
              <div className="facts">
                <span>
                  <Icon name="layers" />
                  {u.count}
                </span>

                <span>
                  <Icon name="bot" />
                  {t[4]}
                </span>
              </div>
              {t[16] && <p>{t[16]}</p>}
              <ProfileEditor profile={profile} lang={lang} save={save} />
              <Timing lang={lang} seconds={seconds} change={setSeconds} /><CountPicker lang={lang} value={qcount} onChange={setQcount} />
              <TopicPicker lang={lang} topic={topic} change={setTopic} />
              <div className="actions">
                <button className="primary" onClick={play}>
                  {t[3]} →
                </button>
                <button onClick={() => show("live")}>
                  <Icon name="people" />
                  {t[6]}
                </button>
              </div>
              <button className="help" onClick={() => show("rules")}>
                <Icon name="help" />
                {t[5]}
              </button>
            </div>
            <Stack />
          </section>
        )}
        {page === "rules" && (
          <section className="guide" aria-labelledby="guide-title">
            <small>Stack Arena</small>
            <h1 id="guide-title" tabIndex={-1}>
              {t[5]}
            </h1>
            <h2>
              <Icon name="bot" /> {info.local}
            </h2>
            <p>{info.web}</p>
            <p>
              {t[2]} {t[7]}
            </p>
            <h2>
              <Icon name="people" /> {info.room}
            </h2>
            <p>{info.result}</p>
            {t[16] && <p>{t[16]}</p>}
            <h2>
              <Icon name="help" /> {info.limits}
            </h2>
            <p>{info.fallback}</p>
            <button onClick={() => show("home")}>← {t[8]}</button>
            <div className="actions">
              <a href="https://github.com/agonisingbasher/Stack-Arena/blob/main/docs/arquitetura.md">
                {
                  {
                    "pt-BR": "Arquitetura",
                    en: "Architecture",
                    es: "Arquitectura",
                    fr: "Architecture",
                  }[lang]
                }{" "}
                · GitHub
              </a>
              <Architecture lang={lang}>{portfolio}</Architecture>
            </div>
          </section>
        )}
        {page === "game" && q && (
          <section>
            <div className="row">
              <small>
                {t[9]} {round + 1}/{ids.length}
              </small>
              <strong>{points[0]} pts</strong>
              <button onClick={() => show("home")}>{t[15]}</button>
            </div>
            {result ? (
              <>
                <h2>{u.ranking}</h2>
                <div role="status" className={result.points ? "good" : "miss"}>
                  <b>
                    {result.choice < 0
                      ? t[11]
                      : result.points
                        ? u.right
                        : u.wrong}{" "}
                    · +{result.points} pts
                  </b>
                  <div>
                    {t[12]} ·{" "}
                    <span lang={language(lang)}>{q.options[q.correct]}</span>
                  </div>
                </div>
                {standings}
                <button onClick={() => pause(!paused)}>
                  {paused ? u.resume : u.pause}
                </button>
              </>
            ) : (
              <>
                <div className="timer">
                  <progress
                    max={duration}
                    value={remaining}
                    aria-label={seconds + " " + u.speed}
                  />
                  <b>{Math.ceil(remaining / 1000)} s</b>
                </div>
                {t[16] && <p>{t[16]}</p>}
                <div lang={language(lang)}>
                  <h2 aria-live="polite">{q.text}</h2>
                  <div className="grid">
                    {q.options.map((option, i) => (
                      <button key={i} onClick={() => answer(i)}>
                        <em>{"ABCD"[i]}</em>
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
                <p>
                  {alias} · {t[4]}
                </p>
              </>
            )}
          </section>
        )}
        {page === "end" && (
          <section className="podium">
            <small>
              <Icon name="trophy" /> {u.soloTag} · {hits}/5 {u.hits}
            </small>
            <h2>{t[13]}</h2>
            {standings}
            <div className="actions">
              <button className="primary" onClick={play}>
                {t[14]} ↻
              </button>
              <button onClick={() => show("home")}>{t[8]}</button>
            </div>
          </section>
        )}
      </main>
      <footer>
        Stack Arena <span>/</span> {u.title}{" "}
        {page === "home" && (
          <Architecture lang={lang}>{portfolio}</Architecture>
        )}
      </footer>
    </div>
  );
}

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { Locale } from "../shared/contracts";
import "./architecture.css";

export const architecture = {
  "pt-BR": {
    title: "Como esse site funciona?",
    close: "Fechar",
    flow: "Fluxo de dados",
    browser: "Navegador",
    files: "Front-end estático",
    login: "Autenticação anônima",
    deploy:
      "GitHub Actions executa os testes e o build. O GitHub Pages publica apenas o front-end estático.",
    rules: "Respostas e pontos",
    score:
      "No multiplayer, o servidor registra a chegada, confere a resposta e calcula os pontos. O gabarito fica no banco. Só a resposta da rodada encerrada chega ao navegador. O solo roda localmente com perguntas próprias.",
    access: "Acesso por linha",
    roles:
      "Sem sessão, não há acesso à sala. Com uma sessão anônima, o participante lê apenas os dados da própria sala. As regras de acesso por linha (RLS) e as permissões limitam o acesso. Jogadores enviam respostas via RPC e não podem gravar pontos diretamente.",
    sync: "Sala ao vivo",
    events:
      "O Realtime avisa quando a sala muda. O navegador consulta o servidor para atualizar jogadores, rodada e classificação.",
  },
  en: {
    title: "How does this site work?",
    close: "Close",
    flow: "Data flow",
    browser: "Browser",
    files: "Static front end",
    login: "Anonymous authentication",
    deploy:
      "GitHub Actions runs the tests and build. GitHub Pages serves only the static front end.",
    rules: "Answers and scoring",
    score:
      "In multiplayer, the server records arrival time, checks answers and calculates scores. The answer key stays in the database. The browser gets the correct answer only after that round closes. Solo runs locally with its own questions.",
    access: "Row-level access",
    roles:
      "A session is required to access a room. With an anonymous session, members can read only their own room’s data. Row Level Security (RLS) and permissions restrict access. Players submit answers via RPC and cannot write scores directly.",
    sync: "Live room",
    events:
      "Realtime signals room changes. The browser requests updated players, round details and standings from the server.",
  },
  es: {
    title: "¿Cómo funciona este sitio?",
    close: "Cerrar",
    flow: "Flujo de datos",
    browser: "Navegador",
    files: "Interfaz estática",
    login: "Autenticación anónima",
    deploy:
      "GitHub Actions ejecuta las pruebas y compila el proyecto. GitHub Pages solo sirve la interfaz estática.",
    rules: "Respuestas y puntos",
    score:
      "En multijugador, el servidor registra el orden de llegada, comprueba las respuestas y calcula los puntos. Las soluciones se guardan en la base de datos. El navegador solo recibe la respuesta correcta al cerrar la ronda. El modo individual usa preguntas propias en el dispositivo.",
    access: "Acceso por fila",
    roles:
      "Sin sesión no hay acceso a la sala. Con una sesión anónima, cada participante solo puede leer los datos de su sala. La seguridad por fila (RLS) y los permisos limitan el acceso. Los jugadores envían respuestas por RPC y no pueden escribir puntos directamente.",
    sync: "Sala en directo",
    events:
      "Realtime avisa de los cambios en la sala. El navegador consulta al servidor para actualizar los jugadores, la ronda y la clasificación.",
  },
  fr: {
    title: "Comment fonctionne ce site ?",
    close: "Fermer",
    flow: "Flux de données",
    browser: "Navigateur",
    files: "Interface statique",
    login: "Authentification anonyme",
    deploy:
      "GitHub Actions lance les tests et compile le projet. GitHub Pages sert uniquement les fichiers statiques de l’interface.",
    rules: "Réponses et points",
    score:
      "En multijoueur, le serveur enregistre l’ordre d’arrivée, vérifie les réponses et calcule les points. Le corrigé reste dans la base. Le navigateur ne reçoit la bonne réponse qu’à la fin de la manche. Le mode solo utilise ses propres questions en local.",
    access: "Accès par ligne",
    roles:
      "Une session est nécessaire pour accéder au salon. Avec une session anonyme, chaque membre ne peut lire que les données de son salon. La sécurité par ligne (RLS) et les permissions limitent l’accès. Les joueurs envoient leurs réponses par RPC et ne peuvent pas modifier directement les scores.",
    sync: "Salon en direct",
    events:
      "Realtime signale les changements du salon. Le navigateur interroge le serveur pour actualiser la liste des joueurs, la manche et le classement.",
  },
};
export function Architecture({
  lang,
  children,
}: {
  lang: Locale;
  children: ReactNode;
}) {
  const t = architecture[lang],
    id = useId();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLElement>(null),
    title = useRef<HTMLHeadingElement>(null);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  useEffect(() => {
    if (!open) return;
    title.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView?.({ block: "start" });
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    function outside(e: MouseEvent) {
      const target = e.target;
      if (
        !(target instanceof Element) ||
        panel.current?.contains(target) ||
        trigger.current?.contains(target) ||
        target.closest("nav,.sound")
      )
        return;
      if (panel.current?.contains(document.activeElement)) close();
      else setOpen(false);
    }
    document.addEventListener("keydown", escape);
    document.addEventListener("click", outside);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("click", outside);
    };
  }, [open]);
  return (
    <div className="architecture">
      <div className="architecture-links">
        {children}
        <button
          type="button"
          ref={trigger}
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
        >
          {t.title}
        </button>
      </div>
      <section
        className="architecture-panel"
        hidden={!open}
        id={id}
        ref={panel}
        aria-labelledby={id + "-heading"}
      >
        {open && (
          <>
            <div className="architecture-title">
              <h2 tabIndex={-1} id={id + "-heading"} ref={title}>
                {t.title}
              </h2>
              <button type="button" onClick={close}>
                {t.close} <b aria-hidden="true">×</b>
              </button>
            </div>
            <div
              className="architecture-flow"
              role="img"
              aria-label={
                t.flow +
                " — GitHub Pages (" +
                t.files +
                ") ↔ " +
                t.browser +
                " (React · TypeScript · Vite) ↔ Supabase PostgreSQL · RPC · RLS · Realtime"
              }
            >
              <div>
                <strong>GitHub Pages</strong>
                {t.files}
              </div>
              <b aria-hidden="true">↔</b>
              <div>
                <strong>{t.browser}</strong>React · TypeScript · Vite
              </div>
              <b aria-hidden="true">↔</b>
              <div>
                <strong>Supabase · PostgreSQL</strong>RPC · RLS · Realtime
              </div>
            </div>
            <p>{t.deploy}</p>
            <dl>
              {[
                [t.rules, t.score],
                [t.access + " · " + t.login, t.roles],
                [t.sync, t.events],
              ].map(([label, description]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{description}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </section>
    </div>
  );
}

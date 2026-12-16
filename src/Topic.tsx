import { topics, type Topic, type Locale } from "../shared/contracts";
const labels = {
  "pt-BR": [
    "Tema",
    "Misto",
    "Banco de dados",
    "Arquitetura",
    "Front-end",
    "Back-end",
    "Sintaxe de linguagens",
  ],
  en: [
    "Topic",
    "Mixed",
    "Databases",
    "Architecture",
    "Front-end",
    "Back-end",
    "Language syntax",
  ],
  es: [
    "Tema",
    "Mixto",
    "Bases de datos",
    "Arquitectura",
    "Front-end",
    "Back-end",
    "Sintaxis de lenguajes",
  ],
  fr: [
    "Thème",
    "Mixte",
    "Bases de données",
    "Architecture",
    "Front-end",
    "Back-end",
    "Syntaxe des langages",
  ],
};
export function TopicPicker({
  lang,
  topic,
  change,
  disabled,
}: {
  lang: Locale;
  topic: Topic;
  change?: (v: Topic) => void;
  disabled?: boolean;
}) {
  const [title, ...names] = labels[lang];
  if (!change)
    return (
      <p className="room-time">
        {title} ·{" "}
        <strong data-topic={topic}>{names[topics.indexOf(topic)]}</strong>
      </p>
    );
  return (
    <label className="timing topic">
      {title}
      <select
        name="topic"
        disabled={disabled}
        value={topic}
        onChange={(e) => {
          const t = topics.find((v) => v === e.target.value);
          if (t) change(t);
        }}
      >
        {topics.map((t, i) => (
          <option key={t} value={t}>
            {names[i]}
          </option>
        ))}
      </select>
    </label>
  );
}

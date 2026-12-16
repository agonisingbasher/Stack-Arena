import type { Locale, Options, Prompt } from "../../shared/contracts";
type Entry = [string, string, Options, number, Options?];
const bank: Entry[] = [
  [
    "Quem distribui tráfego entre servidores?",
    "What distributes traffic across servers?",
    ["Cache", "Proxy DNS", "Load balancer", "Firewall"],
    2,
  ],
  [
    "O que acelera leituras repetidas?",
    "What speeds up repeated reads?",
    ["Cache", "Webhook", "Mutex", "Rollback"],
    0,
  ],
  [
    "Qual código HTTP indica criação bem-sucedida?",
    "Which HTTP status means Created?",
    ["200", "201", "404", "500"],
    1,
  ],
  [
    "Qual estrutura segue FIFO?",
    "Which structure follows FIFO?",
    ["Pilha", "Árvore", "Grafo", "Fila"],
    3,
    ["Stack", "Tree", "Graph", "Queue"],
  ],
  [
    "Qual operação SQL desfaz uma transação aberta?",
    "Which SQL command undoes an open transaction?",
    ["COMMIT", "ROLLBACK", "SELECT", "JOIN"],
    1,
  ],
  [
    "Quem entrega arquivos perto do usuário?",
    "What serves files near users?",
    ["CDN", "ORM", "JWT", "CLI"],
    0,
  ],
  [
    "O que limita requisições por minuto?",
    "What limits requests per minute?",
    ["Sharding", "Pooling", "Rate limiting", "Logging"],
    2,
  ],
  [
    "Qual método HTTP é idempotente por definição?",
    "Which HTTP method is idempotent by definition?",
    ["POST", "PATCH", "CONNECT", "PUT"],
    3,
  ],
  [
    "O que divide dados entre servidores por chave?",
    "What partitions data across servers by key?",
    ["Sharding", "Tracing", "Logging", "Polling"],
    0,
  ],
  [
    "Quem interrompe chamadas após falhas sucessivas?",
    "What stops calls after repeated failures?",
    ["Scheduler", "Circuit breaker", "Serializer", "Router"],
    1,
  ],
  [
    "Qual protocolo mantém um canal bidirecional na web?",
    "Which protocol keeps a two-way channel open on the web?",
    ["FTP", "SMTP", "WebSocket", "DNS"],
    2,
  ],
  [
    "Qual sigla indica o tempo de vida de um item em cache?",
    "Which acronym denotes a cached item's lifetime?",
    ["TTL", "CPU", "URI", "SDK"],
    0,
  ],
  [
    "O que impede valores duplicados em uma coluna SQL?",
    "What prevents duplicate values in a SQL column?",
    ["ORDER BY", "UNIQUE", "LIMIT", "DEFAULT"],
    1,
  ],
  [
    "Qual comando Git usa busca binária para localizar uma regressão?",
    "Which Git command uses binary search to locate a regression?",
    ["git fetch", "git add", "git stash", "git bisect"],
    3,
  ],
  [
    "O que busca documentos para contextualizar um modelo de IA?",
    "What retrieves documents to give an AI model context?",
    ["CSS", "NAT", "RAG", "CORS"],
    2,
  ],
];
export const language = (l: Locale) => (l === "pt-BR" ? "pt-BR" : "en");
export function questions(l: Locale): Array<Prompt & { correct: number }> {
  const en = language(l) === "en";
  return bank.map(([pt, eng, options, correct, translated], i) => ({
    id: "solo-" + i,
    text: en ? eng : pt,
    options: en && translated ? translated : options,
    correct,
  }));
}
export function draw() {
  const ids = bank.map((_, i) => i);
  return Array.from(
    { length: 5 },
    () => ids.splice(Math.floor(Math.random() * ids.length), 1)[0],
  );
}

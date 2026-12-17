import type { Locale, Options, Prompt, Topic } from "../../shared/contracts";
type Entry = [
  Exclude<Topic, "mixed">,
  string,
  string,
  Options,
  number,
  Options?,
];
const bank: Entry[] = [
  [
    "arch",
    "Quem distribui tráfego entre servidores?",
    "What distributes traffic across servers?",
    ["Cache", "Proxy DNS", "Load balancer", "Firewall"],
    2,
  ],
  [
    "arch",
    "O que acelera leituras repetidas?",
    "What speeds up repeated reads?",
    ["Cache", "Webhook", "Mutex", "Rollback"],
    0,
  ],
  [
    "back",
    "Qual código HTTP indica criação bem-sucedida?",
    "Which HTTP status means Created?",
    ["200", "201", "404", "500"],
    1,
  ],
  [
    "back",
    "Qual estrutura segue FIFO?",
    "Which structure follows FIFO?",
    ["Pilha", "Árvore", "Grafo", "Fila"],
    3,
    ["Stack", "Tree", "Graph", "Queue"],
  ],
  [
    "db",
    "Qual operação SQL desfaz uma transação aberta?",
    "Which SQL command undoes an open transaction?",
    ["COMMIT", "ROLLBACK", "SELECT", "JOIN"],
    1,
  ],
  [
    "arch",
    "Quem entrega arquivos perto do usuário?",
    "What serves files near users?",
    ["CDN", "ORM", "JWT", "CLI"],
    0,
  ],
  [
    "back",
    "O que limita requisições por minuto?",
    "What limits requests per minute?",
    ["Sharding", "Pooling", "Rate limiting", "Logging"],
    2,
  ],
  [
    "back",
    "Qual método HTTP é idempotente por definição?",
    "Which HTTP method is idempotent by definition?",
    ["POST", "PATCH", "CONNECT", "PUT"],
    3,
  ],
  [
    "arch",
    "O que divide dados entre servidores por chave?",
    "What partitions data across servers by key?",
    ["Sharding", "Tracing", "Logging", "Polling"],
    0,
  ],
  [
    "arch",
    "Quem interrompe chamadas após falhas sucessivas?",
    "What stops calls after repeated failures?",
    ["Scheduler", "Circuit breaker", "Serializer", "Router"],
    1,
  ],
  [
    "back",
    "Qual protocolo mantém um canal bidirecional na web?",
    "Which protocol keeps a two-way channel open on the web?",
    ["FTP", "SMTP", "WebSocket", "DNS"],
    2,
  ],
  [
    "db",
    "Qual sigla indica o tempo de vida de uma chave no Redis?",
    "Which acronym denotes the lifetime of a Redis key?",
    ["TTL", "CPU", "URI", "SDK"],
    0,
  ],
  [
    "db",
    "O que impede valores duplicados em uma coluna SQL?",
    "What prevents duplicate values in a SQL column?",
    ["ORDER BY", "UNIQUE", "LIMIT", "DEFAULT"],
    1,
  ],
  [
    "back",
    "Qual comando Git usa busca binária para localizar uma regressão na API?",
    "Which Git command uses binary search to locate an API regression?",
    ["git fetch", "git add", "git stash", "git bisect"],
    3,
  ],
  [
    "arch",
    "O que busca documentos para contextualizar um modelo de IA?",
    "What retrieves documents to give an AI model context?",
    ["CSS", "NAT", "RAG", "CORS"],
    2,
  ],
  [
    "db",
    "Qual cláusula SQL ordena o resultado?",
    "Which SQL clause sorts the result?",
    ["ORDER BY", "GROUP BY", "HAVING", "LIMIT"],
    0,
  ],
  [
    "db",
    "Qual restrição SQL liga uma tabela à chave de outra?",
    "Which SQL constraint references a key in another table?",
    ["DEFAULT", "NOT NULL", "FOREIGN KEY", "CHECK"],
    2,
  ],
  [
    "db",
    "Qual comando SQL altera valores em linhas existentes?",
    "Which SQL command changes values in existing rows?",
    ["DROP", "UPDATE", "INSERT", "CREATE"],
    1,
  ],
  [
    "front",
    "Qual elemento HTML cria um link com href?",
    "Which HTML element creates a hyperlink with href?",
    ["<a>", "<p>", "<button>", "<span>"],
    0,
  ],
  [
    "front",
    "Qual seletor CSS aponta para a classe card?",
    "Which CSS selector targets the card class?",
    ["#card", "card", "*", ".card"],
    3,
  ],
  [
    "front",
    "Qual propriedade CSS controla o espaço interno de uma caixa?",
    "Which CSS property controls space inside a box border?",
    ["margin", "padding", "gap", "outline"],
    1,
  ],
  [
    "front",
    "Qual gancho React guarda estado local?",
    "Which React hook stores local state?",
    ["useMemo", "useEffect", "useState", "useId"],
    2,
  ],
  [
    "front",
    "Qual elemento HTML representa um botão nativo?",
    "Which HTML element represents a native button?",
    ["<button>", "<section>", "<span>", "<label>"],
    0,
  ],
  [
    "front",
    "Qual API armazena dados no navegador apenas durante a sessão da aba?",
    "Which browser API stores data for the tab session?",
    ["localStorage", "CacheStorage", "sessionStorage", "IndexedDB"],
    2,
  ],
  [
    "syntax",
    "Em Python usamos and. Qual operador faz o E lógico com curto-circuito em C#?",
    "Python uses and. Which C# operator performs short-circuit logical AND?",
    ["&", "&&", "||", "and"],
    1,
  ],
  [
    "syntax",
    "Qual par representa a negação lógica em Python e C#, nessa ordem?",
    "Which pair means logical negation in Python and C#, in that order?",
    ["! / not", "~ / !", "not / !", "not / ~"],
    2,
  ],
  [
    "syntax",
    "Como escrever o valor verdadeiro em Python e Java, nessa ordem?",
    "How do you write true in Python and Java, in that order?",
    ["true / True", "TRUE / TRUE", "true / true", "True / true"],
    3,
  ],
  [
    "syntax",
    "Qual operador JavaScript compara sem coerção de tipo?",
    "Which JavaScript equality operator avoids type coercion?",
    ["===", "==", "=", "=>"],
    0,
  ],
  [
    "syntax",
    "Como iniciar um comentário de linha em Python e C#, nessa ordem?",
    "How do you start a line comment in Python and C#, in that order?",
    ["// e #", "# e //", "-- e #", "// e --"],
    1,
    ["// and #", "# and //", "-- and #", "// and --"],
  ],
  [
    "syntax",
    "Qual operador Python eleva um número a uma potência?",
    "Which Python operator raises a number to a power?",
    ["^", "%", "**", "//"],
    2,
  ],
  // Stage 5
  [
    "db",
    "Qual cláusula reúne linhas por cliente para calcular totais?",
    "Which clause groups rows by customer for subtotals?",
    ["INNER JOIN", "UNION ALL", "ORDER BY", "GROUP BY"],
    3,
  ],
  [
    "db",
    "Qual teste SQL encontra valores ausentes?",
    "Which SQL predicate matches missing values?",
    ["= NULL", "LIKE NULL", "IS NULL", "<> NULL"],
    2,
  ],
  [
    "db",
    "Qual comando adiciona linhas a uma tabela?",
    "Which statement adds rows to a table?",
    ["ALTER", "UPDATE", "INSERT", "CREATE"],
    2,
  ],
  [
    "db",
    "No PostgreSQL, como limitar a consulta a dez linhas?",
    "How do you cap a PostgreSQL query at ten rows?",
    ["OFFSET 10", "SKIP 10", "COUNT(10)", "LIMIT 10"],
    3,
  ],
  [
    "db",
    "Qual operador SQL mantém apenas linhas comuns a duas consultas?",
    "Which SQL operator keeps only rows shared by both queries?",
    ["UNION", "EXCEPT", "UNION ALL", "INTERSECT"],
    3,
  ],
  [
    "db",
    "Qual comando do PostgreSQL mostra o plano de uma consulta?",
    "Which PostgreSQL command displays a query plan?",
    ["EXPLAIN", "DESCRIBE", "ANALYZE", "VACUUM"],
    0,
  ],
  [
    "arch",
    "Qual padrão dá uma interface simples a um subsistema complexo?",
    "Which pattern offers a simple interface to a complex subsystem?",
    ["Decorator", "Iterator", "Facade", "Observer"],
    2,
  ],
  [
    "arch",
    "Qual sigla descreve a separação entre comandos e consultas?",
    "Which pattern separates commands from queries?",
    ["MVC", "CQRS", "CRUD", "ACID"],
    1,
  ],
  [
    "arch",
    "Qual padrão compensa etapas de uma transação distribuída em caso de falha?",
    "Which pattern uses compensating actions when a distributed transaction fails?",
    ["Builder", "Visitor", "Adapter", "Saga"],
    3,
  ],
  [
    "arch",
    "Qual estrutura remove primeiro o último item inserido?",
    "Which structure pops the most recently added item first?",
    ["Grafo", "Árvore", "Fila FIFO", "Pilha"],
    3,
    ["Graph", "Tree", "FIFO queue", "Stack"],
  ],
  [
    "arch",
    "Qual padrão encapsula algoritmos intercambiáveis?",
    "Which design pattern encapsulates interchangeable algorithms?",
    ["Composite", "Strategy", "Mediator", "Singleton"],
    1,
  ],
  [
    "arch",
    "Qual campo identifica uma requisição ao longo de vários serviços em um rastreamento distribuído?",
    "Which identifier links all spans in a distributed trace?",
    ["Thread ID", "Span ID", "Process ID", "Trace ID"],
    3,
  ],
  [
    "front",
    "Qual propriedade CSS controla o tamanho da fonte?",
    "Which CSS property sets the font size?",
    ["font-weight", "font-style", "line-height", "font-size"],
    3,
  ],
  [
    "front",
    "Qual elemento HTML fornece uma legenda para uma tabela?",
    "Which HTML element gives a table its title?",
    ["<caption>", "<legend>", "<summary>", "<header>"],
    0,
  ],
  [
    "front",
    "Qual atributo HTML exige o preenchimento de um campo de texto?",
    "Which HTML attribute makes a text field mandatory?",
    ["disabled", "readonly", "required", "autofocus"],
    2,
  ],
  [
    "front",
    "No React, qual prop identifica itens irmãos de uma lista durante a reconciliação?",
    "Which React prop helps match sibling list items across renders?",
    ["ref", "key", "value", "name"],
    1,
  ],
  [
    "front",
    "Qual método do DOM cria um elemento sem inseri-lo na página?",
    "Which DOM method creates a detached element?",
    ["querySelector", "getElementById", "appendChild", "createElement"],
    3,
  ],
  [
    "front",
    "Qual unidade CSS vale 1% da largura da janela de visualização grande?",
    "Which CSS unit equals 1% of the large viewport width?",
    ["lvh", "lvw", "vmin", "rem"],
    1,
  ],
  [
    "back",
    "Qual status HTTP indica que o recurso não foi encontrado?",
    "Which HTTP status means the resource was not found?",
    ["404", "503", "409", "401"],
    0,
  ],
  [
    "back",
    "Qual método HTTP solicita a remoção de um recurso?",
    "Which HTTP method requests removal of a resource?",
    ["DELETE", "PATCH", "OPTIONS", "CONNECT"],
    0,
  ],
  [
    "back",
    "Qual cabeçalho envia credenciais Bearer a uma API?",
    "Which request header carries a bearer token to an API?",
    [
      "Accept-Language",
      "Authorization",
      "WWW-Authenticate",
      "Content-Encoding",
    ],
    1,
  ],
  [
    "back",
    "Qual status HTTP indica sucesso sem conteúdo na resposta?",
    "Which status signals success with no response content?",
    ["206", "204", "304", "302"],
    1,
  ],
  [
    "back",
    "Qual cabeçalho HTTP sugere quanto esperar antes de tentar de novo?",
    "Which HTTP header suggests how long to wait before retrying?",
    ["Cache-Control", "Content-Range", "Retry-After", "Last-Modified"],
    2,
  ],
  [
    "back",
    "Qual formato de token tem as partes header, payload e signature na forma compacta assinada?",
    "Which signed token uses a header, payload and signature in compact form?",
    ["JWT", "YAML", "UUID", "CSV"],
    0,
  ],
  [
    "syntax",
    "Em Python, qual função retorna o tamanho de uma lista?",
    "Which Python function returns the length of a list?",
    ["count", "len", "length", "size"],
    1,
  ],
  [
    "syntax",
    "Em C#, qual operador fornece um valor alternativo se o primeiro for nulo?",
    "Which C# operator supplies a fallback when its left operand is null?",
    ["&&", "!=", "?.", "??"],
    3,
  ],
  [
    "syntax",
    "Em JavaScript, qual palavra declara uma variável de bloco reatribuível?",
    "Which JavaScript keyword declares a reassignable block-scoped variable?",
    ["let", "var", "const", "static"],
    0,
  ],
  [
    "syntax",
    "Qual palavra inicia um laço condicional em Python e em C#?",
    "Which keyword starts a pre-test conditional loop in both Python and C#?",
    ["while", "repeat", "loop", "until"],
    0,
  ],
  [
    "syntax",
    "Em Python e C#, qual operador calcula o resto de 7 por 3?",
    "Which operator gives the remainder of 7 divided by 3 in both Python and C#?",
    ["/", "//", "**", "%"],
    3,
  ],
  [
    "syntax",
    "Qual expressão Python produz os inteiros de 0 a 4, sem incluir 5?",
    "Which Python expression yields the integers 0 through 4?",
    ["range(1,5)", "range(4)", "range(5)", "range(0,6)"],
    2,
  ],
];
export const language = (l: Locale) => (l === "pt-BR" ? "pt-BR" : "en");
export function questions(
  l: Locale,
): Array<Prompt & { correct: number; topic: Topic }> {
  const en = language(l) === "en";
  return bank.map(([topic, pt, eng, options, correct, translated], i) => ({
    topic,
    id: "solo-" + i,
    text: en ? eng : pt,
    options: en && translated ? translated : options,
    correct,
  }));
}
const historyKey = "stack-arena.solo.seen.v1";
let memory: number[] = [];
function historyIds(): number[] {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(historyKey) ?? "[]",
    );
    if (!Array.isArray(parsed)) return [];
    return [
      ...new Set(
        parsed.filter((n) => Number.isInteger(n) && n >= 0 && n < bank.length),
      ),
    ].slice(-bank.length);
  } catch (error) {
    return error instanceof SyntaxError ? [] : memory;
  }
}
export function markSeen(id: number) {
  if (!Number.isInteger(id) || id < 0 || id >= bank.length) return;
  memory = [...historyIds().filter((i) => i !== id), id];
  try {
    localStorage.setItem(historyKey, JSON.stringify(memory));
  } catch {
    /* Browsers may disable storage. */
  }
}
export function draw(topic: Topic = "mixed") {
  const seen = historyIds();
  const fresh = bank.flatMap(([t], i) =>
    (topic === "mixed" || topic === t) && !seen.includes(i) ? [i] : [],
  );
  const picked: number[] = [];
  while (picked.length < 5 && fresh.length)
    picked.push(fresh.splice(Math.floor(Math.random() * fresh.length), 1)[0]);
  // Only reuse the least recently seen cards after exhausting the unseen pool.
  return picked
    .concat(seen.filter((i) => topic === "mixed" || bank[i][0] === topic))
    .slice(0, 5);
}

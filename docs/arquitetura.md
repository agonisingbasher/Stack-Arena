# Como uma partida avança

O front estático carrega o módulo multiplayer quando o jogador abre a sala. No solo, o navegador sorteia as perguntas e calcula os pontos locais. As salas usam um conjunto privado independente. A única informação compartilhada entre os testes dos dois cálculos são os [exemplos de pontuação](../shared/scoring.json).

## Sequência multiplayer

```mermaid
sequenceDiagram
    participant A as Anfitrião
    participant B as Convidado
    participant S as Supabase Auth
    participant P as PostgreSQL via arena_play
    participant R as Realtime
    A->>S: Iniciar ou reutilizar sessão anônima
    A->>P: create
    P-->>A: Código e validade
    A-->>B: Código ou link com idioma
    B->>S: Iniciar ou reutilizar outra sessão
    B->>P: join com código
    P-->>R: Revisão da sala
    R-->>A: Atualização
    A->>P: read para atualizar o lobby
    alt Anfitrião sai antes de iniciar
        A->>P: leave ou ausência detectada nas leituras
        P-->>B: Sala expirada
    else Dois a seis presentes
        A->>P: start
        opt Anfitrião sai depois do início
            Note over B,P: Qualquer participante restante pode avançar
        end
        loop 5, 10, 15 ou 20 rodadas
            P-->>R: Revisão com nova rodada
            R-->>B: Atualização para participantes inscritos
            B->>P: read na abertura
            P-->>B: Pergunta, alternativas e prazo
            B->>P: answer com rodada e índice
            P-->>B: Recebimento sem pontos ou gabarito
            opt Todos responderam ou saíram explicitamente
                P-->>R: Revisão com fechamento antecipado
                R-->>B: Consultar horário no servidor
            end
            B->>P: close no horário indicado ou no prazo
            P->>P: Bloquear sala e rodada e pontuar uma vez
            P-->>R: Revisão de fechamento
            R-->>B: Atualização
            B->>P: read
            alt Rodadas 1 a 4
                P-->>B: Resposta e classificação
                B->>P: close após quatro segundos para avançar
            else Quinta rodada
                P-->>B: Resposta e pódio final
            end
        end
    end
    Note over A,P: Validade de 30 minutos renovada no início da partida
    B->>P: Acesso depois do vencimento
    P-->>B: Sala expirada
```

O convidado representa qualquer cliente ativo no laço. Cada navegador lê e responde por conta própria. O servidor transmite mudanças de revisão em `public.rooms`, sem respostas. A interface também consulta a RPC a cada dois segundos no lobby, a cada segundo durante o jogo e nos limites de tempo. Assim pode recuperar uma notificação perdida. Sem cliente ativo não há processo agendado para fechar a rodada.

## Integridade e tempo

- A sessão anônima usa o papel autenticado. RLS permite ler metadados de salas vigentes das quais o usuário participa. Os clientes não escrevem diretamente nas tabelas. A função verifica identidade, vínculo, ação, estado e prazo.
- `arena.players` registra assento, presença e total. `questions` e `answer_keys` ficam separados. `rounds` define abertura, prazo e fechamento. `answers` registra o recebimento no banco e aceita uma resposta por jogador e rodada.
- O bloqueio da linha da sala serializa operações concorrentes. O identificador da rodada e a marca de fechamento evitam crédito duplicado. A resposta correta e os totais ficam ausentes da resposta da RPC durante a pergunta.
- Para um acerto válido, o ganho é 500 mais um bônus de 500 a 0, caindo 100 por posição entre quem acertou. A ordem usa o instante de recebimento no servidor. Só em igualdade exata vence o menor assento. No solo, o índice do jogador desempata os tempos locais em milissegundos. O prazo continua em 5, 10, 20 ou 30 segundos. Acertos após o prazo, erros e ausência de resposta não pontuam. Empates no total ainda compartilham o lugar.
- Presença online considera os últimos 15 segundos. Sem sinal do anfitrião por 30 segundos no lobby, a próxima consulta recusa a sala. A saída explícita dele no lobby antecipa o vencimento. Depois do início, a partida independe dele. A expiração bloqueia acesso e não apaga automaticamente os registros.

## Sorteio por tema

O cliente envia tema e tempo apenas na criação. O servidor valida a combinação, grava ambos em rooms e recupera os valores ao bloquear a linha da sala. A função seleciona apenas perguntas com gabarito do tema escolhido, excluindo as já usadas na sala. Misto aceita todos os temas. Uma categoria com menos de 5, 10, 15 ou 20 perguntas prontas impede o início da partida. Salas anteriores continuam em Misto. O banco solo fica no aplicativo e nunca fornece perguntas à sala.

## Fechamento antecipado

A partida congela os participantes no início. Apenas a saída explícita registrada em left_at reduz a contagem. A perda da conexão não altera o conjunto. Respostas aceitas antes de uma saída mantêm os pontos.

A função bloqueia a sala e a rodada nessa ordem. A última resposta ou saída que completa o conjunto grava close_at uma única vez, limitado ao prazo original. O cliente recebe closeAt sem respostas alheias, pontos ou gabarito. A primeira chamada elegível de leitura ou fechamento após esse horário liquida a rodada no mesmo caminho usado pelo prazo normal. Chamadas concorrentes observam o resultado sem pontuar novamente. Uma revisão do Realtime acorda os clientes e a leitura periódica existente cobre eventos perdidos. Clientes antigos continuam usando o prazo e as leituras periódicas.

O horário é definido no banco. Não há processo agendado em segundo plano. Se todos os navegadores suspenderem as requisições, o fechamento aguarda a próxima chamada. A classificação permanece por quatro segundos desde o fechamento, antes da autorização de avanço.

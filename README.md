# Stack Arena

[Jogar](https://agonisingbasher.github.io/Stack-Arena/?lang=pt-BR) · [Portfólio](https://agonisingbasher.github.io/personal-website/?lang=pt-BR) · [Arquitetura](docs/arquitetura.md)

Quiz de tecnologia de Felipe Alexandre em React, TypeScript e Vite. Jogue 5, 10, 15 ou 20 rodadas de 5, 10, 20 ou 30 segundos por pergunta no navegador ou dispute uma sala de duas a seis pessoas. Acesse **Como funciona** na tela inicial para entender de onde vêm as perguntas e os pontos.

## Jogar

O perfil é opcional. Escolha um dos 12 ícones e um nome de 2 a 16 caracteres ou deixe o nome vazio para usar Dev-{assento}. A preferência fica neste navegador. Na sala, nomes repetidos recebem um número e só podem ser editados antes da partida. Os demais participantes veem o nome e o ícone escolhidos.

Há 100 questões por tema em cada banco independente (solo e multiplayer). Escolha Banco de dados, Arquitetura, Front-end, Back-end ou Sintaxe de linguagens. Misto sorteia entre as 500 questões. A sala mantém o tema e o tempo definidos na criação.

- **Solo** — escolha o tema e o tempo (padrão de 5 s) e selecione **Jogar agora**. Nova, Pixel e Byte são bots locais identificados no placar. Cada partida sorteia as perguntas escolhidas (5, 10, 15 ou 20) do tema sem repetir. É possível pausar o avanço entre rodadas e jogar novamente depois do pódio. Depois de baixar a página, o solo dispensa conta e conexão com o Supabase.
- **Multiplayer** — abra **Salas ao vivo**, escolha o tema e o tempo para todos antes de clicar em **Criar sala** e compartilhe o convite. Em outro navegador, abra o link e confirme **Entrar** ou digite o código de dez caracteres. O anfitrião inicia quando há pelo menos dois participantes online. O servidor recebe a primeira resposta válida de cada jogador e revela o resultado no encerramento. Quando todos os participantes que continuam na sala respondem, a revelação é agendada para 0,7 s depois, respeitando o prazo original. A classificação permanece por quatro segundos. Use **Sair** para deixar a partida. Fechar a aba mantém o jogador na contagem. A última rodada termina no pódio.
- **Pontos** — acerto vale 500 mais um bônus de 500, 400, 300, 200, 100 ou 0 pela ordem entre quem acertou. Erro ou tempo esgotado vale zero. No multiplayer conta o instante de recebimento no servidor, portanto a latência influencia o resultado.
- **Idiomas** — use o seletor ou o parâmetro `?lang=` com `pt-BR`, `en`, `es` ou `fr`. Os dois últimos exibem perguntas em inglês com aviso. O convite inclui o idioma e o código da sala.

## Rodar localmente

Use Node.js 24 e npm na raiz deste repositório.

```sh
npm ci
npm run dev
```

Abra [a aplicação local](http://localhost:5173/Stack-Arena/?lang=pt-BR) ajustando a porta indicada pelo Vite. Para conferir a versão otimizada, execute `npm run build` e depois `npm run preview`. O diretório `dist/` usa a base `/Stack-Arena/` prevista para GitHub Pages. O [workflow do Pages](.github/workflows/pages.yml) confere a configuração pública e a fonte GitHub Actions. Apenas a main pode publicar.

O solo funciona sem configuração. Por padrão, criar ou entrar numa sala usa o Supabase hospedado da demonstração e inicia uma sessão anônima. Para um ambiente próprio, configure **ambas** as variáveis descritas no [guia do banco](server/README.md). Use `VITE_SUPABASE_PUBLISHABLE_KEY=` vazio em `.env.local` para testar a indisponibilidade sem acessar a sala real. Reinicie o Vite após mudar o ambiente.

## Verificar

| Comando | O que verifica |
| --- | --- |
| `npm test` | Vitest, pontuação, sorteio, idiomas, painel, temporizadores, sala simulada e falhas |
| `npm run build` | Tipos e bundle de produção |
| `npm run test:solo` | Build e Chromium em cinco tamanhos, teclado, painel, entrada da sala, falha de rede e partidas offline |
| `npm run test:sql` | PostgreSQL local descartável, RLS, concorrência, pontuação e ciclo da sala. Veja os [pré-requisitos](server/README.md) |
| `npm run test:hosted` | Duas partidas com navegadores independentes, Realtime e saída do anfitrião. Cria sessões e salas reais e consome cota |

Para os testes de navegador, execute `npx playwright install chromium` ou indique o executável em `ARENA_CHROME`. Defina `SHOTS` com um diretório local para capturas do teste solo. A [CI](.github/workflows/ci.yml) testa cada push e pull request sem credenciais, sem partida hospedada e sem publicação.

## Onde procurar

- [App](src/App.tsx), [interface](src/ui.tsx), [textos](src/i18n.ts), [painel](src/guide.ts) e [estilos](src/style.css) controlam telas e idiomas.
- [Solo](src/solo/) contém banco público e cálculo local. [Live](src/Live.tsx) carrega sob demanda e usa os [convites](src/room.ts).
- [Contratos](shared/contracts.ts) e [casos de pontuação](shared/position-cases.json) conectam os testes de TypeScript e SQL. Cada caso contém a duração em segundos, as respostas por assento (milissegundos e acerto, ou null para ausência) e os ganhos esperados.
- [Servidor](server/), [testes](tests/) e [provas de navegador](e2e/) cobrem os dois modos.

## Decisões e limites

O [diagrama de sequência](docs/arquitetura.md) mostra como o PostgreSQL mantém o placar quando o anfitrião sai. A presença é aproximada. Não há transferência de anfitrião, recuperação garantida após fechar a aba, chat, perfis ou ranking global. O código é um convite, compartilhe apenas com quem deve entrar. O plano gratuito tem [limites de conexões e mensagens](https://supabase.com/docs/guides/realtime/limits). Se o serviço estiver indisponível, use **Jogar solo** para iniciar uma nova partida local.

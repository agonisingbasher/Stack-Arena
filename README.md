# Stack Arena

Quiz de arquitetura de sistemas do Felipe Alexandre. A Q5 oferece partidas de cinco rodadas para duas a seis pessoas e um modo solo independente contra três bots. Consulte [a instalação](server/README.md).

## Desenvolvimento

Com Node.js 24 e npm, execute `npm ci`, depois `npm run dev`. Abra o caminho `/Stack-Arena/?lang=pt-BR` no endereço local do Vite. Também são aceitos `en`, `es` e `fr`. As interfaces espanhola e francesa avisam que as perguntas estão em inglês.

- `npm test` executa os testes de pontuação, perguntas e interface.
- `npm run build` valida os tipos e gera `dist/` para o caminho do GitHub Pages.
- `npm run test:solo` compila e joga cinco partidas em Chromium com a rede desligada após carregar a entrada da sala. Use `npx playwright install chromium` ou indique o executável em `ARENA_CHROME`. Defina `SHOTS` para salvar capturas em uma pasta local.
- `npm run preview` serve a compilação local.

O solo funciona sem conta e sem chave. O projeto não ativa publicação automática.

## Regras

Cada partida sorteia cinco questões diferentes. A janela de resposta é de 5.000 ms por rodada. Acertos rendem 500 pontos mais a parte inteira de 500 vezes a fração restante do tempo. Respostas no limite ou depois dele valem zero. Só a primeira tentativa conta. A resposta é revelada por 1,4 segundo. Bots simulam acertos e tempos, sem representar usuários reais.

## Fronteira do multiplayer

- `src/solo/bank.ts` contém quinze perguntas locais provisórias em português e inglês para revisão editorial. O gabarito solo é público por definição.
- `shared/contracts.ts` define as mensagens de sala. O cliente só envia rodada e alternativa. O gabarito não faz parte da pergunta pública.
- `shared/scoring.json` é a tabela comum para TypeScript e SQL. Colunas em ordem: acerto (null se ausente), milissegundos decorridos, tentativa já registrada, pontos esperados (null significa rejeitar sem alterar o total).
- `server/` contém as funções e os testes da Q4. Questões multiplayer inéditas e respostas ficam em armazenamento privado, fora do repositório e do cliente. O servidor determina tempo e pontos e revela a resposta só depois do fechamento idempotente.

## Solo

Cada partida sorteia cinco perguntas distintas. Nova, Pixel e Byte são bots locais identificados no ranking. Após responder, você pode pausar o avanço automático para ler o resultado. O modo solo dispensa conta e Supabase após o carregamento da página. O navegador precisa de rede para baixar o site pela primeira vez.

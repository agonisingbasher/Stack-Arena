# Stack Arena

Quiz de arquitetura de sistemas do Felipe Alexandre. A Q2 inclui somente partidas locais contra três bots identificados. Salas ao vivo ficam para a Q3.

## Desenvolvimento

Com Node.js 24 e npm, execute `npm ci`, depois `npm run dev`. Abra o caminho `/Stack-Arena/?lang=pt-BR` no endereço local do Vite. Também são aceitos `en`, `es` e `fr`. As interfaces espanhola e francesa avisam que as perguntas estão em inglês.

- `npm test` executa os testes de pontuação, perguntas e interface.
- `npm run build` valida os tipos e gera `dist/` para o caminho do GitHub Pages.
- `npm run preview` serve a compilação local.

Nenhum serviço externo ou chave é necessário para jogar. O projeto não ativa publicação automática.

## Regras

Cada partida sorteia cinco questões diferentes. A janela de resposta é de 5.000 ms por rodada. Acertos rendem 500 pontos mais a parte inteira de 500 vezes a fração restante do tempo. Respostas no limite ou depois dele valem zero. Só a primeira tentativa conta. A resposta é revelada por 1,4 segundo. Bots simulam acertos e tempos, sem representar usuários reais.

## Fronteira do multiplayer

- `src/solo/bank.ts` contém dez perguntas locais provisórias em português e inglês para revisão editorial. O gabarito solo é público por definição.
- `shared/contracts.ts` define as mensagens de sala. O cliente só envia rodada e alternativa. O gabarito não faz parte da pergunta pública.
- `shared/scoring.json` é a tabela comum para TypeScript e, na Q3, SQL. Colunas em ordem: acerto (null se ausente), milissegundos decorridos, tentativa já registrada, pontos esperados (null significa rejeitar sem alterar o total).
- `server/` reserva a fronteira da Q3. Questões multiplayer inéditas e respostas ficarão em armazenamento privado, fora do repositório e do cliente. O servidor determina tempo e pontos e revela a resposta só depois do fechamento idempotente.

## Próximo passo

Validar uma rodada entre dois participantes com RLS, concorrência e saída do anfitrião. A troca do SETLIST na vitrine depende da validação das salas reais e de aprovação final.

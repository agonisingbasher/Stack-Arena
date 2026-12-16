# Q3 — prova de uma rodada

Use o projeto Supabase Stack Arena em São Paulo. A migração pressupõe um projeto sem tabelas homônimas e com a publicação supabase_realtime. Ela falha por inteiro se houver conflito. Não exponha o esquema arena pela API.

1. No painel, abra Authentication → Sign In / Providers e habilite Anonymous Sign-Ins. Salve. Para uma abertura pública posterior, configure proteção contra abuso e limpeza de dados.
2. O projeto hospedado já recebeu server/q3.sql. No SQL Editor, execute apenas o arquivo privado Stack-Arena-Q3-seed.sql. Ele inclui uma pergunta se ainda não há gabaritos. Confira perguntas_prontas = 1. Não publique esse arquivo. Para uma instalação nova, instale primeiro o esquema público de server/q3.sql uma única vez.
3. A URL e a chave publicável já estão configuradas em src/Live.tsx. A variável VITE_SUPABASE_PUBLISHABLE_KEY é opcional para rotação. Nunca coloque uma chave administrativa no Vite.
4. Na branch Q3, use Node 24, `npm ci` e `npm run dev`. Abra /Stack-Arena/?lang=pt-BR em dois navegadores ou perfis independentes. O cliente cria uma sessão anônima ao criar ou entrar em uma sala. Uma aba duplicada pode copiar a sessão.
5. Crie a sala em A, digite o código em B e inicie em A. Há 2 segundos de preparação e 5 segundos de resposta. Confirme pergunta e prazo iguais. Responda em ambos. Confira que antes do fechamento não há pontos nem gabarito nas respostas da RPC. Compare os resultados nos dois navegadores.
6. Após 10 segundos desde a criação, repita com outra sala. Feche A após iniciar. B deve conseguir responder e obter o resultado. A saída no lobby não transfere o anfitrião. Salas expiram logicamente após 30 minutos, sem remoção física nesta etapa.

## Arquitetura e testes

O cliente escuta apenas mudanças nos metadados de public.rooms. A política de leitura exige participação. O evento dispara uma leitura da RPC. Leituras periódicas cobrem notificações perdidas. Para comprovar Realtime, confira também a inscrição e o evento UPDATE no WebSocket. O jogador não informa identidade, horário, acerto ou pontuação. A primeira tentativa válida vence. O fechamento trava a sala e grava o resultado uma única vez. Qualquer participante pode solicitá-lo após o prazo. Se todos saírem, não há processo em segundo plano.

`npm test` usa uma simulação do transporte. `npm run test:sql` exige PostgreSQL local descartável com wal_level=logical, usuário postgres, porta TEST_PORT (padrão 54542), conexão local sem senha e privilégios para criar banco e papéis. Nunca use em produção. O teste cria e remove um banco isolado, cria os papéis anon e authenticated no cluster se ausentes e simula auth.uid() por conexão. A tabela de referência é shared/scoring.json. Não é uma validação do serviço hospedado.

O banco multiplayer não importa src/solo. A questão da prova é descartável. Partidas com múltiplas rodadas, limpeza automática e recuperação de sessão não fazem parte desta prova.

## Prova automatizada hospedada

Com Node 24 e a branch codex/q3-stack-arena, execute:

```sh
npm ci
npx playwright install chromium
npm run test:hosted
```

Este teste é voluntário e usa o projeto real. Cada execução cria duas sessões anônimas e até duas salas. Para acompanhar as janelas, defina HEADED=1. A porta local 4173 deve estar livre e a rede deve aceitar WebSockets. Não há login de administrador.

O indicador Realtime mostra um círculo cheio quando inscrito e conta somente eventos recebidos, sem incluir consultas periódicas. O teste exige inscrição dos dois participantes e evento de início no convidado. Verifica também que os resultados são iguais, que não há pontos ou gabarito antes do encerramento e que o convidado termina a segunda partida após o fechamento do navegador anfitrião. O teste pressupõe uma única pergunta de prova. Não registra o gabarito nem os tokens.

Se a entrada funcionar mas o círculo continuar vazio, inspecione a conexão WebSocket e confirme que public.rooms pertence à publicação supabase_realtime. O estado obtido por consultas HTTP periódicas, sozinho, não comprova o recebimento de eventos.

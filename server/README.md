# Q3 — prova de uma rodada

Use o projeto Supabase Stack Arena em São Paulo. A migração pressupõe um projeto sem tabelas homônimas e com a publicação supabase_realtime. Ela falha por inteiro se houver conflito. Não exponha o esquema arena pela API.

1. No painel, abra Authentication → Sign In / Providers e habilite Anonymous Sign-Ins. Salve. Para uma abertura pública posterior, configure proteção contra abuso e limpeza de dados.
2. Em SQL Editor → New query, execute uma vez o arquivo privado Stack-Arena-Q3.sql fornecido ao proprietário. Ele já inclui server/q3.sql e uma questão de prova com gabarito. Não execute ambos. O script público sozinho instala a estrutura vazia. Não publique o arquivo privado.
3. Em Project Settings → API Keys, copie somente a chave publicável para um arquivo .env.local na raiz do projeto, no formato `VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`. A URL pública já está em src/Live.tsx. Nunca use chaves de administração no Vite.
4. Na branch Q3, use Node 24, `npm ci` e `npm run dev`. Abra /Stack-Arena/?lang=pt-BR em dois navegadores ou perfis independentes. O cliente cria uma sessão anônima ao criar ou entrar em uma sala. Uma aba duplicada pode copiar a sessão.
5. Crie a sala em A, digite o código em B e inicie em A. Há 2 segundos de preparação e 5 segundos de resposta. Confirme pergunta e prazo iguais. Responda em ambos. Confira que antes do fechamento não há pontos nem gabarito nas respostas da RPC. Compare os resultados nos dois navegadores.
6. Após 10 segundos desde a criação, repita com outra sala. Feche A após iniciar. B deve conseguir responder e obter o resultado. A saída no lobby não transfere o anfitrião. Salas expiram logicamente após 30 minutos, sem remoção física nesta etapa.

## Arquitetura e testes

O cliente escuta apenas mudanças nos metadados de public.rooms. A política de leitura exige participação. O evento dispara uma leitura da RPC. Leituras periódicas cobrem notificações perdidas. Para comprovar Realtime, confira também a inscrição e o evento UPDATE no WebSocket. O jogador não informa identidade, horário, acerto ou pontuação. A primeira tentativa válida vence. O fechamento trava a sala e grava o resultado uma única vez. Qualquer participante pode solicitá-lo após o prazo. Se todos saírem, não há processo em segundo plano.

`npm test` usa uma simulação do transporte. `npm run test:sql` exige PostgreSQL local descartável com wal_level=logical, usuário postgres, porta TEST_PORT (padrão 54542), conexão local sem senha e privilégios para criar banco e papéis. Nunca use em produção. O teste cria e remove um banco isolado, cria os papéis anon e authenticated no cluster se ausentes e simula auth.uid() por conexão. A tabela de referência é shared/scoring.json. Não é uma validação do serviço hospedado.

O banco multiplayer não importa src/solo. A questão da prova é descartável. Partidas com múltiplas rodadas, limpeza automática e recuperação de sessão não fazem parte desta prova.

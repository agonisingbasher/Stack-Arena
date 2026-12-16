# Q4 — cinco rodadas

## Instalação no projeto da Q3

O projeto hospedado já possui o esquema da Q3 e uma pergunta. No SQL Editor do projeto, execute **uma única vez** o arquivo privado Stack-Arena-Q4.sql entregue ao proprietário. Ele contém a migração de server/q4.sql e nove perguntas privadas de demonstração. Não execute o script público separadamente. Confira perguntas_prontas = 10 se o projeto começou com a pergunta da Q3. Faça a migração sem partidas em andamento, pois a RPC é compartilhada pelas duas versões.

O script preserva registros da Q3 como rodadas terminais. Em caso de erro na transação, não repita a instalação da Q3. Confira primeiro se a migração já foi executada. Mantenha o esquema arena fora da Data API. Não publique o arquivo privado, chaves administrativas ou senhas.

A autenticação anônima e a publicação de public.rooms no supabase_realtime devem permanecer ativas. A chave publicável está no cliente. VITE_SUPABASE_PUBLISHABLE_KEY permite rotação.

## Prova no projeto hospedado

Com Node 24 na branch codex/q4-stack-arena, execute:

```sh
npm ci
npx playwright install chromium
npm run test:hosted
```

O teste cria duas sessões anônimas e duas salas no projeto real. Precisa da porta 4173 e de WebSockets. O primeiro navegador usa largura 1280 e o convidado usa 375. Verifica a inscrição e os eventos Realtime, convite, cinco perguntas distintas, placares iguais, pódio, ausência de revelação antecipada e outra partida em que o anfitrião fecha o navegador na primeira pergunta. Não registre tokens ou respostas.

Para o teste manual, execute npm run dev. Abra a URL do Vite em dois perfis distintos. Em A, crie a sala e copie o convite. Em B, abra o link e confirme a entrada. Outra opção é digitar o código. Para dispositivos diferentes, use um endereço acessível pelos dois. O link não concede acesso automático. Se o navegador não permitir copiar, selecione o convite no campo. O contador Realtime registra somente eventos recebidos. A leitura periódica também sincroniza quando um evento se perde.

## Regras

- Até seis lugares, no mínimo dois presentes para iniciar. A presença usa o horário da última consulta de cada sessão no servidor. Uma ausência de 15 segundos muda o estado e após 30 segundos a vaga é liberada no lobby. A saída explícita do anfitrião no lobby expira a sala. Uma saída durante o jogo não transfere a função de anfitrião nem interrompe as demais sessões.
- Uma sala expira logicamente após 30 minutos. O início da partida reinicia esse prazo. Os registros permanecem no banco. Não há exclusão física automática.
- Cada pergunta recebe uma janela de cinco segundos no servidor. Há três segundos de classificação após o fechamento e uma preparação curta antes da pergunta seguinte. Qualquer participante pode solicitar o fechamento ou avanço. Se todos saírem, não há processo em segundo plano.
- A RPC serializa por sala, usa uma tentativa por jogador e rodada, não repete perguntas e desempata pela ordem de entrada. Antes do encerramento, os pontos e a resposta correta não são enviados. O cliente não calcula o placar multiplayer.
- Perguntas e gabaritos ficam fora do Git. As alternativas são neutras nos dois idiomas. As perguntas em espanhol e francês usam inglês com aviso visível.

## Testes locais

npm test roda os testes da interface e do solo. npm run test:sql usa um PostgreSQL local descartável com wal_level=logical, usuário postgres, porta TEST_PORT (54542 por padrão) e conexão local sem senha. Nunca use em produção. O teste cria e remove um banco isolado, cria os papéis anon e authenticated no cluster se ausentes e simula auth.uid() por conexão. Aplica primeiro a Q3 e depois a Q4, com dados sintéticos.

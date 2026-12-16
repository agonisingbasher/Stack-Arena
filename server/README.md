# Instalação do multiplayer

O projeto de demonstração já recebeu as migrações Q3 e Q4. Para habilitar tempos configuráveis, aplique [timing.sql](timing.sql) depois da Q4, antes de atualizar a interface. Salas existentes mantêm 5 segundos. Não reaplique migrações nem carregue perguntas de teste nele.

## Novo projeto Supabase

1. Ative login anônimo nas configurações de autenticação. Mantenha o esquema `arena` fora dos esquemas expostos pela Data API. Verifique se a publicação `supabase_realtime` existe.
2. No SQL Editor do projeto vazio, execute [q3.sql](q3.sql) uma vez. Ele cria as tabelas, RLS, funções e inscrição de `public.rooms`. Depois execute [q4.sql](q4.sql) uma vez para instalar a RPC de cinco rodadas. Não execute os dois scripts em paralelo.
3. O proprietário guarda os arquivos originais de perguntas e respostas em sua biblioteca privada, fora do Git. Solicite por canal privado uma carga **somente de dados** compatível com Q4 ou prepare perguntas próprias com autorização. A instalação histórica usou uma carga inicial Q3 e um pacote privado Q4 que já incluía a migração. Não combine esse pacote com a execução separada de q4.sql.
4. Aplique a carga pelo SQL Editor. Confira apenas a quantidade de pares válidos de pergunta e resposta, no mínimo cinco, com enunciados em português e inglês, quatro alternativas e índice de 0 a 3. A demonstração instalada tinha dez pares. Não inclua gabaritos em logs, issues, capturas, front ou CI.
5. Confirme RLS nas seis tabelas e a presença de `public.rooms` em Realtime. Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` em `.env.local` na raiz. Use a URL do projeto e a chave publicável do mesmo projeto. Variáveis Vite são públicas na compilação. Nunca inclua credenciais administrativas ou senha de banco.
6. Reinicie o Vite e teste criar e entrar em duas sessões independentes. Confira que a revisão muda ao entrar e que os pontos só aparecem no fechamento. Para a prova completa use `npm run test:hosted` com Chromium instalado. Este teste consome a cota do projeto configurado.

## Teste SQL local

Requer Docker e Node.js 24. Na raiz, depois de `npm ci`, execute em ambiente local isolado.

```sh
docker run -d --name arena-db -p 127.0.0.1:54542:5432 -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17 -c wal_level=logical
docker exec arena-db pg_isready -h 127.0.0.1 -U postgres
```

Aguarde o retorno de que o servidor aceita conexões. Execute `npm run test:sql` e remova a instância com `docker rm -f arena-db`. A autenticação sem senha serve apenas para esse ambiente descartável. Use `TEST_PORT` se mudar a porta local.

O teste cria e remove um banco temporário, cria os papéis anon e authenticated no cluster se ausentes e simula auth.uid() por conexão. Usa dados sintéticos e os casos compartilhados. O teste hospedado cobre o transporte Realtime real.

## Prova hospedada

O teste cria duas sessões anônimas e duas salas no projeto real. Precisa da porta 4173 e de WebSockets. O primeiro navegador usa largura 1280 e o convidado usa 375. Verifica a inscrição e os eventos Realtime, convite, cinco perguntas distintas, placares iguais, pódio, ausência de revelação antecipada e outra partida em que o anfitrião fecha o navegador na primeira pergunta. Não registre tokens ou respostas.

Para o teste manual, execute npm run dev. Abra a URL do Vite em dois perfis distintos. Em A, crie a sala e copie o convite. Em B, abra o link e confirme a entrada. Outra opção é digitar o código. Para dispositivos diferentes, use um endereço acessível pelos dois. O link não concede acesso automático. Se o navegador não permitir copiar, selecione o convite no campo. O contador Realtime registra somente eventos recebidos. A leitura periódica também sincroniza quando um evento se perde.

Para os temas, use a migração privada completa do responsável após timing.sql. Ela inclui a estrutura de topics.sql e a carga privada. Não execute os dois arquivos de temas no mesmo banco. O CI usa topics.sql apenas com dados fictícios.

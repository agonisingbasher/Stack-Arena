# Instalação do multiplayer

O projeto de demonstração já recebeu as migrações Q3 e Q4. Para habilitar tempos configuráveis, aplique [timing.sql](timing.sql) depois da Q4, antes de atualizar a interface. Salas existentes mantêm 5 segundos. Não reaplique migrações nem carregue perguntas de teste nele.

## Novo projeto Supabase

1. Ative login anônimo nas configurações de autenticação. Mantenha o esquema `arena` fora dos esquemas expostos pela Data API. Verifique se a publicação `supabase_realtime` existe.
2. No SQL Editor do projeto vazio, execute [q3.sql](q3.sql) uma vez. Ele cria as tabelas, RLS, funções e inscrição de `public.rooms`. Depois execute [q4.sql](q4.sql) uma vez para instalar a RPC de 5, 10, 15 ou 20 rodadas. Não execute os dois scripts em paralelo.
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

O teste cria duas sessões anônimas e três salas no projeto real. Precisa da porta 4173 e de WebSockets. O primeiro navegador usa largura 1280 e o convidado usa 375. Verifica a inscrição e os eventos Realtime, convite, 5, 10, 15 ou 20 perguntas distintas, placares iguais, pódio, ausência de revelação antecipada e outra partida em que o anfitrião fecha o navegador na primeira pergunta. Não registre tokens ou respostas.

Para o teste manual, execute npm run dev. Abra a URL do Vite em dois perfis distintos. Em A, crie a sala e copie o convite. Em B, abra o link e confirme a entrada. Outra opção é digitar o código. Para dispositivos diferentes, use um endereço acessível pelos dois. O link não concede acesso automático. Se o navegador não permitir copiar, selecione o convite no campo. O contador Realtime registra somente eventos recebidos. A leitura periódica também sincroniza quando um evento se perde.

Para os temas, use a migração privada completa do responsável após timing.sql. Ela inclui a estrutura de topics.sql e a carga privada. Não execute os dois arquivos de temas no mesmo banco. O CI usa topics.sql apenas com dados fictícios.

## Resultados por rodada

Para o banco que já tem tempos e temas, execute apenas [results.sql](results.sql) uma vez no SQL Editor antes de atualizar o cliente. O script transacional substitui a função mantendo a assinatura e as permissões. Nenhuma tabela, pergunta ou pontuação existente é regravada. Os campos opcionais gain, outcome e arrival só aparecem em rodadas encerradas. A chamada join com o mesmo usuário na mesma sala é recusada. Para voltar à implementação anterior, use apenas o bloco de substituição da função e suas permissões em topics.sql, sem o DDL das colunas.

1. Em um banco descartável, npm run test:sql valida nove combinações de acertos e responsável pelo fechamento.
2. No ambiente hospedado, npm run test:hosted testa os deltas dos dois jogadores. Ambos marcam a mesma opção na primeira partida. Se nenhuma rodada tiver dois acertos, essa parte é inconclusiva.
3. Para confirmar manualmente, use três perfis independentes, tema conhecido e 20 s. Marque a mesma resposta correta em instantes diferentes. Confira a chegada, o ganho individual e o acumulado em cada tela após o prazo. Duplique uma aba no lobby e tente entrar com a mesma sessão. A segunda entrada deve ser recusada e a original deve continuar ativa. Uma aba que recebeu outra identidade é um novo participante.

## Etapa 2

Sobre o banco com resultados instalados, execute somente [position.sql](position.sql) uma vez. A transação preserva a regra anterior em salas existentes e ativa a nova em salas criadas após o commit. Verifique em uma sala nova que positionScoring é true. Duas pessoas acertando em momentos diferentes devem receber 1000 e 900, mesmo se outra pessoa tiver errado antes. O cliente antigo continua recebendo gain e arrival. Publique o cliente atualizado após verificar o banco, para mostrar a nova regra e a conta no cartão.

## Etapa 3

Em um banco com a Etapa 2 instalada, aplique somente [early.sql](early.sql) uma vez. Depois rode npm run test:hosted na branch, com Chromium instalado. O teste usa três partidas de 5, 10, 15 ou 20 rodadas. A primeira exige fechamento antecipado. Na segunda o anfitrião sai explicitamente após a resposta do convidado. Na terceira o navegador do anfitrião é fechado sem enviar a saída e o prazo original deve ser respeitado.

O script de testes locais usa um banco descartável. Não execute o conjunto de migrações anteriores ou a carga de testes no projeto hospedado.

## Etapa 4 · Perfil

Com a Etapa 3 instalada, execute apenas [identity.sql](identity.sql) uma vez no SQL Editor antes de publicar a interface. A transação mantém a assinatura de arena_play para clientes anteriores. A nova função arena_identity usa o identificador da sessão autenticada e o bloqueio da sala para resolver duplicatas e impedir edições durante o jogo. O navegador guarda apenas o nome preferido e o identificador do ícone em stack-arena.profile.v1. O sufixo é local à sala.

Use npm run test:sql somente no banco local descartável. Após a migração, npm run test:hosted usa o projeto configurado e verifica dois nomes iguais, a troca de ícone no lobby e as partidas em dois navegadores.

## Etapa 5 · Perguntas

Na instalação existente da Etapa 4, o coordenador aplica apenas o seed privado da Etapa 5. Não versionar o arquivo. A transação valida o conjunto e devolve cinco contagens de 100. Para uma auditoria posterior, bank-lint.sql é somente leitura e deve terminar sem exceções.

O CI valida o solo nos dois idiomas e exercita o lint SQL com dados sintéticos. O seed privado executa o mesmo lint no banco real e confere os enunciados contra o solo antes de confirmar a transação. Ao alterar o solo, atualize a referência privada antes de verificar os bancos.

O solo registra apenas os índices já exibidos em stack-arena.solo.seen.v1. Acrescente novos cartões ao final para preservar esses índices. A seleção prioriza inéditos e reutiliza os mais antigos quando necessário. No multiplayer, arena_play exclui as perguntas já usadas pelo código de sala. Hoje uma sala encerra no pódio. Uma nova sala tem um histórico independente.

## Revisão de integridade após a Etapa 6

No projeto com perfis já instalados, executar **somente** [hardening.sql](hardening.sql) no SQL Editor uma vez. É uma transação independente e idempotente para esta versão. Não executar a sequência de instalação, testes de banco ou seeds no projeto hospedado. O cliente continua compatível com a versão anterior enquanto a migração aguarda instalação.

O solo calcula o resultado no dispositivo, tem gabarito local e não envia resultados para as salas. No multiplayer a identidade vem da sessão. O servidor valida participação, rodada, prazo e unicidade, registra a chegada e calcula a pontuação. O navegador rejeita campos inesperados antes da revelação como defesa adicional. A confidencialidade depende do servidor. A resposta revelada ao fim de uma rodada pode ser memorizada.

A migração limita por usuário as operações aceitas em janelas de um minuto. As chamadas internas de perfil também consomem a cota geral. Os contadores são privados e há limpeza incremental na criação de salas. Tentativas que resultam em rollback não persistem nos contadores. Limites por IP, controles de cadastro anônimo e proteção de tráfego devem ser verificados no serviço de autenticação e na borda. Não ativar CAPTCHA sem integrar e testar também a emissão do token no cliente.

A CI executa o contrato de acesso em PostgreSQL isolado com identidades e perguntas fictícias. O build inspeciona os arquivos versionados e artefatos públicos por padrões de credenciais. Essa verificação requer um checkout Git e não substitui revisão do projeto hospedado.

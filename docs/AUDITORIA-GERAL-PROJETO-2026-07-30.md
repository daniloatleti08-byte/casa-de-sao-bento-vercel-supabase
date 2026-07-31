# Auditoria geral do app Casa de São Bento

**Data:** 30 de julho de 2026  
**Status recomendado:** **NO-GO para lançamento público ou cobrança em produção**  
**Fase atual:** **Alpha funcional — Fase 0 ainda aberta, com partes visuais da Fase 1 antecipadas**  
**Prontidão global estimada:** **aproximadamente 40%**

Documento de referência: [Spec de Produto — Casa de São Bento](./SPEC-PRODUTO-CASA-DE-SAO-BENTO.md).

---

## 1. Resumo executivo

O projeto já deixou de ser apenas uma ideia ou um mockup. Há uma aplicação React navegável, autenticação Supabase, onboarding, painel, player de oração, Caminhos de sete dias, biblioteca, intenções, configurações, APIs administrativas, banco de dados, Storage e integração de eventos de assinatura.

A identidade visual própria também está bem encaminhada: azul profundo, marfim, dourado, tipografia contemplativa e navegação mobile com cinco destinos. O app lembra a serenidade e a organização desejadas na referência Capela sem copiar sua marca.

Apesar disso, o produto ainda não pode ser considerado MVP pronto, beta pública ou sistema comercial seguro. Os principais motivos são:

1. usuários autenticados podem contornar a API e acessar arquivos Premium diretamente;
2. o processamento de eventos de pagamento pode perder uma assinatura definitivamente;
3. excluir a conta não cancela uma possível cobrança recorrente na Cakto;
4. o upload e a publicação administrativa possuem fluxos quebrados;
5. o ciclo de um Caminho não continua corretamente depois do primeiro Caminho concluído;
6. Progresso, Favoritos e partes do app ainda usam o modelo antigo;
7. Regra de Vida, personalização real e notas privadas ainda não existem como produto;
8. há apenas um Caminho piloto, conteúdo demonstrativo publicado e textos jurídicos não revisados;
9. não existem testes automatizados, CI, monitoramento, rollback ou validação integral do frontend;
10. acessibilidade, PWA e SEO têm falhas básicas.

O build de produção passa, mas isso comprova apenas que os arquivos podem ser compilados. Não comprova segurança, integridade dos pagamentos ou conclusão correta das jornadas.

---

## 2. Objetivos conversados e situação atual

Os objetivos anteriores continuam coerentes. O problema não está na direção do produto, e sim na distância entre a experiência apresentada e os fluxos realmente concluídos.

| Objetivo acordado | Situação atual | Prontidão estimada | Avaliação |
|---|---|---:|---|
| Inspirar-se na serenidade do Capela com identidade própria | Visual e tom próprios já são reconhecíveis | 78% | Bem encaminhado |
| Colocar a oração de hoje no centro | Painel e player existem e usam o novo Caminho | 58% | Parcial |
| Criar uma Regra de Vida pessoal | Existe apenas um card fixo montado com campos do perfil | 10% | Não implementado como produto |
| Oferecer Caminhos de sete dias | Modelo, Caminho atual e conclusão diária existem | 36% | Fluxo incompleto |
| Personalizar a experiência pelo onboarding | Questionário existe, mas a escolha do Caminho ignora respostas, tags e histórico | 35% | Personalização ainda aparente |
| Ter Biblioteca de orações e mídias | Lista, busca simples e leitura existem | 42% | Faltam detalhe, filtros, progresso, mídia completa e governança |
| Integrar intenções à oração | CRUD existe, mas o player apenas exibe um texto de intenção | 58% | Módulos desconectados |
| Permitir favoritos | Tela lista e remove registros antigos; nenhum fluxo cria favorito | 18% | Incompleto |
| Exibir progresso acolhedor | Tela existe, mas lê a tabela legada | 24% | Resultado incorreto/incompleto |
| Oferecer notas privadas | Não há tabela, API, rota ou editor | 0% | Ausente |
| Ter assinatura, trial e paywall confiáveis | Estrutura existe, mas possui falhas críticas de acesso e eventos | 30% | Bloqueador comercial |
| Administrar Caminhos e conteúdo | CRUD básico existe, mas upload, publicação e arquivamento têm bugs | 30% | Não confiável para operação editorial |
| Ser acessível e instalável como PWA | Base existe, porém faltam requisitos fundamentais | 30% | Insuficiente |

### Decisão sobre os objetivos

Não é necessário mudar a visão principal. Ela deve ser reafirmada nesta ordem:

1. **oração de hoje** como ação principal;
2. **Caminho de sete dias** como formato editorial central;
3. **Regra de Vida** como estrutura pessoal que organiza a prática;
4. Biblioteca, intenções e progresso como apoio;
5. conteúdo avançado apenas depois de o núcleo estar seguro e coerente.

---

## 3. Em que fase o projeto está

| Fase da spec | Estimativa | Diagnóstico |
|---|---:|---|
| Fase 0 — coerência técnica | 55% | Painel e player começaram a usar `prayer_tracks`, mas segurança, pagamentos, conteúdo real e migração do legado continuam abertos |
| Fase 1 — núcleo inspirado na referência | 38% | Nova navegação e novas telas existem, porém vários fluxos são estáticos, desconectados ou incompletos |
| Fase 2 — profundidade | 5% | Há preparações visuais, mas notas, áudio integrado, lembretes, retomada e downloads não estão concluídos |
| Fase 3 — expansão editorial | 0% | Bíblia, liturgia e coleções licenciadas ainda não devem entrar no escopo |

### Classificação oficial recomendada

> **Alpha funcional / protótipo integrado. A Fase 0 ainda não foi encerrada. A Fase 1 existe parcialmente na interface, mas não está pronta como experiência completa.**

Não é correto classificar o projeto como beta pública ou MVP comercial neste momento.

---

## 4. Arquitetura encontrada

### Camadas atuais

- **Frontend:** React + Vite.
- **Autenticação, banco e Storage:** Supabase.
- **APIs:** funções serverless da Vercel.
- **Administração:** APIs com `service_role` e verificação em `admin_users`.
- **Cobrança:** Cakto, por meio do fluxo Cakto → n8n → API Vercel.
- **Mensagens:** intenção de integração com Evolution API, mas a infraestrutura não está versionada.

### Principal dívida arquitetural

Há dois sistemas funcionando lado a lado:

1. **modelo legado**
   - `prayer_routines`;
   - `user_daily_routines`;
   - `routine_completions`;
   - `favorites`;
   - engine e conteúdo local;

2. **modelo atual**
   - `prayer_tracks`;
   - `prayer_track_days`;
   - `user_track_progress`;
   - `user_track_day_completions`;
   - `user_track_history`.

O painel e o player começaram a usar o modelo atual, enquanto Progresso, Favoritos e outros pontos continuam no legado. Essa divisão é a causa de boa parte das inconsistências percebidas pelo usuário.

---

## 5. Inventário funcional

| Área | Estado real |
|---|---|
| Landing `/` | Visual próprio, mas usa mock e anuncia recursos ainda incompletos |
| Login, cadastro e recuperação | Conectados ao Supabase; acessibilidade e configuração de Auth precisam revisão |
| Onboarding | Questionário parcial; não salva por etapa, não retoma e não explica recomendação |
| Início `/app` | Parcialmente real; oração atual usa Caminhos, Regra de Vida é apenas apresentação |
| Hoje `/app/rotina` | Player e conclusão existem; não salva etapa atual e não integra intenção pessoal ou mídias |
| Caminhos | Lista e Caminho atual existem; cards disponíveis não iniciam uma jornada |
| Regra de Vida | Sem entidade, CRUD, rota ou edição |
| Biblioteca | Lista, busca simples e leitura; favoritos, progresso e mídias estão incompletos |
| Intenções | CRUD real, mas isolado do Momento de oração |
| Favoritos | Fluxo legado de listar/remover; não há ação de favoritar |
| Progresso | Usa fonte de dados antiga e pode não refletir a oração concluída |
| Notas privadas | Ausentes |
| Perfil | Principalmente leitura |
| Configurações | Tema, fonte, WhatsApp, exportação parcial e exclusão local |
| Jurídico e suporte | Textos ainda declaram ser modelos pendentes de revisão |
| PWA | Manifest e service worker existem; ícones faltam e a marca está desatualizada |
| Admin de conteúdo | Parcial; upload e arquivamento possuem falhas |
| Admin de Caminhos | Parcial; contratos de campos e publicação estão quebrados |
| Observabilidade e operação | Ausentes |

---

## 6. Bloqueadores P0

P0 significa que o problema precisa ser resolvido antes de cobrar usuários ou abrir uma beta pública.

### P0.1 — bypass de conteúdo Premium

Uma policy de Storage concede leitura do bucket Premium a qualquer usuário autenticado. Uma policy ampla de `content_items` também pode expor o `storage_path`. Policies permissivas do PostgreSQL são combinadas por `OR`, portanto a regra ampla invalida a restrição mais específica.

**Impacto:** um usuário gratuito ou expirado pode tentar baixar o arquivo diretamente pelo SDK, sem passar pela API que verifica assinatura.

**Evidências:**

- `supabase/migrations/20260729225000_storage_premium_content.sql:82-91`
- `supabase/migrations/20260729205500_hybrid_tracks_content.sql:116-123`
- `supabase/migrations/20260729150000_initial_schema.sql:346-395`

**Confiança:** alta.

### P0.2 — evento de pagamento pode ser perdido

O webhook considera qualquer `event_id` já existente como processado, mesmo se a primeira execução falhou. O evento é gravado antes de todas as validações, e algumas falhas são marcadas como processadas. Não há transação nem controle de ordem temporal.

**Impacto:** o pagamento pode ocorrer e o acesso não ser concedido; uma tentativa de retry com o mesmo evento não corrige o estado. Um evento antigo também pode sobrescrever um estado mais novo.

**Evidências:**

- `api/integrations/n8n/subscription-event.js:33-80`

**Confiança:** alta.

### P0.3 — exclusão de conta não cancela cobrança externa

A API remove o usuário do Supabase e a assinatura local é apagada em cascata. Não há chamada à Cakto para cancelar a recorrência antes da exclusão.

**Impacto:** o usuário pode apagar a conta e continuar sendo cobrado externamente.

**Evidências:**

- `api/account/delete.js:8-11`
- `supabase/migrations/20260729150000_initial_schema.sql:33-35`

**Confiança:** alta para o comportamento do código; o efeito final depende da configuração da Cakto.

### P0.4 — upload administrativo está quebrado

O repositório gera um token de upload, mas o serviço não o devolve. O frontend depende desse token.

**Impacto:** o fluxo normal de envio de mídias pelo painel não pode ser considerado operacional.

**Evidências:**

- `lib/server/repositories/StorageRepository.ts:62-74`
- `lib/server/services/uploadService.ts:23-43`
- `apps/web/src/hooks/useAdminApi.js:81-87`

**Confiança:** alta.

### P0.5 — publicação e edição de Caminhos não são confiáveis

O editor usa nomes como `intention`, `closing` e `duration_minutes`, enquanto API, banco e player esperam `intention_prompt`, `closing_message` e `estimated_minutes`. O botão Publicar envia apenas `published_at`, mas a API exige o objeto completo.

**Impacto:** conteúdo pode ser salvo sem intenção, encerramento ou duração; a publicação pode falhar por payload inválido.

**Evidências:**

- `apps/web/src/pages/admin/TrackEditorPage.jsx:16`
- `apps/web/src/pages/admin/TrackEditorPage.jsx:188-194`
- `lib/server/validators/tracks.schema.ts:4-19`
- `api/admin/tracks/[id].ts:37-48`
- `apps/web/src/pages/RoutinePage.jsx:70`

**Confiança:** alta.

### P0.6 — jornada trava depois do primeiro Caminho

Quando não há um progresso ativo, o endpoint escolhe sempre o primeiro Caminho publicado por `display_order`. Ele não exclui o histórico nem usa as respostas do onboarding. Depois da conclusão, tenta iniciar o mesmo Caminho, mas a RPC rejeita um Caminho já concluído.

O mesmo endpoint exige Premium antes de verificar se o Caminho é gratuito, o que elimina a experiência gratuita prevista.

**Impacto:** a promessa central de continuidade de sete dias não fecha; usuários gratuitos também podem ser bloqueados indevidamente.

**Evidências:**

- `api/user/tracks/current.ts:16-50`
- `supabase/migrations/20260729205500_hybrid_tracks_content.sql:192-203`

**Confiança:** alta.

---

## 7. Achados P1

P1 são problemas necessários para encerrar a Fase 0 e formar uma beta fechada consistente.

### Produto e experiência

- **Regra de Vida ainda é um mock funcional:** o Dashboard sempre apresenta “Regra Essencial” e “Ativa”, sem tabela ou edição própria.  
  Evidência: `apps/web/src/pages/DashboardPage.jsx:384-404`.

- **Caminhos disponíveis são estáticos:** faltam detalhe, iniciar, pausar, retomar, recomendados e concluídos.  
  Evidência: `apps/web/src/pages/PathsPage.jsx:124-187`.

- **O player não salva a etapa atual:** atualizar ou fechar a página retorna à primeira etapa.  
  Evidência: `apps/web/src/pages/RoutinePage.jsx:29-192`.

- **Intenções não estão integradas ao player:** a etapa de intenção é texto editorial, não uma intenção do usuário. Áudio, vídeo e PDF associados ao dia também não são reproduzidos ali.  
  Evidência: `apps/web/src/pages/RoutinePage.jsx:70`.

- **Progresso usa a tabela antiga:** uma oração concluída no novo player pode não aparecer no histórico.  
  Evidências: `apps/web/src/pages/ProgressPage.jsx:12-40` e `apps/web/src/pages/DashboardPage.jsx:69`.

- **Favoritos não fecham o fluxo:** a tela orienta tocar em um coração, mas Biblioteca e player não oferecem essa ação.  
  Evidências: `apps/web/src/pages/FavoritesPage.jsx:23` e `apps/web/src/pages/LibraryPage.jsx:57-76`.

- **Onboarding não gera recomendação real:** dados são persistidos somente ao final; recarregar perde o processo; a seleção de Caminho ignora respostas, `prayer_tags` e histórico.  
  Evidências: `apps/web/src/pages/OnboardingPage.jsx:17-95`, `api/user/tracks/current.ts:39-50`.

- **A landing promete mais do que o produto entrega:** personalização, novenas, lembretes, biblioteca completa, áudio, PDFs, vídeo e histórico aparecem como benefícios prontos, embora vários sejam ausentes ou demonstrativos.  
  Evidência: `apps/web/src/pages/LandingPage.jsx:125-417`.

### Conteúdo e governança editorial

- Existe apenas um Caminho piloto, em script manual, não em migration.
- O seed inicial declara conteúdo de exemplo como publicado.
- Não há metadados suficientes de autor, fonte, revisor, direitos e estado editorial.
- Dias publicados podem ser alterados enquanto usuários estão em andamento, modificando retroativamente a jornada.
- A spec exige pelo menos três Caminhos completos e revisados para o MVP.

**Evidências:**

- `seed_pilot_track.ts:11-127`
- `supabase/migrations/20260729150100_seed_initial_prayers.sql:1-19`
- `lib/server/services/tracksService.ts:89-105`

### Assinatura e acesso

- Há dois endpoints concorrentes de acesso a conteúdo; a Biblioteca ainda usa o mais antigo.
- Conteúdo pode ser considerado publicado sem validar `published_at`.
- `active` pode conceder acesso sem conferir o fim do período.
- `current_period_end` futuro pode conceder acesso apesar de status como `refunded` ou `chargeback`.
- A conclusão do dia não revalida o acesso.

**Evidências:**

- `api/content/signed-url.js:11-26`
- `api/content/[id]/access.ts`
- `lib/server/services/accessService.ts:27-45`
- `lib/server/repositories/StorageRepository.ts:176-190`
- `api/user/tracks/complete-day.ts:24-26`

### Acessibilidade

- o documento declara `lang="en"` em vez de `pt-BR`;
- o dourado usado em textos pequenos tem contraste aproximado de 2,4:1, abaixo do WCAG AA;
- formulários dependem de placeholder e não possuem labels adequados;
- o modal da Biblioteca não controla diálogo, foco, Escape ou retorno de foco;
- mudanças de etapa no player não são anunciadas;
- não há tratamento consistente de `prefers-reduced-motion`;
- a escala de fonte é aplicada duas vezes nas páginas com shell;
- cards administrativos clicáveis não têm semântica ou teclado.

**Evidências principais:**

- `apps/web/index.html:2`
- `apps/web/src/index.css:16`
- `apps/web/src/context/AuthContext.jsx:89`
- `apps/web/src/components/AppShell.jsx:43`
- `apps/web/src/pages/AuthPages.jsx:78`
- `apps/web/src/pages/LibraryPage.jsx:76`
- `apps/web/src/pages/RoutinePage.jsx:227-239`

### Qualidade, PWA, SEO e operação

- não há framework ou script de teste automatizado;
- os testes existentes alteram um Supabase externo e não garantem limpeza ou código de saída confiável;
- o typecheck exclui todo o frontend;
- o lint oficial falha por configuração do resolver;
- todas as rotas entram em um único bundle JavaScript grande;
- os ícones PWA declarados não existem;
- manifesto e tela offline ainda usam a marca antiga;
- `robots.txt` e `sitemap.xml` apontam para `inspiralardecor.com.br`;
- não há rota 404;
- não há CI, monitoramento, alertas, Web Vitals, runbook, smoke test, rollback ou teste de restauração;
- o README referencia migrations inexistentes;
- `supabase/config.toml` referencia um `seed.sql` inexistente;
- não há CSP ou política explícita de headers de segurança.

---

## 8. Achados P2 e P3

Esses itens são importantes, mas não devem disputar prioridade com segurança, cobrança e jornada principal:

- busca sem normalização de acentos;
- filtros insuficientes na Biblioteca;
- ausência de confirmação e feedback consistente em exclusões;
- exportação LGPD omite intenções, favoritos e progresso;
- métricas administrativas calculadas apenas sobre os últimos 20 registros;
- vocabulário mistura “rotina”, “trilha”, “sequência” e “Caminho”;
- dependências npm possivelmente não utilizadas;
- ausência de `LICENSE` e inventário de licenças de terceiros;
- arquivo `HomePage.jsx` vazio e não utilizado;
- configurações locais de Auth fracas, caso correspondam ao ambiente remoto;
- ausência de rate limiting em APIs, downloads e webhook.

---

## 9. Validações executadas

| Verificação | Resultado | Observação |
|---|---|---|
| `npm.cmd run build` | Passou | 2.191 módulos; bundle JS de 931,32 kB minificado / 279,24 kB gzip |
| `npm.cmd run typecheck` | Passou parcialmente | Cobre `api` e `lib`; frontend está excluído |
| `npm.cmd run lint` | Falhou | Resolver tenta inspecionar `C:\Users` e recebe `EPERM` |
| Lint alternativo | Encontrou erro real | Hook chamado dentro do evento de arquivamento de conteúdo |
| Preview de `/` e `/app` | Passou | Respostas HTTP 200 |
| Manifest, service worker e offline | Servidos | Estrutura existe |
| Ícones PWA e favicon | Falharam funcionalmente | O servidor devolveu o HTML da SPA porque os arquivos não existem |
| Testes automatizados | Ausentes | Scripts manuais não foram executados porque modificam o Supabase externo |
| Supabase/Cakto/n8n/Evolution remotos | Não validados | Necessitam credenciais e ambiente de teste controlado |

### Observação sobre o build

O build aprovado reduz o risco de erro de compilação, mas não altera o veredito NO-GO. Os bloqueadores estão principalmente em autorização, pagamento, integridade de dados e jornadas incompletas.

---

## 10. Critérios de lançamento da spec

| Critério definido para o MVP | Estado |
|---|---|
| Cadastro, login e recuperação funcionando | Parcialmente atendido; falta validação E2E e acessibilidade |
| Onboarding gerar recomendação real | Não atendido |
| Painel e player exibirem o mesmo Caminho | Parcialmente atendido |
| Pelo menos três Caminhos completos e revisados | Não atendido |
| Conteúdo gratuito antes do paywall | Não atendido no fluxo principal |
| Progresso de sete dias persistido corretamente | Não atendido de ponta a ponta |
| Assinatura e estados de pagamento testados | Não atendido |
| Arquivos Premium não acessíveis fora da autorização | Não atendido |
| Termos, privacidade, cancelamento e suporte publicados e revisados | Não atendido |
| Usuário poder excluir conta com segurança comercial | Parcial; exclusão local não cancela recorrência |
| Nenhum conteúdo demonstrativo apresentado como definitivo | Não atendido |
| Experiência testada de 320 px a 430 px | Não comprovado |
| Acessibilidade básica e teclado verificados | Não atendido |
| Métricas não capturarem conteúdo espiritual privado | Intenção correta, mas não existe observabilidade/analytics final para validar |

**Conclusão:** os critérios de lançamento definidos na própria spec ainda não foram satisfeitos.

---

## 11. Causas-raiz

### 11.1. Migração incompleta entre duas arquiteturas

**Confiança alta.** O novo modelo de Caminhos entrou no painel e no player, mas o restante do produto não migrou para a mesma fonte. Isso gera progresso divergente, favoritos isolados, regras duplicadas de acesso e maior custo de manutenção.

### 11.2. A interface avançou antes dos fluxos de domínio

**Confiança alta.** A linguagem visual, a landing e os cards já comunicam Regra de Vida, personalização e biblioteca completa, enquanto tabelas, APIs e estados necessários ainda não existem.

### 11.3. Ausência de uma porta formal de qualidade para release

**Confiança alta.** Não há CI, testes isolados, matriz de permissões, lint confiável, monitoramento ou checklist automatizado. Assim, build aprovado pode ser confundido com produto pronto.

### 11.4. Dependências externas não fechadas

**Confiança média.** Cakto, n8n, Evolution API, jurídico, direitos editoriais e ambiente de produção não estão integralmente representados ou verificáveis no repositório.

---

## 12. Objetivo revisado para o próximo marco

### Norte do produto

> **Entregar uma beta fechada segura e honesta em que uma pessoa consegue cadastrar-se, concluir o onboarding, receber um Caminho adequado, rezar por sete dias, avançar para o próximo Caminho e assinar ou cancelar sem vazamento de conteúdo, cobrança indevida ou estado incoerente.**

Esse objetivo é menor do que toda a visão, mas comprova o coração do produto.

### O que deve entrar agora

- autenticação e onboarding persistente;
- recomendação real de Caminho;
- conteúdo gratuito funcional;
- Caminho atual, etapa salva, conclusão e próximo Caminho;
- Regra de Vida essencial real;
- progresso baseado apenas no modelo atual;
- Biblioteca mínima com acesso seguro;
- assinatura, expiração, reembolso, chargeback e cancelamento;
- três Caminhos completos, revisados e versionados;
- jurídico, suporte e operação mínima;
- acessibilidade e experiência mobile básicas.

### O que deve ficar depois da beta

- Bíblia;
- liturgia diária completa;
- notas privadas avançadas ou protegidas por PIN;
- calendário litúrgico;
- downloads offline completos;
- comunidade, ranking ou recursos sociais;
- expansão grande de áudio e vídeo;
- automações avançadas de recomendação.

---

## 13. Portas de conclusão recomendadas

### Porta 1 — segurança e cobrança

1. remover policies amplas de banco e Storage;
2. criar testes de acesso para anônimo, gratuito, trial, pago, expirado, reembolsado, chargeback e admin;
3. unificar a decisão de acesso Premium;
4. tornar o webhook transacional, ordenado e reprocessável;
5. integrar exclusão/cancelamento de conta à Cakto;
6. adicionar rate limiting, CSP e logs estruturados.

**Saída da porta:** nenhum arquivo Premium é obtido por usuário sem direito, e todos os eventos comerciais produzem um estado recuperável e auditável.

### Porta 2 — jornada central

1. tornar `prayer_tracks` a única fonte de Caminhos e progresso;
2. selecionar por tags e histórico;
3. permitir Caminhos gratuitos sem assinatura;
4. implementar escolher → iniciar → salvar etapa → concluir → ver progresso → próximo Caminho;
5. migrar ou aposentar o engine e as tabelas legadas;
6. corrigir editor, upload, publicação, arquivamento e versionamento dos dias.

**Saída da porta:** um usuário novo consegue completar dois Caminhos consecutivos sem intervenção administrativa.

### Porta 3 — produto honesto e conteúdo real

1. implementar Regra de Vida essencial ou nomear o card como prévia até ela existir;
2. cadastrar três Caminhos completos e revisados;
3. adicionar autoria, fonte, direitos, revisor e estado editorial;
4. retirar da landing benefícios ainda não disponíveis;
5. substituir o mock por capturas reais;
6. concluir revisão jurídica e canais de suporte.

**Saída da porta:** tudo que a página pública promete pode ser demonstrado no app com conteúdo definitivo.

### Porta 4 — beta operável

1. versionar o projeto e configurar CI;
2. incluir lint, typecheck do frontend, testes unitários, integração de RLS/pagamento e E2E;
3. criar ambiente de teste isolado;
4. corrigir PWA, SEO, 404, assets e domínio;
5. atender o mínimo de WCAG 2.2 AA;
6. dividir o bundle por rota;
7. configurar monitoramento, alertas, smoke test, backup, restauração e rollback.

**Saída da porta:** uma nova versão pode ser publicada, observada e revertida com segurança.

---

## 14. Backlog prioritário

### Primeiro bloco — interromper riscos comerciais

1. corrigir RLS e Storage Premium;
2. corrigir webhook e estados de assinatura;
3. cancelar a recorrência antes de apagar a conta;
4. unificar o endpoint de acesso a mídia;
5. validar os estados reais de Cakto e Supabase em ambiente de teste.

### Segundo bloco — fechar o coração do app

1. corrigir o ciclo após a conclusão do primeiro Caminho;
2. liberar corretamente o plano gratuito;
3. usar onboarding, tags e histórico na recomendação;
4. migrar Progresso para `user_track_day_completions`;
5. salvar e retomar a etapa do player;
6. transformar cards de Caminhos em ações reais;
7. implementar a Regra de Vida essencial.

### Terceiro bloco — tornar o conteúdo administrável

1. corrigir nomes de campos e payloads do editor;
2. devolver o token de upload;
3. tornar exclusão de arquivo e registro atômica;
4. corrigir arquivamento e restauração;
5. impedir edição destrutiva de dias publicados em uso;
6. versionar três Caminhos revisados.

### Quarto bloco — preparar beta fechada

1. alinhar landing e jurídico;
2. corrigir acessibilidade crítica;
3. instalar assets PWA e corrigir SEO;
4. criar testes e CI;
5. adicionar observabilidade, suporte e rotina operacional.

---

## 15. Definição de “pronto para beta fechada”

A beta fechada somente deve começar quando:

- nenhum achado P0 permanecer aberto;
- a matriz de acesso Premium passar integralmente;
- assinatura, expiração, reembolso, chargeback e cancelamento forem testados;
- um usuário puder concluir dois Caminhos em sequência;
- a experiência gratuita funcionar antes do paywall;
- Regra de Vida essencial tiver persistência real;
- três Caminhos revisados estiverem versionados;
- Progresso usar uma única fonte;
- landing e app tiverem a mesma verdade;
- termos, privacidade, cancelamento e suporte estiverem revisados;
- lint, typecheck completo, build e testes E2E passarem em CI;
- mobile, teclado e acessibilidade básica forem verificados;
- houver logs, alerta, backup e procedimento de rollback.

---

## 16. Limitações desta auditoria

Esta foi uma auditoria estática e local, complementada por build, typecheck, lint e preview. Não foram alterados dados nem executados scripts que criam usuários ou assinaturas no Supabase externo.

Não foram validados ao vivo:

- policies realmente aplicadas no Supabase remoto;
- variáveis e deploy atual da Vercel;
- produtos, planos e webhooks configurados na Cakto;
- workflow real do n8n;
- Evolution API;
- domínio final;
- contas reais em todos os estados de assinatura;
- revisão jurídica e direitos editoriais.

Esses pontos precisam de uma segunda rodada em ambiente de homologação depois das correções P0.

---

## 17. Conclusão

A Casa de São Bento tem uma direção de produto boa e uma identidade visual já consistente. O maior valor criado até agora está na base navegável, no novo modelo de Caminhos e no tom próprio.

O próximo passo não deve ser aumentar o número de telas. Deve ser concluir a Fase 0: eliminar o acesso indevido, tornar cobrança e cancelamento confiáveis, unificar o modelo de progresso, fechar a jornada de sete dias e colocar conteúdo real sob governança editorial.

Com essas portas atendidas, o projeto passa de alpha funcional para uma beta fechada demonstrável, segura e fiel ao que promete.

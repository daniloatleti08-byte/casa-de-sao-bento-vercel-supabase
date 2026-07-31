# Casa de São Bento

Aplicação web de oração católica com identidade autoral **Luz no Claustro**:
obsidiana, marfim e dourado. O núcleo reúne onboarding, Caminhos de sete dias,
Momento de oração, Regra de Vida, Biblioteca, favoritos, intenções, progresso,
assinatura e painel editorial.

O código da beta está implementado e possui pipeline local/CI. A publicação para
usuários reais continua condicionada aos gates de homologação, conteúdo, jurídico,
integrações e acessibilidade descritos em
[`docs/OPERACAO-BETA.md`](docs/OPERACAO-BETA.md).

## Arquitetura

- React 18 + Vite + Tailwind no frontend (`apps/web`);
- funções Node.js da Vercel em `api`;
- Supabase Auth, PostgreSQL, RLS e Storage privado;
- Cakto/n8n para checkout e eventos de assinatura;
- Vimeo para vídeos externos permitidos;
- migrations SQL aditivas e seed local conservador;
- GitHub Actions para typecheck, lint, testes, build e smoke do artefato.

`prayer_tracks` é a fonte única do Caminho atual, dia, etapa, histórico,
recomendação e progresso. Conteúdo Premium é liberado somente pela autorização
canônica no servidor e no banco.

## Início rápido

Pré-requisitos:

- Node.js 22;
- npm;
- Docker Desktop e Supabase CLI apenas se usar o banco local.

```sh
npm ci
copy .env.example .env.local
npm run dev
```

No macOS/Linux, use `cp` no lugar de `copy`. Preencha `.env.local` com um projeto
Supabase local ou de homologação; não use credenciais de produção no
desenvolvimento.

Para iniciar todo o Supabase local:

```sh
npx supabase start
npx supabase db reset
```

`db reset` apaga somente o banco local e reaplica todas as migrations e
`supabase/seed.sql`. O seed cria apenas um rascunho técnico, sem conteúdo
devocional e sem publicação automática.

O frontend abre em `http://localhost:3000`. O Supabase Studio local normalmente
abre em `http://127.0.0.1:54323`.

## Variáveis de ambiente

Copie `.env.example`. Variáveis com `VITE_` chegam ao navegador; as demais são
exclusivas do servidor.

### Frontend

| Variável | Uso |
|---|---|
| `VITE_SUPABASE_URL` | URL pública do Supabase |
| `VITE_SUPABASE_ANON_KEY` | chave pública/anon do Supabase |
| `VITE_CAKTO_CHECKOUT_URL` | checkout configurado para o ambiente |
| `VITE_PLAN_PRICE_LABEL` | rótulo comercial exibido, por exemplo `R$ 29,90/mês` |
| `VITE_SUPPORT_EMAIL` | canal de suporte exibido no app |

### Servidor

| Variável | Uso |
|---|---|
| `SUPABASE_URL` | URL do Supabase usada pelas funções |
| `SUPABASE_SERVICE_ROLE_KEY` | service role; nunca use prefixo `VITE_` |
| `N8N_INTEGRATION_SECRET` | autenticação dos endpoints do n8n |
| `CAKTO_CHECKOUT_URL` | link incluído no aviso de término do trial |
| `CAKTO_CANCELLATION_URL` | adaptador HTTPS de cancelamento externo |
| `CAKTO_CANCELLATION_SECRET` | segredo distinto do webhook |
| `RATE_LIMIT_HASH_SECRET` | HMAC do rate limit; mínimo recomendado de 32 caracteres |

Para o smoke remoto, configure apenas no terminal local:

- `HOMOLOGATION_BASE_URL`;
- `HOMOLOGATION_ADMIN_TOKEN` opcional.

Nenhuma dessas duas variáveis deve ser persistida no frontend.

## Banco e migrations

As migrations são executadas em ordem lexicográfica:

1. `20260729150000_initial_schema.sql`;
2. `20260729150100_seed_initial_prayers.sql`;
3. `20260729205500_hybrid_tracks_content.sql`;
4. `20260729225000_storage_premium_content.sql`;
5. `20260729235500_update_rpc_completion_date.sql`;
6. `20260730100000_security_billing_hardening.sql`;
7. `20260730110000_core_prayer_lifecycle.sql`;
8. `20260730120000_editorial_governance.sql`;
9. `20260730125000_life_rule_status.sql`;
10. `20260730130000_rate_limits.sql`;
11. `20260730131000_content_progress_hardening.sql`.

Antes de aplicar em um projeto existente:

1. crie e identifique um backup;
2. audite assinaturas `active` sem `current_period_end`;
3. use primeiro um projeto isolado de homologação;
4. aplique as migrations sem alterar arquivos que já estejam registrados no
   histórico remoto;
5. execute a matriz RLS e a jornada de aceite.

Em um ambiente já vinculado e aprovado para receber a alteração:

```sh
npx supabase migration list
npx supabase db push
```

Não execute `db reset` contra um banco remoto.

## Comandos

```sh
npm run dev          # frontend local
npm run typecheck    # API e jornadas principais do frontend
npm run lint         # ESLint do frontend
npm test             # contratos, segurança, lifecycle e governança
npm run build        # artefato de produção
npm run smoke        # valida PWA, chunks e HTML já construído
npm run quality      # porta completa usada pela CI
npm run smoke:api    # fronteiras HTTP de uma homologação implantada
```

O smoke remoto é somente leitura: confirma autenticação nas rotas privadas e,
quando um token admin temporário é informado, o health check administrativo.

## APIs principais

### Usuário autenticado

- `GET /api/user/home`;
- `GET /api/user/tracks/current`;
- `GET /api/user/tracks/catalog`;
- `POST /api/user/tracks/start`;
- `PATCH|POST /api/user/tracks/progress`;
- `POST /api/user/tracks/complete-day`;
- `POST /api/user/tracks/pause`;
- `POST /api/user/tracks/resume`;
- `GET|POST|PUT|PATCH /api/user/life-rule`;
- `GET|POST|DELETE /api/user/favorites`;
- `GET|PATCH /api/user/content-progress`;
- `GET /api/content/catalog`;
- `GET /api/content/:id/access`;
- `GET /api/account/export`;
- `POST /api/account/delete`.

`/api/content/signed-url` existe somente como compatibilidade e delega ao contrato
canônico de acesso. Não crie novas integrações com esse endpoint.

### Integrações n8n/Cakto

Todos exigem:

```http
Authorization: Bearer N8N_INTEGRATION_SECRET
```

- `POST /api/integrations/n8n/subscription-event`;
- `GET /api/integrations/n8n/expired-trials`;
- `POST /api/integrations/n8n/trial-notified`.

O processador de assinatura é transacional, idempotente, ordenado por evento e
reprocessável. Eventos de ativação precisam trazer um `current_period_end`
futuro. Cancelamento e exclusão de conta falham fechados quando o provedor
externo não confirma um estado terminal.

## Conteúdo e painel administrativo

O primeiro administrador é promovido manualmente depois de criar a conta:

```sql
insert into public.admin_users (user_id)
values ('UUID_DO_USUARIO')
on conflict do nothing;
```

Não há promoção de administrador pelo navegador.

O editor permite criar Caminhos, sete dias e itens da Biblioteca sem SQL.
Publicar exige:

- estado editorial aprovado;
- autoria e fonte;
- responsável e data da revisão;
- direitos confirmados;
- licença preenchida quando aplicável.

Editar um registro publicado incrementa a versão e o devolve à revisão. Conteúdo
já usado por uma jornada aberta (`in_progress` ou `paused`) não pode ser trocado
retroativamente. Arquivos do bucket `premium-content` são privados; URLs
assinadas são curtas e emitidas somente depois da verificação de acesso.

## VS Code e Codex

Abra a pasta deste repositório no VS Code:

```sh
code .
```

A pasta `.vscode` inclui tarefas para desenvolvimento, qualidade, build e
Supabase. Use **Terminal → Run Task**. O arquivo `AGENTS.md` dá ao Codex o norte
de produto, arquitetura, segurança e critérios de entrega; por isso, pedidos
feitos dentro desta pasta herdam o contexto essencial do projeto.

Prompts recomendados:

```text
Leia AGENTS.md e o plano Luz no Claustro. Implemente somente a tarefa descrita,
preserve RLS e rode npm run quality antes de entregar.
```

```text
Audite esta alteração sem editar. Classifique P0–P3 e verifique acesso gratuito,
Premium, privacidade espiritual, teclado e 320 px.
```

## Publicação

`vercel.json` configura build, SPA, CSP e headers de segurança. A implantação
também precisa das variáveis do ambiente e das migrations já homologadas.

O projeto não deve ser anunciado como pronto para produção até existirem:

- três Caminhos completos aprovados pastoral/editorialmente;
- direitos comprovados de textos e mídias;
- Termos, Privacidade e Cancelamento revisados;
- Cakto/n8n e cancelamento testados em homologação;
- backup e restauração ensaiados;
- teste real de teclado e leitor de tela;
- canal e responsável de suporte.

Consulte também:

- [`docs/PLANO-IMPLEMENTACAO-LUZ-NO-CLAUSTRO.md`](docs/PLANO-IMPLEMENTACAO-LUZ-NO-CLAUSTRO.md);
- [`docs/OPERACAO-BETA.md`](docs/OPERACAO-BETA.md);
- [`IMPLEMENTACAO-LUZ-NO-CLAUSTRO.md`](IMPLEMENTACAO-LUZ-NO-CLAUSTRO.md).

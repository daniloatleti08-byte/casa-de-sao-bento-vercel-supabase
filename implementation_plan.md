# Planejamento Técnico: Micro SaaS Casa de São Bento

> **Documento histórico.** Este desenho foi substituído por
> `docs/PLANO-IMPLEMENTACAO-LUZ-NO-CLAUSTRO.md` e não deve orientar novas
> alterações de RLS, domínio ou publicação.

## 1. Resumo do Entendimento - [APROVADO]

O escopo central do projeto foi definido. Adotaremos uma arquitetura híbrida de Trilhas (Tracks) de 7 dias, onde as trilhas possuem progressão fixa, mas a ordem em que o usuário recebe as trilhas é determinada dinamicamente pelo sistema (combinando tags do perfil com histórico). O armazenamento de mídias será misto: Supabase Storage para arquivos estáticos/áudio/PDFs e Vimeo para vídeos (com restrição de domínio).

---

## 2. Decision Log (Log de Decisões)

| Decisão | O que foi decidido | Motivo / Justificativa |
| :--- | :--- | :--- |
| **Hospedagem de Vídeos** | Vimeo (restrito por domínio). | Protege o conteúdo sem onerar a banda do Supabase e evita o risco de compartilhamento "não listado" do YouTube. |
| **Motor de Personalização** | Híbrido (Trilhas fixas + Atribuição dinâmica baseada em tags). | Garante controle narrativo (7 dias de lógica sequencial) e, ao mesmo tempo, flexibilidade para direcionar o usuário à trilha mais relevante. |
| **Controle de Progresso** | Estrito e manual diário. | O usuário evolui a rotina apenas no seu ritmo. Dias ociosos não avançam a trilha automaticamente. |
| **Gerenciamento de Conteúdo**| Backend (Painel) sem depender de redeploy. | Trilhas podem ser incluídas/editadas pelo admin sem alterar progresso de quem já iniciou ou quebrar legados. |
| **Proteção de Mídia** | Signed URLs emitidas via servidor. | Garante que o PDF/Áudio só será liberado se o trial de 48h ou a assinatura pagante estiver ativa e válida. |

---

## 3. Esquema de Banco de Dados e RLS (Desenho Técnico)

Abaixo apresento a estrutura relacional de tabelas a serem criadas.

### 3.1. Conteúdos (Mídias)

Como a trilha referenciará IDs de áudio, vídeo e PDF, precisamos de uma tabela central de conteúdos para gerenciar os provedores (Supabase vs Vimeo):

```sql
CREATE TABLE content_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  media_type text NOT NULL, -- 'audio', 'video', 'pdf', 'image'
  media_provider text NOT NULL, -- 'supabase', 'vimeo'
  storage_path text, -- Caminho no bucket premium-content (se supabase)
  external_video_id text, -- ID do Vimeo
  external_url text, -- Link externo (se aplicável)
  created_at timestamptz DEFAULT now()
);
```

### 3.2. Trilhas e Dias (Tracks)

```sql
CREATE TABLE prayer_tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  theme text NOT NULL,
  tags text[] DEFAULT '{}', -- Array de tags para combinar com o perfil do usuário
  cover_url text,
  active boolean DEFAULT true,
  is_premium boolean DEFAULT true,
  display_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE prayer_track_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  track_id uuid REFERENCES prayer_tracks(id) ON DELETE CASCADE,
  day_number int NOT NULL CHECK (day_number BETWEEN 1 AND 7),
  title text NOT NULL,
  introduction text,
  scripture_reference text,
  reflection text,
  main_prayer text,
  intention_prompt text,
  spiritual_practice text,
  closing_message text,
  estimated_minutes int DEFAULT 10,
  audio_content_id uuid REFERENCES content_items(id) ON DELETE SET NULL,
  video_content_id uuid REFERENCES content_items(id) ON DELETE SET NULL,
  pdf_content_id uuid REFERENCES content_items(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(track_id, day_number)
);
```

### 3.3. Progresso do Usuário

```sql
CREATE TABLE user_track_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  track_id uuid REFERENCES prayer_tracks(id) ON DELETE CASCADE,
  current_day int DEFAULT 1,
  started_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  status text DEFAULT 'in_progress', -- 'in_progress', 'completed'
  UNIQUE(user_id, status) WHERE status = 'in_progress' -- Evita mais de uma trilha ativa simultânea
);

-- Tabela auxiliar para evitar que o usuário repita a mesma trilha futuramente
CREATE TABLE user_track_history (
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  track_id uuid REFERENCES prayer_tracks(id) ON DELETE CASCADE,
  completed_at timestamptz DEFAULT now(),
  PRIMARY KEY (user_id, track_id)
);
```

### 3.4. Motor de Personalização (Lógica de Atribuição)

1. Quando o usuário clica em "Gerar Nova Rotina" (após finalizar o questionário ou concluir a trilha anterior):
2. O sistema busca o perfil de tags do usuário.
3. Fazemos um query em `prayer_tracks` onde o `id` **NÃO ESTÁ** em `user_track_history`.
4. Ordenamos os resultados pelo grau de compatibilidade (interseção de tags) e por `display_order`.
5. Pegamos o primeiro resultado, inserimos em `user_track_progress` com `current_day = 1`.

### 3.5. Row Level Security (RLS)

- `prayer_tracks` e `prayer_track_days`: Leitura liberada para usuários logados. Modificação restrita a `admin_users`.
- `content_items`: Leitura liberada para usuários logados. Modificação restrita a `admin_users`. O arquivo físico real só pode ser baixado via requisição ao backend (verificando assinatura).
- `user_track_progress`: Usuário só pode ler/atualizar (avançar dias) o próprio registro de progresso. Admins podem ler tudo.
- `admin_users`: Controla o painel. Um usuário não pode se inserir nessa tabela.

---

> [!CAUTION]
> **Understanding Lock: Database Design**
> 
> "Does this look right so far?"
> 
> O desenho do esquema de banco, estrutura de progresso e lógica de Atribuição Dinâmica acima está alinhado com o esperado? Validando isso, o Brainstorming está oficialmente encerrado com sucesso e podemos avançar para a etapa de implementação / código (geração da migration SQL e setup das 13 primeiras trilhas).

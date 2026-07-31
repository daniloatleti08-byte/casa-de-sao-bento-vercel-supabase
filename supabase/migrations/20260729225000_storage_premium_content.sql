-- =============================================================================
-- Migration: 20260729225000_storage_premium_content.sql
-- Cria o bucket premium-content e suas Storage Policies RLS.
-- =============================================================================

-- 1. Criar bucket privado premium-content (se não existir)
-- Nota: buckets são criados via API/dashboard; esta migration configura as policies.
-- O bucket deve ser criado como PRIVADO (não público) no dashboard do Supabase
-- ou via a função de gerenciamento de storage abaixo.

-- Inserir o bucket no registro interno do Supabase Storage (idempotente)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'premium-content',
  'premium-content',
  false, -- PRIVADO: nunca público
  83886080, -- 80 MB (limite máximo, áudio)
  ARRAY[
    'application/pdf',
    'audio/mpeg',
    'audio/mp4',
    'audio/wav',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 83886080,
  allowed_mime_types = ARRAY[
    'application/pdf',
    'audio/mpeg',
    'audio/mp4',
    'audio/wav',
    'image/jpeg',
    'image/png',
    'image/webp'
  ];

-- =============================================================================
-- 2. Storage Policies RLS para o bucket premium-content
-- =============================================================================

-- Remover policies antigas se existirem (idempotente)
DROP POLICY IF EXISTS "Admin upload to premium-content" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete from premium-content" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated read premium-content via signed URL" ON storage.objects;
DROP POLICY IF EXISTS "admin_upload_premium_content" ON storage.objects;
DROP POLICY IF EXISTS "admin_update_premium_content" ON storage.objects;
DROP POLICY IF EXISTS "admin_delete_premium_content" ON storage.objects;

-- 2a. Administradores podem fazer upload (INSERT/UPDATE)
CREATE POLICY "Admin upload to premium-content"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'premium-content'
  AND public.is_admin(auth.uid())
  AND (
    name LIKE 'premium-content/pdfs/%'
    OR name LIKE 'premium-content/audios/%'
    OR name LIKE 'premium-content/images/%'
    OR name LIKE 'premium-content/thumbnails/%'
  )
);

-- 2b. Administradores podem deletar arquivos
CREATE POLICY "Admin delete from premium-content"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'premium-content'
  AND public.is_admin(auth.uid())
);

-- 2c. Usuários autenticados podem ler (necessário para signed URLs funcionarem)
-- O controle de acesso real é feito pela API (verifica assinatura) antes de
-- gerar a signed URL — esta policy apenas permite a execução da URL temporária.
CREATE POLICY "Authenticated read premium-content via signed URL"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'premium-content'
);

-- =============================================================================
-- 3. Adicionar coluna image como tipo permitido em content_items (se ausente)
-- =============================================================================
ALTER TABLE public.content_items
  DROP CONSTRAINT IF EXISTS content_items_content_type_check;

ALTER TABLE public.content_items
  ADD CONSTRAINT content_items_content_type_check
  CHECK (content_type IN ('text', 'pdf', 'audio', 'video', 'image'));

-- 4. Auditoria: sem comentários em schemas externos (requer permissão especial)

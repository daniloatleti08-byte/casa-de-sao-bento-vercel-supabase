/**
 * StorageRepository.ts — Acesso ao Supabase Storage e tabela content_items.
 *
 * BFRI: -2 (Alto risco — nenhum método expõe service role, paths são gerados
 * internamente, signed URLs têm expiração curta.)
 *
 * Responsabilidades:
 * - Gerar signed upload URLs (PUT temporário para o Storage)
 * - Verificar existência de arquivo antes de confirmar
 * - Gerar signed download URLs para acesso Premium
 * - Persistir e arquivar registros de content_items
 * - Deletar arquivo físico somente quando não houver vínculo
 */
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'crypto';
import { config } from '../config.ts';
import {
  AllowedMimeType,
  MIME_TO_FOLDER,
  MIME_TO_CONTENT_TYPE,
  MIME_TO_EXTENSION,
  ConfirmUploadPayload,
} from '../validators/upload.schema.ts';

export const BUCKET = 'premium-content';

/** Signed URL expira em 5 minutos para upload */
const UPLOAD_URL_TTL_SECONDS = 300;

/** Signed URL expira em 1 hora para leitura */
const DOWNLOAD_URL_TTL_SECONDS = 3600;

export class StorageRepository {
  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  // ---------------------------------------------------------------------------
  // Upload Flow
  // ---------------------------------------------------------------------------

  /**
   * Gera um storage_path único e uma signed URL para upload direto ao Storage.
   * O caminho é gerado pelo servidor — o cliente nunca controla o path.
   */
  async createSignedUploadUrl(
    mimeType: AllowedMimeType,
    isThumbnail: boolean = false,
  ): Promise<{ storagePath: string; signedUrl: string; token: string }> {
    const folder = isThumbnail
      ? 'premium-content/thumbnails'
      : MIME_TO_FOLDER[mimeType];

    const ext = MIME_TO_EXTENSION[mimeType];
    const fileName = `${randomUUID()}.${ext}`;
    const storagePath = `${folder}/${fileName}`;

    const { data, error } = await this.supabase.storage
      .from(BUCKET)
      .createSignedUploadUrl(storagePath, { upsert: false });

    if (error || !data) {
      throw new Error(`Falha ao gerar signed URL: ${error?.message}`);
    }

    return {
      storagePath,
      signedUrl: data.signedUrl,
      token: data.token,
    };
  }

  /**
   * Verifica se um arquivo realmente existe no Storage após o upload do cliente.
   * Evita confirmar uploads fantasmas.
   */
  async verifyFileExists(storagePath: string): Promise<boolean> {
    // Extrai folder e filename do storagePath
    const lastSlash = storagePath.lastIndexOf('/');
    const folder = storagePath.substring(0, lastSlash);
    const filename = storagePath.substring(lastSlash + 1);

    const { data, error } = await this.supabase.storage
      .from(BUCKET)
      .list(folder, { search: filename });

    if (error) throw new Error(`Erro ao verificar arquivo: ${error.message}`);
    return (data?.length ?? 0) > 0;
  }

  /**
   * Cria um content_item após confirmação do upload bem-sucedido.
   */
  async createContentItem(
    storagePath: string,
    mimeType: AllowedMimeType,
    payload: ConfirmUploadPayload,
  ) {
    const contentType = MIME_TO_CONTENT_TYPE[mimeType];

    const row: Record<string, unknown> = {
      title: payload.title,
      description: payload.description ?? '',
      content_type: contentType,
      media_provider: 'supabase',
      storage_path: storagePath,
      is_premium: payload.is_premium ?? true,
      active: false, // inativo até publicar explicitamente
    };

    const { data, error } = await this.supabase
      .from('content_items')
      .insert([row])
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Atualiza o storage_path de um content_item existente.
   */
  async updateContentItemFile(
    contentItemId: string,
    storagePath: string,
    mimeType: AllowedMimeType,
    payload: ConfirmUploadPayload,
  ) {
    const contentType = MIME_TO_CONTENT_TYPE[mimeType];
    const existing = await this.findContentById(contentItemId);
    if (!existing) throw new Error('CONTENT_NOT_FOUND');

    const updates: Record<string, unknown> = {
      storage_path: storagePath,
      content_type: contentType,
      media_provider: 'supabase',
      version: Number(existing.version || 1) + 1,
      active: false,
      published_at: null,
      editorial_status: 'draft',
      reviewer_name: '',
      reviewed_at: null,
      review_notes: '',
      updated_at: new Date().toISOString(),
    };

    if (payload.title) updates.title = payload.title;
    if (payload.description !== undefined) updates.description = payload.description;

    const { data, error } = await this.supabase
      .from('content_items')
      .update(updates)
      .eq('id', contentItemId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Atualiza o thumbnail_path de um content_item.
   */
  async updateThumbnail(contentItemId: string, thumbnailPath: string) {
    const existing = await this.findContentById(contentItemId);
    if (!existing) throw new Error('CONTENT_NOT_FOUND');

    const { data, error } = await this.supabase
      .from('content_items')
      .update({
        thumbnail_path: thumbnailPath,
        version: Number(existing.version || 1) + 1,
        active: false,
        published_at: null,
        editorial_status: 'draft',
        reviewer_name: '',
        reviewed_at: null,
        review_notes: '',
        updated_at: new Date().toISOString(),
      })
      .eq('id', contentItemId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // ---------------------------------------------------------------------------
  // Access Flow
  // ---------------------------------------------------------------------------

  /**
   * Busca o content_item com verificações de acesso Premium.
   * Retorna null se não publicado, arquivado ou inativo.
   */
  async findPublishedContentById(contentId: string) {
    const { data, error } = await this.supabase
      .from('content_items')
      .select('*')
      .eq('id', contentId)
      .eq('active', true)
      .in('editorial_status', ['scheduled', 'published'])
      .not('published_at', 'is', null)
      .lte('published_at', new Date().toISOString())
      .is('archived_at', null)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data || null;
  }

  /**
   * Busca a assinatura do usuário.
   */
  async findSubscription(userId: string) {
    const { data, error } = await this.supabase
      .from('subscriptions')
      .select('status, trial_ends_at, current_period_end')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  /**
   * Gera uma signed URL de leitura temporária (1 hora).
   * Nunca exposta diretamente: passada apenas no response JSON.
   */
  async createSignedDownloadUrl(storagePath: string): Promise<string> {
    const { data, error } = await this.supabase.storage
      .from(BUCKET)
      .createSignedUrl(storagePath, DOWNLOAD_URL_TTL_SECONDS);

    if (error || !data?.signedUrl) {
      throw new Error(`Falha ao gerar URL de acesso: ${error?.message}`);
    }

    return data.signedUrl;
  }

  // ---------------------------------------------------------------------------
  // Delete Flow
  // ---------------------------------------------------------------------------

  /**
   * Verifica se o content_item está vinculado a algum prayer_track_day.
   */
  async isContentLinked(contentId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('prayer_track_days')
      .select('id')
      .or(
        `audio_content_id.eq.${contentId},video_content_id.eq.${contentId},pdf_content_id.eq.${contentId}`,
      )
      .limit(1);

    if (error) throw error;
    return (data?.length ?? 0) > 0;
  }

  async isContentInUse(contentId: string): Promise<boolean> {
    const { data: directProgress, error: directProgressError } = await this.supabase
      .from('content_progress')
      .select('content_id')
      .eq('content_id', contentId)
      .limit(1);

    if (directProgressError) throw directProgressError;
    if ((directProgress?.length ?? 0) > 0) return true;

    const { data: linkedDays, error: linkedDaysError } = await this.supabase
      .from('prayer_track_days')
      .select('track_id')
      .or(
        `audio_content_id.eq.${contentId},video_content_id.eq.${contentId},pdf_content_id.eq.${contentId}`,
      );

    if (linkedDaysError) throw linkedDaysError;
    const trackIds = [
      ...new Set((linkedDays ?? []).map((day) => day.track_id)),
    ];
    if (trackIds.length === 0) return false;

    const [
      { data: progress, error: progressError },
      { data: history, error: historyError },
      { data: publishedTracks, error: publishedTracksError },
    ] = await Promise.all([
      this.supabase
        .from('user_track_progress')
        .select('track_id')
        .in('track_id', trackIds)
        .limit(1),
      this.supabase
        .from('user_track_history')
        .select('track_id')
        .in('track_id', trackIds)
        .limit(1),
      this.supabase
        .from('prayer_tracks')
        .select('id')
        .in('id', trackIds)
        .eq('active', true)
        .in('editorial_status', ['scheduled', 'published'])
        .not('published_at', 'is', null)
        .is('archived_at', null)
        .limit(1),
    ]);

    if (progressError) throw progressError;
    if (historyError) throw historyError;
    if (publishedTracksError) throw publishedTracksError;
    return (
      (progress?.length ?? 0) > 0
      || (history?.length ?? 0) > 0
      || (publishedTracks?.length ?? 0) > 0
    );
  }

  /**
   * Exclui fisicamente um arquivo do Storage.
   * Deve ser chamado SOMENTE após verificar que não há vínculos.
   */
  async deleteStorageFile(storagePath: string): Promise<void> {
    const { error } = await this.supabase.storage
      .from(BUCKET)
      .remove([storagePath]);

    if (error) throw new Error(`Falha ao deletar arquivo: ${error.message}`);
  }

  async archiveContentForDeletion(contentId: string): Promise<void> {
    const now = new Date().toISOString();
    const { error } = await this.supabase
      .from('content_items')
      .update({
        archived_at: now,
        active: false,
        editorial_status: 'archived',
        updated_at: now,
      })
      .eq('id', contentId);

    if (error) throw error;
  }

  async deleteContentRecord(contentId: string): Promise<void> {
    const { error } = await this.supabase
      .from('content_items')
      .delete()
      .eq('id', contentId);

    if (error) throw error;
  }

  /**
   * Busca um content_item por ID (sem filtro de archived_at).
   */
  async findContentById(contentId: string) {
    const { data, error } = await this.supabase
      .from('content_items')
      .select('*')
      .eq('id', contentId)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data || null;
  }

  /**
   * Registra um vídeo Vimeo em content_items (sem upload físico).
   */
  async createVimeoContentItem(payload: {
    title: string;
    description?: string;
    external_video_id: string;
    thumbnail_path?: string;
    is_premium: boolean;
  }) {
    const row = {
      title: payload.title,
      description: payload.description ?? '',
      content_type: 'video',
      media_provider: 'vimeo',
      external_video_id: payload.external_video_id,
      external_url: `https://vimeo.com/${payload.external_video_id}`,
      thumbnail_path: payload.thumbnail_path ?? '',
      is_premium: payload.is_premium,
      active: false,
    };

    const { data, error } = await this.supabase
      .from('content_items')
      .insert([row])
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}

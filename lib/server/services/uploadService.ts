/**
 * uploadService.ts — Lógica de negócio para upload de mídias Premium.
 *
 * Fluxo:
 * 1. requestSignedUrl → valida tipo/tamanho → gera path único → retorna signed URL
 * 2. confirmUpload   → verifica existência → cria/atualiza content_item
 * 3. deleteUpload    → verifica vínculos → deleta arquivo e/ou registra archival
 * 4. registerVimeo   → valida external_video_id → cria content_item tipo vimeo
 */
import { StorageRepository } from '../repositories/StorageRepository.ts';
import {
  AllowedMimeType,
  MIME_TO_CONTENT_TYPE,
  SIZE_LIMITS,
  SignedUrlRequest,
  ConfirmUploadPayload,
  VimeoRegisterPayload,
} from '../validators/upload.schema.ts';

export class UploadService {
  constructor(private readonly storageRepository: StorageRepository) {}

  async requestSignedUrl(payload: SignedUrlRequest): Promise<{
    storage_path: string;
    signed_url: string;
    token: string;
    expires_in_seconds: number;
  }> {
    // Validação de tamanho duplicada aqui para segurança em profundidade
    const contentType = MIME_TO_CONTENT_TYPE[payload.mime_type as AllowedMimeType];
    if (payload.file_size > SIZE_LIMITS[contentType]) {
      throw new Error('FILE_TOO_LARGE');
    }

    const { storagePath, signedUrl, token } = await this.storageRepository.createSignedUploadUrl(
      payload.mime_type as AllowedMimeType,
      payload.is_thumbnail ?? false,
    );

    return {
      storage_path: storagePath,
      signed_url: signedUrl,
      token,
      expires_in_seconds: 300,
    };
  }

  async confirmUpload(
    storagePath: string,
    mimeType: AllowedMimeType,
    payload: ConfirmUploadPayload,
  ) {
    // Verificar se arquivo realmente existe no Storage
    const exists = await this.storageRepository.verifyFileExists(storagePath);
    if (!exists) {
      throw new Error('FILE_NOT_FOUND_IN_STORAGE');
    }

    if (
      payload.content_item_id
      && await this.storageRepository.isContentInUse(payload.content_item_id)
    ) {
      throw new Error('CONTENT_VERSION_CONFLICT');
    }

    // Thumbnail: atualiza content_item existente com thumbnail_path
    if (payload.is_thumbnail && payload.content_item_id) {
      return this.storageRepository.updateThumbnail(payload.content_item_id, storagePath);
    }

    // Atualiza content_item existente se id fornecido
    if (payload.content_item_id) {
      return this.storageRepository.updateContentItemFile(
        payload.content_item_id,
        storagePath,
        mimeType,
        payload,
      );
    }

    // Cria novo content_item
    return this.storageRepository.createContentItem(storagePath, mimeType, payload);
  }

  async deleteUpload(contentId: string): Promise<void> {
    const content = await this.storageRepository.findContentById(contentId);
    if (!content) {
      throw new Error('CONTENT_NOT_FOUND');
    }

    // Verificar vínculo com trilhas
    const isLinked = await this.storageRepository.isContentLinked(contentId);
    if (isLinked) {
      throw new Error('CONTENT_IN_USE');
    }

    const isInUse = await this.storageRepository.isContentInUse(contentId);
    if (isInUse) {
      throw new Error('CONTENT_IN_USE');
    }

    // Deletar arquivo físico do Storage se for do Supabase
    await this.storageRepository.archiveContentForDeletion(contentId);

    if (content.media_provider === 'supabase' && content.storage_path) {
      await this.storageRepository.deleteStorageFile(content.storage_path);
    }

    await this.storageRepository.deleteContentRecord(contentId);

    // Deletar registro do banco
    // Nota: usamos o adminClient via repository — arquivamento lógico antes de delete físico
    // Conteúdo arquivado pode manter arquivo; delete explícito remove tudo
  }

  async registerVimeo(payload: VimeoRegisterPayload) {
    return this.storageRepository.createVimeoContentItem({
      title: payload.title,
      description: payload.description,
      external_video_id: payload.external_video_id,
      thumbnail_path: payload.thumbnail_path,
      is_premium: payload.is_premium,
    });
  }
}

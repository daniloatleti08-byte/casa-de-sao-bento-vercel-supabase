import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdminUser } from '../../../lib/server/auth.ts';
import { contentItemSchema } from '../../../lib/server/validators/content.schema.ts';
import { ContentRepository } from '../../../lib/server/repositories/ContentRepository.ts';
import { ContentService } from '../../../lib/server/services/contentService.ts';

const contentService = new ContentService(new ContentRepository());

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!['GET', 'POST'].includes(req.method || '')) {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const user = await requireAdminUser(req, res);
  if (!user) return; // 401 ou 403 já enviado

  try {
    if (req.method === 'GET') {
      const items = await contentService.listAll();
      return res.status(200).json({ success: true, data: items });
    }

    if (req.method === 'POST') {
      const parseResult = contentItemSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          success: false, 
          error: 'Payload inválido', 
          details: parseResult.error.format() 
        });
      }

      const created = await contentService.create(parseResult.data);
      return res.status(201).json({ success: true, data: created });
    }
  } catch (error: any) {
    console.error('[API Admin Content] Erro:', error);
    // TODO: Sentry.captureException(error);
    return res.status(500).json({ success: false, error: 'Erro interno no servidor' });
  }
}

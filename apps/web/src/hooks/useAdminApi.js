import { useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import supabase from '@/lib/supabaseClient';

export function useAdminApi() {
  const { getAccessToken } = useAuth();

  const request = useCallback(
    async (endpoint, options = {}) => {
      let token = await getAccessToken();
      
      const doRequest = async (currentToken) => {
        const headers = {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentToken}`,
          ...options.headers,
        };

        return fetch(endpoint, {
          ...options,
          headers,
        });
      };

      let response = await doRequest(token);

      // Refreshing flow
      if (response.status === 401) {
        const { data: sessionData, error: refreshError } = await supabase.auth.refreshSession();
        if (refreshError || !sessionData.session) {
          await supabase.auth.signOut();
          window.location.href = '/entrar?expirado=1';
          throw new Error('Sessão expirada. Faça login novamente.');
        }
        // Tentamos de novo com o novo token
        token = sessionData.session.access_token;
        response = await doRequest(token);
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erro na requisição. Verifique o console.');
      }

      return data.data;
    },
    [getAccessToken]
  );

  const get = useCallback((endpoint) => request(endpoint), [request]);
  
  const post = useCallback(
    (endpoint, body) => request(endpoint, { method: 'POST', body: JSON.stringify(body) }),
    [request]
  );
  
  const put = useCallback(
    (endpoint, body) => request(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
    [request]
  );

  const patch = useCallback(
    (endpoint, body) => request(endpoint, { method: 'PATCH', body: JSON.stringify(body) }),
    [request]
  );
  
  const del = useCallback(
    (endpoint) => request(endpoint, { method: 'DELETE' }),
    [request]
  );

  // Upload especial
  const uploadFile = useCallback(
    async (file, title, description, isThumbnail = false, contentItemId = null) => {
      // 1. Requerer signed URL
      const signedUrlResponse = await post('/api/admin/uploads/signed-url', {
        file_name: file.name,
        mime_type: file.type,
        file_size: file.size,
        title,
        description,
        is_thumbnail: isThumbnail,
      });

      const { storage_path, token } = signedUrlResponse;

      // 2. Fazer o upload usando o SDK do Supabase
      const { data, error } = await supabase.storage
        .from('premium-content')
        .uploadToSignedUrl(storage_path, token, file, {
          contentType: file.type,
        });

      if (error) {
        throw new Error(`Falha no upload direto: ${error.message}`);
      }

      // 3. Confirmar o upload com a API
      const confirmResponse = await post('/api/admin/uploads/confirm', {
        storage_path,
        content_item_id: contentItemId,
        title,
        description,
        is_thumbnail: isThumbnail,
        is_premium: true,
      });

      return confirmResponse;
    },
    [post]
  );

  return { request, get, post, put, patch, del, uploadFile };
}

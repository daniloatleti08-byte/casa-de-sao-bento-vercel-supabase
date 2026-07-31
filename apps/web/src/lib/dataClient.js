import supabase from './supabaseClient';

const TABLE_MAP = {
  routine_completions: 'routine_completions',
  prayer_intentions: 'prayer_intentions',
  favorites: 'favorites',
  content_items: 'content_items',
  content_progress: 'content_progress',
  user_daily_routines: 'user_daily_routines',
};

async function currentUserId() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Sessão inválida.');
  return user.id;
}

function applyFilter(query, filter = '') {
  if (!filter) return query;
  const simple = [...filter.matchAll(/([a-zA-Z0-9_]+)\s*=\s*"([^"]*)"/g)];
  for (const match of simple) query = query.eq(match[1], match[2]);
  return query;
}

function applySort(query, sort = '') {
  if (!sort) return query;
  const first = sort.split(',')[0].trim();
  const descending = first.startsWith('-');
  const column = first.replace(/^[+-]/, '').replace(/^created$/, 'created_at').replace(/^updated$/, 'updated_at');
  return query.order(column, { ascending: !descending });
}

function normalizePayload(data) {
  const payload = { ...data };
  if ('owner' in payload) {
    payload.user_id = payload.owner;
    delete payload.owner;
  }
  delete payload.created;
  delete payload.updated;
  return payload;
}

function normalizeRow(row) {
  if (!row) return row;
  return {
    ...row,
    owner: row.user_id,
    created: row.created_at,
    updated: row.updated_at,
  };
}

const dataClient = {
  collection(name) {
    const table = TABLE_MAP[name];
    if (!table) throw new Error(`Coleção não suportada: ${name}`);

    return {
      async getFullList(options = {}) {
        let query = supabase.from(table).select('*');
        query = applyFilter(query, options.filter);
        query = applySort(query, options.sort);
        const { data, error } = await query;
        if (error) throw error;
        return (data || []).map(normalizeRow);
      },
      async create(input) {
        const payload = normalizePayload(input);
        if (!payload.user_id && ['routine_completions','prayer_intentions','favorites','content_progress','user_daily_routines'].includes(table)) {
          payload.user_id = await currentUserId();
        }
        const { data, error } = await supabase.from(table).insert(payload).select('*').single();
        if (error) throw error;
        return normalizeRow(data);
      },
      async update(id, input) {
        const payload = normalizePayload(input);
        const { data, error } = await supabase.from(table).update(payload).eq('id', id).select('*').single();
        if (error) throw error;
        return normalizeRow(data);
      },
      async delete(id) {
        const { error } = await supabase.from(table).delete().eq('id', id);
        if (error) throw error;
        return true;
      },
    };
  },
};

export default dataClient;

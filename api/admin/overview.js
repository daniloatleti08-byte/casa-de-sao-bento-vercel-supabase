import { getSupabaseAdmin } from '../../lib/server/supabaseAdmin.js';
import { allowMethods, json, requireAdminUser } from '../../lib/server/http.js';

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['GET'])) return;
  const user = await requireAdminUser(req, res);
  if (!user) return;
  const supabase = getSupabaseAdmin();
  const [profiles, subscriptions, completions, intentions, totalTracks, pubTracks, activeContents, archivedContents] = await Promise.all([
    supabase.from('profiles').select('id,first_name,created_at', { count: 'exact' }).order('created_at', { ascending: false }).limit(20),
    supabase.from('subscriptions').select('id,user_id,customer_email,status,trial_ends_at,created_at', { count: 'exact' }).order('created_at', { ascending: false }).limit(20),
    supabase.from('routine_completions').select('id', { count: 'exact', head: true }),
    supabase.from('prayer_intentions').select('id', { count: 'exact', head: true }),
    supabase.from('prayer_tracks').select('id', { count: 'exact', head: true }),
    supabase.from('prayer_tracks').select('id', { count: 'exact', head: true }).in('editorial_status', ['scheduled', 'published']).not('published_at', 'is', null),
    supabase.from('content_items').select('id', { count: 'exact', head: true }).eq('active', true).in('editorial_status', ['scheduled', 'published']),
    supabase.from('content_items').select('id', { count: 'exact', head: true }).not('archived_at', 'is', null),
  ]);
  const active = (subscriptions.data || []).filter((s) => s.status === 'active').length;
  const trials = (subscriptions.data || []).filter((s) => s.status === 'trialing').length;
  return json(res, 200, {
    metrics: { 
      users: profiles.count || 0, 
      subscriptions: subscriptions.count || 0, 
      active, 
      trials, 
      completions: completions.count || 0, 
      intentions: intentions.count || 0,
      total_tracks: totalTracks.count || 0,
      published_tracks: pubTracks.count || 0,
      active_contents: activeContents.count || 0,
      archived_contents: archivedContents.count || 0
    },
    users: profiles.data || [],
    subscriptions: subscriptions.data || [],
  });
}

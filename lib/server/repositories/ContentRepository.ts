import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config.ts';
import {
  ContentItemPayload,
  ContentItemPatchPayload,
} from '../validators/content.schema.ts';

export class ContentRepository {
  private supabase: SupabaseClient;

  constructor() {
    // Repository always uses Service Role to bypass RLS for admin actions
    this.supabase = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  async findAll() {
    const { data, error } = await this.supabase
      .from('content_items')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }

  async findById(id: string) {
    const { data, error } = await this.supabase
      .from('content_items')
      .select('*')
      .eq('id', id)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data || null;
  }

  async create(payload: ContentItemPayload) {
    const { data, error } = await this.supabase
      .from('content_items')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async update(id: string, payload: ContentItemPatchPayload) {
    const { data, error } = await this.supabase
      .from('content_items')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async isLinkedToTrackDay(contentId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('prayer_track_days')
      .select('id')
      .or(`audio_content_id.eq.${contentId},video_content_id.eq.${contentId},pdf_content_id.eq.${contentId}`)
      .limit(1);

    if (error) throw error;
    return data.length > 0;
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
      .or(`audio_content_id.eq.${contentId},video_content_id.eq.${contentId},pdf_content_id.eq.${contentId}`);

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

  async archive(id: string) {
    const { data, error } = await this.supabase
      .from('content_items')
      .update({
        archived_at: new Date().toISOString(),
        active: false,
        editorial_status: 'archived',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}

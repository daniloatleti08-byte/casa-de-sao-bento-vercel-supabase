import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config.ts';
import {
  TrackPayload,
  TrackPatchPayload,
  TrackDayPayload,
} from '../validators/tracks.schema.ts';

export class TracksRepository {
  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  // --- TRACKS ---

  async findAllTracks() {
    const { data: tracks, error: tracksError } = await this.supabase
      .from('prayer_tracks')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (tracksError) throw tracksError;
    if (!tracks?.length) return [];

    const { data: days, error: daysError } = await this.supabase
      .from('prayer_track_days')
      .select('track_id')
      .in('track_id', tracks.map((track) => track.id))
      .is('archived_at', null);

    if (daysError) throw daysError;

    const daysByTrack = (days ?? []).reduce<Record<string, number>>((counts, day) => {
      counts[day.track_id] = (counts[day.track_id] ?? 0) + 1;
      return counts;
    }, {});

    return tracks.map((track) => ({
      ...track,
      days_count: daysByTrack[track.id] ?? 0,
    }));
  }

  async findTrackById(id: string) {
    const { data, error } = await this.supabase
      .from('prayer_tracks')
      .select('*')
      .eq('id', id)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data || null;
  }

  async createTrack(payload: TrackPayload) {
    const { data, error } = await this.supabase
      .from('prayer_tracks')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async updateTrack(id: string, payload: TrackPatchPayload) {
    const { data, error } = await this.supabase
      .from('prayer_tracks')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async archiveTrack(id: string) {
    const { data, error } = await this.supabase
      .from('prayer_tracks')
      .update({
        archived_at: new Date().toISOString(),
        active: false,
        editorial_status: 'archived',
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async isTrackInProgress(trackId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('user_track_progress')
      .select('id')
      .eq('track_id', trackId)
      .in('status', ['in_progress', 'paused'])
      .limit(1);

    if (error) throw error;
    return data.length > 0;
  }

  async isTrackCompletedByUser(trackId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('user_track_progress')
      .select('id')
      .eq('track_id', trackId)
      .eq('status', 'completed')
      .limit(1);

    if (error) throw error;
    return data.length > 0;
  }

  // --- TRACK DAYS ---

  async findDaysByTrackId(trackId: string) {
    const { data, error } = await this.supabase
      .from('prayer_track_days')
      .select('*')
      .eq('track_id', trackId)
      .is('archived_at', null)
      .order('day_number', { ascending: true });

    if (error) throw error;
    return data;
  }

  async findDayById(id: string) {
    const { data, error } = await this.supabase
      .from('prayer_track_days')
      .select('*')
      .eq('id', id)
      .is('archived_at', null)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data || null;
  }

  async createDay(payload: TrackDayPayload) {
    const { data, error } = await this.supabase
      .from('prayer_track_days')
      .insert([payload])
      .select()
      .single();

    if (error) {
      if (error.code === '23505') { // unique_violation
        throw new Error('DAY_DUPLICATED');
      }
      throw error;
    }
    return data;
  }

  async updateDay(id: string, payload: TrackDayPayload) {
    const { data, error } = await this.supabase
      .from('prayer_track_days')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') { // unique_violation
        throw new Error('DAY_DUPLICATED');
      }
      throw error;
    }
    return data;
  }

  async archiveDay(id: string) {
    const { data, error } = await this.supabase
      .from('prayer_track_days')
      .update({ archived_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async isDayCompleted(trackId: string, dayNumber: number): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('user_track_day_completions')
      .select('id')
      .eq('track_id', trackId)
      .eq('day_number', dayNumber)
      .limit(1);

    if (error) throw error;
    return data.length > 0;
  }

  async countDaysForTrack(trackId: string): Promise<number> {
    const { count, error } = await this.supabase
      .from('prayer_track_days')
      .select('*', { count: 'exact', head: true })
      .eq('track_id', trackId)
      .is('archived_at', null);

    if (error) throw error;
    return count || 0;
  }

  async findContentItemsByIds(contentIds: string[]) {
    const uniqueIds = [...new Set(contentIds.filter(Boolean))];
    if (uniqueIds.length === 0) return [];

    const { data, error } = await this.supabase
      .from('content_items')
      .select(
        'id, content_type, active, is_premium, editorial_status, published_at, archived_at',
      )
      .in('id', uniqueIds);

    if (error) throw error;
    return data || [];
  }

  async checkContentType(contentId: string, expectedType: 'audio' | 'video' | 'pdf'): Promise<boolean> {
    if (!contentId) return true;
    const { data, error } = await this.supabase
      .from('content_items')
      .select('content_type')
      .eq('id', contentId)
      .is('archived_at', null)
      .single();
    
    if (error || !data) return false;
    return data.content_type === expectedType;
  }
}

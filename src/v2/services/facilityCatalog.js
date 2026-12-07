import { useCallback, useId, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../lib/supabase';

const PHOTO_BUCKET = 'hoa-facility-gallery';
const PHOTO_LIFETIME = 600;
const SELECT = 'id,name,description,short_description,booking_fee,rate_type,reservation_fee_percent,capacity,operating_hours,location,google_maps_url,amenities,rules,contact,cover_photo_id,photos:hoa_facility_photos!hoa_facility_photos_facility_id_fkey(id,object_path,sort_order)';
const EMPTY = { facilities: [], available: {}, loading: true, error: null };

function photoOrder(a, b) {
  return a.sort_order - b.sort_order || a.id.localeCompare(b.id);
}

export function useFacilityCatalog(subdivisionId, facilityId) {
  const channelId = useId();
  const [data, setData] = useState(EMPTY);
  const reload = useRef(() => {});
  const refresh = useCallback(() => reload.current(true), []);

  useFocusEffect(useCallback(() => {
    if (!subdivisionId) return undefined;
    let active = true;
    let nextRequest = 0;
    let availabilityRequest = 0;
    const signed = new Map();

    async function loadAvailability() {
      const request = ++availabilityRequest;
      const { data: rows, error } = await supabase.rpc('hoa_facility_catalog_availability', {
        p_subdivision: subdivisionId,
      });
      if (!active || request !== availabilityRequest) return;
      setData(current => ({ ...current, available: error ? {} : Object.fromEntries(
        (rows || []).map(row => [row.facility_id, row.available_today])
      ) }));
    }

    async function load(showLoading = false) {
      if (!active) return;
      const request = ++nextRequest;
      if (showLoading) setData(current => ({ ...current, loading: !current.facilities.length, error: null }));
      const availability = loadAvailability().catch(() => {
        if (active) setData(current => ({ ...current, available: {} }));
      });
      try {
        let query = supabase.from('hoa_facilities').select(SELECT)
          .eq('subdivision_id', subdivisionId).eq('active', true).order('name');
        if (facilityId) query = query.eq('id', facilityId);
        const { data: rows, error } = await query;
        if (!active || request !== nextRequest) return;
        if (error) throw error;
        const facilities = (rows || []).map(row => {
          const photos = [...(row.photos || [])].sort(photoOrder);
          return { ...row, photos, cover: photos.find(photo => photo.id === row.cover_photo_id) || photos[0] };
        });
        const paths = facilities.flatMap(facility => {
          const photos = facilityId ? facility.photos : [facility.cover];
          return photos.filter(Boolean).map(photo => photo.object_path);
        });
        const currentPaths = new Set(paths);
        for (const path of signed.keys()) if (!currentPaths.has(path)) signed.delete(path);
        const missing = [...currentPaths].filter(path => (signed.get(path)?.expiresAt || 0) <= Date.now());
        if (missing.length) {
          try {
            const { data: urls } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(missing, PHOTO_LIFETIME);
            if (!active || request !== nextRequest) return;
            const expiresAt = Date.now() + (PHOTO_LIFETIME - 60) * 1000;
            for (const row of urls || []) if (row.signedUrl) signed.set(row.path, { url: row.signedUrl, expiresAt });
          } catch {
            // Keep the facility usable with placeholders if photo signing fails.
          }
        }
        const withUri = photo => photo ? { ...photo, uri: signed.get(photo.object_path)?.url } : null;
        if (!active || request !== nextRequest) return;
        setData(current => ({
          ...current, loading: false, error: null,
          facilities: facilities.map(facility => ({
            ...facility, cover: withUri(facility.cover),
            photos: facilityId ? facility.photos.map(withUri) : [],
          })),
        }));
      } catch {
        if (active && request === nextRequest) setData(current => ({
          ...current, loading: false, error: 'The facilities could not be loaded. Please try again.',
        }));
      }
      await availability;
    }

    reload.current = load;
    load(true);
    const updates = supabase.channel('facility-catalog-' + channelId)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'hoa_facilities',
        filter: facilityId ? 'id=eq.' + facilityId : 'subdivision_id=eq.' + subdivisionId,
      }, () => load())
      .subscribe(status => { if (status === 'SUBSCRIBED') load(); });
    const interval = setInterval(() => load(), 60000);
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') load();
    });
    return () => {
      active = false;
      reload.current = () => {};
      clearInterval(interval);
      appState.remove();
      supabase.removeChannel(updates);
    };
  }, [channelId, subdivisionId, facilityId]));

  return { ...data, refresh };
}

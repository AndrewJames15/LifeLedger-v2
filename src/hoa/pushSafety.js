import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';

/**
 * Best-effort device-specific opt-out before ending an authentication session.
 * Never delete ALL of a person's device registrations: other phones may still
 * belong to that resident. The current device token is cached when opted in.
 */
export async function unregisterCurrentDeviceHOAPush(userId) {
  if (!userId) return false;
  const key = `hoaPush:${userId}`;
  const token = await AsyncStorage.getItem(key);
  if (!token) return false;
  const { error } = await supabase.rpc('hoa_unregister_push_token', { p_token: token });
  if (error) throw error;
  await AsyncStorage.removeItem(key);
  return true;
}

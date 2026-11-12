/**
 * Supabase session storage backed by Android Keystore / iOS Keychain.
 * Chunks values to avoid historical iOS Keychain item-size limitations.
 * Safely migrates a pre-Phase-8 session from AsyncStorage, then removes plaintext.
 * On a native storage failure, do not silently downgrade back to unencrypted storage.
 */
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CHUNK = 1500;
const MAX_PARTS = 64;
const partKey = (key, n) => `${key}.part.${n}`;
const countKey = key => `${key}.chunks`;

async function getEncrypted(key) {
  const countValue = await SecureStore.getItemAsync(countKey(key));
  if (countValue == null) return null;
  const count = Number(countValue);
  if (!Number.isSafeInteger(count) || count < 1 || count > MAX_PARTS) {
    throw new Error('Saved session metadata is invalid. Please sign in again.');
  }
  const chunks = [];
  for (let n=0;n<count;n++) {
    const part = await SecureStore.getItemAsync(partKey(key,n));
    if (part == null) throw new Error('Saved session is incomplete. Please sign in again.');
    chunks.push(part);
  }
  return chunks.join('');
}

export const secureAuthStorage = {
  async getItem(key) {
    const encrypted = await getEncrypted(key);
    if (encrypted != null) return encrypted;
    const legacy = await AsyncStorage.getItem(key);
    if (legacy == null) return null;
    await secureAuthStorage.setItem(key, legacy); // remove legacy only AFTER secure write succeeds
    return legacy;
  },
  async setItem(key, value) {
    if (typeof value !== 'string') throw new TypeError('Session must be a string');
    const count = Math.max(1, Math.ceil(value.length / CHUNK));
    if (count > MAX_PARTS) throw new Error('Session exceeds encrypted storage capacity');
    const old = await SecureStore.getItemAsync(countKey(key));
    const oldCount = Number(old) || 0;
    for (let n=0;n<count;n++)
      await SecureStore.setItemAsync(partKey(key,n),value.slice(n*CHUNK,(n+1)*CHUNK));
    await SecureStore.setItemAsync(countKey(key),String(count));
    for (let n=count;n<Math.min(oldCount,MAX_PARTS);n++)
      await SecureStore.deleteItemAsync(partKey(key,n));
    await AsyncStorage.removeItem(key);
  },
  async removeItem(key) {
    const count = Number(await SecureStore.getItemAsync(countKey(key))) || 0;
    await SecureStore.deleteItemAsync(countKey(key));
    for (let n=0;n<Math.min(count,MAX_PARTS);n++)
      await SecureStore.deleteItemAsync(partKey(key,n));
    await AsyncStorage.removeItem(key);
  },
};

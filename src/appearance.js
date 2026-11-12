import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'lifeledger:appearance:v1';
// 'system' remains an internal first-launch default, not a user-facing third option.
export const APPEARANCE_CHOICES = ['system', 'light', 'dark'];
export const resolveAppearance = (choice, system) =>
  choice === 'dark' || (choice !== 'light' && system === 'dark') ? 'dark' : 'light';

// Serialize preference writes so rapid toggles cannot finish out of order.
let lastWrite = Promise.resolve();
let selectionRevision = 0;

/** Appearance is a device-only setting; it must update immediately, without waiting for disk I/O. */
export const useAppearance = create((set, get) => ({
  choice: 'system',
  ready: false,
  hydrate: async () => {
    const revisionAtStart = selectionRevision;
    try {
      const saved = await AsyncStorage.getItem(KEY);
      // Do not overwrite a theme the user selected while storage was loading.
      if (selectionRevision === revisionAtStart && !get().ready) {
        set({ choice: APPEARANCE_CHOICES.includes(saved) ? saved : 'system', ready: true });
      }
    } catch {
      if (selectionRevision === revisionAtStart && !get().ready) {
        set({ choice: 'system', ready: true });
      }
    }
  },
  select: (choice) => {
    if (!APPEARANCE_CHOICES.includes(choice)) {
      return Promise.reject(new Error('Invalid display mode'));
    }
    selectionRevision += 1;
    set({ choice, ready: true });
    lastWrite = lastWrite.catch(() => {}).then(() => AsyncStorage.setItem(KEY, choice));
    return lastWrite;
  },
}));

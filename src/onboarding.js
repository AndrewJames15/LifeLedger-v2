import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const keyFor = (userId) => `lifeledger:onboarded:v2:${userId}`;

export const useOnboarding = create((set) => ({
  checked: false,        // have we finished reading the stored flag yet?
  needsOnboarding: false,

  /** Call once a session exists. */
  check: async (userId) => {
    if (!userId) return;
    const seen = await AsyncStorage.getItem(keyFor(userId));
    set({ checked: true, needsOnboarding: !seen });
  },

  /** Called when the walkthrough is finished or skipped. */
  complete: async (userId) => {
    if (userId) await AsyncStorage.setItem(keyFor(userId), '1');
    set({ needsOnboarding: false });
  },

  /** Lets Settings → "Replay walkthrough" bring it back up from anywhere. */
  replay: () => set({ needsOnboarding: true }),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { FILIPINO } from './filipino';

const PREFERENCE_KEY = 'lifeledger:language:v1';
export const LANGUAGES = [
  ['en', 'English'],
  ['fil', 'Filipino (Tagalog)'],
];
const supported = value => LANGUAGES.some(([code]) => code === value);
let revision = 0;
let lastWrite = Promise.resolve();

export const useLanguage = create((set, get) => ({
  choice: 'en',
  ready: false,
  hydrate: async () => {
    const startRevision = revision;
    let saved;
    try {
      saved = await AsyncStorage.getItem(PREFERENCE_KEY);
    } catch {
      // English also covers a first launch when device storage is unavailable.
    }
    if (!get().ready && revision === startRevision) {
      set({ choice: supported(saved) ? saved : 'en', ready: true });
    }
  },
  select: async choice => {
    if (!supported(choice)) return;
    revision += 1;
    set({ choice, ready: true });
    lastWrite = lastWrite.catch(() => {}).then(() => AsyncStorage.setItem(PREFERENCE_KEY, choice));
    await lastWrite;
  },
}));

export const displayLocale = () => useLanguage.getState().choice === 'fil' ? 'fil-PH' : 'en-PH';

export function translate(english, values) {
  const text = useLanguage.getState().choice === 'fil' && Object.hasOwn(FILIPINO, english)
    ? FILIPINO[english] : english;
  return values ? text.replace(/\{(\w+)\}/g, (token, key) =>
    Object.hasOwn(values, key) ? String(values[key]) : token) : text;
}

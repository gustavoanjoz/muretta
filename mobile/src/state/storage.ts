import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

/** Armazenamento das stores persistidas (AsyncStorage, só no aparelho). */
export const appStorage = createJSONStorage(() => AsyncStorage);

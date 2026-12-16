import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { useBackend } from './backend';
import { deleteAvatar, uploadAvatar } from './session';
import { snackbar } from './snackbar';
import { appStorage } from './storage';

type AvatarState = { localUri: string | null; setLocalUri: (uri: string | null) => void };

/** Foto do perfil guardada no aparelho (sem sessão) ou só como cópia local da que está na conta. */
export const useAvatar = create<AvatarState>()(
  persist((set) => ({ localUri: null, setLocalUri: (localUri) => set({ localUri }) }), { name: 'avatar', storage: appStorage }),
);

/** Escolhe a foto (galeria ou câmera), recorta em quadrado, reduz para 512 px em JPEG e envia para a conta. */
export async function pickAvatar(source: 'camera' | 'library'): Promise<void> {
  const permission = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    snackbar.show(source === 'camera' ? 'Sem permissão para a câmera' : 'Sem permissão para as fotos', { tone: 'error' });
    return;
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 };
  const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets[0]) return;
  const small = await ImageManipulator.manipulateAsync(result.assets[0].uri, [{ resize: { width: 512, height: 512 } }], {
    compress: 0.7,
    format: ImageManipulator.SaveFormat.JPEG,
  });
  useAvatar.getState().setLocalUri(small.uri);
  if (!useBackend.getState().token) {
    snackbar.show('Foto atualizada', { tone: 'success' });
    return;
  }
  try {
    await uploadAvatar(small.uri);
    snackbar.show('Foto salva na sua conta', { tone: 'success' });
  } catch {
    snackbar.show('Foto salva no aparelho, mas não deu para enviar à nuvem', { tone: 'error' });
  }
}

export async function removeAvatar(): Promise<void> {
  useAvatar.getState().setLocalUri(null);
  if (useBackend.getState().token) await deleteAvatar();
}

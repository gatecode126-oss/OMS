import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { toast } from '../../shared/components/Toast';
import { countDownload, VaultDocument } from './api';

/** Fetches the file to cache and hands it to the system open/share sheet. */
export const openDocument = async (doc: VaultDocument, name: string) => {
  const url = doc.fileUrl || '';
  if (!/^(data:|https?:\/\/)/.test(url)) return toast.info('No file is attached to this document.');
  try {
    const ext = (doc.type || 'bin').toLowerCase();
    const safe = name.replace(/[^\w.-]+/g, '_');
    const uri = `${FileSystem.cacheDirectory}${safe.toLowerCase().endsWith(`.${ext}`) ? safe : `${safe}.${ext}`}`;
    if (url.startsWith('data:')) {
      await FileSystem.writeAsStringAsync(uri, url.slice(url.indexOf(',') + 1), { encoding: FileSystem.EncodingType.Base64 });
    } else {
      const res = await FileSystem.downloadAsync(url, uri);
      if (res.status !== 200) throw new Error(`Download failed (${res.status})`);
    }
    await Sharing.shareAsync(uri);
    countDownload(doc.id).catch(() => {});
  } catch (err: any) {
    toast.error(err?.message || 'Could not open the document.');
  }
};

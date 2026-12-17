import { Capacitor, registerPlugin } from '@capacitor/core';
import { suppressAppOpenOnce } from './ads.js';
import { saveWebExport, listWebExports, deleteWebExport } from './storage.js';

const isNative = Capacitor.isNativePlatform();
const GalleryPlugin = isNative ? registerPlugin('GallerySaver') : null;

function uint8ToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function saveVideoDirectToGallery(blob, filename, meta = {}, onProgress) {
  const mimeType = (blob.type || 'video/mp4').split(';')[0];

  if (isNative && GalleryPlugin) {
    const start = await GalleryPlugin.beginVideoSave({ filename, mimeType });
    const sessionId = start.sessionId;
    try {
      const CHUNK_SIZE = 512 * 1024; // 512 KB chunks — zero OOM, zero freeze!
      const total = blob.size;
      let offset = 0;
      while (offset < total) {
        const end = Math.min(total, offset + CHUNK_SIZE);
        const ab = await blob.slice(offset, end).arrayBuffer();
        const b64 = uint8ToBase64(new Uint8Array(ab));
        await GalleryPlugin.appendVideoChunk({ sessionId, base64Chunk: b64 });
        offset = end;
        if (onProgress) onProgress(offset / Math.max(1, total));
      }
      const res = await GalleryPlugin.finishVideoSave({ sessionId });
      return {
        ...res,
        isNative: true,
        album: res.album || 'Movies/MobileCutPro',
        duration: meta.duration || 0,
        thumbnail: meta.thumbnail || null,
      };
    } catch (err) {
      try { await GalleryPlugin.abortVideoSave({ sessionId }); } catch {}
      throw err;
    }
  }

  // Browser fallback: store in IndexedDB + trigger standard download
  const id = `web_${Date.now()}`;
  const rec = {
    id,
    uri: id,
    name: filename,
    size: blob.size,
    duration: Math.round((meta.duration || 0) * 1000),
    dateAdded: Date.now(),
    mimeType,
    width: meta.width || 1080,
    height: meta.height || 1920,
    thumbnail: meta.thumbnail || null,
    blob,
    isWeb: true,
  };
  await saveWebExport(rec);
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch {}
  if (onProgress) onProgress(1);
  return { success: true, uri: id, name: filename, size: blob.size, mimeType, album: 'Downloads (Browser)', isNative: false };
}

export async function listGalleryVideos() {
  if (isNative && GalleryPlugin) {
    try {
      await GalleryPlugin.requestGalleryPermission();
      const res = await GalleryPlugin.listSavedVideos();
      return Array.isArray(res?.videos) ? res.videos : [];
    } catch (e) {
      console.warn('[gallery] list error:', e?.message);
      return [];
    }
  }
  return listWebExports();
}

export async function deleteGalleryVideo(item) {
  if (isNative && GalleryPlugin) {
    await suppressAppOpenOnce();
    const res = await GalleryPlugin.deleteSavedVideo({ uri: item.uri });
    return !!res?.deleted;
  }
  await deleteWebExport(item.id || item.uri);
  return true;
}

export async function shareGalleryVideo(item) {
  if (isNative && GalleryPlugin) {
    await suppressAppOpenOnce();
    await GalleryPlugin.shareSavedVideo({ uri: item.uri, mimeType: item.mimeType || 'video/mp4' });
    return true;
  }
  if (item.blob && navigator.share) {
    const f = new File([item.blob], item.name, { type: item.mimeType || 'video/mp4' });
    if (navigator.canShare?.({ files: [f] })) {
      await navigator.share({ files: [f], title: item.name });
      return true;
    }
  }
  return false;
}

export async function playGalleryVideo(item) {
  if (isNative && GalleryPlugin) {
    await suppressAppOpenOnce();
    await GalleryPlugin.playSavedVideo({ uri: item.uri, mimeType: item.mimeType || 'video/mp4' });
    return { external: true };
  }
  return { external: false, blobUrl: item.blob ? URL.createObjectURL(item.blob) : null };
}

export async function openDeviceGallery() {
  if (isNative && GalleryPlugin) {
    await suppressAppOpenOnce();
    await GalleryPlugin.openGallery();
  }
}

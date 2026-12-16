import type { MediaType } from '@/types/database';

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  mediaType: MediaType;
  thumbnailUrl?: string;
}

interface SignResponse {
  cloudName: string;
  apiKey?: string;
  timestamp?: number;
  signature?: string;
  folder: string;
  transformation?: string;
  uploadPreset?: string;
  mode: 'signed' | 'unsigned';
}

const MAX_IMAGE_INPUT_BYTES = 15 * 1024 * 1024; // 15 MB raw max before compression
const MAX_VIDEO_BYTES = 40 * 1024 * 1024; // 40 MB max clip size to save storage

async function compressImageFile(file: File, folder: string): Promise<File> {
  if (
    typeof window === 'undefined' ||
    file.type === 'image/gif' ||
    file.type === 'image/svg+xml'
  ) {
    return file;
  }

  const maxDim =
    folder.includes('avatars') || folder.includes('opponents') ? 800 : 1600;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const targetW = Math.max(1, Math.round(bitmap.width * scale));
    const targetH = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.82)
    );

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'upload';
    return new File([blob], `${baseName}.webp`, {
      type: blob.type || 'image/webp',
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

export async function uploadToCloudinary(
  file: File,
  folder = 'interxi-fc',
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
  const isVideo = file.type.startsWith('video/');
  const resourceType: MediaType = isVideo ? 'video' : 'image';

  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    throw new Error(
      'El video supera los 40 MB. Recórtalo o comprímelo un poco para ahorrar espacio.'
    );
  }

  if (!isVideo && file.size > MAX_IMAGE_INPUT_BYTES) {
    throw new Error('La imagen supera el límite de 15 MB.');
  }

  const preparedFile = isVideo ? file : await compressImageFile(file, folder);

  const signRes = await fetch('/api/cloudinary/sign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder, resourceType }),
  });

  if (!signRes.ok) {
    const errBody = await signRes.json().catch(() => ({}));
    throw new Error(
      errBody.error || 'No se pudo autorizar la subida del archivo.'
    );
  }

  const signData: SignResponse = await signRes.json();

  const formData = new FormData();
  formData.append('file', preparedFile);
  formData.append('folder', signData.folder);

  if (
    signData.mode === 'signed' &&
    signData.signature &&
    signData.apiKey &&
    signData.timestamp
  ) {
    formData.append('api_key', signData.apiKey);
    formData.append('timestamp', String(signData.timestamp));
    if (signData.transformation) {
      formData.append('transformation', signData.transformation);
    }
    formData.append('signature', signData.signature);
  } else if (signData.uploadPreset) {
    formData.append('upload_preset', signData.uploadPreset);
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${signData.cloudName}/${resourceType}/upload`;

  const responseData = await new Promise<{
    secure_url: string;
    public_id: string;
    resource_type: string;
  }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(json);
        } else {
          reject(new Error(json?.error?.message || 'Error al subir el archivo'));
        }
      } catch {
        reject(new Error('Respuesta inválida del servidor multimedia'));
      }
    };

    xhr.onerror = () => reject(new Error('Error de red al subir el archivo'));
    xhr.send(formData);
  });

  const thumbnailUrl = isVideo
    ? responseData.secure_url.replace(/\.(mp4|mov|webm|mkv)$/i, '.jpg')
    : undefined;

  return {
    url: responseData.secure_url,
    publicId: responseData.public_id,
    mediaType: resourceType,
    thumbnailUrl,
  };
}

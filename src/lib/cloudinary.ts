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
  uploadPreset?: string;
  mode: 'signed' | 'unsigned';
}

export async function uploadToCloudinary(
  file: File,
  folder = 'interxi-fc',
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
  const isVideo = file.type.startsWith('video/');
  const resourceType: MediaType = isVideo ? 'video' : 'image';

  const signRes = await fetch('/api/cloudinary/sign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder, resourceType }),
  });

  if (!signRes.ok) {
    const errBody = await signRes.json().catch(() => ({}));
    throw new Error(
      errBody.error ||
        'No se pudo autorizar la subida a Cloudinary. Revisa las variables de entorno.'
    );
  }

  const signData: SignResponse = await signRes.json();

  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', signData.folder);

  if (signData.mode === 'signed' && signData.signature && signData.apiKey && signData.timestamp) {
    formData.append('api_key', signData.apiKey);
    formData.append('timestamp', String(signData.timestamp));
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
          reject(new Error(json?.error?.message || 'Error al subir archivo a Cloudinary'));
        }
      } catch {
        reject(new Error('Respuesta inválida de Cloudinary'));
      }
    };

    xhr.onerror = () => reject(new Error('Error de red al conectar con Cloudinary'));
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

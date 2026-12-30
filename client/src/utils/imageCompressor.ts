import { JournalPhoto } from '../types';

/**
 * Compresses an uploaded image directly in the browser using HTML5 Canvas.
 * Reduces dimensions to at most maxDimension px and encodes in WebP/JPEG
 * so travel journal photos become dramatically lighter before upload.
 */
export async function compressTravelPhoto(
  file: File,
  options?: { maxDimension?: number; quality?: number }
): Promise<JournalPhoto> {
  const maxDimension = options?.maxDimension ?? 1200;
  const quality = options?.quality ?? 0.72;

  const originalBytes = file.size;

  const imageBitmap = await loadImageFromFile(file);
  const { width: targetWidth, height: targetHeight } = computeResizedDimensions(
    imageBitmap.width,
    imageBitmap.height,
    maxDimension
  );

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível inicializar a compressão da imagem.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);

  // Prefer WebP when supported; fall back cleanly to JPEG
  let dataUrl = canvas.toDataURL('image/webp', quality);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  const compressedBytes = estimateDataUrlBytes(dataUrl);

  return {
    dataUrl,
    caption: file.name.replace(/\.[^.]+$/, ''),
    originalBytes,
    compressedBytes,
    width: targetWidth,
    height: targetHeight,
  };
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Falha ao ler a foto selecionada.'));
    reader.readAsDataURL(file);
  });
}

function computeResizedDimensions(width: number, height: number, maxDim: number) {
  if (width <= maxDim && height <= maxDim) {
    return { width, height };
  }
  const ratio = Math.min(maxDim / width, maxDim / height);
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

function estimateDataUrlBytes(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] ?? '';
  return Math.round((base64.length * 3) / 4);
}

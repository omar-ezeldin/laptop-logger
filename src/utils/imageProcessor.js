function computeScaledSize(srcWidth, srcHeight, maxEdge) {
  if (!srcWidth || !srcHeight) return { width: maxEdge, height: maxEdge };
  const longest = Math.max(srcWidth, srcHeight);
  if (longest <= maxEdge) {
    return { width: srcWidth, height: srcHeight };
  }
  const ratio = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(srcWidth * ratio)),
    height: Math.max(1, Math.round(srcHeight * ratio)),
  };
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to encode image canvas'));
        }
      },
      mimeType,
      quality
    );
  });
}

async function decodeImageSource(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode selected image file'));
    };
    img.src = url;
  });
}

function renderResizedCanvas(source, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

export async function processImageFile(file) {
  const decoded = await decodeImageSource(file);
  try {
    const fullDims = computeScaledSize(decoded.width, decoded.height, 1440);
    const thumbDims = computeScaledSize(decoded.width, decoded.height, 360);

    const fullCanvas = renderResizedCanvas(decoded.source, fullDims.width, fullDims.height);
    const thumbCanvas = renderResizedCanvas(decoded.source, thumbDims.width, thumbDims.height);

    const [blob, thumbBlob] = await Promise.all([
      canvasToBlob(fullCanvas, 'image/jpeg', 0.82),
      canvasToBlob(thumbCanvas, 'image/jpeg', 0.75),
    ]);

    return {
      blob,
      thumbBlob,
      width: fullDims.width,
      height: fullDims.height,
      mimeType: 'image/jpeg',
    };
  } finally {
    decoded.cleanup();
  }
}

export async function blobToDataUrl(blob) {
  if (!blob) return '';
  if (typeof blob.arrayBuffer === 'function') {
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    const mime = blob.type || 'image/jpeg';
    return `data:${mime};base64,${btoa(binary)}`;
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Failed to read blob'));
    reader.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl) {
  if (!dataUrl) return null;
  const parts = String(dataUrl).split(',');
  if (parts.length < 2) return null;
  const header = parts[0];
  const base64 = parts[1];
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

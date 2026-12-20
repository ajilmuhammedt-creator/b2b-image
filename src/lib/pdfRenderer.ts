import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// Use bundled worker with CDN fallback
pdfjsLib.GlobalWorkerOptions.workerSrc =
  pdfWorker || `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

export async function renderPdfToImage(file: File): Promise<{
  imageDataUrl: string;
  extractedText: string;
}> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const page = await pdf.getPage(1);

  // Extract textual elements across first 3 pages if available
  let extractedText = '';
  const numPages = Math.min(pdf.numPages || 1, 3);
  for (let i = 1; i <= numPages; i++) {
    try {
      const p = await pdf.getPage(i);
      const textContent = await p.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str || '')
        .filter(Boolean)
        .join(' ')
        .trim();
      if (pageText) {
        extractedText += (extractedText ? '\n\n' : '') + `[Page ${i}]: ${pageText}`;
      }
    } catch (textErr) {
      console.warn(`PDF page ${i} text extraction note:`, textErr);
    }
  }

  // High-resolution rendering scale: target ~3000px on the longest side (at least 2x previous scale)
  // so small specification labels (like "198mm", "41mm") remain crisp and readable for Vision AI.
  // Never shrink the page below 2000px on the longest side.
  const initialViewport = page.getViewport({ scale: 1.0 });
  const longestSide = Math.max(initialViewport.width, initialViewport.height);
  const targetMaxDim = 3000;
  let scale = longestSide > 0 ? targetMaxDim / longestSide : 3.5;
  if (longestSide * scale < 2000) {
    scale = 2000 / (longestSide || 1);
  }
  // Clamp between 2.0 and 4.5
  scale = Math.min(4.5, Math.max(2.0, scale));

  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Canvas 2D context not available.');
  }

  // Paint clean white background first so transparent PDF vector layers don't render black
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: context,
    canvas,
    viewport,
  } as any).promise;

  // Use image/jpeg at 0.88 quality: produces pin-sharp text for small labels while keeping payload lightweight (<800 KB)
  const imageDataUrl = canvas.toDataURL('image/jpeg', 0.88);
  return { imageDataUrl, extractedText };
}

export function cropImageByBox(
  sourceDataUrl: string,
  box: { ymin: number; xmin: number; ymax: number; xmax: number }
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const rawX = box.xmin * img.width;
      const rawY = box.ymin * img.height;
      const rawW = (box.xmax - box.xmin) * img.width;
      const rawH = (box.ymax - box.ymin) * img.height;

      // Generous 5% padding around product
      const padX = rawW * 0.05;
      const padY = rawH * 0.05;

      const x = Math.max(0, rawX - padX);
      const y = Math.max(0, rawY - padY);
      const w = Math.min(img.width - x, rawW + padX * 2);
      const h = Math.min(img.height - y, rawH + padY * 2);

      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(sourceDataUrl);

      // Clean white background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, x, y, w, h, 0, 0, w, h);

      resolve(canvas.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => resolve(sourceDataUrl);
    img.src = sourceDataUrl;
  });
}

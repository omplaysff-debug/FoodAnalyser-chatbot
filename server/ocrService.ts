import { createWorker } from 'tesseract.js';
import { preprocessImageForOcr } from './imageProcessing.ts';

export interface OcrResult {
  extractedText: string;
  confidence: number;
  width: number;
  height: number;
}

export async function extractTextFromImageBuffer(imageBuffer: Buffer): Promise<OcrResult> {
  try {
    const { processedBuffer, width, height } = await preprocessImageForOcr(imageBuffer);
    const worker = await createWorker('eng');
    try {
      const result = await Promise.race([
        worker.recognize(processedBuffer),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('OCR timeout')), 15000)
        ),
      ]);

      const cleaned = (result.data.text || '')
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

      return {
        extractedText: cleaned,
        confidence: Math.round(result.data.confidence || 0),
        width,
        height,
      };
    } finally {
      await worker.terminate().catch(() => {});
    }
  } catch (err) {
    console.warn('[OCR fallback] Skipping Tesseract OCR:', err instanceof Error ? err.message : err);
    return {
      extractedText: '',
      confidence: 0,
      width: 0,
      height: 0,
    };
  }
}

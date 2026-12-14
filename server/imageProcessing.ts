import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/x-png',
  'image/webp',
  'image/avif',
  'image/heic',
  'image/heif',
  'image/bmp',
  'image/gif',
]);

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB

export function extensionForMime(mimeType: string): string {
  switch (mimeType.toLowerCase()) {
    case 'image/png':
    case 'image/x-png':
      return '.png';
    case 'image/webp':
      return '.webp';
    case 'image/jpeg':
    case 'image/jpg':
    case 'image/pjpeg':
    default:
      return '.jpg';
  }
}

export function validateImageUpload(file: { mimetype: string; size: number; originalname?: string }): void {
  const mime = (file.mimetype || '').toLowerCase();
  const ext = path.extname(file.originalname || '').toLowerCase();
  const validExt = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.heic', '.heif', '.bmp', '.gif'].includes(ext);

  if (!ALLOWED_MIME_TYPES.has(mime) && !mime.startsWith('image/') && !validExt) {
    throw new Error('Unsupported file type. Please upload an image file (JPG, PNG, WEBP, HEIC, or AVIF).');
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image file must be larger than 0 bytes and under 15 MB.');
  }
}

export function saveUploadedBuffer(buffer: Buffer, mimeType: string): {
  filename: string;
  absolutePath: string;
  publicUrl: string;
} {
  const ext = extensionForMime(mimeType);
  const filename = `${crypto.randomUUID()}${ext}`;
  const absolutePath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(absolutePath, buffer);
  return {
    filename,
    absolutePath,
    publicUrl: `/uploads/${filename}`,
  };
}

export async function saveNormalizedImageUpload(
  buffer: Buffer,
  mimeType: string
): Promise<{
  filename: string;
  absolutePath: string;
  publicUrl: string;
  buffer: Buffer;
  mimeType: string;
}> {
  const lower = (mimeType || '').toLowerCase();
  try {
    let targetExt = '.jpg';
    let targetMime = 'image/jpeg';
    let outBuffer: Buffer;

    const pipeline = sharp(buffer, { failOn: 'none' })
      .rotate()
      .resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true });

    if (lower === 'image/png' || lower === 'image/x-png') {
      targetExt = '.png';
      targetMime = 'image/png';
      outBuffer = await pipeline.png({ compressionLevel: 8 }).toBuffer();
    } else if (lower === 'image/webp') {
      targetExt = '.webp';
      targetMime = 'image/webp';
      outBuffer = await pipeline.webp({ quality: 88 }).toBuffer();
    } else {
      outBuffer = await pipeline.jpeg({ quality: 88, mozjpeg: true }).toBuffer();
    }

    const filename = `${crypto.randomUUID()}${targetExt}`;
    const absolutePath = path.join(UPLOADS_DIR, filename);
    fs.writeFileSync(absolutePath, outBuffer);

    return {
      filename,
      absolutePath,
      publicUrl: `/uploads/${filename}`,
      buffer: outBuffer,
      mimeType: targetMime,
    };
  } catch {
    if (
      lower === 'image/jpeg' ||
      lower === 'image/jpg' ||
      lower === 'image/pjpeg' ||
      lower === 'image/png' ||
      lower === 'image/x-png' ||
      lower === 'image/webp'
    ) {
      const saved = saveUploadedBuffer(buffer, lower);
      return {
        ...saved,
        buffer,
        mimeType: lower === 'image/x-png' ? 'image/png' : lower === 'image/pjpeg' ? 'image/jpeg' : lower,
      };
    }
    throw new Error(
      'Unable to process this image file. Please try uploading a standard JPG, PNG, or WEBP image.'
    );
  }
}

export function resolveSafeUploadPath(publicUrl: string): string | null {
  if (!publicUrl.startsWith('/uploads/')) {
    return null;
  }
  const filename = path.basename(publicUrl);
  if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(filename)) {
    return null;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  if (!fs.existsSync(resolved)) {
    return null;
  }
  return resolved;
}

export function removeUploadIfExists(publicUrl: string): void {
  const resolved = resolveSafeUploadPath(publicUrl);
  if (resolved && fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved);
    } catch {
      // Ignore cleanup failure
    }
  }
}

export async function prepareImageForGemini(inputBuffer: Buffer): Promise<{
  buffer: Buffer;
  mimeType: string;
}> {
  const buffer = await sharp(inputBuffer)
    .rotate()
    .resize({ width: 1500, height: 1500, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();

  return {
    buffer,
    mimeType: 'image/jpeg',
  };
}

export async function preprocessImageForOcr(inputBuffer: Buffer): Promise<{
  processedBuffer: Buffer;
  width: number;
  height: number;
}> {
  const image = sharp(inputBuffer).rotate();
  const metadata = await image.metadata();
  const origWidth = metadata.width ?? 1000;

  let pipeline = image;
  if (origWidth < 900) {
    pipeline = pipeline.resize({ width: 1200, withoutEnlargement: false });
  } else if (origWidth > 1600) {
    pipeline = pipeline.resize({ width: 1600, withoutEnlargement: true });
  }

  const processedBuffer = await pipeline
    .grayscale()
    .normalize()
    .sharpen({ sigma: 1.0 })
    .png()
    .toBuffer();

  const outMeta = await sharp(processedBuffer).metadata();
  return {
    processedBuffer,
    width: outMeta.width ?? origWidth,
    height: outMeta.height ?? (metadata.height ?? 1000),
  };
}

export async function generateSampleFoodLabelPng(variant: 'noodles' | 'cookies' | 'granola'): Promise<{
  buffer: Buffer;
  mimeType: string;
}> {
  const configs = {
    noodles: {
      brand: 'SunHarvest Foods',
      title: 'Classic Masala Instant Noodles',
      serving: 'Serving Size: 70 g (1 pack)',
      ingredients:
        'Refined Wheat Flour (Maida), Palm Oil, Iodized Salt, Wheat Gluten, Thickener (INS 412), Acidity Regulators (INS 501(i), INS 500(i)), Flavour Enhancer (INS 621, INS 635), Onion Powder, Garlic Powder, Red Chilli, Turmeric, Sugar, Hydrolyzed Soy Protein, Caramel Colour (INS 150d), Antioxidant (INS 319).',
      allergens: 'ALLERGENS: Contains Wheat, Gluten, Soy. May contain traces of Milk and Mustard.',
      rows: [
        ['Energy', '318 kcal'],
        ['Protein', '6.8 g'],
        ['Total Carbohydrates', '45.2 g'],
        ['Total Sugar', '2.4 g'],
        ['Added Sugar', '1.5 g'],
        ['Dietary Fibre', '2.1 g'],
        ['Total Fat', '12.1 g'],
        ['Saturated Fat', '5.8 g'],
        ['Trans Fat', '0.1 g'],
        ['Sodium', '860 mg'],
      ],
    },
    cookies: {
      brand: 'BakeCraft India',
      title: 'Choco-Chip Digestive Biscuits',
      serving: 'Serving Size: 30 g (3 biscuits)',
      ingredients:
        'Whole Wheat Flour (38%), Sugar, Refined Palmolein Oil, Dark Chocolate Chips (12%) [Sugar, Cocoa Solids, Cocoa Butter, Emulsifier (INS 322 Soy Lecithin)], Invert Sugar Syrup, Raising Agents (INS 500(ii), INS 503(ii)), Skimmed Milk Powder, Maltodextrin, Iodized Salt, Artificial Flavouring (Vanilla).',
      allergens: 'ALLERGENS: Contains Wheat, Gluten, Milk, Soy. Manufactured in a facility that handles Peanuts and Tree Nuts.',
      rows: [
        ['Energy', '146 kcal'],
        ['Protein', '2.1 g'],
        ['Total Carbohydrates', '20.4 g'],
        ['Total Sugar', '7.8 g'],
        ['Added Sugar', '7.2 g'],
        ['Dietary Fibre', '1.4 g'],
        ['Total Fat', '6.2 g'],
        ['Saturated Fat', '3.1 g'],
        ['Trans Fat', '0.0 g'],
        ['Sodium', '105 mg'],
      ],
    },
    granola: {
      brand: 'GreenValley Naturals',
      title: 'High-Protein Almond & Oat Crunch',
      serving: 'Serving Size: 45 g (1/2 cup)',
      ingredients:
        'Rolled Oats (54%), Roasted Almonds (14%), Soy Protein Crisp (Soy Protein Isolate, Tapioca Starch), Honey, Chickpea Flour, Chicory Root Fibre, Cold-Pressed Sunflower Oil, Pumpkin Seeds, Cinnamon, Sea Salt, Natural Tocopherols (INS 306).',
      allergens: 'ALLERGENS: Contains Tree Nuts (Almonds), Soy, Oats (may contain Gluten).',
      rows: [
        ['Energy', '192 kcal'],
        ['Protein', '9.2 g'],
        ['Total Carbohydrates', '23.0 g'],
        ['Total Sugar', '4.8 g'],
        ['Added Sugar', '3.9 g'],
        ['Dietary Fibre', '4.6 g'],
        ['Total Fat', '6.8 g'],
        ['Saturated Fat', '0.9 g'],
        ['Trans Fat', '0.0 g'],
        ['Sodium', '85 mg'],
      ],
    },
  };

  const c = configs[variant];
  const rowSvg = c.rows
    .map(([label, val], idx) => {
      const y = 398 + idx * 36;
      return `
        <line x1="56" y1="${y - 24}" x2="844" y2="${y - 24}" stroke="#d4d4d8" stroke-width="1" />
        <text x="64" y="${y}" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" fill="#18181b">${label}</text>
        <text x="836" y="${y}" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="bold" text-anchor="end" fill="#09090b">${val}</text>
      `;
    })
    .join('');

  // Wrap long ingredient text cleanly into 4 lines
  const words = c.ingredients.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > 78) {
      lines.push(current.trim());
      current = w;
    } else {
      current += ' ' + w;
    }
  }
  if (current.trim()) lines.push(current.trim());

  const ingLinesSvg = lines
    .slice(0, 6)
    .map(
      (line, idx) =>
        `<text x="56" y="${178 + idx * 24}" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" fill="#27272a">${line
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')}</text>`
    )
    .join('');

  const svg = `
  <svg width="900" height="820" xmlns="http://www.w3.org/2000/svg">
    <rect width="900" height="820" fill="#ffffff" />
    <rect x="28" y="28" width="844" height="764" rx="14" fill="#fafafa" stroke="#18181b" stroke-width="3" />
    <text x="56" y="72" font-family="DejaVu Sans, Arial, sans-serif" font-size="18" font-weight="bold" fill="#166534">${c.brand}</text>
    <text x="56" y="108" font-family="DejaVu Sans, Arial, sans-serif" font-size="28" font-weight="bold" fill="#09090b">${c.title.replace(/&/g, '&amp;')}</text>
    <text x="56" y="148" font-family="DejaVu Sans, Arial, sans-serif" font-size="17" font-weight="bold" fill="#09090b">INGREDIENTS:</text>
    ${ingLinesSvg}
    <rect x="56" y="324" width="788" height="32" fill="#f4f4f5" />
    <text x="64" y="346" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" font-weight="bold" fill="#09090b">NUTRITION FACTS — ${c.serving}</text>
    ${rowSvg}
    <text x="56" y="772" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="bold" fill="#991b1b">${c.allergens}</text>
  </svg>
  `;

  const buffer = await sharp(Buffer.from(svg)).png().toBuffer();
  return { buffer, mimeType: 'image/png' };
}

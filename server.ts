import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import {
  clearChatHistory,
  createUser,
  deleteFoodAnalysisById,
  getDashboardSummary,
  getFoodAnalysisById,
  getUserByEmail,
  getUserById,
  getUserByUsername,
  insertChatMessage,
  insertFoodAnalysis,
  insertProductComparison,
  listChatHistory,
  listFoodAnalyses,
  listRecentComparisons,
} from './server/db.ts';
import {
  type AuthenticatedRequest,
  attachOptionalAuth,
  createAuthToken,
  hashPassword,
  requireAuth,
  verifyPassword,
} from './server/auth.ts';
import {
  getSupabaseClient,
  syncChatMessageToSupabase,
  syncComparisonToSupabase,
  syncFoodAnalysisToSupabase,
  syncUserLoginToSupabase,
  syncUserSignupToSupabase,
} from './server/supabaseSync.ts';
import {
  GeminiServiceError,
  analyzeFoodLabelWithGemini,
  chatWithFoodLensAssistant,
  compareProductsWithGemini,
} from './server/geminiService.ts';
import {
  MAX_IMAGE_BYTES,
  UPLOADS_DIR,
  generateSampleFoodLabelPng,
  removeUploadIfExists,
  resolveSafeUploadPath,
  saveNormalizedImageUpload,
  saveUploadedBuffer,
  validateImageUpload,
} from './server/imageProcessing.ts';
import { extractTextFromImageBuffer } from './server/ocrService.ts';

const PORT = 3000;
const app = express();

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(attachOptionalAuth);

// Safely serve uploaded food label images
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    index: false,
    dotfiles: 'deny',
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 2,
  },
});

function inferMimeFromPath(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

// 1. Health Check
app.get('/api/health', (_req: Request, res: Response) => {
  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
  );
  res.json({
    status: 'ok',
    service: 'FoodLens AI API',
    geminiConfigured: hasGeminiKey,
    supabaseConfigured: Boolean(getSupabaseClient()),
    timestamp: new Date().toISOString(),
  });
});

// 1b. Authentication Endpoints
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,30}$/;

app.post('/api/auth/signup', async (req: Request, res: Response) => {
  try {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (fullName.length < 2 || fullName.length > 80) {
      res.status(400).json({ error: 'Full name must be between 2 and 80 characters.' });
      return;
    }
    const username = rawUsername.toLowerCase();
    if (!USERNAME_REGEX.test(username)) {
      res.status(400).json({
        error: 'Username must be 3 to 30 characters and contain only letters, numbers, or underscores.',
      });
      return;
    }
    if (!EMAIL_REGEX.test(email) || email.length > 160) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    if (getUserByEmail(email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    if (getUserByUsername(username)) {
      res.status(409).json({ error: 'This username is already taken.' });
      return;
    }

    const passwordHash = hashPassword(password);
    const created = createUser({
      username,
      full_name: fullName,
      email,
      password_hash: passwordHash,
    });
    const token = createAuthToken(created);

    await syncUserSignupToSupabase({
      id: created.id,
      username: created.username,
      fullName: created.full_name,
      email: created.email,
      createdAt: created.created_at,
    });

    res.status(201).json({
      user: {
        id: created.id,
        username: created.username,
        fullName: created.full_name,
        email: created.email,
        createdAt: created.created_at,
      },
      token,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to create account.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const identifier =
      typeof req.body?.identifier === 'string'
        ? req.body.identifier.trim().toLowerCase()
        : typeof req.body?.email === 'string'
          ? req.body.email.trim().toLowerCase()
          : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'Please enter your email or username and password.' });
      return;
    }

    const userRow = identifier.includes('@')
      ? getUserByEmail(identifier)
      : getUserByUsername(identifier);
    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const token = createAuthToken(userRow);

    await syncUserLoginToSupabase({
      id: userRow.id,
      username: userRow.username,
      email: userRow.email,
    });

    res.json({
      user: {
        id: userRow.id,
        username: userRow.username,
        fullName: userRow.full_name,
        email: userRow.email,
        createdAt: userRow.created_at,
      },
      token,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Sign-in failed.';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.authUser?.userId;
  if (!userId) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const user = getUserById(userId);
  if (!user) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  res.json({
    user: {
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      email: user.email,
      createdAt: user.created_at,
    },
  });
});

app.post('/api/auth/logout', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// 2. Dynamic Dashboard Stats
app.get('/api/dashboard', (_req: Request, res: Response) => {
  try {
    const summary = getDashboardSummary();
    res.json(summary);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to load dashboard summary.';
    res.status(500).json({ error: msg });
  }
});

// 3. Sample Food Label Image Generator (creates real PNG label for real OCR + Gemini testing)
app.post('/api/sample-label', async (req: Request, res: Response) => {
  try {
    const rawVariant = String(req.body?.variant || 'noodles');
    const variant: 'noodles' | 'cookies' | 'granola' =
      rawVariant === 'cookies' || rawVariant === 'granola' ? rawVariant : 'noodles';
    const { buffer, mimeType } = await generateSampleFoodLabelPng(variant);
    const saved = saveUploadedBuffer(buffer, mimeType);
    const ocr = await extractTextFromImageBuffer(buffer);
    res.json({
      imagePath: saved.publicUrl,
      extractedText: ocr.extractedText,
      confidence: ocr.confidence,
      width: ocr.width,
      height: ocr.height,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to create sample label.';
    res.status(500).json({ error: msg });
  }
});

// 4. OCR Endpoint (Preprocesses with Sharp + extracts text via Tesseract.js)
app.post('/api/ocr', upload.single('image'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Please upload a valid food image (JPG, PNG, WEBP, or HEIC).' });
      return;
    }
    validateImageUpload(req.file);

    const saved = await saveNormalizedImageUpload(req.file.buffer, req.file.mimetype);
    const ocr = await extractTextFromImageBuffer(saved.buffer);

    res.json({
      imagePath: saved.publicUrl,
      extractedText: ocr.extractedText,
      confidence: ocr.confidence,
      width: ocr.width,
      height: ocr.height,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Image upload processing failed.';
    res.status(400).json({ error: msg });
  }
});

// 5. Analyze Food Label Endpoint (OCR + Gemini Multimodal + DB Save)
app.post('/api/analyze', upload.single('image'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    let imageBuffer: Buffer;
    let mimeType: string;
    let publicImagePath: string;
    let ocrText = typeof req.body?.ocrText === 'string' ? req.body.ocrText : '';
    const correctedText =
      typeof req.body?.correctedText === 'string' ? req.body.correctedText : undefined;
    const productNameOverride =
      typeof req.body?.productNameOverride === 'string' ? req.body.productNameOverride : undefined;

    if (req.file) {
      validateImageUpload(req.file);
      const saved = await saveNormalizedImageUpload(req.file.buffer, req.file.mimetype);
      imageBuffer = saved.buffer;
      mimeType = saved.mimeType;
      publicImagePath = saved.publicUrl;
      if (!ocrText.trim() && !correctedText?.trim()) {
        const ocr = await extractTextFromImageBuffer(imageBuffer);
        ocrText = ocr.extractedText;
      }
    } else if (typeof req.body?.imagePath === 'string') {
      const resolved = resolveSafeUploadPath(req.body.imagePath);
      if (!resolved) {
        res.status(400).json({ error: 'Uploaded label image could not be found. Please re-upload.' });
        return;
      }
      imageBuffer = fs.readFileSync(resolved);
      mimeType = inferMimeFromPath(resolved);
      publicImagePath = req.body.imagePath;
    } else {
      res.status(400).json({ error: 'Please provide an image file or an existing uploaded imagePath.' });
      return;
    }

    const analysis = await analyzeFoodLabelWithGemini({
      imageBuffer,
      mimeType,
      ocrText,
      correctedText,
      productNameOverride,
    });

    const finalExtractedText =
      correctedText?.trim() || ocrText.trim() || analysis.extractedTextSummary;

    const record = insertFoodAnalysis({
      product_name: analysis.productName,
      brand_name: analysis.brandName ?? null,
      serving_size: analysis.nutritionData.servingSize ?? null,
      serving_size_grams: analysis.nutritionData.servingSizeNumeric ?? null,
      serving_unit: analysis.nutritionData.servingUnit ?? null,
      image_path: publicImagePath,
      extracted_text: finalExtractedText,
      ingredients: analysis.ingredients,
      nutrition_data: analysis.nutritionData,
      ingredient_analysis: analysis.ingredientAnalysis,
      allergen_data: analysis.allergenData,
      insights_data: analysis.insightsData,
    });

    await syncFoodAnalysisToSupabase(record, req.authUser);

    res.status(201).json(record);
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    const msg = err instanceof Error ? err.message : 'Food label analysis failed.';
    res.status(500).json({ error: msg });
  }
});

// 6. Compare Two Products Endpoint
app.post(
  '/api/compare',
  upload.fields([
    { name: 'imageA', maxCount: 1 },
    { name: 'imageB', maxCount: 1 },
  ]),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const parseStringArray = (val: unknown): string[] => {
        if (Array.isArray(val)) return val.map(String);
        if (typeof val === 'string' && val.trim()) {
          try {
            const parsed = JSON.parse(val);
            if (Array.isArray(parsed)) return parsed.map(String);
          } catch {
            return val
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
          }
        }
        return [];
      };

      const preferences = parseStringArray(req.body?.preferences);
      const avoidAllergens = parseStringArray(req.body?.avoidAllergens);

      const resolveOrAnalyzeSide = async (
        idRaw: unknown,
        file?: Express.Multer.File
      ) => {
        if (file) {
          validateImageUpload(file);
          const saved = await saveNormalizedImageUpload(file.buffer, file.mimetype);
          const ocr = await extractTextFromImageBuffer(saved.buffer);
          const analysis = await analyzeFoodLabelWithGemini({
            imageBuffer: saved.buffer,
            mimeType: saved.mimeType,
            ocrText: ocr.extractedText,
          });
          const inserted = insertFoodAnalysis({
            product_name: analysis.productName,
            brand_name: analysis.brandName ?? null,
            serving_size: analysis.nutritionData.servingSize ?? null,
            serving_size_grams: analysis.nutritionData.servingSizeNumeric ?? null,
            serving_unit: analysis.nutritionData.servingUnit ?? null,
            image_path: saved.publicUrl,
            extracted_text: ocr.extractedText || analysis.extractedTextSummary,
            ingredients: analysis.ingredients,
            nutrition_data: analysis.nutritionData,
            ingredient_analysis: analysis.ingredientAnalysis,
            allergen_data: analysis.allergenData,
            insights_data: analysis.insightsData,
          });
          await syncFoodAnalysisToSupabase(inserted, req.authUser);
          return inserted;
        }

        const numericId = Number(idRaw);
        if (!Number.isInteger(numericId) || numericId <= 0) {
          return null;
        }
        return getFoodAnalysisById(numericId);
      };

      const productA = await resolveOrAnalyzeSide(req.body?.productAId, files?.imageA?.[0]);
      const productB = await resolveOrAnalyzeSide(req.body?.productBId, files?.imageB?.[0]);

      if (!productA || !productB) {
        res.status(400).json({
          error: 'Please provide both Product A and Product B (either select saved analyses or upload label images).',
        });
        return;
      }

      const comparisonResult = await compareProductsWithGemini({
        productA,
        productB,
        preferences,
        avoidAllergens,
      });

      const savedComparison = insertProductComparison({
        product_a_id: productA.id,
        product_b_id: productB.id,
        preferences: [...preferences, ...avoidAllergens.map((a) => `Avoid ${a}`)],
        comparison_result: comparisonResult,
      });

      await syncComparisonToSupabase(savedComparison, req.authUser);

      res.status(201).json(savedComparison);
    } catch (err: unknown) {
      if (err instanceof GeminiServiceError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      const msg = err instanceof Error ? err.message : 'Product comparison failed.';
      res.status(500).json({ error: msg });
    }
  }
);

app.get('/api/comparisons', (_req: Request, res: Response) => {
  try {
    res.json(listRecentComparisons(12));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to load comparisons.';
    res.status(500).json({ error: msg });
  }
});

// 7. AI Chatbot Endpoint
app.post('/api/chat', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }
    if (message.length > 2000) {
      res.status(400).json({ error: 'Message is too long (max 2000 characters).' });
      return;
    }

    const analysisId = req.body?.analysisId ? Number(req.body.analysisId) : null;
    const secondaryAnalysisId = req.body?.secondaryAnalysisId
      ? Number(req.body.secondaryAnalysisId)
      : null;

    const selectedAnalysis = analysisId ? getFoodAnalysisById(analysisId) : null;
    const secondaryAnalysis = secondaryAnalysisId ? getFoodAnalysisById(secondaryAnalysisId) : null;
    const history = listChatHistory(analysisId);

    const aiResponse = await chatWithFoodLensAssistant({
      message,
      selectedAnalysis,
      secondaryAnalysis,
      history,
    });

    const saved = insertChatMessage({
      analysis_id: selectedAnalysis?.id ?? null,
      user_message: message,
      ai_response: aiResponse,
    });

    await syncChatMessageToSupabase(saved, req.authUser);

    res.json(saved);
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    const msg = err instanceof Error ? err.message : 'Chatbot request failed.';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/chat/history', (req: Request, res: Response) => {
  try {
    const analysisId = req.query.analysisId ? Number(req.query.analysisId) : undefined;
    const messages = listChatHistory(Number.isInteger(analysisId) ? analysisId : undefined);
    res.json(messages);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to load chat history.';
    res.status(500).json({ error: msg });
  }
});

app.delete('/api/chat/history', (req: Request, res: Response) => {
  try {
    const analysisId = req.query.analysisId ? Number(req.query.analysisId) : undefined;
    const deleted = clearChatHistory(Number.isInteger(analysisId) ? analysisId : undefined);
    res.json({ deleted });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to clear chat history.';
    res.status(500).json({ error: msg });
  }
});

// 8. Analysis History Endpoints
app.get('/api/history', (req: Request, res: Response) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const rows = listFoodAnalyses(q);
    res.json(rows);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to fetch analysis history.';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/history/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid report ID.' });
    return;
  }
  const record = getFoodAnalysisById(id);
  if (!record) {
    res.status(404).json({ error: 'Analysis report not found.' });
    return;
  }
  res.json(record);
});

app.delete('/api/history/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid report ID.' });
    return;
  }
  const result = deleteFoodAnalysisById(id);
  if (!result.deleted) {
    res.status(404).json({ error: 'Analysis report not found.' });
    return;
  }
  if (result.imagePath) {
    removeUploadIfExists(result.imagePath);
  }
  res.json({ deleted: true, id });
});

// Multer & global error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: 'Image file exceeds the 15 MB limit.' });
      return;
    }
    res.status(400).json({ error: err.message });
    return;
  }
  const msg = err instanceof Error ? err.message : 'Internal server error.';
  res.status(500).json({ error: msg });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FoodLens AI full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FoodLens AI server:', err);
  process.exit(1);
});

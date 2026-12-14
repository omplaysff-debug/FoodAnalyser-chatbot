import { AlertCircle, CheckCircle2, FileText, Loader2, ScanLine, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FoodUploader from '../components/FoodUploader';
import {
  analyzeFoodLabel,
  extractApiError,
  loadSampleFoodLabel,
  runOcrExtraction,
} from '../services/api';

export default function Analyze() {
  const navigate = useNavigate();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [serverImagePath, setServerImagePath] = useState<string | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const [ocrText, setOcrText] = useState('');
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [productNameHint, setProductNameHint] = useState('');

  const [isExtractingOcr, setIsExtractingOcr] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, []);

  const revokeCurrentBlob = () => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  };

  const handleFileSelected = async (file: File) => {
    setError(null);
    revokeCurrentBlob();
    setSelectedFile(file);
    const localUrl = URL.createObjectURL(file);
    blobUrlRef.current = localUrl;
    setPreviewUrl(localUrl);
    setServerImagePath(null);
    setOcrText('');
    setOcrConfidence(null);

    // Run OCR preprocessing & text extraction non-blockingly; Gemini Vision can still analyze directly
    try {
      setIsExtractingOcr(true);
      setStatusMessage('Preparing image and scanning visible text...');
      const ocrResult = await runOcrExtraction(file);
      setServerImagePath(ocrResult.imagePath);
      setOcrText(ocrResult.extractedText);
      setOcrConfidence(ocrResult.confidence);
      setStatusMessage(
        ocrResult.extractedText
          ? 'Text scan complete. Review or edit any unclear words below, then click Analyze Food.'
          : 'Image ready. Click Analyze Food to read and analyze the item directly with AI.'
      );
    } catch {
      // Do not block the user — Analyze Food will upload and analyze the image directly
      setServerImagePath(null);
      setStatusMessage(
        'Image ready. Click Analyze Food to upload and analyze it directly with AI.'
      );
    } finally {
      setIsExtractingOcr(false);
    }
  };

  const handleLoadSample = async (variant: 'noodles' | 'cookies' | 'granola') => {
    setError(null);
    revokeCurrentBlob();
    setSelectedFile(null);
    setPreviewUrl(null);
    setOcrText('');
    setOcrConfidence(null);

    try {
      setIsExtractingOcr(true);
      setStatusMessage('Generating sample food label PNG and running OCR preprocessing...');
      const sample = await loadSampleFoodLabel(variant);
      setPreviewUrl(sample.imagePath);
      setServerImagePath(sample.imagePath);
      setOcrText(sample.extractedText);
      setOcrConfidence(sample.confidence);
      setStatusMessage(
        'Sample food label loaded and scanned via OCR. Review the text below and click Analyze Food.'
      );
    } catch (err) {
      setError(extractApiError(err));
      setStatusMessage(null);
    } finally {
      setIsExtractingOcr(false);
    }
  };

  const handleClear = () => {
    revokeCurrentBlob();
    setSelectedFile(null);
    setPreviewUrl(null);
    setServerImagePath(null);
    setOcrText('');
    setOcrConfidence(null);
    setProductNameHint('');
    setUploadProgress(0);
    setStatusMessage(null);
    setError(null);
  };

  const handleAnalyze = async () => {
    if (!selectedFile && !serverImagePath) {
      setError('Please upload a food label image or select a sample label first.');
      return;
    }
    setError(null);
    setIsAnalyzing(true);
    setUploadProgress(10);
    setStatusMessage('Running Gemini multimodal label reading, ingredient breakdown, and allergen checks...');

    try {
      const record = await analyzeFoodLabel({
        file: serverImagePath ? undefined : selectedFile ?? undefined,
        imagePath: serverImagePath ?? undefined,
        ocrText,
        correctedText: ocrText,
        productNameOverride: productNameHint.trim() || undefined,
        onUploadProgress: (pct) => setUploadProgress(pct),
      });
      setUploadProgress(100);
      navigate(`/results/${record.id}`);
    } catch (err) {
      setError(extractApiError(err));
      setStatusMessage(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2417]">
            Analyze Food Label
          </h1>
          <p className="mt-1 text-sm text-emerald-950/70">
            Upload a clear photo of the ingredients and nutrition facts panel. Review OCR text before final AI analysis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-emerald-950/60">Test with real label image:</span>
          <button
            type="button"
            disabled={isExtractingOcr || isAnalyzing}
            onClick={() => handleLoadSample('noodles')}
            className="rounded-lg border border-emerald-950/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B4F24] hover:bg-emerald-50 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            Masala Noodles
          </button>
          <button
            type="button"
            disabled={isExtractingOcr || isAnalyzing}
            onClick={() => handleLoadSample('cookies')}
            className="rounded-lg border border-emerald-950/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B4F24] hover:bg-emerald-50 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            Choco Biscuits
          </button>
          <button
            type="button"
            disabled={isExtractingOcr || isAnalyzing}
            onClick={() => handleLoadSample('granola')}
            className="rounded-lg border border-emerald-950/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B4F24] hover:bg-emerald-50 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            Almond Granola
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Upload & Camera Panel */}
        <div className="lg:col-span-6 rounded-2xl border border-emerald-950/10 bg-white p-6 space-y-5">
          <FoodUploader
            previewUrl={previewUrl}
            onFileSelected={handleFileSelected}
            onClear={handleClear}
            disabled={isExtractingOcr || isAnalyzing}
          />

          <div>
            <label
              htmlFor="product-name-hint"
              className="block text-xs font-semibold text-[#0F2417] mb-1.5"
            >
              Product Name (Optional — auto-detected from label if left blank)
            </label>
            <input
              id="product-name-hint"
              type="text"
              value={productNameHint}
              onChange={(e) => setProductNameHint(e.target.value)}
              disabled={isAnalyzing}
              placeholder="e.g. Whole Wheat Digestive Biscuits"
              className="w-full rounded-xl border border-emerald-950/15 bg-[#F7FAF7] px-3.5 py-2.5 text-sm text-[#0F2417] placeholder:text-emerald-950/40 focus:border-[#0B4F24] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F24]/15"
            />
          </div>
        </div>

        {/* Right: OCR Text Verification + Run AI Analysis */}
        <div className="lg:col-span-6 rounded-2xl border border-emerald-950/10 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4.5 w-4.5 text-[#0B4F24]" />
              <h2 className="font-display text-base font-bold text-[#0F2417]">
                OCR Extracted Text (Editable)
              </h2>
            </div>
            {ocrConfidence !== null && (
              <span className="font-mono text-xs font-medium text-emerald-900/70 tabular-nums">
                OCR confidence: {ocrConfidence}%
              </span>
            )}
          </div>

          <p className="text-xs leading-relaxed text-emerald-950/65">
            Verify or fix any misspelled ingredients, INS numbers, or nutrition numbers before running the final Gemini AI breakdown.
          </p>

          <textarea
            value={ocrText}
            onChange={(e) => setOcrText(e.target.value)}
            disabled={isExtractingOcr || isAnalyzing}
            rows={10}
            placeholder={
              isExtractingOcr
                ? 'Running image preprocessing and Tesseract OCR...'
                : 'Extracted label text will appear here once an image is uploaded. You can also type or correct label text directly.'
            }
            className="w-full rounded-xl border border-emerald-950/15 bg-[#F7FAF7] p-3.5 font-mono text-xs leading-relaxed text-[#0F2417] placeholder:text-emerald-950/40 focus:border-[#0B4F24] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F24]/15"
          />

          {(isExtractingOcr || isAnalyzing) && (
            <div className="rounded-xl border border-[#0B4F24]/20 bg-[#EDF7F0] p-4 space-y-2.5">
              <div className="flex items-center gap-2.5 text-xs font-semibold text-[#0B4F24]">
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                <span>{statusMessage || 'Processing food label...'}</span>
              </div>
              {isAnalyzing && (
                <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                  <div
                    className="h-full bg-[#0B4F24] transition-all duration-300"
                    style={{ width: `${Math.max(uploadProgress, 35)}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {!isExtractingOcr && !isAnalyzing && statusMessage && !error && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-[#EFF8F1] px-3.5 py-2.5 text-xs text-[#0B4F24]">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{statusMessage}</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-emerald-950/55">
              Missing label values are never fabricated.
            </span>
            <button
              type="button"
              disabled={(!selectedFile && !serverImagePath) || isExtractingOcr || isAnalyzing}
              onClick={handleAnalyze}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B4F24] px-6 py-3 text-sm font-semibold text-white hover:bg-[#083D1B] transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing Label...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Analyze Food</span>
                  <ScanLine className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

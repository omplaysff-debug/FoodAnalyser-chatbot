import { Camera, FileImage, RefreshCw, Trash2, UploadCloud, VideoOff } from 'lucide-react';
import { type ChangeEvent, type DragEvent, useEffect, useRef, useState } from 'react';

interface FoodUploaderProps {
  label?: string;
  previewUrl: string | null;
  onFileSelected: (file: File) => void;
  onClear: () => void;
  disabled?: boolean;
  compact?: boolean;
}

const ACCEPTED_TYPES = new Set([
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

const ACCEPTED_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.avif',
  '.heic',
  '.heif',
  '.bmp',
  '.gif',
];

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

async function normalizeImageFile(file: File): Promise<File> {
  const lowerType = file.type.toLowerCase();
  const isStandardSmall =
    (lowerType === 'image/jpeg' || lowerType === 'image/png' || lowerType === 'image/webp') &&
    file.size <= 1.2 * 1024 * 1024;
  if (isStandardSmall) {
    return file;
  }

  return new Promise<File>((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1600;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              resolve(file);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, '') || 'food-image';
            resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.88
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export default function FoodUploader({
  label = 'Food Label Image',
  previewUrl,
  onFileSelected,
  onClear,
  disabled = false,
  compact = false,
}: FoodUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const validateAndEmit = async (file: File) => {
    setValidationError(null);
    const mime = (file.type || '').toLowerCase();
    const nameLower = (file.name || '').toLowerCase();
    const hasValidExt = ACCEPTED_EXTENSIONS.some((ext) => nameLower.endsWith(ext));

    if (!ACCEPTED_TYPES.has(mime) && !mime.startsWith('image/') && !hasValidExt) {
      setValidationError(
        'Unsupported format. Please choose an image file (JPG, JPEG, PNG, WEBP, or HEIC).'
      );
      return;
    }
    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      setValidationError('File exceeds 15 MB limit. Please upload a smaller image.');
      return;
    }
    stopCamera();
    const optimized = await normalizeImageFile(file);
    onFileSelected(optimized);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void validateAndEmit(file);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) void validateAndEmit(file);
  };

  const startCamera = async () => {
    setCameraError(null);
    setValidationError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera capture is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraError('Camera access was denied or no camera was found. You can upload an image file instead.');
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const capturedFile = new File([blob], `food-label-${Date.now()}.jpg`, {
            type: 'image/jpeg',
          });
          void validateAndEmit(capturedFile);
        }
      },
      'image/jpeg',
      0.9
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[#0F2417]">{label}</span>
        <span className="text-xs text-emerald-950/55">JPG, PNG, WEBP, HEIC · Max 15 MB</span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.heic,.heif,.avif"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled}
      />

      {cameraActive ? (
        <div className="rounded-2xl border border-[#0B4F24]/25 bg-black overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full max-h-72 object-contain bg-black"
          />
          <div className="flex items-center justify-between gap-3 bg-[#0F2417] px-4 py-3">
            <button
              type="button"
              onClick={stopCamera}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-emerald-100 hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Cancel Camera
            </button>
            <button
              type="button"
              onClick={capturePhoto}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-400 transition-colors whitespace-nowrap"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Capture Label Photo</span>
            </button>
          </div>
        </div>
      ) : previewUrl ? (
        <div className="rounded-2xl border border-emerald-950/15 bg-white p-3 space-y-3">
          <div className={`relative overflow-hidden rounded-xl bg-[#F4F8F4] ${compact ? 'h-48' : 'h-64'}`}>
            <img
              src={previewUrl}
              alt="Uploaded food label preview"
              className="h-full w-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-950/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2417] hover:bg-emerald-50 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Replace Image</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={onClear}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed transition-colors ${
            compact ? 'p-5' : 'p-8'
          } text-center ${
            isDragging
              ? 'border-[#0B4F24] bg-[#E8F5EB]'
              : 'border-emerald-950/20 bg-white hover:border-[#0B4F24]/50'
          }`}
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F5EB] text-[#0B4F24]">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="font-display text-sm font-bold text-[#0F2417]">
            Drag and drop your packaged food label here
          </p>
          <p className="mt-1 text-xs text-emerald-950/60">
            Capture the ingredient list and nutrition facts table clearly in good lighting
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B4F24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#083D1B] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <FileImage className="h-3.5 w-3.5" />
              <span>Browse Image</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={startCamera}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-950/15 bg-white px-4 py-2 text-xs font-semibold text-[#0F2417] hover:bg-emerald-50 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Use Camera</span>
            </button>
          </div>
        </div>
      )}

      {validationError && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
          {validationError}
        </p>
      )}

      {cameraError && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <VideoOff className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{cameraError}</span>
        </div>
      )}
    </div>
  );
}

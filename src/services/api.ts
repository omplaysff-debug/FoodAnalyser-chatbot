import axios from 'axios';
import type {
  AuthResponse,
  AuthUser,
  ChatMessageRecord,
  DashboardSummary,
  FoodAnalysisRecord,
  ProductComparisonRecord,
} from '../types/foodlens';

const client = axios.create({
  baseURL: '/api',
  timeout: 120000,
});

export function setAuthToken(token: string | null): void {
  if (token) {
    client.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete client.defaults.headers.common.Authorization;
  }
}

export function extractApiError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const serverMsg = err.response?.data?.error;
    if (typeof serverMsg === 'string' && serverMsg.trim()) {
      return serverMsg;
    }
    if (err.code === 'ECONNABORTED') {
      return 'The request took too long to complete. Please try again.';
    }
    return err.message || 'Network request failed.';
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'An unexpected error occurred.';
}

export async function getHealth(): Promise<{ status: string; geminiConfigured: boolean }> {
  const { data } = await client.get('/health');
  return data;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const { data } = await client.get<DashboardSummary>('/dashboard');
  return data;
}

export async function runOcrExtraction(file: File): Promise<{
  imagePath: string;
  extractedText: string;
  confidence: number;
  width: number;
  height: number;
}> {
  const form = new FormData();
  form.append('image', file);
  const { data } = await client.post('/ocr', form);
  return data;
}

export async function loadSampleFoodLabel(
  variant: 'noodles' | 'cookies' | 'granola'
): Promise<{
  imagePath: string;
  extractedText: string;
  confidence: number;
  width: number;
  height: number;
}> {
  const { data } = await client.post('/sample-label', { variant });
  return data;
}

export async function analyzeFoodLabel(params: {
  file?: File;
  imagePath?: string;
  ocrText?: string;
  correctedText?: string;
  productNameOverride?: string;
  onUploadProgress?: (pct: number) => void;
}): Promise<FoodAnalysisRecord> {
  if (params.file) {
    const form = new FormData();
    form.append('image', params.file);
    if (params.ocrText) form.append('ocrText', params.ocrText);
    if (params.correctedText) form.append('correctedText', params.correctedText);
    if (params.productNameOverride) form.append('productNameOverride', params.productNameOverride);

    const { data } = await client.post<FoodAnalysisRecord>('/analyze', form, {
      onUploadProgress: (evt) => {
        if (evt.total && params.onUploadProgress) {
          params.onUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      },
    });
    return data;
  }

  const { data } = await client.post<FoodAnalysisRecord>('/analyze', {
    imagePath: params.imagePath,
    ocrText: params.ocrText,
    correctedText: params.correctedText,
    productNameOverride: params.productNameOverride,
  });
  return data;
}

export async function getAnalysisHistory(query?: string): Promise<FoodAnalysisRecord[]> {
  const { data } = await client.get<FoodAnalysisRecord[]>('/history', {
    params: query ? { q: query } : undefined,
  });
  return data;
}

export async function getAnalysisById(id: number): Promise<FoodAnalysisRecord> {
  const { data } = await client.get<FoodAnalysisRecord>(`/history/${id}`);
  return data;
}

export async function deleteAnalysisById(id: number): Promise<void> {
  await client.delete(`/history/${id}`);
}

export async function compareProducts(params: {
  productAId?: number;
  productBId?: number;
  imageA?: File;
  imageB?: File;
  preferences: string[];
  avoidAllergens: string[];
}): Promise<ProductComparisonRecord> {
  const form = new FormData();
  if (params.productAId) form.append('productAId', String(params.productAId));
  if (params.productBId) form.append('productBId', String(params.productBId));
  if (params.imageA) form.append('imageA', params.imageA);
  if (params.imageB) form.append('imageB', params.imageB);
  form.append('preferences', JSON.stringify(params.preferences));
  form.append('avoidAllergens', JSON.stringify(params.avoidAllergens));

  const { data } = await client.post<ProductComparisonRecord>('/compare', form);
  return data;
}

export async function getRecentComparisons(): Promise<ProductComparisonRecord[]> {
  const { data } = await client.get<ProductComparisonRecord[]>('/comparisons');
  return data;
}

export async function sendChatMessage(params: {
  message: string;
  analysisId?: number | null;
  secondaryAnalysisId?: number | null;
}): Promise<ChatMessageRecord> {
  const { data } = await client.post<ChatMessageRecord>('/chat', params);
  return data;
}

export async function getChatHistory(analysisId?: number | null): Promise<ChatMessageRecord[]> {
  const { data } = await client.get<ChatMessageRecord[]>('/chat/history', {
    params: analysisId ? { analysisId } : undefined,
  });
  return data;
}

export async function clearChatHistory(analysisId?: number | null): Promise<void> {
  await client.delete('/chat/history', {
    params: analysisId ? { analysisId } : undefined,
  });
}

export async function signupUser(params: {
  fullName: string;
  username: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const { data } = await client.post<AuthResponse>('/auth/signup', params);
  return data;
}

export async function loginUser(params: {
  identifier: string;
  password: string;
}): Promise<AuthResponse> {
  const { data } = await client.post<AuthResponse>('/auth/login', params);
  return data;
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const { data } = await client.get<{ user: AuthUser }>('/auth/me');
  return data.user;
}

export async function logoutUser(): Promise<void> {
  await client.post('/auth/logout');
}

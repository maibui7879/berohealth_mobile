import { api, apiRequest, getAccessToken } from '../api';
import { API_BASE_URL } from '../config';
import type { MealType } from './nutrition.service';

export interface AnalyzeFoodInput {
  imageUri: string;
  imageMimeType?: string;
  imageName?: string;
  weight_g?: number;
  additional_info?: string;
}

export interface AnalyzeFoodItem {
  food_name_vi: string;
  food_name_en?: string | null;
  estimated_weight_g?: number | null;
  estimated_kcal: number;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
  kcal_scope?: 'PORTION' | 'PER_SERVING' | 'PER_PACKAGE' | 'PER_100G' | 'PER_100ML' | string;
  confidence?: number | null;
  is_safe_for_user: boolean;
  warnings: string[];
  ingredients: { name: string; is_allergen: boolean }[];
}

export interface AnalyzeFoodResult {
  food_name_vi: string;
  food_name_en: string;
  estimated_kcal: number;
  weight_g?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
  is_safe_for_user: boolean;
  warnings: string[];
  ingredients: { name: string; is_allergen: boolean }[];
  items?: AnalyzeFoodItem[];
  total_kcal?: number;
  package_size?: number | null;
  package_unit?: string | null;
  servings_per_package?: number | null;
  kcal_scope?: string | null;
}

export interface SuggestMenuInput {
  date?: string;
  meal_type?: MealType;
  kcal_target?: number;
  note?: string;
}

export interface SuggestMenuResult {
  date?: string;
  meal_type: MealType | null;
  total_kcal: number;
  total_protein_g?: number | null;
  total_carbs_g?: number | null;
  total_fat_g?: number | null;
  macros_complete?: boolean;
  items: SuggestMenuItem[];
  meals?: SuggestMenuGroup[];
}

export interface SuggestMenuItem {
  meal_type?: MealType;
  food_name_vi: string;
  food_name_en?: string;
  estimated_kcal: number;
  weight_g?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
  reason?: string;
}

export interface SuggestMenuGroup {
  meal_type: MealType;
  total_kcal: number;
  items: SuggestMenuItem[];
}

export interface SuggestPlanResult {
  start_date?: string;
  end_date?: string;
  duration_days: number;
  goal_summary: string;
  estimated_weeks?: number;
  days: SuggestPlanDay[];
}

export interface SuggestPlanDay {
  day: number;
  date?: string;
  total_kcal?: number;
  total_protein_g?: number | null;
  total_carbs_g?: number | null;
  total_fat_g?: number | null;
  meals: Array<{
    meal_type: MealType;
    suggestion: string;
    kcal: number;
    weight_g?: number | null;
    protein_g?: number | null;
    carbs_g?: number | null;
    fat_g?: number | null;
    scheduled_time?: string;
  }>;
  workout?: {
    activity?: string;
    duration_minutes?: number;
    note?: string;
    scheduled_time?: string;
    start_time?: string;
    end_time?: string;
    schedule_reason?: string;
  };
  is_workday?: boolean;
  schedule?: Array<{
    type: 'MEAL' | 'WORKOUT';
    key: string;
    title: string;
    start_time: string;
    end_time: string;
  }>;
  tip?: string;
}

export interface SuggestPlanInput {
  start_date?: string;
  period?: 'WEEK' | 'MONTH';
  duration_days?: number;
}

export interface ReviewDayInput {
  date: string;
  plan_id?: string;
}

export interface AiChatInput {
  message: string;
  conversation_id?: string;
}

export interface AiChatResponse {
  conversation_id: string;
  message?: string;
  reply?: string;
  [key: string]: unknown;
}

export interface AiMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  created_at: string;
}

export interface AiConversation {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface AiConversationList {
  items: AiConversation[];
  total: number;
}

export type AiChatStreamEvent =
  | { type: 'meta'; conversation_id?: string; suggested_questions?: string[] }
  | { type: 'token'; token: string }
  | { type: 'done' }
  | { type: 'error'; message: string; conversation_id?: string; retryable?: boolean };

async function streamChat(
  input: AiChatInput,
  onEvent: (event: AiChatStreamEvent) => void,
  signal?: AbortSignal,
) {
  const accessToken = await getAccessToken();
  const consume = (rawEvent: string) => {
    const data = rawEvent
      .split(/\r?\n/)
      .filter(line => line.startsWith('data:'))
      .map(line => line.slice(5).trimStart())
      .join('\n')
      .trim();
    if (!data) return;
    if (data === '[DONE]') {
      onEvent({ type: 'done' });
      return;
    }

    const payload = JSON.parse(data) as Record<string, unknown>;
    if (typeof payload.token === 'string') onEvent({ type: 'token', token: payload.token });
    else if (payload.error_429 === true || typeof payload.error === 'string') {
      onEvent({
        type: 'error',
        message: typeof payload.error === 'string' ? payload.error : 'AI đang quá tải. Vui lòng thử lại.',
        conversation_id: typeof payload.conversation_id === 'string' ? payload.conversation_id : undefined,
        retryable: payload.error_429 === true,
      });
    } else {
      onEvent({
        type: 'meta',
        conversation_id: typeof payload.conversation_id === 'string' ? payload.conversation_id : undefined,
        suggested_questions: Array.isArray(payload.suggested_questions)
          ? payload.suggested_questions.filter((item): item is string => typeof item === 'string')
          : undefined,
      });
    }
  };

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const url = `${API_BASE_URL.replace(/\/+$/, '')}/ai/chat/stream`;
    let cursor = 0;
    let buffer = '';
    let settled = false;

    const processResponse = (raw: string) => {
      const next = raw.slice(cursor);
      cursor = raw.length;
      if (!next) return;
      buffer += next;
      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop() ?? '';
      events.forEach(consume);
    };

    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener('abort', abort);
      if (error) reject(error);
      else resolve();
    };
    const abort = () => {
      xhr.abort();
      finish(new Error('AbortError'));
    };

    xhr.open('POST', url);
    xhr.setRequestHeader('Accept', 'text/event-stream');
    xhr.setRequestHeader('Content-Type', 'application/json');
    if (accessToken) xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    xhr.onprogress = () => processResponse(xhr.responseText ?? '');
    xhr.onreadystatechange = () => {
      if (xhr.readyState !== XMLHttpRequest.DONE) return;
      processResponse(xhr.responseText ?? '');
      if (xhr.status >= 200 && xhr.status < 300) {
        if (buffer.trim()) consume(buffer);
        finish();
      } else {
        finish(new Error(`Chat request failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => finish(new Error('Không thể kết nối với Bero AI.'));
    xhr.onabort = () => finish(new Error('AbortError'));
    signal?.addEventListener('abort', abort, { once: true });
    xhr.send(JSON.stringify(input));
  });
}

export const aiService = {
  analyzeFood(input: AnalyzeFoodInput) {
    const form = new FormData();
    const extension = input.imageMimeType?.split('/')[1] ?? 'jpg';
    form.append('file', {
      uri: input.imageUri,
      name: input.imageName ?? `meal.${extension}`,
      type: input.imageMimeType ?? 'image/jpeg',
    } as unknown as Blob);
    if (input.weight_g !== undefined) form.append('weight_g', String(input.weight_g));
    if (input.additional_info) form.append('additional_info', input.additional_info);
    return apiRequest<AnalyzeFoodResult>('/ai/analyze-food', {
      method: 'POST',
      body: form,
    });
  },
  suggestMenu: (input: SuggestMenuInput = {}) =>
    api.post<SuggestMenuResult>('/ai/suggest-menu', input),
  suggestPlan: (input: number | SuggestPlanInput = 1) =>
    apiRequest<SuggestPlanResult>('/ai/suggest-plan', {
      method: 'POST',
      body: typeof input === 'number' ? { duration_days: input } : input,
      // Plan generation can take longer while the AI service is cold-starting.
      timeoutMs: 180000,
    }),
  suggestPlanWith: (input: SuggestPlanInput = {}) =>
    apiRequest<SuggestPlanResult>('/ai/suggest-plan', {
      method: 'POST',
      body: input,
      timeoutMs: 180000,
    }),
  reviewDay: (input: ReviewDayInput) =>
    api.post<Record<string, unknown>>('/ai/review-day', input),
  chat: (input: AiChatInput) =>
    api.post<AiChatResponse>('/ai/chat', input),
  streamChat,
  retryChat: (conversationId: string) =>
    api.post<AiChatResponse>('/ai/chat/retry', { conversation_id: conversationId }),
  listConversations: () => api.get<AiConversationList>('/ai/conversations'),
  getConversation: (id: string, limit = 50) =>
    api.get<AiMessage[]>(
      `/ai/conversations/${encodeURIComponent(id)}?limit=${limit}`,
    ),
  deleteConversation: (id: string) =>
    api.delete<{ message: string }>(`/ai/conversations/${encodeURIComponent(id)}`),
};

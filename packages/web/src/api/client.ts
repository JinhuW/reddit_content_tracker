import type {
  AlertRule,
  CreateRuleRequest,
  MatchedPost,
  GroupedMatches,
  PostNote,
  TestPromptRequest,
  TestPromptResponse,
  AIModel,
  StatsResponse,
  TimeRange,
  Status,
} from '../types';

const API_BASE = '/api';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// Rules API
export const rulesApi = {
  list: () => fetchJson<AlertRule[]>('/rules'),

  get: (id: string) => fetchJson<AlertRule>(`/rules/${id}`),

  create: (data: CreateRuleRequest) =>
    fetchJson<AlertRule>('/rules', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<CreateRuleRequest & { enabled?: boolean }>) =>
    fetchJson<AlertRule>(`/rules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    fetchJson<void>(`/rules/${id}`, { method: 'DELETE' }),

  toggle: (id: string) =>
    fetchJson<AlertRule>(`/rules/${id}/toggle`, { method: 'PATCH' }),
};

// Matches API
export const matchesApi = {
  getGrouped: (params?: { timeRange?: TimeRange; status?: Status; hideResolved?: boolean }) => {
    const searchParams = new URLSearchParams();
    if (params?.timeRange) searchParams.set('timeRange', params.timeRange);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.hideResolved) searchParams.set('hideResolved', 'true');
    return fetchJson<GroupedMatches[]>(`/matches/grouped?${searchParams}`);
  },

  getByRule: (ruleId: string, params?: { timeRange?: TimeRange; status?: Status; hideResolved?: boolean }) => {
    const searchParams = new URLSearchParams({ ruleId });
    if (params?.timeRange) searchParams.set('timeRange', params.timeRange);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.hideResolved) searchParams.set('hideResolved', 'true');
    return fetchJson<MatchedPost[]>(`/matches?${searchParams}`);
  },

  get: (id: string) => fetchJson<MatchedPost>(`/matches/${id}`),

  updateStatus: (id: string, status: Status) =>
    fetchJson<MatchedPost>(`/matches/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  updateRating: (id: string, rating: number) =>
    fetchJson<MatchedPost>(`/matches/${id}/rating`, {
      method: 'PATCH',
      body: JSON.stringify({ rating }),
    }),
};

// Notes API
export const notesApi = {
  list: (matchId: string) => fetchJson<PostNote[]>(`/matches/${matchId}/notes`),

  create: (matchId: string, content: string) =>
    fetchJson<PostNote>(`/matches/${matchId}/notes`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  update: (noteId: string, content: string) =>
    fetchJson<PostNote>(`/notes/${noteId}`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    }),

  delete: (noteId: string) =>
    fetchJson<void>(`/notes/${noteId}`, { method: 'DELETE' }),
};

// Test API
export const testApi = {
  testPrompt: (data: TestPromptRequest) =>
    fetchJson<TestPromptResponse>('/test/prompt', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  testKeywords: (data: { title: string; body: string; includeKeywords: string[]; excludeKeywords: string[] }) =>
    fetchJson<{ matched: boolean; matchedKeywords: string[] }>('/test/keywords', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getAIModels: () =>
    fetchJson<{ models: AIModel[]; defaultModel: string }>('/config/ai'),
};

// Stats API
export const statsApi = {
  get: (timeRange?: TimeRange) => {
    const params = timeRange ? `?timeRange=${timeRange}` : '';
    return fetchJson<StatsResponse>(`/stats${params}`);
  },

  byRule: (timeRange?: TimeRange) => {
    const params = timeRange ? `?timeRange=${timeRange}` : '';
    return fetchJson<{ ruleId: string; ruleName: string; count: number }[]>(`/stats/by-rule${params}`);
  },

  bySubreddit: (timeRange?: TimeRange) => {
    const params = timeRange ? `?timeRange=${timeRange}` : '';
    return fetchJson<{ subreddit: string; count: number }[]>(`/stats/by-subreddit${params}`);
  },
};

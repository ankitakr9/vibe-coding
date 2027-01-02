import type {
  BugPriority,
  BugRecord,
  BugStatus,
  DashboardSummary,
  ProjectRecord,
  UserRecord,
  UserRole,
} from './types';

const TOKEN_STORAGE_KEY = 'tracevault_session_token';

export function getStoredToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage unavailability.
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof payload.error === 'string' ? payload.error : 'Request failed.');
  }
  return payload as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; user: UserRecord }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (fullName: string, email: string, password: string, title: string) =>
    request<{ token: string; user: UserRecord }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password, title }),
    }),

  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  me: () => request<{ user: UserRecord }>('/api/auth/me'),

  getDashboard: () => request<{ summary: DashboardSummary }>('/api/dashboard'),

  listUsers: () => request<{ users: UserRecord[] }>('/api/users'),

  createUser: (data: { fullName: string; email: string; password: string; role: UserRole; title: string }) =>
    request<{ user: UserRecord }>('/api/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateUser: (id: number, data: { role?: UserRole; active?: boolean; title?: string }) =>
    request<{ user: UserRecord }>(`/api/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  listProjects: () => request<{ projects: ProjectRecord[] }>('/api/projects'),

  createProject: (data: { code: string; name: string; description: string; leadId: number | null }) =>
    request<{ project: ProjectRecord }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateProject: (id: number, data: { name?: string; description?: string; leadId?: number | null; status?: 'ACTIVE' | 'ARCHIVED' }) =>
    request<{ project: ProjectRecord }>(`/api/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteProject: (id: number) =>
    request<{ ok: boolean }>(`/api/projects/${id}`, { method: 'DELETE' }),

  listBugs: (filters: { q?: string; status?: string; priority?: string; projectId?: string; assigneeId?: string } = {}) => {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.status) params.set('status', filters.status);
    if (filters.priority) params.set('priority', filters.priority);
    if (filters.projectId) params.set('projectId', filters.projectId);
    if (filters.assigneeId) params.set('assigneeId', filters.assigneeId);
    const qs = params.toString();
    return request<{ bugs: BugRecord[] }>(`/api/bugs${qs ? `?${qs}` : ''}`);
  },

  createBug: (data: {
    projectId: number;
    title: string;
    description: string;
    stepsToReproduce: string;
    environment: string;
    priority: BugPriority;
    assigneeId: number | null;
  }) =>
    request<{ bug: BugRecord }>('/api/bugs', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateBug: (
    id: number,
    data: {
      title?: string;
      description?: string;
      stepsToReproduce?: string;
      environment?: string;
      status?: BugStatus;
      priority?: BugPriority;
      assigneeId?: number | null;
    }
  ) =>
    request<{ bug: BugRecord }>(`/api/bugs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteBug: (id: number) =>
    request<{ ok: boolean }>(`/api/bugs/${id}`, { method: 'DELETE' }),

  addComment: (bugId: number, body: string) =>
    request<{ bug: BugRecord }>(`/api/bugs/${bugId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),
};

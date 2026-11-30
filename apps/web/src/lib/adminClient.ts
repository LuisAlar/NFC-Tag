export type TagKind = 'gift' | 'artwork';

export interface AdminTag {
  tag_id: string;
  kind: TagKind;
  status: 'unclaimed' | 'active' | 'inactive';
  item_id: string | null;
  title: string | null;
  claimed_at: string | null;
  created_at: string;
  tap_url: string;
}

export class AdminApiError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const ADMIN_TOKEN_KEY = 'nfc_admin_token';

export function getSavedAdminToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveAdminToken(token: string): void {
  try {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

export function clearAdminToken(): void {
  try {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // Ignore storage errors.
  }
}

async function adminFetch<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('x-admin-token', token);
  if (typeof init.body === 'string') headers.set('content-type', 'application/json');

  const res = await fetch(path, { ...init, headers });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string; code?: string } | null;
    throw new AdminApiError(res.status, body?.code ?? 'ERROR', body?.message ?? `Request failed (${res.status})`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export async function listAdminTags(token: string): Promise<AdminTag[]> {
  const data = await adminFetch<{ tags: AdminTag[] }>('/api/admin/tags', token);
  return data.tags;
}

export async function deleteAdminTag(token: string, tagId: string): Promise<void> {
  await adminFetch<void>(`/api/admin/tags/${encodeURIComponent(tagId)}`, token, { method: 'DELETE' });
}

export async function createAdminTag(
  token: string,
  opts: { kind: TagKind; customId?: string; itemId?: string },
): Promise<{ tag_id: string; kind: TagKind; status: 'unclaimed'; item_id: string | null; title: string | null; tap_url: string }> {
  const payload: { kind: TagKind; count?: number; ids?: string[]; item_id?: string } = { kind: opts.kind };
  const trimmed = opts.customId?.trim();
  if (trimmed) payload.ids = [trimmed];
  else payload.count = 1;
  if (opts.itemId) payload.item_id = opts.itemId;

  const data = await adminFetch<{
    tags: Array<{ tag_id: string; kind: TagKind; status: 'unclaimed'; item_id: string | null; title: string | null; tap_url: string }>;
  }>('/api/admin/tags', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.tags[0];
}

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface PublicConfig {
  configured: boolean;
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt?: number;
  user: {
    id: string;
    email: string;
  };
}

let cachedConfig: PublicConfig | null = null;
let browserClient: SupabaseClient | null = null;

const SESSION_KEY = 'mh_owner_session';

export async function getPublicConfig(): Promise<PublicConfig> {
  if (cachedConfig) return cachedConfig;
  const res = await fetch('/api/public-config');
  if (!res.ok) {
    throw new Error('Failed to load public config');
  }
  const data = (await res.json()) as PublicConfig;
  cachedConfig = data;
  return data;
}

export async function getBrowserSupabase(): Promise<SupabaseClient | null> {
  if (browserClient) return browserClient;
  const cfg = await getPublicConfig();
  if (!cfg.configured || !cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    return null;
  }
  browserClient = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return browserClient;
}

export function loadSavedSession(): AuthSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed && parsed.accessToken && parsed.user?.email) {
      return parsed;
    }
  } catch {
    // Ignore sessionStorage errors
  }
  return null;
}

export function saveSession(session: AuthSession | null): void {
  try {
    if (!session) {
      window.sessionStorage.removeItem(SESSION_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore sessionStorage errors
  }
}

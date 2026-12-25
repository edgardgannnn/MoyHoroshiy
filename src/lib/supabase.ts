import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { apiUrl } from './api';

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
let inMemorySession: AuthSession | null = null;

export async function getPublicConfig(): Promise<PublicConfig> {
  if (cachedConfig) return cachedConfig;
  const res = await fetch(apiUrl('/api/public-config'));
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
  return inMemorySession;
}

export function saveSession(session: AuthSession | null): void {
  inMemorySession = session;
}

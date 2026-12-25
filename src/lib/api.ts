const API_ORIGIN =
  typeof window !== 'undefined' && window.location.hostname === 'edgardgannnn.github.io'
    ? 'https://moyhoroshiy.netlify.app'
    : '';

export function apiUrl(path: string): string {
  return `${API_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

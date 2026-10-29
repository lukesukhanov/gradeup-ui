import { SITE } from '../constants/urls';

/**
 * Оставляет от сырого URL только путь сайта.
 *
 * @param rawUrl Сырой URL.
 * @returns Путь сайта.
 */
export function getSitePathFromUrl(rawUrl: string | null | undefined): string {
  if (!rawUrl) {
    return '/';
  }

  let url: URL;

  try {
    url = new URL(rawUrl, SITE);
  } catch {
    return '/';
  }

  if (url.origin !== SITE || url.pathname === '/login' || url.pathname.startsWith('/login/')) {
    return '/';
  }

  return url.pathname + url.search + url.hash;
}

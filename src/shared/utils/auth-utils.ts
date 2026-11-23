import { SITE } from '@shared/constants/urls';

const LOGIN_ERROR_MESSAGES: Record<string, string> = {
  access_denied: 'Вход отменён.',
  provider_error: 'Провайдер входа вернул ошибку. Попробуйте ещё раз.',
  login_failed: 'Не удалось войти. Попробуйте ещё раз.',
  unknown_login: 'Попытка входа устарела или начата в другой вкладке. Начните вход заново.',
  server_error: 'Сервис входа временно недоступен. Попробуйте позже.',
};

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

export const getMessageForLoginError = (code: string): string =>
  LOGIN_ERROR_MESSAGES[code] ?? LOGIN_ERROR_MESSAGES['login_failed'];

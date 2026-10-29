import { SITE } from '../constants/urls';
import { getMessageForLoginError, getSitePathFromUrl } from './auth-utils';

describe('getSitePathFromUrl', () => {
  it.each([
    null,
    undefined,
    '',
    'http://[',
    'https://external.example/notes',
    '//external.example/notes',
    'javascript:alert(1)',
    '/login',
    '/login/again',
    '/login?returnUrl=%2Fnotes',
  ])('заменяет недопустимый адрес %s на главную страницу', (url) =>
    expect(getSitePathFromUrl(url)).toBe('/'),
  );

  it.each(['/workspace?tab=notes#card', `${SITE}/workspace?tab=notes#card`])(
    'сохраняет путь, query и fragment адреса %s',
    (url) => expect(getSitePathFromUrl(url)).toBe('/workspace?tab=notes#card'),
  );
});

describe('getMessageForLoginError', () => {
  it.each([
    ['access_denied', 'Вход отменён.'],
    ['provider_error', 'Провайдер входа вернул ошибку. Попробуйте ещё раз.'],
    ['login_failed', 'Не удалось войти. Попробуйте ещё раз.'],
    ['unknown_login', 'Попытка входа устарела или начата в другой вкладке. Начните вход заново.'],
    ['server_error', 'Сервис входа временно недоступен. Попробуйте позже.'],
    ['unexpected_error', 'Не удалось войти. Попробуйте ещё раз.'],
  ])('показывает сообщение для кода %s', (code, message) => {
    expect(getMessageForLoginError(code)).toBe(message);
  });
});

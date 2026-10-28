//region General

/**
 * URL фронтенда.
 */
export const SITE = 'https://gradeup.ru:3443';

//endregion
//region Auth

/**
 * URL для создания нового процесса OIDC.
 */
export const LOGIN_URL = `${SITE}/api/v1/oidc/login`;

/**
 * URL для проверки текущей сессии.
 */
export const GET_SESSION_URL = `${SITE}/api/v1/oidc/session`;

/**
 * URL для выхода из системы.
 */
export const LOGOUT_URL = `${SITE}/api/v1/oidc/logout`;

//endregion

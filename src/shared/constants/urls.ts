//region General

/**
 * URL фронтенда.
 */
export const SITE = window.location.origin;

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
//region Topic

/**
 * URL для создания топика.
 */
export const CREATE_TOPIC_URL = `${SITE}/api/v1/topics`;

/**
 * URL для удаления топика.
 */
export const DELETE_TOPIC_URL = (topicId: string): string =>
  `${SITE}/api/v1/topics/${encodeURIComponent(topicId)}`;

/**
 * URL для получения топиков текущего пользователя.
 */
export const GET_CURRENT_USER_TOPICS_URL = `${SITE}/api/v1/me/topics`;

/**
 * URL для получения топика.
 */
export const GET_TOPIC_URL = (topicId: string): string =>
  `${SITE}/api/v1/topics/${encodeURIComponent(topicId)}`;

/**
 * URL для обновления топика.
 */
export const PATCH_TOPIC_URL = (topicId: string): string =>
  `${SITE}/api/v1/topics/${encodeURIComponent(topicId)}`;

//endregion
//region Repetition

/**
 * URL для получения карточек топиков для повторения.
 */
export const GET_REPETITION_TOPIC_CARDS_URL = `${SITE}/api/v1/me/repetition/cards`;

//endregion

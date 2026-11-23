import { HttpErrorResponse } from '@angular/common/http';

/** Код ошибки устаревшей версии данных. */
const OUTDATED_DATA_VERSION_ERROR_CODE = '001.0002';

/**
 * Устарела ли версия данных в запросе?
 *
 * @param error Ошибка запроса.
 * @returns Устарела ли версия данных?
 */
export function isOutdatedVersionError(error: unknown): boolean {
  return (
    error instanceof HttpErrorResponse &&
    (error.status === 409 || error.error?.errorCode === OUTDATED_DATA_VERSION_ERROR_CODE)
  );
}

/**
 * Возвращает текст ошибки API или запасной текст.
 *
 * @param error Ошибка запроса.
 * @param fallbackMessage Запасной текст.
 * @returns Текст ошибки.
 */
export function getApiErrorMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof HttpErrorResponse) {
    const errorMessage = error.error?.errorMessage;

    if (typeof errorMessage === 'string' && errorMessage.length > 0) {
      return errorMessage;
    }
  }

  return fallbackMessage;
}

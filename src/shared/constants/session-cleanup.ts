import { InjectionToken } from '@angular/core';

/** Обработчик очистки данных при завершении сессии. */
export type SessionCleanupHandler = () => void;

/** Обработчики очистки данных при завершении сессии. */
export const SESSION_CLEANUP_HANDLERS = new InjectionToken<readonly SessionCleanupHandler[]>(
  'SESSION_CLEANUP_HANDLERS',
);

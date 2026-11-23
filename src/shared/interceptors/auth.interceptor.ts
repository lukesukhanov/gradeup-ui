import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { SessionLostError } from '@shared/errors/session-lost-error';
import { AuthManager } from '@shared/managers/auth-manager';

/** При получении 401 проверяет сессию через сервис auth (он сам обновит токены)
 *  и повторяет запрос ровно один раз.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isSecuredApi(request.url)) {
    return next(request);
  }

  const authManager = inject(AuthManager);
  return next(request).pipe(
    catchError((error: unknown) => {
      if (!isUnauthorized(error)) {
        return throwError(() => error);
      }

      return from(authManager.checkSession()).pipe(
        switchMap((alive) => (alive ? next(request) : throwError(() => new SessionLostError()))),
        catchError((retryError: unknown) => {
          if (retryError instanceof SessionLostError || isUnauthorized(retryError)) {
            authManager.handleLostSession();
            return throwError(() => new SessionLostError());
          }
          return throwError(() => retryError);
        }),
      );
    }),
  );
};

/** Требует ли запрос аутентификацию? */
const isSecuredApi = (url: string) => {
  const path: string = new URL(url, window.location.origin).pathname;
  return path.startsWith('/api/') && !path.startsWith('/api/v1/oidc/');
};

/** Вернул ли запрос ошибку аутентификации? */
const isUnauthorized = (error: unknown) =>
  error instanceof HttpErrorResponse && error.status === 401;

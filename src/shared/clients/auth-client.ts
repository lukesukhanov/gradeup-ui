import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { MonoTypeOperatorFunction, Observable, retry, throwError, timer } from 'rxjs';
import { GET_SESSION_URL, LOGIN_URL, LOGOUT_URL } from '@shared/constants/urls';
import { LoginResponseDTO } from '@shared/dtos/response/login-response-dto';

/** Клиент сервиса auth. */
@Service()
export class AuthClient {
  // region Dependencies

  private readonly http = inject(HttpClient);

  // endregion
  // region Public

  /** Проверяет сессию, при необходимости обновляя токены: 204 — жива, 404 — нет. */
  checkSession(): Observable<void> {
    return this.http.get<void>(GET_SESSION_URL).pipe(retryOnceWhileSessionLocked());
  }

  /**
   * Создаёт процесс входа и возвращает URL провайдера.
   *
   * @param redirectUrl URL для редиректа пользователя после завершения процесса OIDC.
   * @returns Тело ответа.
   */
  login(redirectUrl: string): Observable<LoginResponseDTO> {
    return this.http.post<LoginResponseDTO>(LOGIN_URL, null, { params: { redirectUrl } });
  }

  /** Выходит из системы. */
  logout(): Observable<void> {
    return this.http.post<void>(LOGOUT_URL, null);
  }

  // endregion
}

/**
 * Повторяет запрос один раз при 503 от auth.
 *
 * <p>Сервер отвечает 503, только прождав блокировку сессии до 10 с,
 * то есть держатель блокировки завис: больше одного повтора лишь затянет ожидание.
 */
function retryOnceWhileSessionLocked<T>(): MonoTypeOperatorFunction<T> {
  return retry({
    count: 1,
    delay: (error: unknown) =>
      error instanceof HttpErrorResponse && error.status === 503
        ? timer((Number(error.headers.get('Retry-After')) || 1) * 1000)
        : throwError(() => error),
  });
}

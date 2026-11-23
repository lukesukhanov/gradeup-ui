import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { AuthClient } from '@shared/clients/auth-client';

/** Сервис для работы с аутентификацией. **/
@Service()
export class AuthService {
  // region Dependencies

  private readonly _authClient = inject(AuthClient);

  // endregion
  // region Public

  /** Проверяет сессию, при необходимости обновляя токены: 204 — жива, 404 — нет. */
  checkSession(): Observable<void> {
    return this._authClient.checkSession();
  }

  /**
   * Создаёт новый процесс OIDC или обновляет существующую сессию пользователя.
   *
   * @param redirectUrl URL для редиректа пользователя после завершения процесса OIDC.
   * @returns URL для редиректа пользователя на OIDC провайдера для аутентификации.
   */
  login(redirectUrl: string): Observable<URL> {
    return this._authClient
      .login(redirectUrl)
      .pipe(map((responseBody) => new URL(responseBody.redirectUrlToOidcProvider!)));
  }

  /** Выходит из системы. */
  logout(): Observable<void> {
    return this._authClient.logout();
  }

  // endregion
}

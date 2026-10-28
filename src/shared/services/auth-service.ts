import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { AuthClient } from '../clients/auth-client';

/** Сервис для работы с аутентификацией. **/
@Injectable({ providedIn: 'root' })
export class AuthService {
  //region Dependencies

  private readonly _authClient = inject(AuthClient);

  //endregion
  //region Public

  /**
   * Создаёт новый процесс OIDC или обновляет существующую сессию пользователя.
   *
   * @param redirectUrl URL для редиректа пользователя после завершения процесса OIDC.
   * @return URL для редиректа пользователя на OIDC провайдера для аутентификации.
   */
  login(redirectUrl: string) {
    return this._authClient
      .login(redirectUrl)
      .pipe(map((responseBosy) => responseBosy.redirectUrlToOidcProvider));
  }

  /** Проверяет сессию, при необходимости обновляя токены: 204 — жива, 404 — нет. */
  checkSession() {
    return this._authClient.checkSession();
  }

  /** Выходит из системы. */
  logout() {
    return this._authClient.logout();
  }

  //endregion
}

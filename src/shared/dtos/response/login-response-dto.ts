/** Тело ответа для создания нового процесса OIDC. */
export class LoginResponseDTO {
  //region Fields

  /** URL для редиректа пользователя на OIDC провайдера для аутентификации. */
  private readonly _redirectUrlToOidcProvider: string | undefined;

  //endregion
  //region Constructor

  constructor(redirectUrlToOidcProvider: string | undefined) {
    this._redirectUrlToOidcProvider = redirectUrlToOidcProvider;
  }

  //endregion
  //region Getters

  /** URL для редиректа пользователя на OIDC провайдера для аутентификации. */
  get redirectUrlToOidcProvider() {
    return this._redirectUrlToOidcProvider;
  }

  //endregion
}

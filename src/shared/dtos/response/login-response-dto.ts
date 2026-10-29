/** Тело ответа для создания нового процесса OIDC. */
export interface LoginResponseDTO {
  // region Fields

  /** URL для редиректа пользователя на OIDC провайдера для аутентификации. */
  redirectUrlToOidcProvider: string | undefined;

  // endregion
}

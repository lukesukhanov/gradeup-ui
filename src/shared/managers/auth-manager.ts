import { HttpErrorResponse } from '@angular/common/http';
import { computed, DestroyRef, inject, Service, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { WINDOW } from '@shared/constants/window';
import { ChannelMessage } from '@shared/enums/channel-message';
import { SessionStatus } from '@shared/enums/session-status';
import { AuthService } from '@shared/services/auth-service';

/** Менеджер для работы с аутентификацией. **/
@Service()
export class AuthManager {
  // region Dependencies

  private readonly _authService = inject(AuthService);

  private readonly _router = inject(Router);

  private readonly _window = inject(WINDOW);

  // endregion
  // region Signals

  private readonly _status = signal<SessionStatus>(SessionStatus.UNKNOWN);

  readonly status = this._status.asReadonly();

  readonly isAuthenticated = computed(() => this._status() === SessionStatus.AUTHENTICATED);

  // endregion
  // region Fields

  private readonly _channel = new this._window.BroadcastChannel('gradeup-session');

  // endregion
  // region Promises

  /** Текущая проверка сессии, чтобы не дублировать запросы. */
  private _pendingSessionCheck: Promise<boolean> | null = null;

  /** Текущий выход из системы, чтобы не дублировать запросы. */
  private _pendingLogout: Promise<void> | null = null;

  // endregion
  // region Constructor

  constructor() {
    this._channel.onmessage = ({ data }: MessageEvent<ChannelMessage>) => {
      if (data === ChannelMessage.LOGOUT) {
        this.clearSessionState();
        this._window.location.replace('/login');
      }
    };
    inject(DestroyRef).onDestroy(() => this._channel.close());
  }

  // endregion
  // region Public

  /** Проверяет сессию, при необходимости обновляя токены: 204 — жива, 404 — нет. */
  checkSession(): Promise<boolean> {
    this._pendingSessionCheck ??= firstValueFrom(this._authService.checkSession())
      .then(
        () => {
          this._status.set(SessionStatus.AUTHENTICATED);
          return true;
        },
        (error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 404) {
            this.clearSessionState();
            return false;
          }
          throw error;
        },
      )
      .finally(() => (this._pendingSessionCheck = null));
    return this._pendingSessionCheck;
  }

  /** Обрабатывает ситуацию, когда сессия пропала во время работы. */
  handleLostSession(): void {
    this.clearSessionState();
    const navigation = this._router.currentNavigation();
    const returnUrl = navigation
      ? this._router.serializeUrl(navigation.finalUrl ?? navigation.extractedUrl)
      : this._router.url;

    if (returnUrl.startsWith('/login')) {
      return;
    }

    this._router.navigate(['/login'], { queryParams: { returnUrl } });
  }

  /**
   * Создаёт новый процесс OIDC или обновляет существующую сессию пользователя.
   *
   * @param returnUrl URL для редиректа пользователя, если уже есть авторизованная сессия.
   */
  async login(returnUrl: string): Promise<void> {
    if (await this.checkSession()) {
      await this._router.navigateByUrl(returnUrl);
      return;
    }

    const redirectUrl = new URL('/login', this._window.location.origin);
    redirectUrl.searchParams.set('returnUrl', returnUrl);
    const redirectUrlToOidcProvider = await firstValueFrom(
      this._authService.login(redirectUrl.href),
    );
    this._window.location.assign(redirectUrlToOidcProvider);
  }

  /** Выходит из системы. */
  logout(): Promise<void> {
    this._pendingLogout ??= firstValueFrom(this._authService.logout())
      .then(() => {
        this.clearSessionState();
        this._channel.postMessage(ChannelMessage.LOGOUT satisfies ChannelMessage);
        this._window.location.replace('/login');
      })
      .finally(() => (this._pendingLogout = null));

    return this._pendingLogout;
  }

  // endregion
  // region Private

  /** Очищает локальное состояние завершённой сессии. */
  private clearSessionState(): void {
    this._status.set(SessionStatus.ANONIMOUS);
  }

  // endregion
}

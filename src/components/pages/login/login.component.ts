import { Component, inject, input, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthManager } from '../../../shared/managers/auth-manager';
import { getMessageForLoginError, getSitePathFromUrl } from '../../../shared/utils/auth-utils';

/** Страница логина. */
@Component({
  host: { '(window:pageshow)': 'onPageShow($event)' },
  imports: [],
  selector: 'app-login',
  styleUrl: './login.component.scss',
  templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit {
  // region Dependencies

  private readonly _activatedRoute = inject(ActivatedRoute);

  private readonly _authManager = inject(AuthManager);

  private readonly _router = inject(Router);

  // endregion
  // region Inputs

  readonly loginErrorCode = input<string>(undefined, { alias: 'loginError' });

  readonly returnUrl = input<string>();

  // endregion
  // region Signals

  protected readonly errorMessage = signal<string | null>(null);

  protected readonly pending = signal(false);

  // endregion
  // region Lifecycle

  ngOnInit(): void {
    const loginErrorCode = this.loginErrorCode();

    if (!loginErrorCode) {
      return;
    }

    this.errorMessage.set(getMessageForLoginError(loginErrorCode));
    this._router.navigate([], {
      queryParams: { loginError: null },
      queryParamsHandling: 'merge',
      relativeTo: this._activatedRoute,
      replaceUrl: true,
    });
  }

  // endregion
  // region Protected

  protected async onLogin(): Promise<void> {
    this.pending.set(true);
    this.errorMessage.set(null);

    try {
      await this._authManager.login(getSitePathFromUrl(this.returnUrl()));
    } catch {
      this.pending.set(false);
      this.errorMessage.set('Не удалось начать вход. Попробуйте ещё раз.');
    }
  }

  /** «Назад» со страницы провайдера восстанавливает страницу из bfcache с pending=true. */
  protected onPageShow(event: PageTransitionEvent): void {
    if (event.persisted) {
      this.pending.set(false);
    }
  }

  // endregion
}

import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthManager } from '@shared/managers/auth-manager';

/** Панель навигации. */
@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-navigation-bar',
  styleUrl: './navigation-bar.component.scss',
  templateUrl: './navigation-bar.component.html',
})
export class NavigationBarComponent {
  // region Dependencies

  private readonly _authManager = inject(AuthManager);

  // endregion
  // region Signals

  /** Идёт ли выход из системы? */
  protected readonly loggingOut = signal(false);

  /** Ошибка выхода из системы. */
  protected readonly logoutError = signal<string | null>(null);

  // endregion
  // region Protected

  /** Выходит из системы. */
  protected async onLogout(): Promise<void> {
    if (this.loggingOut()) {
      return;
    }

    this.loggingOut.set(true);
    this.logoutError.set(null);

    try {
      await this._authManager.logout();
    } catch {
      this.logoutError.set('Не удалось выйти. Попробуйте ещё раз.');
    } finally {
      this.loggingOut.set(false);
    }
  }

  // endregion
}

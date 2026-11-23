import { effect, inject, Service } from '@angular/core';
import { SESSION_CLEANUP_HANDLERS } from '@shared/constants/session-cleanup';
import { SessionStatus } from '@shared/enums/session-status';
import { AuthManager } from '@shared/managers/auth-manager';

/** Очищает данные приложения при завершении сессии. */
@Service()
export class SessionCleanupService {
  // region Dependencies

  private readonly _authManager = inject(AuthManager);

  private readonly _handlers = inject(SESSION_CLEANUP_HANDLERS, { optional: true }) ?? [];

  // endregion
  // region Constructor

  constructor() {
    effect(() => {
      if (this._authManager.status() !== SessionStatus.ANONIMOUS) {
        return;
      }

      for (const handler of this._handlers) {
        handler();
      }
    });
  }

  // endregion
}

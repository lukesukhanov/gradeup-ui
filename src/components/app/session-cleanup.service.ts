import { effect, inject, Service } from '@angular/core';
import { SessionStatus } from '@shared/enums/session-status';
import { AuthManager } from '@shared/managers/auth-manager';
import { TOPIC_TREE_STORE } from '@shared/stores/topic-tree-store';

/** Очищает данные приложения при завершении сессии. */
@Service()
export class SessionCleanupService {
  // region Dependencies

  private readonly _authManager = inject(AuthManager);

  private readonly _topicTreeStore = inject(TOPIC_TREE_STORE);

  // endregion
  // region Constructor

  constructor() {
    effect(() => {
      if (this._authManager.status() === SessionStatus.ANONIMOUS) {
        this._topicTreeStore.reset();
      }
    });
  }

  // endregion
}

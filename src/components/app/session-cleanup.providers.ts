import { inject, Provider } from '@angular/core';
import { SESSION_CLEANUP_HANDLERS } from '@shared/constants/session-cleanup';
import { TOPIC_TREE_STORE } from '@shared/stores/topic-tree-store';

/** Регистрирует очистку данных фич при завершении сессии. */
export function provideSessionCleanupHandlers(): Provider {
  return {
    provide: SESSION_CLEANUP_HANDLERS,
    useFactory: () => {
      const topicTreeStore = inject(TOPIC_TREE_STORE);

      return [() => topicTreeStore.reset()];
    },
  };
}

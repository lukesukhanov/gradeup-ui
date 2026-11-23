import { Component, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SessionStatus } from '@shared/enums/session-status';
import { AuthManager } from '@shared/managers/auth-manager';
import { TOPIC_TREE_STORE } from '@shared/stores/topic-tree-store';

/** Корневой компонент приложения. */
@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.component.scss',
  templateUrl: './app.component.html',
})
export class AppComponent {
  // region Dependencies

  private readonly authManager = inject(AuthManager);

  private readonly topicTreeStore = inject(TOPIC_TREE_STORE);

  // endregion
  // region Constructor

  constructor() {
    effect(() => {
      if (this.authManager.status() === SessionStatus.ANONIMOUS) {
        this.topicTreeStore.reset();
      }
    });
  }

  // endregion
}

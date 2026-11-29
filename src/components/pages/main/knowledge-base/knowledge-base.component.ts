import { Component, DestroyRef, effect, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { TOPIC_TREE_STORE } from '@shared/stores/topic-tree-store';
import { TopicTreeComponent } from '@pages/main/topic-tree/topic-tree.component';

/** База знаний. */
@Component({
  imports: [TopicTreeComponent, RouterOutlet],
  selector: 'app-knowledge-base',
  styleUrl: './knowledge-base.component.scss',
  templateUrl: './knowledge-base.component.html',
})
export class KnowledgeBaseComponent implements OnInit {
  // region Dependencies

  private readonly destroyRef = inject(DestroyRef);

  private readonly router = inject(Router);

  private readonly topicTreeStore = inject(TOPIC_TREE_STORE);

  // endregion
  // region Signals

  /** Открыта ли панель тем на мобильном экране? */
  protected readonly mobileTreeOpen = signal(false);

  // endregion
  // region Constructor

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.closeMobileTree());

    effect((onCleanup) => {
      if (!this.mobileTreeOpen()) {
        return;
      }

      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      onCleanup(() => {
        document.body.style.overflow = previousOverflow;
      });
    });
  }

  // endregion
  // region Lifecycle

  ngOnInit(): void {
    this.topicTreeStore.loadTopicTree();
  }

  // endregion
  // region Protected

  /** Закрывает панель тем на мобильном экране. */
  protected closeMobileTree(): void {
    this.mobileTreeOpen.set(false);
  }

  /** Переключает панель тем на мобильном экране. */
  protected toggleMobileTree(): void {
    this.mobileTreeOpen.update((open) => !open);
  }

  // endregion
}

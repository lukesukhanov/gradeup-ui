import { Dialog } from '@angular/cdk/dialog';
import { CdkMenuModule } from '@angular/cdk/menu';
import { Component, DestroyRef, effect, inject, input, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { LoadingStatus } from '../../../../shared/enums/loading-status';
import { TOPIC_STORE } from '../../../../shared/stores/topic-store';
import { TOPIC_TREE_STORE } from '../../../../shared/stores/topic-tree-store';
import {
  DeleteTopicDialogComponent,
  DeleteTopicDialogResult,
} from '../delete-topic-dialog/delete-topic-dialog.component';

/** Топик. */
@Component({
  imports: [CdkMenuModule],
  providers: [TOPIC_STORE],
  selector: 'app-topic',
  styleUrl: './topic.component.scss',
  templateUrl: './topic.component.html',
})
export class TopicComponent {
  // region Dependencies

  protected readonly topicStore = inject(TOPIC_STORE);

  protected readonly topicTreeStore = inject(TOPIC_TREE_STORE);

  private readonly dialog = inject(Dialog);

  private readonly destroyRef = inject(DestroyRef);

  private readonly router = inject(Router);

  // endregion
  // region Fields

  protected readonly LoadingStatus = LoadingStatus;

  // endregion
  // region Inputs

  /** ID топика. */
  readonly topicId = input.required<string>();

  // endregion
  // region Constructor

  constructor() {
    this.topicStore.loadTopic(this.topicId);

    effect(() => {
      const topicId = this.topicId();
      const nodesById = this.topicTreeStore.topicNodesById();

      if (nodesById.has(topicId)) {
        untracked(() => this.topicTreeStore.expandAncestors(topicId));
      }
    });
  }

  // endregion
  // region Protected

  /** Открывает модальное окно с подтверждением удаления топика. */
  protected openDeleteTopicDialog(): void {
    const topic = this.topicStore.topic();

    if (!topic || this.dialog.getDialogById('delete-topic')) {
      return;
    }

    this.dialog
      .open<DeleteTopicDialogResult>(DeleteTopicDialogComponent, {
        id: 'delete-topic',
        data: topic,
        autoFocus: '#delete-topic-cancel',
        maxWidth: 'calc(100vw - 32px)',
      })
      .closed.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (this.topicId() !== topic.id) {
          return;
        }

        if (result === 'reload') {
          this.topicStore.loadTopic(topic.id);
        } else if (result === 'deleted') {
          void this.router.navigate(
            topic.parentId ? ['/knowledge-base/topics', topic.parentId] : ['/knowledge-base'],
          );
        }
      });
  }

  // endregion
}

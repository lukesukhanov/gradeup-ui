import { Dialog } from '@angular/cdk/dialog';
import { CdkTreeModule } from '@angular/cdk/tree';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { DIALOG_MAX_WIDTH } from '../../../../shared/constants/dialog';
import { TopicNodeDTO } from '../../../../shared/dtos/service/topic-node-dto';
import { TOPIC_TREE_STORE } from '../../../../shared/stores/topic-tree-store';
import { CreateTopicDialogComponent } from '../create-topic-dialog/create-topic-dialog.component';

/** Дерево топиков. */
@Component({
  imports: [CdkTreeModule, RouterLink, RouterLinkActive],
  selector: 'app-topic-tree',
  styleUrl: './topic-tree.component.scss',
  templateUrl: './topic-tree.component.html',
})
export class TopicTreeComponent {
  // region Dependencies

  protected readonly topicTreeStore = inject(TOPIC_TREE_STORE);

  private readonly destroyRef = inject(DestroyRef);

  private readonly dialog = inject(Dialog);

  private readonly router = inject(Router);

  // endregion
  // region Protected

  protected readonly getExpansionKey = (topicNode: TopicNodeDTO): string => topicNode.id;

  protected readonly getLevelAccessor = (topicNode: TopicNodeDTO): number => topicNode.level;

  protected readonly getTrackById = (_index: number, topicNode: TopicNodeDTO): string =>
    topicNode.id;

  /**
   * Открывает топик.
   *
   * @param topicId ID ноды дерева топиков.
   */
  protected openTopic(topicId: string): void {
    void this.router.navigate(['/knowledge-base/topics', topicId]);
  }

  /** Открывает диалог для создания топика. */
  protected openCreateTopicDialog(): void {
    this.dialog
      .open<string>(CreateTopicDialogComponent, {
        id: 'create-topic',
        autoFocus: '#topic-name',
        maxWidth: DIALOG_MAX_WIDTH,
      })
      .closed.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((id) => {
        if (id) {
          this.openTopic(id);
        }
      });
  }

  // endregion
}

import { CdkTreeModule } from '@angular/cdk/tree';
import { Component, DestroyRef, inject, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TopicNode } from '@shared/models/topic-node';
import { TopicDialogService } from '@shared/services/topic-dialog.service';
import { TOPIC_TREE_STORE } from '@shared/stores/topic-tree-store';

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

  private readonly router = inject(Router);

  private readonly topicDialogService = inject(TopicDialogService);

  // endregion
  // region Outputs

  /** Запрос на закрытие панели тем. */
  readonly close = output<void>();

  // endregion
  // region Protected

  protected readonly getExpansionKey = (topicNode: TopicNode): string => topicNode.id;

  protected readonly getLevelAccessor = (topicNode: TopicNode): number => topicNode.level;

  protected readonly getTrackById = (_index: number, topicNode: TopicNode): string => topicNode.id;

  /**
   * Открывает топик и раскрывает его дочерние топики.
   *
   * @param topicId ID ноды дерева топиков.
   */
  protected openTopic(topicId: string): void {
    this.topicTreeStore.updateTopicNodeExpandedStatus(topicId, true);
    void this.router.navigate(['/knowledge-base/topics', topicId]);
  }

  /** Открывает диалог для создания топика. */
  protected openCreateTopicDialog(): void {
    this.topicDialogService
      .openCreate(this.getCurrentParentTopicId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((id) => {
        if (id) {
          this.openTopic(id);
        }
      });
  }

  // endregion
  // region Private

  /**
   * Возвращает ID открытого топика для выбора в качестве родительского.
   *
   * @returns ID открытого топика или `null`, если открыт не топик или его нет в дереве.
   */
  private getCurrentParentTopicId(): string | null {
    let route = this.router.routerState.snapshot.root;

    while (route.firstChild) {
      route = route.firstChild;
    }

    const topicId = route.paramMap.get('topicId');

    return topicId && this.topicTreeStore.topicNodesById().has(topicId) ? topicId : null;
  }

  // endregion
}

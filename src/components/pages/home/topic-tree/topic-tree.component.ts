import { CdkTreeModule } from '@angular/cdk/tree';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TopicNodeDTO } from '../../../../shared/dtos/service/topic-node-dto';
import { LoadingStatus } from '../../../../shared/enums/loading-status';
import { TOPIC_TREE_STORE } from '../../../../shared/stores/topic-tree-store';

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

  private readonly router = inject(Router);

  // endregion
  // region Fields

  protected readonly LoadingStatus = LoadingStatus;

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

  /**
   * Повторно загружает дерево топиков.
   */
  protected retryTopicTreeLoading(): void {
    this.topicTreeStore.loadTopicTree();
  }

  // endregion
}

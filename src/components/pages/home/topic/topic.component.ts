import { CdkMenuModule } from '@angular/cdk/menu';
import { Component, effect, inject, input, untracked } from '@angular/core';
import { LoadingStatus } from '../../../../shared/enums/loading-status';
import { TOPIC_STORE } from '../../../../shared/stores/topic-store';
import { TOPIC_TREE_STORE } from '../../../../shared/stores/topic-tree-store';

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
    effect(() => {
      const topicId = this.topicId();
      const nodesById = this.topicTreeStore.topicNodesById();

      if (nodesById.has(topicId)) {
        untracked(() => this.topicTreeStore.expandAncestors(topicId));
      }
    });

    effect(() => {
      this.topicStore.loadTopic(this.topicId);
    });
  }

  // endregion
  // region Protected

  /** Заглушка удаления до появления API. */
  protected deleteTopic(): void {}

  // endregion
}

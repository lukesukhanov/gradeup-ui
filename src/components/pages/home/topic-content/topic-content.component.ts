import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TopicNodeDTO } from '../../../../shared/dtos/service/topic-node-dto';
import { LoadingStatus } from '../../../../shared/enums/loading-status';
import { TOPIC_TREE_STORE } from '../../../../shared/stores/topic-tree-store';

/** Содержимое выбранного топика. */
@Component({
  imports: [RouterLink],
  selector: 'app-topic-content',
  styleUrl: './topic-content.component.scss',
  templateUrl: './topic-content.component.html',
})
export class TopicPageComponent {
  // region Dependencies

  protected readonly topicTreeStore = inject(TOPIC_TREE_STORE);

  // endregion
  // region Fields

  protected readonly LoadingStatus = LoadingStatus;

  // endregion
  // region Inputs

  /** ID топика. */
  readonly topicId = input.required<string>();

  // endregion
  // region Signals

  /** Топик. */
  protected readonly topic = computed<TopicNodeDTO | undefined>(() =>
    this.topicTreeStore.topicNodesById().get(this.topicId()),
  );

  // endregion
}

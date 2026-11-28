import { Component, effect, inject, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LoadingStatus } from '@shared/enums/loading-status';
import { TOPIC_CARD_REPETITION_STORE } from '@shared/stores/topic-card-repetition-store';
import { TOPIC_TREE_STORE } from '@shared/stores/topic-tree-store';

/** Повторение карточек. */
@Component({
  imports: [RouterLink],
  providers: [TOPIC_CARD_REPETITION_STORE],
  selector: 'app-repetition',
  styleUrl: './repetition.component.scss',
  templateUrl: './repetition.component.html',
})
export class RepetitionComponent {
  // region Dependencies

  protected readonly repetitionStore = inject(TOPIC_CARD_REPETITION_STORE);

  protected readonly topicTreeStore = inject(TOPIC_TREE_STORE);

  // endregion
  // region Fields

  protected readonly LoadingStatus = LoadingStatus;

  // endregion
  // region Constructor

  constructor() {
    this.topicTreeStore.loadTopicTree();

    effect(() => {
      if (this.topicTreeStore.loadingStatus() !== LoadingStatus.LOADED) {
        return;
      }

      const topicIds = this.topicTreeStore.topicNodes().map((topicNode) => topicNode.id);

      untracked(() => this.repetitionStore.initializeSelection(topicIds));
    });
  }

  // endregion
  // region Protected

  /** Повторяет загрузку топиков. */
  protected reloadTopics(): void {
    this.topicTreeStore.loadTopicTree();
  }

  /**
   * Переключает выбор топика.
   *
   * @param topicId ID топика.
   */
  protected toggleTopic(topicId: string): void {
    this.repetitionStore.toggleTopic(topicId);
  }

  /** Выбирает все топики. */
  protected selectAllTopics(): void {
    this.repetitionStore.selectAll(
      this.topicTreeStore.topicNodes().map((topicNode) => topicNode.id),
    );
  }

  /** Снимает выбор со всех топиков. */
  protected clearTopics(): void {
    this.repetitionStore.clearSelection();
  }

  /** Начинает повторение. */
  protected startRepetition(): void {
    this.repetitionStore.start();
  }

  /** Показывает ответ. */
  protected revealAnswer(): void {
    this.repetitionStore.revealAnswer();
  }

  /** Переходит к следующей карточке. */
  protected nextCard(): void {
    this.repetitionStore.nextCard();
  }

  /** Возвращает на выбор топиков. */
  protected backToSetup(): void {
    this.repetitionStore.backToSetup();
  }

  /** Начинает повторение заново. */
  protected restartRepetition(): void {
    this.repetitionStore.restart();
  }

  // endregion
}

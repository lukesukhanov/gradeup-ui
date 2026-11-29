import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LoadingStatus } from '@shared/enums/loading-status';
import { TopicMarkdownPipe } from '@shared/pipes/topic-markdown-pipe';
import { TOPIC_CARD_REPETITION_STORE } from '@shared/stores/topic-card-repetition-store';
import { TOPIC_TREE_STORE } from '@shared/stores/topic-tree-store';

/** Повторение карточек. */
@Component({
  imports: [RouterLink, TopicMarkdownPipe],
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
  // region Signals

  /** Путь текущей карточки: все родительские топики и сам топик. */
  protected readonly currentTopicPath = computed<readonly string[]>(() => {
    const card = this.repetitionStore.currentCard();

    if (!card) {
      return [];
    }

    const ancestorTitles = this.topicTreeStore
      .getAncestors(card.topicId)
      .map((topicNode) => topicNode.title);

    return [...ancestorTitles, card.topicTitle];
  });

  // endregion
  // region Fields

  protected readonly LoadingStatus = LoadingStatus;

  // endregion
  // region Constructor

  constructor() {
    this.topicTreeStore.loadTopicTree();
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
    const descendantTopicIds = this.topicTreeStore
      .getDescendants(topicId)
      .map((topicNode) => topicNode.id);
    this.repetitionStore.toggleTopic(topicId, descendantTopicIds);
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

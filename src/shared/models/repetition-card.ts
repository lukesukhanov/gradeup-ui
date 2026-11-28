/** Карточка топика для повторения. */
export interface RepetitionTopicCard {
  /** ID. */
  id: string;

  /** ID топика. */
  topicId: string;

  /** Название топика. */
  topicTitle: string;

  /** Вопрос. */
  question: string;

  /** Ответ. */
  answer: string;
}

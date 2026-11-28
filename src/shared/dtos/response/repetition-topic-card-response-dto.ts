/** Карточка топика для повторения. */
export interface RepetitionTopicCardResponseDTO {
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

import { RepetitionTopicCardResponseDTO } from '@shared/dtos/response/repetition-topic-card-response-dto';

/** Тело ответа для получения карточек топиков в случайном порядке для повторения. */
export interface GetRepetitionTopicCardsResponseDTO {
  /** Карточки топиков для повторения. */
  cards: RepetitionTopicCardResponseDTO[];
}

import { TopicResponseDTO } from './topic-response-dto';

/** Тело ответа для получения топиков, принадлежащих текущему пользователю. */
export interface GetCurrentUserTopicsResponseDTO {
  // region Fields

  /** Топики, принадлежащие текущему пользователю. */
  topics: TopicResponseDTO[];

  // endregion
}

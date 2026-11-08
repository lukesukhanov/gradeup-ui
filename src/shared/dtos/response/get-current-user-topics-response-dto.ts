import { ShortTopicResponseDTO } from './short-topic-response-dto';

/** Тело ответа для получения топиков, принадлежащих текущему пользователю. */
export interface GetCurrentUserTopicsResponseDTO {
  /** Топики, принадлежащие текущему пользователю. */
  topics: ShortTopicResponseDTO[];
}

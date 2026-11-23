import { ShortTopicResponseDTO } from '@shared/dtos/response/short-topic-response-dto';

/** Тело ответа для получения топиков, принадлежащих текущему пользователю. */
export interface GetCurrentUserTopicsResponseDTO {
  /** Топики, принадлежащие текущему пользователю. */
  topics: ShortTopicResponseDTO[];
}

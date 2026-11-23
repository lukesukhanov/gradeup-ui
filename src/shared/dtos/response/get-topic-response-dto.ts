import { TopicResponseDTO } from '@shared/dtos/response/topic-response-dto';

/** Тело ответа для получения топика. */
export interface GetTopicResponseDTO {
  /** Топик. */
  topic: TopicResponseDTO;
}

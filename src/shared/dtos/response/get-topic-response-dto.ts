import { TopicResponseDTO } from './topic-response-dto';

/** Тело ответа для получения топика. */
export interface GetTopicResponseDTO {
  /** Топик. */
  topic: TopicResponseDTO;
}

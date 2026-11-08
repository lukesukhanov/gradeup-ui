import { ShortTopicResponseDTO } from './short-topic-response-dto';

/** Топик. */
export interface TopicResponseDTO extends ShortTopicResponseDTO {
  /** Содержимое топика. */
  content: string;

  /** Версия данных. */
  version: number;
}

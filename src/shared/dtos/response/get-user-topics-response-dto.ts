import { TopicResponseDTO } from "./topic-response-dto";

/** Тело ответа для получения топиков, принадлежащих указанному пользователю. */
export interface GetUserTopicsResponseDTO {
  // region Fields

  /** Топики, принадлежащие указанному пользователю. */
  topics: TopicResponseDTO[];

  // endregion
}

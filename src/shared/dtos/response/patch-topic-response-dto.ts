import { VersionResponseDTO } from './version-response-dto';

/** Тело ответа для обновления топика. */
export interface PatchTopicResponseDTO {
  /** Топик. */
  topic: VersionResponseDTO;
}

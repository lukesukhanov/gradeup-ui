import { VersionResponseDTO } from '@shared/dtos/response/version-response-dto';

/** Тело ответа для обновления топика. */
export interface PatchTopicResponseDTO {
  /** Топик. */
  topic: VersionResponseDTO;
}

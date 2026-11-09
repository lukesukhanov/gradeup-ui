/** Тело запроса для обновления топика. */
export interface PatchTopicRequestDTO {
  /** Название топика. */
  title: string | null;

  /** Содержимое топика. */
  content: string | null;

  /** Версия данных. */
  version: number;
}

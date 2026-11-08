/** Топик. */
export interface TopicResponseDTO {
  /** ID. */
  id: string;

  /** ID родительского топика. */
  parentId: string | null;

  /** Название топика. */
  title: string;

  /** Содержимое топика. */
  content: string;

  /** Версия данных. */
  version: number;
}

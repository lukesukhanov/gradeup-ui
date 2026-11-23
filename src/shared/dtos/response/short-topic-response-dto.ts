/** Топик. */
export interface ShortTopicResponseDTO {
  /** ID. */
  id: string;

  /** ID родительского топика. */
  parentId: string | null;

  /** Название топика. */
  title: string;
}

/** Тело запроса для создания топика. */
export interface CreateTopicRequestDTO {
  /** ID родительского топика. */
  parentId: string | null;

  /** Название топика. */
  title: string;
}

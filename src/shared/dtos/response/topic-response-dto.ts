/** Топик. */
export interface TopicResponseDTO {
  // region Fields

  /** ID. */
  id: string;

  /** ID родительского топика. */
  parentId: string | null;

  /** Название топика. */
  title: string;

  /** Число карточек в топике. */
  cardsCount: number;

  // endregion
}

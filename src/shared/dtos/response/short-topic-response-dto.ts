/** Топик. */
export interface ShortTopicResponseDTO {
  /** ID. */
  id: string;

  /** ID родительского топика. */
  parentId: string | null;

  /** Название топика. */
  title: string;

  /** Число карточек в топике. */
  cardsCount: number;
}

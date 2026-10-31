/** Топик. */
export interface TopicDTO {
  // region Fields

  /** ID. */
  id: string;

  /** ID родительского топика. */
  parentId: string | null;

  /** Название топика. */
  title: string;

  /** Высота топика в дереве. */
  height: number;

  /** Есть ли у топика дочерние топики? */
  hasChildren: boolean;

  /** Число карточек в топике. */
  cardsCount: number;

  // endregion
}

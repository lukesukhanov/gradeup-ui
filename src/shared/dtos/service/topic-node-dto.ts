/** Нода в дереве топиков. */
export interface TopicNodeDTO {
  // region Fields

  /** ID. */
  id: string;

  /** ID родительского топика. */
  parentId: string | null;

  /** Название топика. */
  title: string;

  /** Уровень вложенности топика в дереве. */
  level: number;

  /** Можно ли раскрыть ноду? */
  expandable: boolean;

  /** Число карточек в топике. */
  cardsCount: number;

  // endregion
}

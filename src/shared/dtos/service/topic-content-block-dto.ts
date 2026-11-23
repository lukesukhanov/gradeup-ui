/** Блок содержимого топика. */
export type TopicContentBlockDTO =
  | {
      /** Тип блока. */
      type: 'text';

      /** Текст. */
      text: string;
    }
  | {
      /** Тип блока. */
      type: 'card';

      /** Вопрос. */
      question: string;

      /** Ответ. */
      answer: string;
    };

import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { TopicContentBlock } from '@shared/models/topic-content-block';
import { parseTopicContent } from '@shared/utils/topic-content-parser';
import { TOPIC_EDITOR_STORE } from './topic-editor-store';
import { TOPIC_STORE } from './topic-store';

/** Состояние хранилища чтения топика. */
type State = {
  /** Индексы раскрытых ответов карточек. */
  _openAnswerIndexes: ReadonlySet<number>;
};

/** Начальное состояние хранилища чтения топика. */
const initialState: State = {
  _openAnswerIndexes: new Set<number>(),
};

/** Хранилище чтения топика. */
export const TOPIC_READER_STORE = signalStore(
  withState(initialState),

  withProps(() => {
    const topicStore = inject(TOPIC_STORE);
    const editorStore = inject(TOPIC_EDITOR_STORE);

    return {
      /** Блоки содержимого топика. */
      contentBlocks: computed<TopicContentBlock[]>(() => {
        const topic = topicStore.topic();
        return topic ? parseTopicContent(topic.content) : [];
      }),

      /** Число карточек в топике. */
      cardCount: computed(() => {
        const topic = topicStore.topic();
        const content = editorStore.editing() ? editorStore.draft().content : topic?.content;

        return content
          ? parseTopicContent(content).filter((block) => block.type === 'card').length
          : 0;
      }),
    };
  }),

  withComputed((store) => ({
    /** Индексы раскрытых ответов карточек. */
    openAnswerIndexes: computed(() => store._openAnswerIndexes()),
  })),

  withMethods((store) => ({
    /**
     * Переключает видимость ответа карточки.
     *
     * @param index Индекс блока содержимого.
     */
    toggleAnswer(index: number): void {
      const openAnswerIndexes = new Set(store._openAnswerIndexes());

      if (openAnswerIndexes.has(index)) {
        openAnswerIndexes.delete(index);
      } else {
        openAnswerIndexes.add(index);
      }

      patchState(store, { _openAnswerIndexes: openAnswerIndexes });
    },

    /** Скрывает все ответы карточек. */
    resetAnswers(): void {
      if (store._openAnswerIndexes().size === 0) {
        return;
      }

      patchState(store, { _openAnswerIndexes: new Set<number>() });
    },
  })),
);

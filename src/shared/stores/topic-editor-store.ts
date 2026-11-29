import { computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { getApiErrorMessage, isOutdatedVersionError } from '@shared/utils/api-error-utils';
import {
  ensureTopicCardBlockIds,
  parseTopicCardBlockIdentities,
  removeTopicCardBlockIds,
} from '@shared/utils/topic-content-parser';
import type { TopicCardBlockIdentity } from '@shared/utils/topic-content-parser';
import { TOPIC_STORE } from './topic-store';
import { TOPIC_TREE_STORE } from './topic-tree-store';

/** Черновик топика. */
type Draft = {
  /** Название топика. */
  title: string;

  /** Содержимое топика. */
  content: string;
};

/** Состояние хранилища редактирования топика. */
type State = {
  /** Открыт ли режим редактирования? */
  _editing: boolean;

  /** Идёт ли сохранение топика? */
  _saving: boolean;

  /** Ошибка сохранения топика. */
  _saveError: string | null;

  /** Устарела ли версия топика? */
  _outdated: boolean;
};

/** Начальное состояние хранилища редактирования топика. */
const initialState: State = {
  _editing: false,
  _saving: false,
  _saveError: null,
  _outdated: false,
};

/** Хранилище редактирования топика. */
export const TOPIC_EDITOR_STORE = signalStore(
  withState(initialState),

  withProps(() => ({
    /** Черновик топика. */
    draft: signal<Draft>({ title: '', content: '' }),

    /** Идентичности существующих карточек. */
    blockIdentities: signal<readonly TopicCardBlockIdentity[]>([]),
  })),

  withComputed((store) => ({
    /** Открыт ли режим редактирования? */
    editing: computed(() => store._editing()),
  })),

  withComputed((store) => ({
    /** Идёт ли сохранение топика? */
    saving: computed(() => store._saving()),
  })),

  withComputed((store) => ({
    /** Ошибка сохранения топика. */
    saveError: computed(() => store._saveError()),
  })),

  withComputed((store) => ({
    /** Устарела ли версия топика? */
    outdated: computed(() => store._outdated()),
  })),

  withMethods(
    (
      store,
      topicStore = inject(TOPIC_STORE),
      topicTreeStore = inject(TOPIC_TREE_STORE),
      destroyRef = inject(DestroyRef),
    ) => {
      const resetEditorState = (): void => {
        patchState(store, {
          _editing: false,
          _saving: false,
          _saveError: null,
          _outdated: false,
        });
      };

      const cancelEditing = (): void => {
        if (store._saving()) {
          return;
        }

        resetEditorState();
      };

      const save = (topicId: string): void => {
        if (store._saving() || store._outdated()) {
          return;
        }

        const topic = topicStore.topic();
        const title = store.draft().title.trim().normalize('NFC');

        if (!topic) {
          return;
        }

        if (!title) {
          patchState(store, { _saveError: 'Введите название топика.' });
          return;
        }

        const titleChanged = title !== topic.title;
        const content = ensureTopicCardBlockIds(store.draft().content, store.blockIdentities());
        store.blockIdentities.set(parseTopicCardBlockIdentities(content));

        patchState(store, {
          _saveError: null,
          _outdated: false,
          _saving: true,
        });
        topicStore
          .saveTopic(title, content)
          .pipe(takeUntilDestroyed(destroyRef))
          .subscribe({
            next: () => {
              if (titleChanged) {
                topicTreeStore.loadTopicTree();
              }

              if (topicStore.topic()?.id !== topicId) {
                patchState(store, { _saving: false });
                return;
              }

              resetEditorState();
            },
            error: (error: unknown) => {
              if (topicStore.topic()?.id !== topicId) {
                patchState(store, { _saving: false });
                return;
              }

              const outdated = isOutdatedVersionError(error);
              patchState(store, {
                _saving: false,
                _outdated: outdated,
                _saveError: outdated
                  ? null
                  : getApiErrorMessage(error, 'Не удалось сохранить топик. Попробуйте ещё раз.'),
              });
            },
          });
      };

      return {
        /** Включает режим редактирования. */
        startEditing(): void {
          const topic = topicStore.topic();

          if (!topic || store._editing() || store._saving()) {
            return;
          }

          store.draft.set({
            title: topic.title,
            content: removeTopicCardBlockIds(topic.content),
          });
          store.blockIdentities.set(parseTopicCardBlockIdentities(topic.content));
          patchState(store, {
            _editing: true,
            _saveError: null,
            _outdated: false,
          });
        },

        /** Выходит из режима редактирования без сохранения. */
        cancelEditing,

        /** Сбрасывает состояние редактирования и черновик. */
        reset(): void {
          resetEditorState();
          store.draft.set({ title: '', content: '' });
          store.blockIdentities.set([]);
        },

        /** Сохраняет черновик топика. */
        save,

        /** Загружает актуальную версию топика. */
        reload(topicId: string): void {
          if (store._saving()) {
            return;
          }

          resetEditorState();
          topicStore.loadTopic(topicId);
        },
      };
    },
  ),
);

import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { LoadingStatus } from '@shared/enums/loading-status';
import { RepetitionTopicCard } from '@shared/models/repetition-card';
import { RepetitionService } from '@shared/services/topic-card-service';
import { EMPTY, catchError, pipe, switchMap, tap } from 'rxjs';

/** Этап повторения карточек топиков. */
type TopicCardRepetitionPhase = 'setup' | 'review' | 'done';

/** Состояние хранилища повторения карточек топиков. */
type State = {
  /** Показан ли ответ текущей карточки топика? */
  _answerVisible: boolean;

  /** Индекс текущей карточки топика. */
  _currentTopicCardIndex: number;

  /** Статус загрузки карточек. */
  _loadingStatus: LoadingStatus;

  /** Отсутствуют ли карточки по выбранным темам? */
  _noCards: boolean;

  /** Текущий этап. */
  _phase: TopicCardRepetitionPhase;

  /** ID выбранных топиков. */
  _selectedTopicIds: ReadonlySet<string>;

  /** Карточки топиков текущей сессии. */
  _topicCards: readonly RepetitionTopicCard[];
};

/** Создаёт начальное состояние хранилища повторения карточек топиков. */
function createInitialState(): State {
  return {
    _answerVisible: false,
    _currentTopicCardIndex: 0,
    _loadingStatus: LoadingStatus.IDLE,
    _noCards: false,
    _phase: 'setup',
    _selectedTopicIds: new Set<string>(),
    _topicCards: [],
  };
}

/** Хранилище повторения карточек топиков. */
export const TOPIC_CARD_REPETITION_STORE = signalStore(
  withState(createInitialState()),

  withComputed((store) => ({
    /** Текущий этап. */
    phase: computed(() => store._phase()),
  })),

  withComputed((store) => ({
    /** ID выбранных топиков. */
    selectedTopicIds: computed(() => store._selectedTopicIds()),
  })),

  withComputed((store) => ({
    /** Статус загрузки карточек. */
    loadingStatus: computed(() => store._loadingStatus()),
  })),

  withComputed((store) => ({
    /** Текущая карточка. */
    currentCard: computed<RepetitionTopicCard | null>(
      () => store._topicCards()[store._currentTopicCardIndex()] ?? null,
    ),
  })),

  withComputed((store) => ({
    /** Число карточек в текущей сессии. */
    cardCount: computed(() => store._topicCards().length),
  })),

  withComputed((store) => ({
    /** Номер текущей карточки. */
    currentCardNumber: computed(() =>
      store._topicCards().length > 0 ? store._currentTopicCardIndex() + 1 : 0,
    ),
  })),

  withComputed((store) => ({
    /** Является ли текущая карточка последней? */
    isLastCard: computed(
      () =>
        store._topicCards().length > 0 &&
        store._currentTopicCardIndex() === store._topicCards().length - 1,
    ),
  })),

  withComputed((store) => ({
    /** Прогресс повторения в процентах. */
    progressPercent: computed(() => {
      const cardCount = store._topicCards().length;
      return cardCount > 0 ? ((store._currentTopicCardIndex() + 1) / cardCount) * 100 : 0;
    }),
  })),

  withComputed((store) => ({
    /** Можно ли начать повторение? */
    canStart: computed(
      () => store._selectedTopicIds().size > 0 && store._loadingStatus() !== LoadingStatus.LOADING,
    ),
  })),

  withComputed((store) => ({
    /** Отсутствуют ли карточки по выбранным темам? */
    noCards: computed(() => store._noCards()),
  })),

  withComputed((store) => ({
    /** Показан ли ответ текущей карточки? */
    answerVisible: computed(() => store._answerVisible()),
  })),

  withMethods((store, repetitionService = inject(RepetitionService)) => {
    const loadCards = rxMethod<readonly string[]>(
      pipe(
        switchMap((topicIds) => {
          patchState(store, { _loadingStatus: LoadingStatus.LOADING });

          return repetitionService.getCards(topicIds).pipe(
            tap((cards) => {
              patchState(store, {
                _answerVisible: false,
                _currentTopicCardIndex: 0,
                _loadingStatus: LoadingStatus.LOADED,
                _noCards: cards.length === 0,
                _phase: cards.length > 0 ? 'review' : 'setup',
                _topicCards: cards,
              });
            }),
            catchError(() => {
              patchState(store, { _loadingStatus: LoadingStatus.ERROR });
              return EMPTY;
            }),
          );
        }),
      ),
    );

    const startSession = (): void => {
      const selectedTopicIds = [...store._selectedTopicIds()];

      if (selectedTopicIds.length === 0) {
        return;
      }

      patchState(store, { _noCards: false });
      loadCards(selectedTopicIds);
    };

    return {
      /**
       * Переключает выбор топика.
       *
       * <p>При выборе или снятии выбора топика дополнительно меняется выбор всех его дочерних
       * топиков.
       *
       * @param topicId ID топика.
       * @param descendantTopicIds ID всех дочерних топиков.
       */
      toggleTopic(topicId: string, descendantTopicIds: readonly string[]): void {
        const selectedTopicIds = new Set(store._selectedTopicIds());
        const selected = !selectedTopicIds.has(topicId);

        if (selected) {
          selectedTopicIds.add(topicId);
        } else {
          selectedTopicIds.delete(topicId);
        }

        for (const descendantTopicId of descendantTopicIds) {
          if (selected) {
            selectedTopicIds.add(descendantTopicId);
          } else {
            selectedTopicIds.delete(descendantTopicId);
          }
        }

        patchState(store, { _noCards: false, _selectedTopicIds: selectedTopicIds });
      },

      /**
       * Выбирает все топики.
       *
       * @param topicIds ID всех топиков.
       */
      selectAll(topicIds: readonly string[]): void {
        patchState(store, { _noCards: false, _selectedTopicIds: new Set(topicIds) });
      },

      /** Снимает выбор со всех топиков. */
      clearSelection(): void {
        patchState(store, { _noCards: false, _selectedTopicIds: new Set<string>() });
      },

      /** Начинает повторение по выбранным топикам. */
      start: startSession,

      /** Показывает ответ текущей карточки. */
      revealAnswer(): void {
        if (store._topicCards().length === 0) {
          return;
        }

        patchState(store, { _answerVisible: true });
      },

      /** Переходит к следующей карточке. */
      nextCard(): void {
        const nextCardIndex = store._currentTopicCardIndex() + 1;

        if (nextCardIndex < store._topicCards().length) {
          patchState(store, {
            _currentTopicCardIndex: nextCardIndex,
            _answerVisible: false,
          });
          return;
        }

        patchState(store, {
          _phase: 'done',
          _answerVisible: false,
        });
      },

      /** Возвращает на выбор топиков. */
      backToSetup(): void {
        patchState(store, {
          _answerVisible: false,
          _currentTopicCardIndex: 0,
          _loadingStatus: LoadingStatus.IDLE,
          _noCards: false,
          _phase: 'setup',
          _topicCards: [],
        });
      },

      /** Начинает повторение заново. */
      restart: startSession,

      /** Сбрасывает состояние повторения. */
      reset(): void {
        patchState(store, createInitialState());
      },
    };
  }),
);

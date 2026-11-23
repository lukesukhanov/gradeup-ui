import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { isEqual } from 'lodash';
import { EMPTY, catchError, defer, pipe, switchMap, tap } from 'rxjs';
import { TopicNodeDTO } from '../dtos/service/topic-node-dto';
import { LoadingStatus } from '../enums/loading-status';
import { TopicService } from '../services/topic-service';

/** Состояние хранилища дерева топиков. */
type State = {
  /** Ноды дерева топиков. */
  _topicNodes: TopicNodeDTO[];

  /** ID раскрытых нод дерева топиков. */
  _expandedTopicNodeIds: ReadonlySet<string>;

  /** Статус загрузки топиков. */
  _loadingStatus: LoadingStatus;

  /** Ошибка загрузки топиков. */
  _loadingError: string | null;
};

/** Начальное состояние хранилища дерева топиков. */
const initialState: State = {
  _topicNodes: [],
  _expandedTopicNodeIds: new Set<string>(),
  _loadingStatus: LoadingStatus.IDLE,
  _loadingError: null,
};

/** Хранилище дерева топиков. */
export const TOPIC_TREE_STORE = signalStore(
  {
    providedIn: 'root',
  },

  withState(initialState),

  withComputed((store) => ({
    /** Ошибка загрузки топиков. */
    error: computed(() => store._loadingError()),
  })),

  withComputed((store) => ({
    /** Статус загрузки топиков. */
    loadingStatus: computed(() => store._loadingStatus()),
  })),

  withComputed((store) => ({
    /** Загружен ли хотя бы один топик? */
    hasTopicNodes: computed(() => store._topicNodes().length > 0),
  })),

  withComputed((store) => ({
    /** Топики успешно загрузились, но ни одного топика не существует? */
    isEmpty: computed(
      () => store._loadingStatus() === LoadingStatus.LOADED && store._topicNodes().length === 0,
    ),
  })),

  withComputed((store) => ({
    /** Соответствие ID ноды дерева топиков к ноде. */
    topicNodesById: computed<Map<string, TopicNodeDTO>>(
      () => new Map(store._topicNodes().map((node) => [node.id, node])),
      {
        equal: isEqual,
      },
    ),
  })),

  withComputed((store) => ({
    /** Видимые ноды дерева топиков. */
    visibleTopicNodes: computed<TopicNodeDTO[]>(
      () => {
        const topicNodesById = store.topicNodesById();
        const expandedTopicNodeIds = store._expandedTopicNodeIds();
        return store._topicNodes().filter((topicNode: TopicNodeDTO) => {
          let parentId = topicNode.parentId;

          while (parentId !== null) {
            const parent = topicNodesById.get(parentId);

            if (!parent || !expandedTopicNodeIds.has(parentId)) {
              return false;
            }

            parentId = parent.parentId;
          }

          return true;
        });
      },
      {
        equal: isEqual,
      },
    ),
  })),

  withComputed((store) => ({
    /** ID раскрытых нод дерева топиков. */
    expandedTopicNodeIds: computed<ReadonlySet<string>>(() => store._expandedTopicNodeIds()),
  })),

  withMethods((store, topicService = inject(TopicService)) => {
    const execute = rxMethod<'load' | 'reset'>(
      pipe(
        switchMap((command) => {
          if (command === 'reset') {
            patchState(store, {
              _topicNodes: [],
              _expandedTopicNodeIds: new Set<string>(),
              _loadingStatus: LoadingStatus.IDLE,
              _loadingError: null,
            });
            return EMPTY;
          }

          patchState(store, {
            _loadingStatus: LoadingStatus.LOADING,
            _loadingError: null,
          });
          return defer(() => topicService.getCurrentUserTopicNodes()).pipe(
            tap((topicNodes) => {
              const expandableIds = new Set(
                topicNodes.filter((node) => node.expandable).map((node) => node.id),
              );
              const expandedIds = new Set(
                [...store._expandedTopicNodeIds()].filter((id) => expandableIds.has(id)),
              );
              patchState(store, {
                _topicNodes: topicNodes,
                _expandedTopicNodeIds: expandedIds,
                _loadingStatus: LoadingStatus.LOADED,
                _loadingError: null,
              });
            }),
            catchError(() => {
              patchState(store, {
                _loadingStatus: LoadingStatus.ERROR,
                _loadingError: 'Не удалось загрузить топики. Попробуйте ещё раз.',
              });

              return EMPTY;
            }),
          );
        }),
      ),
    );

    return {
      /** Загружает дерево топиков текущего пользователя. */
      loadTopicTree(): void {
        execute('load');
      },

      /** Отменяет текущую загрузку и очищает дерево топиков. */
      reset(): void {
        execute('reset');
      },
    };
  }),

  withMethods((store) => ({
    /** Раскрывает родительские ветки указанного топика. */
    expandAncestors(topicId: string): void {
      const nodesById = store.topicNodesById();
      const currentExpandedIds = store._expandedTopicNodeIds();
      const expandedIds = new Set(currentExpandedIds);
      let parentId = nodesById.get(topicId)?.parentId ?? null;

      while (parentId !== null) {
        const parent = nodesById.get(parentId);

        if (!parent) {
          break;
        }

        expandedIds.add(parentId);
        parentId = parent.parentId;
      }

      if (expandedIds.size !== currentExpandedIds.size) {
        patchState(store, { _expandedTopicNodeIds: expandedIds });
      }
    },

    /**
     * Устанавливает статус раскрытия для ноды дерева топиков с указанным ID.
     *
     * @param id ID ноды дерева топиков.
     * @param expanded Должна ли нода быть раскрыта?
     */
    updateTopicNodeExpandedStatus(id: string, expanded: boolean) {
      const expandedTopicNodeIds: ReadonlySet<string> = store._expandedTopicNodeIds();

      if (expandedTopicNodeIds.has(id) === expanded) {
        return;
      }

      const updatedExpandedTopicNodeIds = new Set(expandedTopicNodeIds);

      if (expanded) {
        updatedExpandedTopicNodeIds.add(id);
      } else {
        updatedExpandedTopicNodeIds.delete(id);
      }

      patchState(store, { _expandedTopicNodeIds: updatedExpandedTopicNodeIds });
    },
  })),
);

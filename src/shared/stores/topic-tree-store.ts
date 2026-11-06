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
  /** Ошибка загрузки топиков. */
  _error: string | null;

  /** ID раскрытых нод дерева топиков. */
  _expandedTopicNodeIds: ReadonlySet<string>;

  /** Статус загрузки топиков. */
  _loadingStatus: LoadingStatus;

  /** Ноды дерева топиков. */
  _topicNodes: TopicNodeDTO[];

  /** ID пользователя. */
  _userId: string | null;
};

/** Начальное состояние хранилища дерева топиков. */
const initialState: State = {
  _error: null,
  _expandedTopicNodeIds: new Set<string>(),
  _loadingStatus: LoadingStatus.IDLE,
  _topicNodes: [],
  _userId: null,
};

/** Хранилище дерева топиков. */
export const TOPIC_TREE_STORE = signalStore(
  {
    providedIn: 'root',
  },

  withState(initialState),

  withComputed((store) => ({
    /** Ошибка загрузки топиков. */
    error: computed(() => store._error()),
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
      () => new Map(store._topicNodes().map((node: any) => [node.id, node])),
      {
        equal: isEqual,
      },
    ),
  })),

  withComputed((store) => ({
    /** Видимые ноды дерева топиков. */
    visibleTopicNodes: computed<TopicNodeDTO[]>(
      () => {
        const expandedTopicNodeIds = store._expandedTopicNodeIds();
        const topicNodesById = store.topicNodesById();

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

  withMethods((store, topicService = inject(TopicService)) => ({
    /**
     * Загружает дерево топиков.
     *
     * @param userId ID пользователя.
     */
    loadTopicTree: rxMethod<string | null>(
      pipe(
        switchMap((userId) => {
          if (!userId) {
            patchState(store, {
              _error: null,
              _expandedTopicNodeIds: new Set<string>(),
              _loadingStatus: LoadingStatus.IDLE,
              _topicNodes: [],
              _userId: null,
            });
            return EMPTY;
          }

          const userChanged = store._userId() !== userId;
          patchState(store, {
            _error: null,
            _loadingStatus: LoadingStatus.LOADING,
            _userId: userId,
            ...(userChanged
              ? {
                  _topicNodes: [],
                  _expandedTopicNodeIds: new Set<string>(),
                }
              : {}),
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
                _error: null,
              });
            }),
            catchError(() => {
              patchState(store, {
                _loadingStatus: LoadingStatus.ERROR,
                _error: 'Failed to load topics.',
              });

              return EMPTY;
            }),
          );
        }),
      ),
    ),
  })),

  withMethods((store) => ({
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

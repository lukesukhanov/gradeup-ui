import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { isEqual } from 'lodash';
import { TopicNodeDTO } from '../dtos/service/topic-node-dto';
import { LoadingStatus } from '../enums/loading-status';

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

  withComputed((store: any) => ({
    /** Ошибка загрузки топиков. */
    error: computed(() => store._error()),
  })),

  withComputed((store: any) => ({
    /** Статус загрузки топиков. */
    loadingStatus: computed(() => store._loadingStatus()),
  })),

  withComputed((store: any) => ({
    /** Загружен ли хотя бы один топик? */
    hasTopicNodes: computed(() => store._topicNodes().length > 0),
  })),

  withComputed((store: any) => ({
    /** Топики успешно загрузились, но ни одного топика не существует? */
    isEmpty: computed(
      () => store._loadingStatus() === LoadingStatus.LOADED && store._topicNodes().length === 0,
    ),
  })),

  withComputed((store: any) => ({
    /** Соответствие ID ноды дерева топиков к ноде. */
    topicNodesById: computed<Map<string, TopicNodeDTO>>(
      () => new Map(store._topicNodes().map((node: any) => [node.id, node])),
      {
        equal: isEqual,
      },
    ),
  })),

  withComputed((store: any) => ({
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

  withComputed((store: any) => ({
    /** ID раскрытых нод дерева топиков. */
    expandedTopicNodeIds: computed<ReadonlySet<string>>(() => store._expandedTopicNodeIds()),
  })),

  withMethods((store: any) => ({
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

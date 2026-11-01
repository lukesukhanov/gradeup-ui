import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { isEqual } from 'lodash';
import { TopicNodeDTO } from '../dtos/service/topic-node-dto';

/** Состояние хранилища дерева топиков. */
type State = {
  /** Ноды дерева топиков. */
  _topicNodes: TopicNodeDTO[];

  /** ID раскрытых нод дерева топиков. */
  _expandedTopicNodeIds: ReadonlySet<string>;
};

/** Начальное состояние хранилища дерева топиков. */
const initialState: State = {
  _topicNodes: [
    {
      id: 'databases',
      parentId: null,
      title: 'Базы данных',
      level: 0,
      expandable: true,
      cardsCount: 0,
    },
    {
      id: 'postgresql',
      parentId: 'databases',
      title: 'PostgreSQL',
      level: 1,
      expandable: true,
      cardsCount: 0,
    },
    {
      id: 'transaction-isolation',
      parentId: 'postgresql',
      title: 'Изоляция транзакций',
      level: 2,
      expandable: false,
      cardsCount: 4,
    },
    {
      id: 'indexes',
      parentId: 'postgresql',
      title: 'Индексы',
      level: 2,
      expandable: false,
      cardsCount: 9,
    },
    {
      id: 'java',
      parentId: null,
      title: 'Java',
      level: 0,
      expandable: false,
      cardsCount: 0,
    },
  ],

  _expandedTopicNodeIds: new Set(),
};

/** Хранилище дерева топиков. */
export const TOPIC_TREE_STORE = signalStore(
  {
    providedIn: 'root',
  },

  withState(initialState),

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

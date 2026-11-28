import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, catchError, map, pipe, switchMap, tap } from 'rxjs';
import { LoadingStatus } from '@shared/enums/loading-status';
import { TopicNode } from '@shared/models/topic-node';
import { TopicService } from '@shared/services/topic-service';
import { TopicTreeBuilder } from '@shared/services/topic-tree-builder';

/** Состояние хранилища дерева топиков. */
type State = {
  /** Ноды дерева топиков. */
  _topicNodes: TopicNode[];

  /** ID раскрытых нод дерева топиков. */
  _expandedTopicNodeIds: ReadonlySet<string>;

  /** Статус загрузки топиков. */
  _loadingStatus: LoadingStatus;
};

/** Начальное состояние хранилища дерева топиков. */
const initialState: State = {
  _topicNodes: [],
  _expandedTopicNodeIds: new Set<string>(),
  _loadingStatus: LoadingStatus.IDLE,
};

/** Хранилище дерева топиков. */
export const TOPIC_TREE_STORE = signalStore(
  {
    providedIn: 'root',
  },

  withState(initialState),

  withComputed((store) => ({
    /** Загружен ли хотя бы один топик? */
    hasTopicNodes: computed(() => store._topicNodes().length > 0),
  })),

  withComputed((store) => ({
    /** Статус загрузки топиков. */
    loadingStatus: computed(() => store._loadingStatus()),
  })),

  withComputed((store) => ({
    /** Ноды дерева топиков. */
    topicNodes: computed(() => store._topicNodes()),
  })),

  withComputed((store) => ({
    /** Топики успешно загрузились, но ни одного топика не существует? */
    isEmpty: computed(
      () => store._loadingStatus() === LoadingStatus.LOADED && store._topicNodes().length === 0,
    ),
  })),

  withComputed((store) => ({
    /** Соответствие ID ноды дерева топиков к ноде. */
    topicNodesById: computed<Map<string, TopicNode>>(
      () => new Map(store._topicNodes().map((node) => [node.id, node])),
    ),
  })),

  withComputed((store) => ({
    /** Видимые ноды дерева топиков. */
    visibleTopicNodes: computed<TopicNode[]>(() => {
      const topicNodesById = store.topicNodesById();
      const expandedTopicNodeIds = store._expandedTopicNodeIds();
      return store._topicNodes().filter((topicNode: TopicNode) => {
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
    }),
  })),

  withComputed((store) => ({
    /** ID раскрытых нод дерева топиков. */
    expandedTopicNodeIds: computed<ReadonlySet<string>>(() => store._expandedTopicNodeIds()),
  })),

  withMethods(
    (store, topicService = inject(TopicService), topicTreeBuilder = inject(TopicTreeBuilder)) => {
      const execute = rxMethod<'load' | 'reset'>(
        pipe(
          switchMap((command) => {
            if (command === 'reset') {
              patchState(store, {
                _topicNodes: [],
                _expandedTopicNodeIds: new Set<string>(),
                _loadingStatus: LoadingStatus.IDLE,
              });
              return EMPTY;
            }

            patchState(store, {
              _loadingStatus: LoadingStatus.LOADING,
            });
            return topicService.getCurrentUserTopics().pipe(
              map((topics) => topicTreeBuilder.build(topics)),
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
                });
              }),
              catchError(() => {
                patchState(store, {
                  _loadingStatus: LoadingStatus.ERROR,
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
    },
  ),

  withMethods((store) => ({
    /**
     * Возвращает родительские ветки указанного топика.
     *
     * @param topicId ID топика.
     * @returns Родительские ветки от корня к родителю.
     */
    getAncestors(topicId: string): TopicNode[] {
      const nodesById = store.topicNodesById();
      const ancestors: TopicNode[] = [];
      let parentId = nodesById.get(topicId)?.parentId ?? null;

      while (parentId !== null) {
        const parent = nodesById.get(parentId);

        if (!parent) {
          break;
        }

        ancestors.unshift(parent);
        parentId = parent.parentId;
      }

      return ancestors;
    },

    /**
     * Возвращает дочерние ветки указанного топика.
     *
     * @param topicId ID топика.
     * @returns Все дочерние топики в порядке обхода дерева.
     */
    getDescendants(topicId: string): TopicNode[] {
      const nodesById = store.topicNodesById();
      const descendants: TopicNode[] = [];

      for (const topicNode of store.topicNodes()) {
        let parentId = topicNode.parentId;

        while (parentId !== null) {
          if (parentId === topicId) {
            descendants.push(topicNode);
            break;
          }

          parentId = nodesById.get(parentId)?.parentId ?? null;
        }
      }

      return descendants;
    },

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

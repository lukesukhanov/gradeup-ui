import { Component, computed, signal } from '@angular/core';
import { isEqual } from 'lodash';
import { TopicNodeDTO } from '../../../../shared/dtos/service/topic-node-dto';

/** Дерево топиков. */
@Component({
  selector: 'app-topic-tree',
  styleUrl: './topic-tree.component.scss',
  templateUrl: './topic-tree.component.html',
})
export class TopicTreeComponent {
  // region Signals

  /** ID раскрытых нод дерева топиков. */
  protected readonly expandedNodeIds = signal<ReadonlySet<string>>(new Set(), { equal: isEqual });

  /** Ноды дерева топиков. */
  protected readonly nodes = signal<TopicNodeDTO[]>(
    [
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
    { equal: isEqual },
  );

  /** Соответствие ID ноды дерева топиков к ноде. */
  private readonly nodesById = computed<Map<string, TopicNodeDTO>>(
    () => new Map(this.nodes().map((node) => [node.id, node])),
    { equal: isEqual },
  );

  protected readonly visibleNodes = computed(
    () => {
      const expandedNodeIds = this.expandedNodeIds();
      const nodesById = this.nodesById();

      return this.nodes().filter((node) => {
        let parentId = node.parentId;

        while (parentId !== null) {
          const parent = nodesById.get(parentId);

          if (!parent || !expandedNodeIds.has(parentId)) {
            return false;
          }

          parentId = parent.parentId;
        }

        return true;
      });
    },
    { equal: isEqual },
  );

  // endregion
  // region Protected

  /**
   * Устанавливает статус раскрытия для ноды дерева с указанным ID.
   *
   * @param id ID ноды дерева.
   * @param expanded Нужно ли раскрыть ноду?
   */
  protected setNodeExpanded(id: string, expanded: boolean): void {
    this.expandedNodeIds.update((expandedNodeIds) => {
      if (expandedNodeIds.has(id) === expanded) {
        return expandedNodeIds;
      }

      const newExpandedNodeIds = new Set(expandedNodeIds);

      if (expanded) {
        newExpandedNodeIds.add(id);
      } else {
        newExpandedNodeIds.delete(id);
      }

      return newExpandedNodeIds;
    });
  }

  // endregion
}

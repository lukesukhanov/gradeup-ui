import { Component, signal } from '@angular/core';
import { isEqual } from 'lodash';

/** Дерево топиков. */
@Component({
  selector: 'app-topic-tree',
  styleUrl: './topic-tree.component.scss',
  templateUrl: './topic-tree.component.html',
})
export class TopicTreeComponent {
  // region Signals

  /** ID раскрытых нод дерева. */
  protected readonly expandedNodeIds = signal<ReadonlySet<string>>(new Set(), { equal: isEqual });

  // endregion
  // region fsdf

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

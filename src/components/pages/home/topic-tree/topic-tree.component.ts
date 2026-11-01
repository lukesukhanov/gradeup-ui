import { Component, signal } from '@angular/core';

/** Дерево топиков. */
@Component({
  selector: 'app-topic-tree',
  styleUrl: './topic-tree.component.scss',
  templateUrl: './topic-tree.component.html',
})
export class TopicTreeComponent {
  // region Signals

  /** ID раскрытых нод дерева. */
  protected readonly expandedNodeIds = signal<ReadonlySet<string>>(new Set());

  // endregion
}

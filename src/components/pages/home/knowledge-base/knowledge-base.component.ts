import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TOPIC_TREE_STORE } from '../../../../shared/stores/topic-tree-store';
import { TopicTreeComponent } from '../topic-tree/topic-tree.component';

/** База знаний. */
@Component({
  imports: [TopicTreeComponent, RouterOutlet],
  selector: 'app-knowledge-base',
  styleUrl: './knowledge-base.component.scss',
  templateUrl: './knowledge-base.component.html',
})
export class KnowledgeBaseComponent implements OnInit {
  // region Dependencies

  private readonly topicTreeStore = inject(TOPIC_TREE_STORE);

  // endregion
  // region Lifecycle

  ngOnInit(): void {
    this.topicTreeStore.loadTopicTree();
  }

  // endregion
}

import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TopicTreeComponent } from '../topic-tree/topic-tree.component';

/** База знаний. */
@Component({
  imports: [TopicTreeComponent, RouterOutlet],
  selector: 'app-knowledge-base-empty',
  styleUrl: './knowledge-base-empty.component.scss',
  templateUrl: './knowledge-base-empty.component.html',
})
export class KnowledgeBaseEmptyComponent {}

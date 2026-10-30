import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TopicTreeComponent } from '../topic-tree/topic-tree.component';

/** База знаний. */
@Component({
  imports: [TopicTreeComponent, RouterOutlet],
  selector: 'app-knowledge-base',
  styleUrl: './knowledge-base.component.scss',
  templateUrl: './knowledge-base.component.html',
})
export class KnowledgeBaseComponent {}

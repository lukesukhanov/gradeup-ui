import { Component } from '@angular/core';
import { RouterOutlet } from '../../../../../node_modules/@angular/router/types/_router_module-chunk';
import { TopicTreeComponent } from '../topic-tree/topic-tree.component';

/** База знаний. */
@Component({
  imports: [TopicTreeComponent, RouterOutlet],
  selector: 'app-knowledge-base',
  styleUrl: './knowledge-base.component.scss',
  templateUrl: './knowledge-base.component.html',
})
export class KnowledgeBaseComponent {}

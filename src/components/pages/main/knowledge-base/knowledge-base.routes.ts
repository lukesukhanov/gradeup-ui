import { Routes } from '@angular/router';

export const KNOWLEDGE_BASE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('@pages/main/knowledge-base-empty/knowledge-base-empty.component').then(
        (module) => module.KnowledgeBaseEmptyComponent,
      ),
  },
  {
    path: 'topics/:topicId',
    loadComponent: () =>
      import('@pages/main/topic/topic.component').then((module) => module.TopicComponent),
  },
  { path: '**', redirectTo: '' },
];

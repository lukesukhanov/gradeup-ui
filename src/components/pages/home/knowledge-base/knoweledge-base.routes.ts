import { Routes } from '@angular/router';

export const KNOWLEDGE_BASE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('../knowledge-base-empty/knowledge-base-empty.component').then(
        (module) => module.KnowledgeBaseEmptyComponent,
      ),
  },
  {
    path: 'topics/:topicId',
    loadComponent: () =>
      import('../topic-content/topic-content.component').then((module) => module.TopicPageComponent),
  },
  { path: '**', redirectTo: '' },
];

import { Routes } from '@angular/router';

export const APP_SHELL_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'knowledge-base',
  },
  {
    path: 'knowledge-base',
    loadComponent: () =>
      import('@pages/main/knowledge-base/knowledge-base.component').then(
        (module) => module.KnowledgeBaseComponent,
      ),
    loadChildren: () =>
      import('@pages/main/knowledge-base/knowledge-base.routes').then(
        (module) => module.KNOWLEDGE_BASE_ROUTES,
      ),
    title: 'База знаний',
  },
  {
    path: 'repetition',
    loadComponent: () =>
      import('@pages/main/repetition/repetition.component').then(
        (module) => module.RepetitionComponent,
      ),
    title: 'Повторение',
  },
  { path: '**', redirectTo: '' },
];

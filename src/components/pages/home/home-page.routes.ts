import { Routes } from '@angular/router';

export const HOME_PAGE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./main-board/main-board.component').then((module) => module.MainBoardComponent),
    title: 'Главная',
  },
  {
    path: 'knowledge-base',
    loadComponent: () =>
      import('./knowledge-base/knowledge-base.component').then(
        (module) => module.KnowledgeBaseComponent,
      ),
    loadChildren: () =>
      import('./knowledge-base/knoweledge-base.routes').then(
        (module) => module.KNOWLEDGE_BASE_ROUTES,
      ),
    title: 'База знаний',
  },
  {
    path: 'repetition',
    loadComponent: () =>
      import('./repetition/repetition.component').then((module) => module.RepetitionComponent),
    title: 'Повторение',
  },
  { path: '**', redirectTo: '' },
];

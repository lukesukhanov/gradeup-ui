import { Routes } from '@angular/router';

export const homePageRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./main-board/main-board.component').then((m) => m.MainBoardComponent),
    title: 'Главная',
  },
  {
    path: 'knowledge-base',
    loadComponent: () =>
      import('./knowledge-base/knowledge-base.component').then((m) => m.KnowledgeBaseComponent),
    title: 'База знаний',
  },
  {
    path: 'repetition',
    loadComponent: () =>
      import('./repetition/repetition.component').then((m) => m.RepetitionComponent),
    title: 'Повторение',
  },
  { path: '**', redirectTo: '' },
];

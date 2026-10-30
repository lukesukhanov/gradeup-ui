import { Routes } from '@angular/router';
import { authGuard } from '../../shared/guards/auth-guard';
import { guestGuard } from '../../shared/guards/guest-guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('../pages/login/login-page.component').then((m) => m.LoginComponent),
    title: 'Вход',
  },
  {
    path: 'unavailable',
    loadComponent: () =>
      import('../pages/unavailable/unavailable-page.component').then((m) => m.UnavailableComponent),
    title: 'Сервис недоступен',
  },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        title: 'GradeUp',
        loadComponent: () =>
          import('../pages/home/home-page.component').then((m) => m.HomePageComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];

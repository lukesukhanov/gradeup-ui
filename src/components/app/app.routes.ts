import { Routes } from '@angular/router';
import { authGuard } from '../../shared/guards/auth-guard';
import { guestGuard } from '../../shared/guards/guest-guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('../pages/login/login.component').then((m) => m.LoginComponent),
    title: 'Вход',
  },
  {
    path: 'unavailable',
    loadComponent: () =>
      import('../pages/unavailable/unavailable.component').then((m) => m.UnavailableComponent),
    title: 'Сервис недоступен',
  },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        title: 'GradeUp',
        loadComponent: () => import('../pages/home/home.component').then((m) => m.HomeComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];

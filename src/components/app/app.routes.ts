import { Routes } from '@angular/router';
import { authGuard } from '../../shared/guards/auth-guard';
import { guestGuard } from '../../shared/guards/guest-guard';
import { homePageRoutes } from '../pages/home/home-page.routes';

export const appRoutes: Routes = [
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
    loadComponent: () =>
      import('../pages/home/home-page.component').then((m) => m.HomePageComponent),
    loadChildren: () => import('../pages/home/home-page.routes').then((m) => homePageRoutes),
    title: 'GradeUp',
  },
  { path: '**', redirectTo: '' },
];

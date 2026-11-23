import { Routes } from '@angular/router';
import { authGuard } from '@shared/guards/auth-guard';
import { guestGuard } from '@shared/guards/guest-guard';

export const APP_ROUTES: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('@pages/login/login-page.component').then((module) => module.LoginComponent),
    title: 'Вход',
  },
  {
    path: 'unavailable',
    loadComponent: () =>
      import('@pages/unavailable/unavailable-page.component').then(
        (module) => module.UnavailableComponent,
      ),
    title: 'Сервис недоступен',
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('@pages/main/app-shell.component').then((module) => module.AppShellComponent),
    loadChildren: () =>
      import('@pages/main/app-shell.routes').then((module) => module.APP_SHELL_ROUTES),
    title: 'GradeUp',
  },
  { path: '**', redirectTo: '' },
];

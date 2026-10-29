import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionStatus } from '../enums/session-status';
import { AuthManager } from '../managers/auth-manager';
import { getSitePathFromUrl } from '../utils/auth-utils';

export const authGuard: CanActivateFn = async (route, state) => {
  const authManager = inject(AuthManager);
  const router = inject(Router);

  if (authManager.status() === SessionStatus.UNKNOWN) {
    try {
      await authManager.checkSession();
    } catch {
      return router.createUrlTree(['/unavailable'], { queryParams: { returnUrl: state.url } });
    }
  }

  return (
    authManager.isAuthenticated() ||
    router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })
  );
};

export const guestGuard: CanActivateFn = async (route) => {
  const authManager = inject(AuthManager);
  const router = inject(Router);

  if (authManager.status() === SessionStatus.UNKNOWN) {
    await authManager.checkSession().catch(() => undefined);
  }

  return authManager.isAuthenticated()
    ? router.parseUrl(getSitePathFromUrl(route.queryParamMap.get('returnUrl')))
    : true;
};

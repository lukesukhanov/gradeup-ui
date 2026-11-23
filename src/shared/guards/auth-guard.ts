import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionStatus } from '@shared/enums/session-status';
import { AuthManager } from '@shared/managers/auth-manager';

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

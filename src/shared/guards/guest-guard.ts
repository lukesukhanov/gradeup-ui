import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionStatus } from '@shared/enums/session-status';
import { AuthManager } from '@shared/managers/auth-manager';
import { getSitePathFromUrl } from '@shared/utils/auth-utils';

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

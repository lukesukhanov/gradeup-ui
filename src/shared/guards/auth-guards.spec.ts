import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { WINDOW } from '../constants/window';
import { AuthManager } from '../managers/auth-manager';
import { AuthService } from '../services/auth-service';
import { createAuthWindow } from '../testing/auth-test-utils';
import { authGuard } from './auth-guard';
import { guestGuard } from './guest-guard';

@Component({ template: 'Закрытая страница' })
class PrivatePage {}

@Component({ template: 'Вход' })
class LoginPage {}

@Component({ template: 'Сервис недоступен' })
class UnavailablePage {}

describe('Guards аутентификации', () => {
  let checkSession: ReturnType<typeof vi.fn>;
  let harness: RouterTestingHarness;
  let router: Router;

  beforeEach(async () => {
    checkSession = vi.fn(() => of(undefined));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: PrivatePage, canActivate: [authGuard] },
          { path: 'workspace', component: PrivatePage, canActivate: [authGuard] },
          { path: 'login', component: LoginPage, canActivate: [guestGuard] },
          { path: 'unavailable', component: UnavailablePage },
        ]),
        { provide: AuthService, useValue: { checkSession } },
        { provide: WINDOW, useValue: createAuthWindow() },
      ],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
  });

  it('проверяет неизвестную сессию перед открытием закрытой страницы', async () => {
    await harness.navigateByUrl('/workspace', PrivatePage);

    expect(checkSession).toHaveBeenCalledOnce();
    expect(router.url).toBe('/workspace');
  });

  it('при отсутствующей сессии сохраняет путь, query и fragment в returnUrl', async () => {
    checkSession.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));

    await harness.navigateByUrl('/workspace?tab=notes#card', LoginPage);

    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe('/workspace?tab=notes#card');
  });

  it.each([0, 500, 503])(
    'при сбое %s направляет на unavailable с адресом возврата',
    async (status) => {
      checkSession.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));

      await harness.navigateByUrl('/workspace?tab=notes', UnavailablePage);

      expect(router.url).toContain('/unavailable?');
      expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe('/workspace?tab=notes');
    },
  );

  it('не проверяет уже известную живую сессию при каждой навигации', async () => {
    await harness.navigateByUrl('/', PrivatePage);
    await harness.navigateByUrl('/workspace', PrivatePage);

    expect(checkSession).toHaveBeenCalledOnce();
  });

  it('пускает гостя на страницу входа', async () => {
    checkSession.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));

    await harness.navigateByUrl('/login', LoginPage);

    expect(router.url).toBe('/login');
  });

  it('оставляет страницу входа доступной при сбое auth', async () => {
    checkSession.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 503 })));

    await harness.navigateByUrl('/login', LoginPage);

    expect(router.url).toBe('/login');
  });

  it('после подтверждения сессии возвращает пользователя на запрошенную страницу', async () => {
    await harness.navigateByUrl('/login?returnUrl=%2Fworkspace%3Ftab%3Dnotes%23card', PrivatePage);

    expect(router.url).toBe('/workspace?tab=notes#card');
    expect(checkSession).toHaveBeenCalledOnce();
  });

  it.each([
    'https://external.example/private',
    '//external.example/private',
    '/login',
    '/login/again',
  ])('отбрасывает небезопасный или зацикливающий returnUrl %s', async (returnUrl) => {
    await harness.navigateByUrl(`/login?returnUrl=${encodeURIComponent(returnUrl)}`, PrivatePage);

    expect(router.url).toBe('/');
  });

  it('не выполняет повторный запрос для уже известной отсутствующей сессии', async () => {
    checkSession.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    await TestBed.inject(AuthManager).checkSession();

    await harness.navigateByUrl('/workspace', LoginPage);

    expect(checkSession).toHaveBeenCalledOnce();
  });
});

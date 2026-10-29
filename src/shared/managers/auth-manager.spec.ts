import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { WINDOW } from '../constants/window';
import { ChannelMessage } from '../enums/channel-message';
import { SessionStatus } from '../enums/session-status';
import { AuthService } from '../services/auth-service';
import { createAuthWindow } from '../testing/auth-test-utils';
import { AuthManager } from './auth-manager';

@Component({ template: '' })
class TestPage {}

describe('AuthManager', () => {
  let manager: AuthManager;
  let browser: ReturnType<typeof createAuthWindow>;
  let service: {
    checkSession: ReturnType<typeof vi.fn>;
    login: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    browser = createAuthWindow();
    service = {
      checkSession: vi.fn(() => of(undefined)),
      login: vi.fn(() => of(new URL('https://identity.example/authorize'))),
      logout: vi.fn(() => of(undefined)),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: TestPage },
          { path: 'workspace', component: TestPage },
          { path: 'login', component: TestPage },
        ]),
        { provide: AuthService, useValue: service },
        { provide: WINDOW, useValue: browser },
      ],
    });
    manager = TestBed.inject(AuthManager);
  });

  it('объединяет параллельные проверки и обновляет состояние после ответа', async () => {
    const response = new Subject<void>();
    service.checkSession.mockReturnValue(response);
    const first = manager.checkSession();
    const second = manager.checkSession();

    expect(manager.status()).toBe(SessionStatus.UNKNOWN);
    expect(service.checkSession).toHaveBeenCalledTimes(1);
    response.next();

    await expect(first).resolves.toBe(true);
    await expect(second).resolves.toBe(true);
    expect(manager.isAuthenticated()).toBe(true);

    service.checkSession.mockReturnValue(of(undefined));
    await manager.checkSession();
    expect(service.checkSession).toHaveBeenCalledTimes(2);
  });

  it('считает 404 отсутствующей сессией', async () => {
    await manager.checkSession();
    service.checkSession.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));

    await expect(manager.checkSession()).resolves.toBe(false);
    expect(manager.status()).toBe(SessionStatus.ANONIMOUS);
    expect(manager.isAuthenticated()).toBe(false);
  });

  it('не разлогинивает при сбое и позволяет повторить проверку после ошибки', async () => {
    await manager.checkSession();
    const error = new HttpErrorResponse({ status: 503 });
    service.checkSession.mockReturnValue(throwError(() => error));

    await expect(manager.checkSession()).rejects.toBe(error);
    expect(manager.isAuthenticated()).toBe(true);
    service.checkSession.mockReturnValue(of(undefined));
    await expect(manager.checkSession()).resolves.toBe(true);
    expect(service.checkSession).toHaveBeenCalledTimes(3);
  });

  it('при живой сессии переходит на returnUrl без нового OIDC-процесса', async () => {
    await manager.login('/workspace?tab=notes#card');

    expect(TestBed.inject(Router).url).toBe('/workspace?tab=notes#card');
    expect(service.login).not.toHaveBeenCalled();
    expect(browser.location.assign).not.toHaveBeenCalled();
  });

  it('начинает вход с callback на текущем origin и сохраняет returnUrl', async () => {
    service.checkSession.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));

    await manager.login('/workspace?tab=notes#card');

    const callback = new URL(service.login.mock.calls[0]![0] as string);
    expect(callback.origin).toBe(browser.location.origin);
    expect(callback.pathname).toBe('/login');
    expect(callback.searchParams.get('returnUrl')).toBe('/workspace?tab=notes#card');
    expect(browser.location.assign).toHaveBeenCalledWith(
      new URL('https://identity.example/authorize'),
    );
  });

  it('при недоступном auth не начинает новый вход', async () => {
    const error = new HttpErrorResponse({ status: 500 });
    service.checkSession.mockReturnValue(throwError(() => error));

    await expect(manager.login('/workspace')).rejects.toBe(error);
    expect(service.login).not.toHaveBeenCalled();
    expect(browser.location.assign).not.toHaveBeenCalled();
  });

  it('после потери сессии сохраняет полный адрес возврата', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace?tab=notes#card');

    manager.handleLostSession();

    await vi.waitFor(() => expect(router.url).toContain('/login?'));
    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe('/workspace?tab=notes#card');
    expect(manager.status()).toBe(SessionStatus.ANONIMOUS);
  });

  it('не перезаписывает returnUrl при повторной потере сессии на странице входа', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/login?returnUrl=%2Fworkspace');

    manager.handleLostSession();

    expect(router.url).toBe('/login?returnUrl=%2Fworkspace');
  });

  it('сообщает другим вкладкам о выходе только после ответа сервера', async () => {
    const response = new Subject<void>();
    service.logout.mockReturnValue(response);
    const result = manager.logout();

    expect(browser.channel.postMessage).not.toHaveBeenCalled();
    expect(browser.location.assign).not.toHaveBeenCalled();
    response.next();
    await result;

    expect(browser.channel.postMessage).toHaveBeenCalledExactlyOnceWith(ChannelMessage.LOGOUT);
    expect(browser.location.assign).toHaveBeenCalledExactlyOnceWith('/login');
  });

  it('не сообщает об успешном выходе при ошибке сервера', async () => {
    const error = new HttpErrorResponse({ status: 500 });
    service.logout.mockReturnValue(throwError(() => error));

    await expect(manager.logout()).rejects.toBe(error);
    expect(browser.channel.postMessage).not.toHaveBeenCalled();
    expect(browser.location.assign).not.toHaveBeenCalled();
  });

  it('реагирует на выход в другой вкладке и закрывает канал при уничтожении', () => {
    browser.channel.onmessage?.({ data: 'unknown' } as MessageEvent);
    expect(browser.location.assign).not.toHaveBeenCalled();
    browser.channel.onmessage?.({ data: ChannelMessage.LOGOUT } as MessageEvent);
    expect(browser.location.assign).toHaveBeenCalledWith('/login');

    TestBed.resetTestingModule();
    expect(browser.channel.close).toHaveBeenCalledOnce();
  });
});

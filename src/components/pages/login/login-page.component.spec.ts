import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SessionStatus } from '../../../shared/enums/session-status';
import { AuthManager } from '../../../shared/managers/auth-manager';
import { appConfig } from '../../app/app.config';
import { LoginComponent } from './login-page.component';

describe('LoginComponent', () => {
  let harness: RouterTestingHarness;
  let login: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    login = vi.fn(() => new Promise<void>(() => {}));
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        {
          provide: AuthManager,
          useValue: {
            status: () => SessionStatus.ANONIMOUS,
            isAuthenticated: () => false,
            login,
          },
        },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('показывает ошибку из серверного loginErrorCode и удаляет только её из URL', async () => {
    await harness.navigateByUrl(
      '/login?loginErrorCode=access_denied&returnUrl=%2Fworkspace',
      LoginComponent,
    );
    await harness.fixture.whenStable();

    expect(harness.routeNativeElement?.querySelector('[role="alert"]')?.textContent).toContain(
      'Вход отменён.',
    );
    const params = TestBed.inject(Router).parseUrl(TestBed.inject(Router).url).queryParams;
    expect(params['loginErrorCode']).toBeUndefined();
    expect(params['returnUrl']).toBe('/workspace');
  });

  it('блокирует повторный вход и передаёт безопасный returnUrl', async () => {
    await harness.navigateByUrl('/login?returnUrl=https%3A%2F%2Fexternal.example', LoginComponent);
    await harness.fixture.whenStable();
    const button = harness.routeNativeElement!.querySelector('button')!;
    button.click();
    await harness.fixture.whenStable();
    button.click();

    expect(login).toHaveBeenCalledExactlyOnceWith('/');
    expect(button.disabled).toBe(true);
  });

  it('после ошибки запуска входа показывает сообщение и разрешает повторить', async () => {
    login.mockRejectedValue(new Error('Network error'));
    await harness.navigateByUrl('/login?returnUrl=%2Fworkspace', LoginComponent);
    await harness.fixture.whenStable();
    const button = harness.routeNativeElement!.querySelector('button')!;
    button.click();
    await harness.fixture.whenStable();

    expect(login).toHaveBeenCalledWith('/workspace');
    expect(button.disabled).toBe(false);
    expect(harness.routeNativeElement?.querySelector('[role="alert"]')?.textContent).toContain(
      'Не удалось начать вход.',
    );
  });

  it('разблокирует вход при восстановлении страницы из bfcache', async () => {
    await harness.navigateByUrl('/login', LoginComponent);
    await harness.fixture.whenStable();
    const button = harness.routeNativeElement!.querySelector('button')!;
    button.click();
    await harness.fixture.whenStable();
    expect(button.disabled).toBe(true);

    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    await harness.fixture.whenStable();

    expect(button.disabled).toBe(false);
  });
});

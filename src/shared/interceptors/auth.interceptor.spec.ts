import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { GET_SESSION_URL } from '../constants/urls';
import { WINDOW } from '../constants/window';
import { SessionStatus } from '../enums/session-status';
import { SessionLostError } from '../errors/session-lost-error';
import { AuthManager } from '../managers/auth-manager';
import { createAuthWindow } from '../testing/auth-test-utils';
import { authInterceptor } from './auth.interceptor';

@Component({ template: '' })
class TestPage {}

describe('authInterceptor с настоящим AuthManager', () => {
  let client: HttpClient;
  let http: HttpTestingController;
  let manager: AuthManager;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([{ path: '**', component: TestPage }]),
        { provide: WINDOW, useValue: createAuthWindow() },
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    manager = TestBed.inject(AuthManager);
  });

  afterEach(() => http.verify());

  it('повторяет запрос после обновления сессии, сохраняя метод, тело и заголовки', async () => {
    const body = { title: 'Заметка' };
    const result = firstValueFrom(
      client.post('/api/v1/topics', body, { headers: { 'If-Match': '7' } }),
    );
    http.expectOne('/api/v1/topics').flush(null, { status: 401, statusText: 'Unauthorized' });
    const session = manager.checkSession();
    http.expectOne(GET_SESSION_URL).flush(null, { status: 204, statusText: 'No Content' });
    await session;

    const retry = http.expectOne('/api/v1/topics');
    expect(retry.request.method).toBe('POST');
    expect(retry.request.body).toEqual(body);
    expect(retry.request.headers.get('If-Match')).toBe('7');
    retry.flush({ id: 'topic-1' });
    await expect(result).resolves.toEqual({ id: 'topic-1' });
  });

  it('объединяет обновление сессии для нескольких одновременных 401', async () => {
    const first = firstValueFrom(client.get('/api/v1/topics'));
    const second = firstValueFrom(client.get('/api/v1/reviews'));
    http.expectOne('/api/v1/topics').flush(null, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/v1/reviews').flush(null, { status: 401, statusText: 'Unauthorized' });
    const session = manager.checkSession();
    http.expectOne(GET_SESSION_URL).flush(null, { status: 204, statusText: 'No Content' });
    await session;

    http.expectOne('/api/v1/topics').flush(['topic']);
    http.expectOne('/api/v1/reviews').flush(['review']);
    await expect(Promise.all([first, second])).resolves.toEqual([['topic'], ['review']]);
  });

  it('при 404 сессии переводит на вход и не повторяет исходный запрос', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace?tab=notes');
    const result = firstValueFrom(client.get('/api/v1/topics')).catch((error: unknown) => error);
    http.expectOne('/api/v1/topics').flush(null, { status: 401, statusText: 'Unauthorized' });
    const session = manager.checkSession();
    http.expectOne(GET_SESSION_URL).flush(null, { status: 404, statusText: 'Not Found' });
    await session;

    expect(await result).toBeInstanceOf(SessionLostError);
    http.expectNone('/api/v1/topics');
    await vi.waitFor(() => expect(router.url).toContain('/login?'));
    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe('/workspace?tab=notes');
  });

  it('после повторного 401 завершает попытки и обрабатывает потерю сессии', async () => {
    const result = firstValueFrom(client.get('/api/v1/topics')).catch((error: unknown) => error);
    http.expectOne('/api/v1/topics').flush(null, { status: 401, statusText: 'Unauthorized' });
    const session = manager.checkSession();
    http.expectOne(GET_SESSION_URL).flush(null, { status: 204, statusText: 'No Content' });
    await session;
    http.expectOne('/api/v1/topics').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(await result).toBeInstanceOf(SessionLostError);
    expect(manager.status()).toBe(SessionStatus.ANONIMOUS);
    http.expectNone(GET_SESSION_URL);
    http.expectNone('/api/v1/topics');
  });

  it.each([403, 500, 502, 503, 504])('не обновляет сессию при ошибке API %s', async (status) => {
    const result = firstValueFrom(client.get('/api/v1/topics')).catch((error: unknown) => error);
    http.expectOne('/api/v1/topics').flush({ code: 'error' }, { status, statusText: 'Error' });

    expect(await result).toMatchObject({ status, error: { code: 'error' } });
    expect(manager.status()).toBe(SessionStatus.UNKNOWN);
    http.expectNone(GET_SESSION_URL);
  });

  it('пробрасывает сбой проверки сессии без перенаправления на вход', async () => {
    const result = firstValueFrom(client.get('/api/v1/topics')).catch((error: unknown) => error);
    http.expectOne('/api/v1/topics').flush(null, { status: 401, statusText: 'Unauthorized' });
    const session = manager.checkSession().catch(() => undefined);
    http.expectOne(GET_SESSION_URL).flush(null, { status: 500, statusText: 'Error' });
    await session;

    expect(await result).toBeInstanceOf(HttpErrorResponse);
    expect(await result).toMatchObject({ status: 500 });
    expect(TestBed.inject(Router).url).toBe('/');
    expect(manager.status()).toBe(SessionStatus.UNKNOWN);
    http.expectNone('/api/v1/topics');
  });

  it('после двух 503 от auth сохраняет состояние и возвращает инфраструктурную ошибку', async () => {
    vi.useFakeTimers();
    try {
      const result = firstValueFrom(client.get('/api/v1/topics')).catch((error: unknown) => error);
      http.expectOne('/api/v1/topics').flush(null, { status: 401, statusText: 'Unauthorized' });
      http
        .expectOne(GET_SESSION_URL)
        .flush(null, { status: 503, statusText: 'Service Unavailable' });
      await vi.advanceTimersByTimeAsync(1000);
      http
        .expectOne(GET_SESSION_URL)
        .flush(null, { status: 503, statusText: 'Service Unavailable' });

      expect(await result).toMatchObject({ status: 503 });
      expect(manager.status()).toBe(SessionStatus.UNKNOWN);
      expect(TestBed.inject(Router).url).toBe('/');
      http.expectNone('/api/v1/topics');
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([403, 502, 504])('не разлогинивает при ошибке %s повторного запроса', async (status) => {
    const result = firstValueFrom(client.get('/api/v1/topics')).catch((error: unknown) => error);
    http.expectOne('/api/v1/topics').flush(null, { status: 401, statusText: 'Unauthorized' });
    const session = manager.checkSession();
    http.expectOne(GET_SESSION_URL).flush(null, { status: 204, statusText: 'No Content' });
    await session;
    http.expectOne('/api/v1/topics').flush(null, { status, statusText: 'Error' });

    expect(await result).toMatchObject({ status });
    expect(manager.isAuthenticated()).toBe(true);
    expect(TestBed.inject(Router).url).toBe('/');
    http.expectNone(GET_SESSION_URL);
  });

  it.each(['/api/v1/oidc/login', '/assets/settings.json', 'https://external.example/api/data'])(
    'не перехватывает 401 для %s',
    async (url) => {
      const result = firstValueFrom(client.get(url)).catch((error: unknown) => error);
      http.expectOne(url).flush(null, { status: 401, statusText: 'Unauthorized' });

      expect(await result).toMatchObject({ status: 401 });
      http.expectNone(GET_SESSION_URL);
    },
  );
});

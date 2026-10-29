import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { GET_SESSION_URL, LOGIN_URL, LOGOUT_URL } from '../constants/urls';
import { AuthClient } from './auth-client';

describe('AuthClient', () => {
  let client: AuthClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    client = TestBed.inject(AuthClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  it.each([
    ['2', 2000],
    [null, 1000],
  ])('ждёт Retry-After=%s перед единственным повтором проверки', async (retryAfter, delay) => {
    vi.useFakeTimers();
    const result = firstValueFrom(client.checkSession());
    http.expectOne(GET_SESSION_URL).flush(null, {
      status: 503,
      statusText: 'Service Unavailable',
      headers: retryAfter === null ? {} : { 'Retry-After': retryAfter },
    });

    await vi.advanceTimersByTimeAsync(delay - 1);
    http.expectNone(GET_SESSION_URL);
    await vi.advanceTimersByTimeAsync(1);
    http.expectOne(GET_SESSION_URL).flush(null, { status: 204, statusText: 'No Content' });

    await expect(result).resolves.toBeNull();
  });

  it('после повторного 503 возвращает ошибку без третьей попытки', async () => {
    vi.useFakeTimers();
    const result = firstValueFrom(client.checkSession()).catch((error: unknown) => error);
    http.expectOne(GET_SESSION_URL).flush(null, { status: 503, statusText: 'Service Unavailable' });
    await vi.advanceTimersByTimeAsync(1000);
    http.expectOne(GET_SESSION_URL).flush(null, { status: 503, statusText: 'Service Unavailable' });
    await vi.advanceTimersByTimeAsync(5000);

    expect(await result).toMatchObject({ status: 503 });
    http.expectNone(GET_SESSION_URL);
  });

  it.each([0, 404, 500])('не повторяет проверку при ошибке %s', async (status) => {
    const result = firstValueFrom(client.checkSession()).catch((error: unknown) => error);
    const request = http.expectOne(GET_SESSION_URL);
    if (status === 0) {
      request.error(new ProgressEvent('error'));
    } else {
      request.flush(null, { status, statusText: 'Error' });
    }

    expect(await result).toMatchObject({ status });
    http.expectNone(GET_SESSION_URL);
  });

  it('передаёт callback в login без потери query и fragment', async () => {
    const redirectUrl = 'https://gradeup.ru:3443/login?returnUrl=%2Fworkspace%3Fx%3D1%23card';
    const result = firstValueFrom(client.login(redirectUrl));
    const request = http.expectOne((request) => request.url === LOGIN_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    expect(request.request.params.get('redirectUrl')).toBe(redirectUrl);
    request.flush({ redirectUrlToOidcProvider: 'https://identity.example/authorize' });

    await expect(result).resolves.toEqual({
      redirectUrlToOidcProvider: 'https://identity.example/authorize',
    });
  });

  it('не повторяет создание процесса входа при 503', async () => {
    const result = firstValueFrom(client.login('https://gradeup.ru:3443/login')).catch(
      (error: unknown) => error,
    );
    const request = http.expectOne((request) => request.url === LOGIN_URL);
    request.flush(null, { status: 503, statusText: 'Service Unavailable' });

    expect(await result).toMatchObject({ status: 503 });
    http.expectNone((request) => request.url === LOGIN_URL);
  });

  it('выходит через POST без тела', async () => {
    const result = firstValueFrom(client.logout());
    const request = http.expectOne(LOGOUT_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    request.flush(null, { status: 204, statusText: 'No Content' });

    await expect(result).resolves.toBeNull();
  });
});

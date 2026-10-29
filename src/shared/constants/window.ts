import { DOCUMENT, inject, InjectionToken } from '@angular/core';

/** Окно браузера: через токен, чтобы в тестах подменять location и BroadcastChannel. */
export const WINDOW = new InjectionToken<Window & typeof globalThis>('WINDOW', {
  providedIn: 'root',
  factory: () => inject(DOCUMENT).defaultView!,
});

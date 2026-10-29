import { vi } from 'vitest';
import { SITE } from '../constants/urls';

/** Подмена браузерных переходов и межвкладочного канала без настоящих побочных эффектов. */
export function createAuthWindow() {
  const channel = {
    onmessage: null as ((event: MessageEvent<unknown>) => void) | null,
    postMessage: vi.fn(),
    close: vi.fn(),
  };

  return {
    channel,
    location: { origin: SITE, assign: vi.fn() },
    BroadcastChannel: class {
      constructor() {
        return channel;
      }
    },
  };
}

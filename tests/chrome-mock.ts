import { vi } from "vitest";

type Items = Record<string, unknown>;

function storageArea(data: Items) {
  return {
    get: vi.fn(async (keys: string | Items) => {
      if (typeof keys === "string") return keys in data ? { [keys]: data[keys] } : {};
      return Object.fromEntries(Object.entries(keys).map(([key, fallback]) => [key, key in data ? data[key] : fallback]));
    }),
    set: vi.fn(async (items: Items) => {
      Object.assign(data, items);
    }),
  };
}

export function installChromeMock(initialLocal: Items = {}) {
  const local: Items = { ...initialLocal };
  const session: Items = {};
  const chromeMock = {
    storage: { local: storageArea(local), session: storageArea(session) },
    permissions: {
      contains: vi.fn(async () => false),
      request: vi.fn(async () => true),
      remove: vi.fn(async () => true),
    },
    tabs: {
      query: vi.fn(async (): Promise<{ id: number; url: string }[]> => []),
      create: vi.fn(async () => ({})),
      onUpdated: { addListener: vi.fn() },
      onRemoved: { addListener: vi.fn() },
    },
    action: {
      setBadgeText: vi.fn(async () => undefined),
      setBadgeBackgroundColor: vi.fn(async () => undefined),
    },
    runtime: {
      getURL: (path: string) => `chrome-extension://test/${path}`,
      sendMessage: vi.fn(async (_message?: unknown): Promise<unknown> => undefined),
    },
    i18n: { getMessage: () => "" },
  };
  vi.stubGlobal("chrome", chromeMock);
  return { chromeMock, local };
}

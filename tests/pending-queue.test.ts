import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { PendingUpdate } from "../src/types";
import { installChromeMock } from "./chrome-mock";

const RETRY_ALARM = "anilist-tracker:retry-pending";

interface Batch {
  variables: Record<string, number>;
  succeed: () => void;
  reject: (alias: string) => void;
  fail: () => void;
}

function entry(mediaId: number, progress: number): PendingUpdate {
  return { mediaId, progress, mediaType: "MANGA", queuedAt: Date.now(), attempts: 0 };
}

async function setup(queue: PendingUpdate[] = []) {
  const chromeParts = installChromeMock({ accessToken: "test-token", userId: 42, pendingUpdates: queue });
  const batches: Batch[] = [];

  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    const { query, variables } = JSON.parse(init.body as string);
    if (query.includes("MediaListCollection")) {
      return Response.json({ data: { MediaListCollection: { lists: [] } } });
    }
    return new Promise<Response>((resolve) => {
      const aliases = Object.keys(variables)
        .filter((key) => key.startsWith("mediaId"))
        .map((key) => `u${key.slice("mediaId".length)}`);
      const saved = () => Object.fromEntries(aliases.map((alias) => [alias, { id: 1, progress: 1, status: "CURRENT" }]));
      batches.push({
        variables,
        succeed: () => resolve(Response.json({ data: saved() })),
        reject: (rejected) =>
          resolve(
            Response.json({
              data: { ...saved(), [rejected]: null },
              errors: [{ message: "Validation error", status: 400, path: [rejected] }],
            })
          ),
        fail: () => resolve(new Response("", { status: 503 })),
      });
    });
  });

  const progress = await import("../src/background/progress");
  const storage = await import("../src/utils/storage");

  const queued = () =>
    (chromeParts.local.pendingUpdates as PendingUpdate[]).map(({ mediaId, progress }) => [mediaId, progress]);

  const startFlush = async () => {
    const done = progress.flushPendingUpdates();
    const batch = await vi.waitFor(() => {
      expect(batches).toHaveLength(1);
      return batches[0];
    }, { timeout: 3000 });
    return { done, batch };
  };

  return { ...chromeParts, ...progress, ...storage, queued, startFlush };
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("pending queue", () => {
  test("keeps an update added while sending, with an alarm", async () => {
    const { queuePendingUpdate, startFlush, queued, alarms } = await setup([entry(1, 5)]);
    const { done, batch } = await startFlush();

    await queuePendingUpdate(2, 3, "MANGA");
    batch.succeed();
    await done;

    expect(queued()).toEqual([[2, 3]]);
    expect(alarms.has(RETRY_ALARM)).toBe(true);
  });

  test("keeps a higher progress for the same media added while sending", async () => {
    const { queuePendingUpdate, startFlush, queued } = await setup([entry(1, 5)]);
    const { done, batch } = await startFlush();

    await queuePendingUpdate(1, 6, "MANGA");
    batch.succeed();
    await done;

    expect(queued()).toEqual([[1, 6]]);
  });

  test("keeps both of two simultaneous additions", async () => {
    const { queuePendingUpdate, queued } = await setup();

    await Promise.all([queuePendingUpdate(1, 5, "MANGA"), queuePendingUpdate(2, 3, "MANGA")]);

    expect(queued()).toEqual([[1, 5], [2, 3]]);
  });

  test("loses nothing when AniList fails while sending", async () => {
    const { queuePendingUpdate, startFlush, queued, local, alarms } = await setup([entry(1, 5)]);
    const { done, batch } = await startFlush();

    await queuePendingUpdate(2, 3, "MANGA");
    batch.fail();
    await done;

    expect(queued()).toEqual([[1, 5], [2, 3]]);
    expect((local.pendingUpdates as PendingUpdate[]).map((item) => item.attempts)).toEqual([1, 0]);
    expect(alarms.has(RETRY_ALARM)).toBe(true);
  });

  test("removes an entry rejected by AniList without blocking the others", async () => {
    const { startFlush, queued, session, alarms } = await setup([entry(1, 5), entry(2, 3), entry(3, 8)]);
    const { done, batch } = await startFlush();

    expect([batch.variables.mediaId0, batch.variables.mediaId1, batch.variables.mediaId2]).toEqual([1, 2, 3]);
    batch.reject("u1");
    await done;

    expect(queued()).toEqual([]);
    expect(session.pendingUpdateErrorCount).toBe(1);
    expect(alarms.has(RETRY_ALARM)).toBe(false);
  });

  test("stays empty after a logout while sending", async () => {
    const { logoutSelective, startFlush, queued, alarms } = await setup([entry(1, 5)]);
    const { done, batch } = await startFlush();

    await logoutSelective();
    batch.fail();
    await done;

    expect(queued()).toEqual([]);
    expect(alarms.has(RETRY_ALARM)).toBe(false);
  });
});

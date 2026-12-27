import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { AniListMedia, AliasSubmitPayload, MediaDetection } from "../src/types";
import { installChromeMock } from "./chrome-mock";

const TAB_ID = 1;
const SERVER = "https://backend.test";

const detection: MediaDetection = {
  title: "Foobar",
  progress: 3,
  mediaType: "MANGA",
  source: "mangadex",
  url: "https://mangadex.org/chapter/abc",
};

function media(id: number, romaji: string): AniListMedia {
  return {
    id,
    type: "MANGA",
    title: { romaji, english: null, native: null },
    synonyms: [],
    coverImage: { medium: "" },
  } as unknown as AniListMedia;
}

interface Scenario {
  contribute: boolean;
  results: Record<string, AniListMedia[]>;
  communityMatch?: AniListMedia;
}

async function openDetection({ contribute, results, communityMatch }: Scenario) {
  const { chromeMock } = installChromeMock({
    accessToken: "test-token",
    userId: 42,
    contributeAliases: contribute,
  });
  const submissions: AliasSubmitPayload[] = [];

  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const body = JSON.parse(init.body as string);
    if (url === `${SERVER}/alias/lookup`) {
      return Response.json(
        communityMatch
          ? { found: true, mediaId: communityMatch.id, title: communityMatch.title.romaji }
          : { found: false }
      );
    }
    if (url === `${SERVER}/alias/submit`) {
      submissions.push(body);
      return Response.json({ ok: true });
    }
    if (body.query.includes("Page(")) {
      return Response.json({ data: { Page: { media: results[body.variables.search] ?? [] } } });
    }
    if (body.query.includes("MediaList(")) return Response.json({ data: { MediaList: null } });
    return Response.json({ data: { Media: communityMatch } });
  });

  const page = new DOMParser().parseFromString(readFileSync("src/popup/popup.html", "utf-8"), "text/html");
  page.querySelectorAll("script").forEach((script) => script.remove());
  document.body.innerHTML = page.body.innerHTML;

  const { handleDetection } = await import("../src/background/detection");
  const { submitAlias } = await import("../src/background/alias");
  const { searchManga } = await import("../src/utils/anilist");
  const { resolveState } = await import("../src/popup/resolve");

  chromeMock.tabs.query.mockResolvedValue([{ id: TAB_ID, url: detection.url }]);
  chromeMock.runtime.sendMessage.mockImplementation(async (message: any) => {
    if (message.type === "ALIAS_SUBMIT") await submitAlias(message.payload);
    if (message.type === "SEARCH_ANILIST") return { results: await searchManga(message.payload.title) };
    return { progress: null };
  });

  await handleDetection(detection, TAB_ID);
  await resolveState();
  return submissions;
}

async function pickFirstResult(): Promise<void> {
  const row = await vi.waitFor(() => {
    const found = document.querySelector<HTMLElement>("#results-list li .info");
    expect(found).not.toBeNull();
    return found!.parentElement!;
  });
  row.click();
  await vi.waitFor(() => expect(document.getElementById("confirm-section")!.style.display).toBe("block"));
}

async function searchManually(query: string): Promise<void> {
  const input = document.getElementById("manual-search-input") as HTMLInputElement;
  input.value = query;
  document.getElementById("btn-manual-search")!.click();
  await vi.waitFor(() => expect(document.querySelector("#results-list li .info")).not.toBeNull(), { timeout: 3000 });
}

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("VITE_TOKEN_ENDPOINT", `${SERVER}/callback`);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("sharing a manual choice", () => {
  test("sends nothing when AniList returned results", async () => {
    const submissions = await openDetection({ contribute: true, results: { Foobar: [media(10, "Foobar Gaiden")] } });

    await pickFirstResult();

    expect(submissions).toHaveLength(0);
  });

  test("sends it once after a manual search when AniList returned nothing", async () => {
    const submissions = await openDetection({ contribute: true, results: { Fubar: [media(11, "Fubar")] } });

    await searchManually("Fubar");
    await pickFirstResult();

    expect(submissions).toEqual([
      { alias: "Foobar", mediaType: "MANGA", mediaId: 11, mediaTitle: "Fubar", sourceHostname: "mangadex.org" },
    ]);
  });

  test("sends a correction of a community match", async () => {
    const submissions = await openDetection({
      contribute: true,
      results: { Fubar: [media(12, "Fubar")] },
      communityMatch: media(99, "Wrong"),
    });

    (document.querySelector(".btn-change") as HTMLElement).click();
    await vi.waitFor(() => expect(document.getElementById("manual-search-input")).not.toBeNull(), { timeout: 3000 });
    await searchManually("Fubar");
    await pickFirstResult();

    expect(submissions.map((submission) => submission.mediaId)).toEqual([12]);
  });

  test("sends nothing when contribution is off", async () => {
    const submissions = await openDetection({ contribute: false, results: { Fubar: [media(11, "Fubar")] } });

    await searchManually("Fubar");
    await pickFirstResult();

    expect(submissions).toHaveLength(0);
  });
});

import { readFileSync } from "node:fs";
import { afterEach, describe, expect, test, vi } from "vitest";
import { applyInstallDefaults, migrateLegacyInstall } from "../src/background/sites";
import { readEnabledSites } from "../src/sites/enabled";
import { installChromeMock } from "./chrome-mock";

const CHECKED = ["anime-sama", "asura", "crunchyroll", "mangadex", "mangaplus", "voiranime", "webtoon"];
const UNCHECKED = ["aniverse", "aniwatch", "flame", "raijin", "reaper"];
const ALL = [...CHECKED, ...UNCHECKED].sort();

async function enabledSites(): Promise<string[]> {
  return [...(await readEnabledSites())].sort();
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("new install", () => {
  test("enables only the default sites and asks for onboarding", async () => {
    installChromeMock();

    expect(await applyInstallDefaults()).toBe(true);
    expect(await enabledSites()).toEqual(CHECKED);
  });
});

describe("update from 0.6.0", () => {
  test("keeps the 12 existing sites enabled and skips onboarding", async () => {
    const { local } = installChromeMock();

    await migrateLegacyInstall();

    expect(await enabledSites()).toEqual(ALL);
    expect(local.onboardingDone).toBe(true);
  });
});

describe("stored selection", () => {
  test.each([
    ["install", applyInstallDefaults],
    ["update", migrateLegacyInstall],
  ])("is not overwritten on %s", async (_reason, run) => {
    installChromeMock({ enabledSites: ["flame"] });

    await run();

    expect(await enabledSites()).toEqual(["flame"]);
  });
});

describe("popup on a disabled site", () => {
  test("offers to enable it", async () => {
    const { chromeMock } = installChromeMock({ enabledSites: CHECKED });
    chromeMock.tabs.query.mockResolvedValue([{ id: 1, url: "https://flamecomics.xyz/series/1" }]);
    const page = new DOMParser().parseFromString(readFileSync("src/popup/popup.html", "utf-8"), "text/html");
    page.querySelectorAll("script").forEach((script) => script.remove());
    document.body.innerHTML = page.body.innerHTML;
    const { resolveState } = await import("../src/popup/resolve");

    await resolveState();
    const button = document.getElementById("btn-enable-site");

    expect(button).not.toBeNull();
    button!.click();
    await vi.waitFor(async () => expect(await enabledSites()).toContain("flame"));
  });
});

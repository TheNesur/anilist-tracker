import { describe, expect, test } from "vitest";
import type { AniListMedia } from "../src/types";
import { findExactMatch } from "../src/utils/matching";

function media(id: number, romaji: string, synonyms: string[] = []): AniListMedia {
  return { id, title: { romaji, english: null, native: null }, synonyms } as unknown as AniListMedia;
}

describe("findExactMatch", () => {
  test("ignores case and punctuation", () => {
    expect(findExactMatch("frieren: beyond journey's end", [media(1, "Frieren - Beyond Journey's End")])?.id).toBe(1);
  });

  test("matches a synonym", () => {
    expect(findExactMatch("Solo Leveling", [media(2, "Na Honjaman Level Up", ["Solo Leveling"])])?.id).toBe(2);
  });

  test("never matches a title contained in another one", () => {
    expect(findExactMatch("Naruto Shippuden", [media(3, "Naruto")])).toBeNull();
    expect(findExactMatch("Naruto", [media(4, "Naruto Shippuden")])).toBeNull();
  });

  test("returns null for an empty title", () => {
    expect(findExactMatch("", [media(5, "Naruto")])).toBeNull();
  });
});

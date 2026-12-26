import { describe, expect, test } from "vitest";
import {
  cleanTitle,
  extractChapterNumber,
  stripChapterSuffix,
  stripScanlationSuffix,
} from "../src/parsers/utils";

describe("cleanTitle", () => {
  test("removes a trailing media type word", () => {
    expect(cleanTitle("Solo Leveling Manhwa")).toBe("Solo Leveling");
  });

  test("collapses extra whitespace", () => {
    expect(cleanTitle("  One   Piece  ")).toBe("One Piece");
  });
});

describe("extractChapterNumber", () => {
  test("reads the number after a chapter keyword", () => {
    expect(extractChapterNumber("Chapter 12")).toBe(12);
    expect(extractChapterNumber("Chapitre 7")).toBe(7);
    expect(extractChapterNumber("Episode 3")).toBe(3);
  });

  test("keeps decimal chapters", () => {
    expect(extractChapterNumber("Chapter 10.5")).toBe(10.5);
  });

  test("returns null without any number", () => {
    expect(extractChapterNumber("Home")).toBeNull();
  });
});

describe("stripChapterSuffix", () => {
  test("removes the chapter part of a page title", () => {
    expect(stripChapterSuffix("One Piece - Chapter 1100")).toBe("One Piece");
  });
});

describe("stripScanlationSuffix", () => {
  test.each(["One Piece (VF)", "One Piece [VOSTFR]", "One Piece Scan VF"])("cleans %s", (raw) => {
    expect(stripScanlationSuffix(raw)).toBe("One Piece");
  });
});

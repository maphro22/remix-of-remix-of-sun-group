import { describe, expect, it } from "vitest";
import { cleanSlug, twinSlugs } from "@/lib/article-slug";

describe("article slugs", () => {
  it("drops trailing dashes and spaces", () => {
    expect(cleanSlug(" Guide- ")).toBe("guide");
    expect(cleanSlug("a--b---")).toBe("a-b");
  });
  it("pairs a Persian article with its -en twin", () => {
    expect(twinSlugs("canton-fair-buyer-tips", "fa")[0]).toBe("canton-fair-buyer-tips-en");
    expect(twinSlugs("canton-fair-buyer-tips-en", "en")).toEqual(["canton-fair-buyer-tips"]);
  });
  it("still pairs the legacy guide- slug with guide", () => {
    expect(twinSlugs("guide-", "en")).toEqual(["guide"]);
    expect(twinSlugs("guide", "fa")).toContain("guide-");
  });
});

import assert from "node:assert/strict";
import test from "node:test";
import { defaultSelection, isMagazine, newestFirst, productGenders, productsFor, validateSelection } from "./catalog.ts";
import type { Product } from "./types.ts";

function item(partial: Partial<Product>): Product {
  return {
    slug: "pants",
    name: "Pants",
    gender: "men",
    style: "pants",
    price: 649,
    tagline: "",
    description: "",
    details: [],
    care: [],
    colors: [],
    selectors: [],
    charts: ["men"],
    models: [],
    art: ["pants"],
    finish: "solid",
    lookWith: [],
    ...partial,
  };
}

test("unisex products appear in women, men, and shop all", () => {
  const pants = item({ slug: "washed-loose-jeans", genders: ["women", "men"] });
  const tee = item({ slug: "clack", name: "Clack", gender: "women", genders: undefined });
  const source = [tee, pants];
  assert.deepEqual(productGenders(pants), ["women", "men"]);
  assert.deepEqual(productGenders(tee), ["women"]);
  assert.deepEqual(productsFor("women", source).map((product) => product.slug), ["clack", "washed-loose-jeans"]);
  assert.deepEqual(productsFor("men", source).map((product) => product.slug), ["washed-loose-jeans"]);
  assert.equal(productsFor("all", source).length, 2);
});

test("magazines stay out of women and men and sell by issue", () => {
  const mag = item({
    slug: "skater-issue",
    name: "滑板雜誌",
    kind: "magazine",
    style: "magazine",
    genders: [],
    colors: [{ name: "封面", hex: "#111111" }],
    selectors: [{ key: "issue", label: "Issue", options: ["單冊"] }],
  });
  const tee = item({ slug: "clack", name: "Clack", gender: "women", genders: undefined });
  const source = [tee, mag];
  assert.equal(isMagazine(mag), true);
  assert.deepEqual(productGenders(mag), []);
  assert.deepEqual(productsFor("women", source).map((product) => product.slug), ["clack"]);
  assert.deepEqual(productsFor("men", source).map((product) => product.slug), []);
  assert.deepEqual(productsFor("magazines", source).map((product) => product.slug), ["skater-issue"]);
  assert.equal(productsFor("all", source).length, 2);
  assert.deepEqual(defaultSelection(mag), { issue: "單冊" });
  assert.equal(validateSelection(mag, "封面", { issue: "單冊" }), true);
  assert.equal(validateSelection(mag, "封面", { issue: "缺期" }), false);
});

test("newest catalog entries come first", () => {
  const source = [item({ slug: "old" }), item({ slug: "new" })];
  assert.deepEqual(newestFirst(source).map((product) => product.slug), ["new", "old"]);
  assert.equal(source[0].slug, "old");
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { isLogoFrame, marqueeFrames, wallFrames } from "./wall.ts";
import type { Product } from "./types.ts";
import type { WallPost } from "./promos.ts";

const product = { slug: "clack-box-tee", name: "Box Tee", status: "published" } as Product;

function post(partial: Partial<WallPost>): WallPost {
  return {
    id: "wall_1",
    image: "/media/session.jpg",
    caption: "One",
    slug: "clack-box-tee",
    published: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...partial,
  };
}

test("the public wall keeps each photo once and only links published products", () => {
  const frames = wallFrames([post({}), post({ id: "wall_2", slug: "javascript:alert(1)", caption: "Loose" })], [product]);
  assert.equal(frames.length, 2);
  assert.equal(frames[0].href, "/products/clack-box-tee");
  assert.equal(frames[1].href, "");
  assert.equal(frames[1].caption, "Loose");
});

test("unpublished posts and foreign image hosts stay off the wall", () => {
  const frames = wallFrames(
    [
      post({ published: false }),
      post({ id: "wall_x", image: "https://evil.example/a.jpg" }),
      post({ id: "wall_y", image: "javascript:alert(1)" }),
    ],
    [product]
  );
  assert.deepEqual(frames, []);
});

test("a three-photo wall is repeated so the marquee set stays full", () => {
  const frames = [
    { key: "a", image: "/media/a.jpg", caption: "", href: "" },
    { key: "b", image: "https://wgrwwuyxhdyakchuiubi.supabase.co/storage/v1/object/public/solisia-uploads/clack-wordmark.png", caption: "", href: "" },
    { key: "c", image: "/media/c.jpg", caption: "", href: "" },
  ];
  const repeated = marqueeFrames(frames);
  assert.ok(repeated.length >= 12);
  assert.equal(repeated.length % 3, 0);
  assert.equal(repeated[0].key, "a");
  assert.equal(repeated[3].key, "a");
  assert.equal(isLogoFrame(frames[1].image), true);
  assert.equal(isLogoFrame(frames[0].image), false);
});

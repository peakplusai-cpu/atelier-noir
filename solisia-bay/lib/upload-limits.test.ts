import assert from "node:assert/strict";
import { test } from "node:test";
import { isSignedUploadUrl, isTempUploadName } from "./upload-limits.ts";

const origin = "https://wgrwwuyxhdyakchuiubi.supabase.co";

test("temp upload names stay in the pending slot", () => {
  assert.equal(isTempUploadName("mxybgvrq-3bb295d4.upload"), true);
  assert.equal(isTempUploadName("mxybgvrq-3bb295d4.jpg"), false);
  assert.equal(isTempUploadName("../secret.upload"), false);
  assert.equal(isTempUploadName("folder/mxybgvrq-3bb295d4.upload"), false);
});

test("signed upload urls stay on this project's bucket", () => {
  assert.equal(isSignedUploadUrl(`${origin}/storage/v1/object/upload/sign/solisia-uploads/a.upload?token=abc`, origin), true);
  assert.equal(isSignedUploadUrl(`${origin}/storage/v1/object/upload/sign/radiant-uploads/a.upload?token=abc`, origin), false);
  assert.equal(isSignedUploadUrl("https://evil.example/storage/v1/object/upload/sign/solisia-uploads/a.upload", origin), false);
});

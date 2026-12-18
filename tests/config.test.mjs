import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  ConfigError,
  configPath,
  loadConfig,
  maskAccessKey,
  saveConfig
} from "../backend/lib/config.mjs";

test("saveConfig writes a local config that loadConfig can read", () => {
  const previous = process.env.ALIYUN_QUOTA_CONFIG;
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "aliyun-quota-test-"));
  const file = path.join(directory, "config.json");
  process.env.ALIYUN_QUOTA_CONFIG = file;

  try {
    const saved = saveConfig({
      accessKeyId: "test-access-key-id",
      accessKeySecret: "test-access-key-secret"
    });
    assert.equal(saved.configPath, file);
    assert.equal(configPath(), file);

    const config = loadConfig();
    assert.equal(config.accessKeyId, "test-access-key-id");
    assert.equal(config.accessKeySecret, "test-access-key-secret");
    assert.equal(maskAccessKey(config.accessKeyId), "test-a***y-id");
  } finally {
    if (previous === undefined) delete process.env.ALIYUN_QUOTA_CONFIG;
    else process.env.ALIYUN_QUOTA_CONFIG = previous;
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("saveConfig rejects incomplete credentials", () => {
  assert.throws(
    () => saveConfig({ accessKeyId: "only-id" }),
    (error) =>
      error instanceof ConfigError &&
      error.message.includes("AccessKey ID 和 AccessKey Secret")
  );
});

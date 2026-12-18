import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = "ConfigError";
  }
}

export function configDirectory() {
  return path.join(process.env.USERPROFILE || os.homedir(), ".codex", "aliyun-quota");
}

export function configPath() {
  return process.env.ALIYUN_QUOTA_CONFIG || path.join(configDirectory(), "config.json");
}

function legacyConfigPath() {
  return path.join(
    process.env.USERPROFILE || os.homedir(),
    ".codex",
    "qwen-token-reader",
    "config.json"
  );
}

function activeConfigPath() {
  const current = configPath();
  if (fs.existsSync(current)) return current;
  const legacy = legacyConfigPath();
  if (fs.existsSync(legacy)) return legacy;
  return current;
}

function firstDefined(object, keys) {
  for (const key of keys) {
    if (object[key] !== undefined && object[key] !== null && object[key] !== "") {
      return object[key];
    }
  }
  return undefined;
}

export function loadConfig() {
  const file = activeConfigPath();
  if (!fs.existsSync(file)) {
    throw new ConfigError(
      `未找到阿里云凭据配置：${file}。请在 Codex++ 管理器的「阿里云额度 → 设置」中填写 AccessKey。`
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    throw new ConfigError(`无法解析阿里云凭据配置 ${file}：${error.message}`);
  }

  const accessKeyId = firstDefined(parsed, ["accessKeyId", "access_key_id", "AccessKeyId"]);
  const accessKeySecret = firstDefined(parsed, [
    "accessKeySecret",
    "access_key_secret",
    "AccessKeySecret"
  ]);

  if (!accessKeyId || !accessKeySecret) {
    throw new ConfigError(`阿里云凭据配置不完整：${file} 缺少 accessKeyId 或 accessKeySecret。`);
  }

  return {
    accessKeyId: String(accessKeyId).trim(),
    accessKeySecret: String(accessKeySecret).trim(),
    requestTimeoutMs: Number(parsed.requestTimeoutMs || 20000)
  };
}

export function saveConfig(values = {}) {
  const accessKeyId = String(values.accessKeyId || "").trim();
  const accessKeySecret = String(values.accessKeySecret || "").trim();
  if (!accessKeyId || !accessKeySecret) {
    throw new ConfigError("AccessKey ID 和 AccessKey Secret 不能为空。");
  }

  const file = configPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    JSON.stringify(
      {
        accessKeyId,
        accessKeySecret,
        requestTimeoutMs: Number(values.requestTimeoutMs || 20000)
      },
      null,
      2
    ),
    { encoding: "utf8", mode: 0o600 }
  );
  return { configPath: file };
}

export function maskAccessKey(accessKeyId) {
  if (!accessKeyId) return "(not configured)";
  if (accessKeyId.length <= 8) return `${accessKeyId.slice(0, 2)}***`;
  return `${accessKeyId.slice(0, 6)}***${accessKeyId.slice(-4)}`;
}

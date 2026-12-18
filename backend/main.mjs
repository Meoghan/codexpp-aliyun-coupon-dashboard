import {
  ConfigError,
  configPath,
  loadConfig,
  maskAccessKey,
  saveConfig
} from "./lib/config.mjs";
import { AliyunApiError } from "./lib/aliyun.mjs";
import { buildSnapshot, fetchCoupons } from "./lib/coupons.mjs";
import {
  buildUsageSnapshot,
  fetchUsageRecords,
  normalizeRange
} from "./lib/usage-records.mjs";

const CACHE_MS = 15000;
let cached = null;
let cachedAt = 0;
const usageCache = new Map();

function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}

function accountInfo() {
  try {
    const config = loadConfig();
    return {
      maskedAccessKey: maskAccessKey(config.accessKeyId),
      configPath: configPath(),
      error: null
    };
  } catch (error) {
    return {
      maskedAccessKey: null,
      configPath: configPath(),
      error: messageOf(error)
    };
  }
}

function classifyError(error, resource, permissionHint) {
  const code = String(error?.code || "").toLowerCase();
  const message = messageOf(error);
  const hint = code || message;
  if (/(nopermission|forbidden|notauthorized|not authorized|unauthorized)/.test(hint)) {
    return {
      type: "permission",
      message: `当前 AccessKey 无权查询${resource}。请为 RAM 用户授予 ${permissionHint}，或挂载 AliyunBSSReadOnlyAccess 只读策略。`
    };
  }
  if (/(invalidaccesskey|signaturedoesnotmatch|accesskeydisabled|accesskeynotfound)/.test(hint)) {
    return {
      type: "credentials",
      message: "AccessKey 无效、已禁用或 Secret 不匹配。请在「阿里云额度 → 设置」中更新凭据。"
    };
  }
  if (error instanceof AliyunApiError && !error.status) {
    return { type: "network", message };
  }
  if (error instanceof AliyunApiError) {
    return { type: "api", message };
  }
  return { type: "unknown", message };
}

async function readSnapshot(force) {
  const now = Date.now();
  if (!force && cached && now - cachedAt < CACHE_MS) return cached;

  const config = loadConfig();
  const result = await fetchCoupons(config);
  cached = {
    ok: true,
    ...buildSnapshot(result.coupons, {
      truncated: result.truncated,
      fetchedAt: Date.now()
    }),
    account: accountInfo()
  };
  cachedAt = now;
  return cached;
}

async function readUsageSnapshot(params = {}) {
  const range = normalizeRange(params.range);
  const now = Date.now();
  const entry = usageCache.get(range);
  if (!params.force && entry && now - entry.cachedAt < CACHE_MS) {
    return entry.value;
  }

  const config = loadConfig();
  const result = await fetchUsageRecords(config, { range, now });
  const value = {
    ok: true,
    ...buildUsageSnapshot(result, { now, fetchedAt: Date.now() }),
    account: accountInfo()
  };
  usageCache.set(range, { cachedAt: now, value });
  return value;
}

export default () => ({
  async getCoupons(params = {}) {
    try {
      return await readSnapshot(Boolean(params.force));
    } catch (error) {
      if (error instanceof ConfigError) {
        return {
          ok: false,
          error: { type: "config", message: error.message },
          account: accountInfo()
        };
      }
      return {
        ok: false,
        error: classifyError(error, "额度", "bss:DescribeCoupons"),
        account: accountInfo(),
        fetchedAt: Date.now()
      };
    }
  },

  async getUsageRecords(params = {}) {
    try {
      return await readUsageSnapshot({
        range: params.range,
        force: Boolean(params.force)
      });
    } catch (error) {
      if (error instanceof ConfigError) {
        return {
          ok: false,
          error: { type: "config", message: error.message },
          account: accountInfo()
        };
      }
      return {
        ok: false,
        error: classifyError(error, "使用记录", "bssapi:QueryInstanceBill"),
        account: accountInfo(),
        fetchedAt: Date.now()
      };
    }
  },

  async getAccount() {
    return accountInfo();
  },

  async saveCredentials(params = {}) {
    try {
      saveConfig({
        accessKeyId: params.accessKeyId,
        accessKeySecret: params.accessKeySecret
      });
      cached = null;
      cachedAt = 0;
      usageCache.clear();
      return {
        ok: true,
        account: accountInfo()
      };
    } catch (error) {
      return {
        ok: false,
        error: {
          type: error instanceof ConfigError ? "config" : "unknown",
          message: messageOf(error)
        }
      };
    }
  }
});

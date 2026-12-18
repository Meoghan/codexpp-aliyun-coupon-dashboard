import { rpcRequest } from "./aliyun.mjs";

const HOST = "business.aliyuncs.com";
const ACTION = "QueryCashCoupons";
const VERSION = "2017-12-14";

function pick(object, keys) {
  for (const key of keys) {
    if (object[key] !== undefined && object[key] !== null && object[key] !== "") {
      return object[key];
    }
  }
  return undefined;
}

function numberValue(value) {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(parsed) ? parsed : null;
}

function textValue(value) {
  return value === undefined || value === null ? "" : String(value).trim();
}

function arrayText(value) {
  if (Array.isArray(value)) {
    return value.map(textValue).filter(Boolean).join("、");
  }
  return textValue(value);
}

function timestamp(value) {
  const text = textValue(value);
  if (!text) return null;
  const parsed = Date.parse(text);
  return Number.isFinite(parsed) ? parsed : null;
}

function typeLabel(rawType, providedLabel, fallbackLabel = "未提供") {
  const label = textValue(providedLabel);
  if (label) return label;
  const type = textValue(rawType).toUpperCase();
  if (type === "CERTAIN") return "代金券";
  if (type === "DISCOUNT") return "折扣券";
  if (type === "FULL_REDUCTION" || type === "FULLREDUCTION") return "满减券";
  return textValue(rawType) || fallbackLabel;
}

function statusKey(rawStatus, endTimeMs, remainingAmount, now) {
  const status = textValue(rawStatus).toLowerCase();
  if (/(cancel|abandon|void|invalid|disable)/.test(status)) return "invalid";
  if (/(expire|timeout)/.test(status)) return "expired";
  if (/(exhaust|used|empty|finished)/.test(status)) return "exhausted";
  if (endTimeMs !== null && endTimeMs < now) return "expired";
  if (remainingAmount !== null && remainingAmount <= 0) return "exhausted";
  if (/(available|effective|valid|normal|active|unused)/.test(status)) return "available";
  return "unknown";
}

function statusLabel(key, rawStatus) {
  if (key === "available") return "可用";
  if (key === "exhausted") return "已用完";
  if (key === "expired") return "已过期";
  if (key === "invalid") return "已失效";
  return textValue(rawStatus) || "未知";
}

function universalLabel(rawValue) {
  const value = textValue(rawValue).toUpperCase();
  if (!value) return "";
  if (/(ALL|UNIVERSAL)/.test(value)) return "全产品适用";
  if (/(PART|SOME|SPECIFIED)/.test(value)) return "指定产品适用";
  return textValue(rawValue);
}

function couponConditions(row) {
  const conditions = [];
  const moneyLimit = textValue(
    pick(row, ["MoneyLimit", "moneyLimit", "Threshold", "threshold", "MinimumAmount"])
  );
  if (moneyLimit) conditions.push(`使用门槛：${moneyLimit}`);

  const firstBuy = pick(row, ["FirstBuy", "firstBuy", "FirstPurchase"]);
  if (firstBuy === true || textValue(firstBuy).toLowerCase() === "true") {
    conditions.push("仅限首次购买");
  }

  const orderTimeRule = textValue(pick(row, ["OrderTimeRule", "orderTimeRule"]));
  if (orderTimeRule) conditions.push(`订单时间：${orderTimeRule}`);
  return conditions;
}

export function normalizeCoupon(raw, index = 0, now = Date.now()) {
  const id =
    textValue(
      pick(raw, [
        "CashCouponId",
        "cashCouponId",
        "CouponId",
        "couponId",
        "Id",
        "id"
      ])
    ) || `coupon-${index + 1}`;
  const couponNo = textValue(
    pick(raw, [
      "CashCouponNo",
      "cashCouponNo",
      "CouponNo",
      "couponNo",
      "CouponNumber",
      "couponNumber"
    ])
  );
  const amount = numberValue(
    pick(raw, [
      "NominalValue",
      "nominalValue",
      "Amount",
      "amount",
      "FaceValue",
      "faceValue"
    ])
  );
  const remainingAmount = numberValue(
    pick(raw, [
      "Balance",
      "balance",
      "RemainAmount",
      "remainAmount",
      "RemainingAmount"
    ])
  );
  const startTime = textValue(
    pick(raw, ["EffectiveTime", "effectiveTime", "StartTime", "startTime"])
  );
  const endTime = textValue(
    pick(raw, ["ExpiryTime", "expiryTime", "EndTime", "endTime", "ExpireTime"])
  );
  const rawStatus = textValue(
    pick(raw, ["Status", "status", "CouponStatus", "couponStatus"])
  );
  const key = statusKey(rawStatus, timestamp(endTime), remainingAmount, now);
  const itemNames = arrayText(
    pick(raw, [
      "ApplicableProducts",
      "applicableProducts",
      "ItemNames",
      "itemNames"
    ])
  );
  const universal = universalLabel(
    pick(raw, ["UniversalType", "universalType", "SuitItemType", "suitItemType"])
  );

  return {
    id,
    couponNo,
    description: textValue(pick(raw, ["Description", "description"])),
    faceValue: amount,
    remainingValue: remainingAmount,
    currency:
      textValue(pick(raw, ["Currency", "currency", "CurrencyCode", "currencyCode"])) || "CNY",
    type: typeLabel(
      pick(raw, ["CouponType", "couponType", "CashCouponType", "cashCouponType"]),
      pick(raw, [
        "CouponTypeName",
        "couponTypeName",
        "TypeName",
        "typeName",
        "CashCouponTypeName",
        "cashCouponTypeName"
      ]),
      "代金券"
    ),
    statusKey: key,
    statusLabel: statusLabel(key, rawStatus),
    rawStatus,
    grantedTime: textValue(pick(raw, ["GrantedTime", "grantedTime"])),
    startTime,
    endTime,
    applicableText: itemNames || universal || "未提供",
    applicableScenarios: arrayText(
      pick(raw, ["ApplicableScenarios", "applicableScenarios"])
    ),
    conditions: couponConditions(raw)
  };
}

function couponRows(body) {
  if (Array.isArray(body?.Data?.CashCoupon)) return body.Data.CashCoupon;
  if (Array.isArray(body?.Data)) return body.Data;
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.Coupons)) return body.Coupons;
  return [];
}

export async function fetchCoupons(config, options = {}) {
  const request = options.request || rpcRequest;
  const now = options.now ?? Date.now();
  const coupons = [];
  const seen = new Set();

  const body = await request(config, HOST, ACTION, VERSION, {});
  couponRows(body).forEach((row, index) => {
    const coupon = normalizeCoupon(row, index, now);
    const dedupeKey = coupon.couponNo || coupon.id;
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      coupons.push(coupon);
    }
  });

  return { coupons, total: coupons.length, truncated: false };
}

function sumForCurrency(coupons, field) {
  const buckets = new Map();
  for (const coupon of coupons) {
    const currency = coupon.currency || "CNY";
    if (!buckets.has(currency)) buckets.set(currency, []);
    buckets.get(currency).push(coupon[field]);
  }

  return [...buckets.entries()].map(([currency, values]) => {
    const numbers = values.filter((value) => Number.isFinite(value));
    return {
      currency,
      value: numbers.length ? numbers.reduce((sum, value) => sum + value, 0) : null
    };
  });
}

export function buildSnapshot(coupons, options = {}) {
  const statusCounts = {
    available: 0,
    exhausted: 0,
    expired: 0,
    invalid: 0,
    unknown: 0
  };
  for (const coupon of coupons) {
    statusCounts[coupon.statusKey] = (statusCounts[coupon.statusKey] || 0) + 1;
  }
  const available = coupons.filter((coupon) => coupon.statusKey === "available");

  return {
    coupons,
    summary: {
      totalCount: coupons.length,
      availableCount: available.length,
      statusCounts,
      availableFaceValues: sumForCurrency(available, "faceValue"),
      availableRemainingValues: sumForCurrency(available, "remainingValue")
    },
    truncated: Boolean(options.truncated),
    fetchedAt: options.fetchedAt || Date.now()
  };
}

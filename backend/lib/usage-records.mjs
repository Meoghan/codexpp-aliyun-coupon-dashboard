import { rpcRequest } from "./aliyun.mjs";

const HOST = "business.aliyuncs.com";
const ACTION = "QueryInstanceBill";
const VERSION = "2017-12-14";
const PAGE_SIZE = 300;
const MAX_PAGES_PER_DAY = 3;
const DAY_MS = 24 * 60 * 60 * 1000;
const CHINA_OFFSET_MS = 8 * 60 * 60 * 1000;

function pick(object, keys) {
  for (const key of keys) {
    if (object[key] !== undefined && object[key] !== null && object[key] !== "") {
      return object[key];
    }
  }
  return undefined;
}

function textValue(value) {
  return value === undefined || value === null ? "" : String(value).trim();
}

function numberValue(value) {
  if (value === undefined || value === null || value === "") return 0;
  const parsed = Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

function roundAmount(value) {
  return Number(value.toFixed(10));
}

export function normalizeRange(value) {
  const range = textValue(value).toLowerCase();
  if (range === "30d" || range === "month") return range;
  return "7d";
}

export function datesForRange(range, now = Date.now()) {
  const normalized = normalizeRange(range);
  const shifted = new Date(now + CHINA_OFFSET_MS);
  const today = Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate()
  );

  let start = today - 6 * DAY_MS;
  if (normalized === "30d") start = today - 29 * DAY_MS;
  if (normalized === "month") {
    start = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), 1);
  }

  const dates = [];
  for (let stamp = start; stamp <= today; stamp += DAY_MS) {
    dates.push(new Date(stamp).toISOString().slice(0, 10));
  }
  return dates;
}

function extractRows(body) {
  const data = body?.Data;
  const items = data?.Items;
  if (Array.isArray(items?.Item)) return items.Item;
  if (Array.isArray(items?.Items)) return items.Items;
  if (Array.isArray(items)) return items;
  return [];
}

export function normalizeUsageRow(raw, date) {
  const couponDiscount = numberValue(
    pick(raw, ["DeductedByCoupons", "deductedByCoupons"])
  );
  const cashCouponDeduction = numberValue(
    pick(raw, ["DeductedByCashCoupons", "deductedByCashCoupons"])
  );
  const voucherDeduction = numberValue(
    pick(raw, ["DeductedByVouchers", "deductedByVouchers"])
  );
  const deduction = roundAmount(
    couponDiscount + cashCouponDeduction + voucherDeduction
  );
  const productName = textValue(
    pick(raw, ["ProductName", "productName", "CommodityName"])
  );
  const productDetail = textValue(
    pick(raw, ["ProductDetail", "productDetail"])
  );
  const billingItem = textValue(pick(raw, ["BillingItem", "billingItem"]));
  const subscriptionType = textValue(
    pick(raw, ["SubscriptionType", "subscriptionType"])
  );
  const currency =
    textValue(pick(raw, ["Currency", "currency", "CurrencyCode"])) || "CNY";
  const usage = numberValue(pick(raw, ["Usage", "usage"]));
  const usageUnit = textValue(pick(raw, ["UsageUnit", "usageUnit"]));
  const servicePeriod = numberValue(
    pick(raw, ["ServicePeriod", "servicePeriod"])
  );
  const servicePeriodUnit = textValue(
    pick(raw, ["ServicePeriodUnit", "servicePeriodUnit"])
  );

  return {
    date,
    productCode: textValue(pick(raw, ["ProductCode", "productCode"])),
    productName: productName || "阿里云产品",
    productDetail,
    billingItem,
    subscriptionType,
    region: textValue(pick(raw, ["Region", "region"])),
    currency,
    grossAmount: numberValue(
      pick(raw, ["PretaxGrossAmount", "pretaxGrossAmount", "ListPrice"])
    ),
    payableAmount: numberValue(
      pick(raw, ["PretaxAmount", "pretaxAmount", "PaymentAmount"])
    ),
    invoiceDiscount: numberValue(
      pick(raw, ["InvoiceDiscount", "invoiceDiscount"])
    ),
    couponDiscount,
    cashCouponDeduction,
    voucherDeduction,
    deduction,
    usage,
    usageUnit,
    servicePeriod,
    servicePeriodUnit
  };
}

export function aggregateUsageRows(dayResults) {
  const grouped = new Map();
  let rawRowCount = 0;

  for (const day of dayResults) {
    for (const raw of day.rows || []) {
      const row = normalizeUsageRow(raw, day.date);
      if (row.deduction <= 0) continue;
      rawRowCount += 1;

      const key = [
        row.date,
        row.productCode || row.productName,
        row.productDetail,
        row.billingItem,
        row.subscriptionType,
        row.currency
      ].join("|");
      let record = grouped.get(key);
      if (!record) {
        record = {
          id: key,
          date: row.date,
          productCode: row.productCode,
          productName: row.productName,
          productDetail: row.productDetail,
          billingItem: row.billingItem,
          subscriptionType: row.subscriptionType,
          region: row.region,
          currency: row.currency,
          grossAmount: 0,
          payableAmount: 0,
          invoiceDiscount: 0,
          couponDiscount: 0,
          cashCouponDeduction: 0,
          voucherDeduction: 0,
          deduction: 0,
          usage: 0,
          usageUnit: row.usageUnit,
          servicePeriod: 0,
          servicePeriodUnit: row.servicePeriodUnit,
          rawRowCount: 0
        };
        grouped.set(key, record);
      }

      record.grossAmount += row.grossAmount;
      record.payableAmount += row.payableAmount;
      record.invoiceDiscount += row.invoiceDiscount;
      record.couponDiscount += row.couponDiscount;
      record.cashCouponDeduction += row.cashCouponDeduction;
      record.voucherDeduction += row.voucherDeduction;
      record.deduction += row.deduction;
      record.usage += row.usage;
      record.servicePeriod += row.servicePeriod;
      record.rawRowCount += 1;
      if (!record.region && row.region) record.region = row.region;
      if (!record.productDetail && row.productDetail) {
        record.productDetail = row.productDetail;
      }
    }
  }

  return [...grouped.values()]
    .map((record) => ({
      ...record,
      grossAmount: roundAmount(record.grossAmount),
      payableAmount: roundAmount(record.payableAmount),
      invoiceDiscount: roundAmount(record.invoiceDiscount),
      couponDiscount: roundAmount(record.couponDiscount),
      cashCouponDeduction: roundAmount(record.cashCouponDeduction),
      voucherDeduction: roundAmount(record.voucherDeduction),
      deduction: roundAmount(record.deduction),
      usage: roundAmount(record.usage),
      servicePeriod: roundAmount(record.servicePeriod)
    }))
    .sort((left, right) => {
      if (left.date !== right.date) return right.date.localeCompare(left.date);
      return right.deduction - left.deduction;
    });
}

export async function fetchUsageRecords(config, options = {}) {
  const range = normalizeRange(options.range);
  const dates = datesForRange(range, options.now);
  const request = options.request || rpcRequest;
  const truncatedDates = [];
  const dayResults = [];

  for (const date of dates) {
    const billingCycle = date.slice(0, 7);
    const rows = [];
    let page = 1;
    let truncated = false;

    while (page <= MAX_PAGES_PER_DAY) {
      const body = await request(config, HOST, ACTION, VERSION, {
        BillingCycle: billingCycle,
        Granularity: "DAILY",
        BillingDate: date,
        IsHideZeroCharge: false,
        PageSize: PAGE_SIZE,
        PageNum: page
      });
      const pageRows = extractRows(body);
      rows.push(...pageRows);

      const totalCount = numberValue(body?.Data?.TotalCount);
      const hasMore =
        pageRows.length === PAGE_SIZE &&
        (totalCount <= 0 || rows.length < totalCount);
      if (!hasMore) break;
      if (page === MAX_PAGES_PER_DAY) {
        truncated = true;
        break;
      }
      page += 1;
    }

    if (truncated) truncatedDates.push(date);
    dayResults.push({ date, rows });
  }

  const records = aggregateUsageRows(dayResults);
  const rawRowCount = records.reduce(
    (sum, record) => sum + numberValue(record.rawRowCount),
    0
  );

  return {
    range,
    records,
    rawRowCount,
    truncated: truncatedDates.length > 0,
    truncatedDates
  };
}

function sumForCurrency(records, field) {
  const totals = new Map();
  for (const record of records) {
    const currency = record.currency || "CNY";
    const value = numberValue(record[field]);
    totals.set(currency, (totals.get(currency) || 0) + value);
  }
  return [...totals.entries()].map(([currency, value]) => ({
    currency,
    value: roundAmount(value)
  }));
}

export function buildUsageSnapshot(result, options = {}) {
  const records = Array.isArray(result?.records) ? result.records : [];
  const dates = datesForRange(result?.range || "7d", options.now);
  const activeDays = new Set(records.map((record) => record.date));

  return {
    range: normalizeRange(result?.range),
    records,
    summary: {
      recordCount: records.length,
      activeDayCount: activeDays.size,
      rawRowCount: numberValue(result?.rawRowCount),
      totalDeductions: sumForCurrency(records, "deduction"),
      fromDate: dates[0] || "",
      toDate: dates[dates.length - 1] || ""
    },
    truncated: Boolean(result?.truncated),
    truncatedDates: result?.truncatedDates || [],
    fetchedAt: options.fetchedAt || Date.now()
  };
}

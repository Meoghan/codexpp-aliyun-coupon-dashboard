import test from "node:test";
import assert from "node:assert/strict";
import {
  aggregateUsageRows,
  buildUsageSnapshot,
  datesForRange,
  fetchUsageRecords,
  normalizeRange,
  normalizeUsageRow
} from "../backend/lib/usage-records.mjs";

test("datesForRange builds inclusive China-time ranges", () => {
  const now = Date.parse("2026-12-18T12:00:00Z");
  assert.deepEqual(datesForRange("7d", now), [
    "2026-12-12",
    "2026-12-13",
    "2026-12-14",
    "2026-12-15",
    "2026-12-16",
    "2026-12-17",
    "2026-12-18"
  ]);
  assert.equal(datesForRange("month", now).length, 18);
  assert.equal(datesForRange("month", now)[0], "2026-12-01");
  assert.equal(normalizeRange("unknown"), "7d");
});

test("normalizeUsageRow combines coupon and voucher deductions", () => {
  const row = normalizeUsageRow(
    {
      ProductName: "大模型服务平台百炼",
      ProductCode: "sfm",
      ProductDetail: "百炼大模型推理",
      SubscriptionType: "PayAsYouGo",
      PretaxGrossAmount: 0.4535649,
      PretaxAmount: 0,
      DeductedByCoupons: 0.4485756861,
      DeductedByCashCoupons: 0.01,
      DeductedByVouchers: 0.02,
      Currency: "CNY",
      Region: "华北2（北京）",
      ServicePeriod: 173040,
      ServicePeriodUnit: "秒"
    },
    "2026-12-18"
  );

  assert.equal(row.date, "2026-12-18");
  assert.equal(row.productName, "大模型服务平台百炼");
  assert.equal(row.grossAmount, 0.4535649);
  assert.equal(row.couponDiscount, 0.4485756861);
  assert.equal(row.cashCouponDeduction, 0.01);
  assert.equal(row.voucherDeduction, 0.02);
  assert.equal(row.deduction, 0.4785756861);
  assert.equal(row.servicePeriod, 173040);
});

test("aggregateUsageRows merges same-day product rows and ignores zero deduction", () => {
  const records = aggregateUsageRows([
    {
      date: "2026-12-18",
      rows: [
        {
          ProductName: "大模型服务平台百炼",
          ProductCode: "sfm",
          ProductDetail: "百炼大模型推理",
          SubscriptionType: "PayAsYouGo",
          Currency: "CNY",
          PretaxGrossAmount: 0.5,
          DeductedByCoupons: 0.4,
          ServicePeriod: 100
        },
        {
          ProductName: "大模型服务平台百炼",
          ProductCode: "sfm",
          ProductDetail: "百炼大模型推理",
          SubscriptionType: "PayAsYouGo",
          Currency: "CNY",
          PretaxGrossAmount: 0.2,
          DeductedByCoupons: 0.1,
          ServicePeriod: 50
        },
        {
          ProductName: "大模型服务平台百炼",
          ProductCode: "sfm",
          ProductDetail: "百炼大模型推理",
          SubscriptionType: "PayAsYouGo",
          Currency: "CNY",
          PretaxGrossAmount: 1,
          DeductedByCoupons: 0
        }
      ]
    }
  ]);

  assert.equal(records.length, 1);
  assert.equal(records[0].grossAmount, 0.7);
  assert.equal(records[0].deduction, 0.5);
  assert.equal(records[0].servicePeriod, 150);
  assert.equal(records[0].rawRowCount, 2);
});

test("fetchUsageRecords requests each day with daily granularity", async () => {
  const calls = [];
  const request = async (_config, host, action, version, params) => {
    calls.push({ host, action, version, params });
    return {
      Success: true,
      Data: {
        TotalCount: 1,
        Items: {
          Item: [
            {
              ProductName: "大模型服务平台百炼",
              ProductCode: "sfm",
              ProductDetail: "百炼大模型推理",
              SubscriptionType: "PayAsYouGo",
              Currency: "CNY",
              PretaxGrossAmount: 0.2,
              DeductedByCoupons: params.BillingDate === "2026-12-18" ? 0.15 : 0.05
            }
          ]
        }
      }
    };
  };

  const result = await fetchUsageRecords(
    {},
    {
      range: "7d",
      now: Date.parse("2026-12-18T12:00:00Z"),
      request
    }
  );

  assert.equal(calls.length, 7);
  assert.equal(calls[0].host, "business.aliyuncs.com");
  assert.equal(calls[0].action, "QueryInstanceBill");
  assert.equal(calls[0].version, "2017-12-14");
  assert.equal(calls[0].params.Granularity, "DAILY");
  assert.equal(calls[0].params.BillingDate, "2026-12-12");
  assert.equal(calls[0].params.BillingCycle, "2026-12");
  assert.equal(calls[0].params.PageSize, 300);
  assert.equal(calls[6].params.BillingDate, "2026-12-18");
  assert.equal(result.range, "7d");
  assert.equal(result.records.length, 7);
  assert.equal(result.rawRowCount, 7);
  assert.equal(result.truncated, false);
});

test("buildUsageSnapshot summarizes deductions by currency and active days", () => {
  const snapshot = buildUsageSnapshot(
    {
      range: "7d",
      rawRowCount: 4,
      records: [
        { date: "2026-12-18", currency: "CNY", deduction: 0.5 },
        { date: "2026-12-18", currency: "CNY", deduction: 0.25 },
        { date: "2026-12-17", currency: "USD", deduction: 1.2 }
      ]
    },
    {
      now: Date.parse("2026-12-18T12:00:00Z"),
      fetchedAt: 123
    }
  );

  assert.equal(snapshot.range, "7d");
  assert.equal(snapshot.summary.recordCount, 3);
  assert.equal(snapshot.summary.activeDayCount, 2);
  assert.equal(snapshot.summary.rawRowCount, 4);
  assert.deepEqual(snapshot.summary.totalDeductions, [
    { currency: "CNY", value: 0.75 },
    { currency: "USD", value: 1.2 }
  ]);
  assert.equal(snapshot.summary.fromDate, "2026-12-12");
  assert.equal(snapshot.summary.toDate, "2026-12-18");
  assert.equal(snapshot.fetchedAt, 123);
});

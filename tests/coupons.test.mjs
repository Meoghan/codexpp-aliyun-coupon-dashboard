import test from "node:test";
import assert from "node:assert/strict";
import {
  buildSnapshot,
  fetchCoupons,
  normalizeCoupon
} from "../backend/lib/coupons.mjs";

test("normalizeCoupon maps the QueryCashCoupons response shape", () => {
  const now = Date.parse("2026-12-18T12:00:00Z");
  const coupon = normalizeCoupon(
    {
      ApplicableProducts: "通用",
      ApplicableScenarios: "阿里云按量付费账单,阿里云新购",
      Balance: "296.8699220593",
      CashCouponId: 34534253254325,
      CashCouponNo: "Q-b1485def8f04a",
      Description: "新用户代金券",
      EffectiveTime: "2026-12-01T00:00:00Z",
      ExpiryTime: "2027-01-01T00:00:00Z",
      GrantedTime: "2026-11-30T00:00:00Z",
      NominalValue: "300",
      Status: "Available",
      MoneyLimit: "0",
      FirstBuy: true
    },
    0,
    now
  );

  assert.equal(coupon.id, "34534253254325");
  assert.equal(coupon.couponNo, "Q-b1485def8f04a");
  assert.equal(coupon.description, "新用户代金券");
  assert.equal(coupon.faceValue, 300);
  assert.equal(coupon.remainingValue, 296.8699220593);
  assert.equal(coupon.statusKey, "available");
  assert.equal(coupon.grantedTime, "2026-11-30T00:00:00Z");
  assert.equal(coupon.startTime, "2026-12-01T00:00:00Z");
  assert.equal(coupon.endTime, "2027-01-01T00:00:00Z");
  assert.equal(coupon.applicableText, "通用");
  assert.equal(coupon.applicableScenarios, "阿里云按量付费账单,阿里云新购");
  assert.deepEqual(coupon.conditions, ["使用门槛：0", "仅限首次购买"]);
});

test("normalizeCoupon treats expired and depleted coupons correctly", () => {
  const now = Date.parse("2026-12-18T12:00:00Z");
  const expired = normalizeCoupon(
    {
      Id: "expired",
      Amount: 50,
      RemainAmount: 10,
      Status: "Available",
      EndTime: "2026-12-01T00:00:00Z"
    },
    0,
    now
  );
  const depleted = normalizeCoupon(
    {
      Id: "depleted",
      Amount: 50,
      RemainAmount: 0,
      Status: "Available",
      EndTime: "2027-01-01T00:00:00Z"
    },
    1,
    now
  );

  assert.equal(expired.statusKey, "expired");
  assert.equal(depleted.statusKey, "exhausted");
});

test("fetchCoupons calls QueryCashCoupons once and deduplicates coupon numbers", async () => {
  const calls = [];
  const request = async (_config, host, action, version, params) => {
    calls.push({ host, action, version, params });
    return {
      Success: true,
      Data: {
        CashCoupon: [
          {
            CashCouponId: 1,
            CashCouponNo: "A",
            NominalValue: 10,
            Balance: 8,
            Status: "Available"
          },
          {
            CashCouponId: 2,
            CashCouponNo: "B",
            NominalValue: 20,
            Balance: 20,
            Status: "Available"
          },
          {
            CashCouponId: 2,
            CashCouponNo: "B",
            NominalValue: 20,
            Balance: 20,
            Status: "Available"
          }
        ]
      }
    };
  };

  const result = await fetchCoupons({}, { request });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].host, "business.aliyuncs.com");
  assert.equal(calls[0].action, "QueryCashCoupons");
  assert.equal(calls[0].version, "2017-12-14");
  assert.deepEqual(calls[0].params, {});
  assert.equal(result.coupons.length, 2);
  assert.equal(result.total, 2);
  assert.equal(result.truncated, false);
});

test("buildSnapshot counts only available coupons in monetary totals", () => {
  const coupons = [
    {
      statusKey: "available",
      currency: "CNY",
      faceValue: 300,
      remainingValue: 296.5
    },
    {
      statusKey: "available",
      currency: "CNY",
      faceValue: 20,
      remainingValue: 20
    },
    {
      statusKey: "exhausted",
      currency: "CNY",
      faceValue: 50,
      remainingValue: 0
    },
    {
      statusKey: "expired",
      currency: "USD",
      faceValue: 10,
      remainingValue: 10
    }
  ];

  const snapshot = buildSnapshot(coupons, { fetchedAt: 123 });
  assert.equal(snapshot.summary.totalCount, 4);
  assert.equal(snapshot.summary.availableCount, 2);
  assert.deepEqual(snapshot.summary.statusCounts, {
    available: 2,
    exhausted: 1,
    expired: 1,
    invalid: 0,
    unknown: 0
  });
  assert.deepEqual(snapshot.summary.availableFaceValues, [
    { currency: "CNY", value: 320 }
  ]);
  assert.deepEqual(snapshot.summary.availableRemainingValues, [
    { currency: "CNY", value: 316.5 }
  ]);
  assert.equal(snapshot.fetchedAt, 123);
});

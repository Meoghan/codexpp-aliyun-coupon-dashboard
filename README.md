# 阿里云额度

在 Codex++ 中只读查看当前阿里云账户的额度剩余、总额度，以及每日额度抵扣记录。

## 使用

1. 打开 Codex++ 管理器，热重载用户拓展。
2. 点击 Codex 左侧图标栏的「阿里云额度」。
3. 顶部显示额度剩余与额度总量，下方直接展示使用记录。
4. 使用记录支持最近 7 天、最近 30 天和本月，按日期与产品合并账单，并显示抵扣金额、原价、应付金额和计费时长。

在 Codex++ 管理器的「阿里云额度 → 设置」中填写 AccessKey。凭据保存在：

```text
%USERPROFILE%\.codex\aliyun-quota\config.json
```

为兼容旧配置，新凭据文件不存在时会读取 `%USERPROFILE%\.codex\qwen-token-reader\config.json`。

## 权限

当前 AccessKey 所属的 RAM 用户需要允许只读查询优惠券与账单：

- `bss:DescribeCoupons`
- `bssapi:QueryInstanceBill`

也可以挂载阿里云系统策略 `AliyunBSSReadOnlyAccess`。缺少权限时，页面会显示明确的授权提示。

## 安全

- 只调用费用中心 `QueryCashCoupons` 和 `QueryInstanceBill` 进行只读查询，不会领取、兑换、支付或修改任何资源。
- 页面和日志不会输出 AccessKey Secret 或签名 URL。
- 查询结果在本机后台缓存 15 秒，页面默认每 60 秒自动刷新。

## 测试

```powershell
node --test tests/coupons.test.mjs tests/usage-records.test.mjs tests/config.test.mjs
```

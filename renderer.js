codexPlus.extension((ctx) => {
  const EXT_ID = "aliyun-coupon-dashboard";
  const STYLE_ID = `codex-plus-ext-${EXT_ID}-style`;
  const NAV_ICON =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M10.1 4.5H4.7c-.7 0-1.3.3-1.8.8L1.6 6.6c-.4.4-.6.9-.6 1.5v7.8c0 .6.2 1.1.6 1.5l1.3 1.3c.5.5 1.1.8 1.8.8h5.4l-1.8-3H6.4c-.5 0-.9-.2-1.2-.5V8.9c.3-.3.7-.5 1.2-.5h1.9l1.8-3.9Z"/><path d="M13.9 4.5h5.4c.7 0 1.3.3 1.8.8l1.3 1.3c.4.4.6.9.6 1.5v7.8c0 .6-.2 1.1-.6 1.5l-1.3 1.3c-.5.5-1.1.8-1.8.8h-5.4l1.8-3h1.9c.5 0 .9-.2 1.2-.5V8.9c-.3-.3-.7-.5-1.2-.5h-1.9l-1.8-3.9Z"/><rect x="7.2" y="10.1" width="9.6" height="3.8" rx=".8"/></svg>';
  let runtimeConfig = ctx.config || {};
  const pages = new Set();

  function ensureStyle() {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      style.setAttribute("data-codex-plus-ext", EXT_ID);
      document.head?.append(style);
    }
    style.textContent = `
      .cp-root {
        --cp-accent: #0f766e;
        --cp-accent-soft: #e6f4f2;
        --cp-good: var(--codex-plus-success, #12805c);
        --cp-warn: var(--codex-plus-warn, #a45c00);
        --cp-danger: var(--codex-plus-danger, #bf3535);
        --cp-line: var(--codex-plus-border, #dfe4e8);
        --cp-line-soft: var(--codex-plus-border-subtle, #edf0f2);
        --cp-text: var(--codex-plus-text, #172023);
        --cp-muted: var(--codex-plus-text-secondary, #657177);
        --cp-faint: var(--codex-plus-text-tertiary, #919ca1);
        --cp-surface: var(--codex-plus-bg-elevated, #ffffff);
        --cp-surface-2: var(--codex-plus-bg-secondary, #f4f6f7);
        color: var(--cp-text);
        font: 14px/1.5 ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif;
        min-height: 100%;
        padding: 28px 32px 42px;
        box-sizing: border-box;
        overflow-wrap: anywhere;
      }
      .cp-root * { box-sizing: border-box; }
      .cp-root [hidden] { display: none !important; }
      .cp-shell { max-width: 1040px; margin: 0 auto; }
      .cp-top { display: flex; align-items: center; gap: 12px; margin-bottom: 22px; }
      .cp-logo {
        width: 40px; height: 40px; flex: 0 0 auto; border: 1px solid #ffdfc7; border-radius: 11px;
        display: grid; place-items: center; color: #ff6a00; background: #fff8f2;
      }
      .cp-head { min-width: 0; }
      .cp-head h1 { margin: 0; font-size: 19px; line-height: 1.25; letter-spacing: 0; }
      .cp-sub { margin-top: 3px; color: var(--cp-muted); font-size: 12px; }
      .cp-tools { margin-left: auto; display: flex; align-items: center; gap: 12px; }
      .cp-status { display: inline-flex; align-items: center; gap: 6px; color: var(--cp-muted); font-size: 12px; white-space: nowrap; }
      .cp-status i { width: 7px; height: 7px; border-radius: 99px; background: var(--cp-good); }
      .cp-status.busy i { background: var(--cp-warn); animation: cp-pulse 1s ease-in-out infinite; }
      .cp-status.error i { background: var(--cp-danger); }
      @keyframes cp-pulse { 50% { opacity: .35; } }
      .cp-btn {
        min-height: 34px; border: 1px solid var(--cp-line); border-radius: 8px;
        background: var(--cp-surface); color: var(--cp-text); padding: 6px 11px;
        font: inherit; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      }
      .cp-btn:hover:not(:disabled) { border-color: var(--cp-accent); color: var(--cp-accent); }
      .cp-btn:disabled { opacity: .55; cursor: default; }
      .cp-btn svg { width: 15px; height: 15px; }
      .cp-btn.primary { color: #fff; background: var(--cp-accent); border-color: var(--cp-accent); }
      .cp-btn.primary:hover:not(:disabled) { color: #fff; filter: brightness(.94); }
      .cp-summary {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
        border-top: 1px solid var(--cp-line); border-bottom: 1px solid var(--cp-line);
        margin-bottom: 22px;
      }
      .cp-stat { padding: 15px 16px; min-width: 0; }
      .cp-stat + .cp-stat { border-left: 1px solid var(--cp-line); }
      .cp-stat span { display: block; color: var(--cp-muted); font-size: 11px; margin-bottom: 4px; }
      .cp-stat strong { display: block; font-size: 24px; line-height: 1.2; letter-spacing: 0; font-variant-numeric: tabular-nums; }
      .cp-stat small { display: block; color: var(--cp-faint); font-size: 11px; margin-top: 4px; }
      .cp-banner { border: 1px solid color-mix(in srgb, var(--cp-danger) 34%, var(--cp-line)); background: color-mix(in srgb, var(--cp-danger) 7%, transparent); color: var(--cp-danger); border-radius: 8px; padding: 10px 12px; margin-bottom: 14px; font-size: 12.5px; }
      .cp-banner.warn { border-color: color-mix(in srgb, var(--cp-warn) 32%, var(--cp-line)); background: color-mix(in srgb, var(--cp-warn) 7%, transparent); color: var(--cp-warn); }
      .cp-banner.ok { border-color: color-mix(in srgb, var(--cp-good) 32%, var(--cp-line)); background: color-mix(in srgb, var(--cp-good) 7%, transparent); color: var(--cp-good); }
      .cp-section-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 12px; }
      .cp-section-title { font-weight: 650; font-size: 14px; }
      .cp-section-meta { margin-left: auto; color: var(--cp-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
      .cp-filters { display: inline-flex; border: 1px solid var(--cp-line); border-radius: 8px; overflow: hidden; background: var(--cp-surface); }
      .cp-filter {
        border: 0; border-right: 1px solid var(--cp-line); background: transparent; color: var(--cp-muted);
        min-height: 32px; padding: 5px 11px; font: inherit; font-size: 12px; cursor: pointer; white-space: nowrap;
      }
      .cp-filter:last-child { border-right: 0; }
      .cp-filter:hover { color: var(--cp-text); }
      .cp-filter.active { color: #fff; background: var(--cp-accent); }
      .cp-list { border: 1px solid var(--cp-line); border-radius: 10px; background: var(--cp-surface); overflow: hidden; }
      .cp-usage { display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 18px; padding: 17px 18px; }
      .cp-usage + .cp-usage { border-top: 1px solid var(--cp-line-soft); }
      .cp-value { padding-right: 18px; border-right: 1px solid var(--cp-line-soft); }
      .cp-value-label { color: var(--cp-muted); font-size: 11px; }
      .cp-value strong { display: block; margin-top: 2px; font-size: 26px; line-height: 1.2; font-variant-numeric: tabular-nums; }
      .cp-value em { display: block; margin-top: 7px; color: var(--cp-good); font-size: 12px; font-style: normal; font-variant-numeric: tabular-nums; }
      .cp-main { min-width: 0; }
      .cp-line { display: flex; align-items: flex-start; gap: 10px; }
      .cp-title { font-weight: 650; font-size: 14px; }
      .cp-badge { margin-left: auto; flex: 0 0 auto; border-radius: 99px; padding: 2px 8px; font-size: 11px; font-weight: 650; }
      .cp-badge.usage { color: var(--cp-accent); background: var(--cp-accent-soft); font-variant-numeric: tabular-nums; }
      .cp-meta { margin-top: 5px; color: var(--cp-muted); font-size: 12px; }
      .cp-detail { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 10px; margin-top: 10px; font-size: 12px; }
      .cp-detail dt { color: var(--cp-faint); }
      .cp-detail dd { margin: 0; color: var(--cp-text); min-width: 0; }
      .cp-empty { padding: 42px 20px; text-align: center; color: var(--cp-muted); }
      .cp-empty strong { display: block; color: var(--cp-text); font-size: 14px; margin-bottom: 4px; }
      .cp-footer { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; color: var(--cp-faint); font-size: 11px; padding: 0 2px; margin-top: 12px; }
      .cp-root.cp-compact { padding: 14px 0 8px; }
      .cp-compact .cp-shell { max-width: none; }
      .cp-compact .cp-top { margin-bottom: 15px; }
      .cp-settings .cp-shell { max-width: 720px; }
      .cp-settings-state { color: var(--cp-muted); font-size: 12px; padding: 11px 0; border-top: 1px solid var(--cp-line); border-bottom: 1px solid var(--cp-line); margin-bottom: 16px; }
      .cp-form { display: grid; gap: 14px; }
      .cp-field { display: grid; gap: 5px; }
      .cp-field span { color: var(--cp-muted); font-size: 12px; }
      .cp-field input {
        width: 100%; min-height: 38px; border: 1px solid var(--cp-line); border-radius: 8px;
        background: var(--cp-surface); color: var(--cp-text); padding: 8px 10px; font: 13px/1.4 ui-monospace, SFMono-Regular, Consolas, monospace;
      }
      .cp-field input:focus { outline: 2px solid color-mix(in srgb, var(--cp-accent) 28%, transparent); outline-offset: 1px; border-color: var(--cp-accent); }
      .cp-settings-note { color: var(--cp-muted); font-size: 12px; }
      .cp-form-actions { display: flex; align-items: center; gap: 10px; }
      @media (max-width: 720px) {
        .cp-root { padding: 18px 16px 30px; }
        .cp-top { align-items: flex-start; flex-wrap: wrap; }
        .cp-tools { width: 100%; margin-left: 0; justify-content: space-between; }
        .cp-summary { grid-template-columns: 1fr; }
        .cp-stat + .cp-stat { border-left: 0; border-top: 1px solid var(--cp-line); }
        .cp-section-head { align-items: flex-start; flex-direction: column; gap: 8px; }
        .cp-section-meta { margin-left: 0; }
        .cp-filters { max-width: 100%; overflow-x: auto; }
        .cp-usage { grid-template-columns: 1fr; gap: 12px; }
        .cp-value { padding: 0 0 12px; border-right: 0; border-bottom: 1px solid var(--cp-line-soft); }
        .cp-detail { grid-template-columns: 1fr; gap: 2px; }
        .cp-detail dd + dt { margin-top: 5px; }
      }
    `;
  }

  const number = (value, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const refreshSeconds = () =>
    Math.min(600, Math.max(15, number(runtimeConfig.refreshSeconds, 60)));

  function formatMoney(value, currency = "CNY") {
    if (!Number.isFinite(Number(value))) return "—";
    const amount = Number(value).toLocaleString("zh-CN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 6
    });
    return `${currency === "CNY" ? "¥" : `${currency} `}${amount}`;
  }

  function formatGroups(groups) {
    if (!Array.isArray(groups) || groups.length === 0) return "—";
    const values = groups
      .filter((group) => Number.isFinite(group.value))
      .map((group) => formatMoney(group.value, group.currency));
    return values.length ? values.join(" · ") : "—";
  }

  function subscriptionLabel(value) {
    const key = String(value || "").trim();
    if (key === "PayAsYouGo") return "按量付费";
    if (key === "Subscription") return "包年包月";
    return key || "计费方式未提供";
  }

  function billingItemLabel(value) {
    const key = String(value || "").trim();
    if (key === "PayAsYouGoBill") return "按量付费账单";
    return key;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function iconMarkup() {
    return NAV_ICON.replace('width="20" height="20"', 'width="18" height="18"');
  }

  function createDashboard({ compact = false } = {}) {
    let couponState = null;
    let usageState = null;
    let loadedUsageRange = null;
    let usageRange = "7d";
    let busy = false;
    let disposed = false;
    let timer = null;

    const root = element("div", `cp-root${compact ? " cp-compact" : ""}`);
    const shell = element("div", "cp-shell");
    const top = element("header", "cp-top");
    const logo = element("div", "cp-logo");
    logo.innerHTML = iconMarkup();
    const head = element("div", "cp-head");
    const title = element("h1", "", "阿里云额度");
    const subtitle = element("div", "cp-sub", "正在读取账户…");
    head.append(title, subtitle);
    const tools = element("div", "cp-tools");
    const status = element("span", "cp-status");
    status.append(element("i"), document.createTextNode("加载中…"));
    const refresh = element("button", "cp-btn");
    refresh.type = "button";
    refresh.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6v5h-5"/><path d="M4 18v-5h5"/><path d="M18.2 9A7 7 0 0 0 6.4 6.4L4 11m16 2-2.4 4.6A7 7 0 0 1 5.8 15"/></svg>';
    refresh.append(document.createTextNode("刷新"));
    tools.append(status, refresh);
    top.append(logo, head, tools);

    const errorBanner = element("div", "cp-banner");
    errorBanner.hidden = true;
    const warningBanner = element("div", "cp-banner warn");
    warningBanner.hidden = true;

    const summary = element("section", "cp-summary");
    const statRemaining = createStat("剩余额度", "—", "当前可用额度余额");
    const statTotal = createStat("额度总量", "—", "当前可用额度面值合计");
    summary.append(statRemaining.root, statTotal.root);

    const usageHead = element("div", "cp-section-head");
    usageHead.append(element("span", "cp-section-title", "使用记录"));
    const rangeFilters = element("div", "cp-filters");
    const rangeButtons = new Map();
    for (const [key, label] of [
      ["7d", "最近 7 天"],
      ["30d", "最近 30 天"],
      ["month", "本月"]
    ]) {
      const button = element("button", "cp-filter", label);
      button.type = "button";
      button.addEventListener("click", () => {
        if (usageRange === key) return;
        usageRange = key;
        usageState = null;
        loadedUsageRange = null;
        render();
        if (busy) {
          setStatus("加载中…", "busy");
        } else {
          void load(false);
        }
      });
      rangeButtons.set(key, button);
      rangeFilters.append(button);
    }
    const usageMeta = element("span", "cp-section-meta", "等待读取");
    usageHead.append(rangeFilters, usageMeta);

    const list = element("section", "cp-list");
    const footer = element("div", "cp-footer");
    const refreshed = element("span", "最后刷新 —");
    const credential = element("span", "凭据保存在「阿里云额度 → 设置」");
    footer.append(refreshed, credential);
    shell.append(
      top,
      errorBanner,
      warningBanner,
      summary,
      usageHead,
      list,
      footer
    );
    root.append(shell);

    function createStat(label, value, hint) {
      const node = element("div", "cp-stat");
      const labelNode = element("span", "", label);
      const valueNode = element("strong", "", value);
      const hintNode = element("small", "", hint);
      node.append(labelNode, valueNode, hintNode);
      return {
        root: node,
        set(valueText, hintText) {
          valueNode.textContent = valueText;
          if (hintText !== undefined) hintNode.textContent = hintText;
        }
      };
    }

    function setStatus(text, kind = "") {
      status.className = `cp-status ${kind}`.trim();
      status.replaceChildren(document.createElement("i"), document.createTextNode(text));
    }

    function usageRow(record) {
      const row = element("article", "cp-usage");
      const value = element("div", "cp-value");
      value.append(element("div", "cp-value-label", "额度抵扣"));
      value.append(
        element("strong", "", formatMoney(record.deduction, record.currency))
      );
      value.append(
        element(
          "em",
          "",
          `原价 ${formatMoney(record.grossAmount, record.currency)}`
        )
      );

      const main = element("div", "cp-main");
      const line = element("div", "cp-line");
      line.append(
        element("span", "cp-title", record.productName || "阿里云产品"),
        element("span", "cp-badge usage", record.date || "日期未知")
      );

      const metaParts = [
        record.productDetail,
        subscriptionLabel(record.subscriptionType),
        billingItemLabel(record.billingItem),
        record.region
      ].filter(Boolean);
      const detail = element("dl", "cp-detail");
      const deductions = [];
      if (Number(record.couponDiscount) > 0) {
        deductions.push(
          `优惠券 ${formatMoney(record.couponDiscount, record.currency)}`
        );
      }
      if (Number(record.cashCouponDeduction) > 0) {
        deductions.push(
          `代金券 ${formatMoney(record.cashCouponDeduction, record.currency)}`
        );
      }
      if (Number(record.voucherDeduction) > 0) {
        deductions.push(
          `抵扣券 ${formatMoney(record.voucherDeduction, record.currency)}`
        );
      }
      if (!deductions.length && Number(record.deduction) > 0) {
        deductions.push(formatMoney(record.deduction, record.currency));
      }
      detail.append(element("dt", "", "抵扣构成"));
      detail.append(element("dd", "", deductions.join("；") || "—"));
      detail.append(element("dt", "", "应付金额"));
      detail.append(
        element("dd", "", formatMoney(record.payableAmount, record.currency))
      );
      if (Number(record.servicePeriod) > 0) {
        detail.append(element("dt", "", "计费时长"));
        detail.append(
          element(
            "dd",
            "",
            `${Number(record.servicePeriod).toLocaleString("zh-CN")} ${record.servicePeriodUnit || ""}`.trim()
          )
        );
      } else if (Number(record.usage) > 0) {
        detail.append(element("dt", "", "用量"));
        detail.append(
          element(
            "dd",
            "",
            `${Number(record.usage).toLocaleString("zh-CN")} ${record.usageUnit || ""}`.trim()
          )
        );
      }
      if (Number(record.rawRowCount) > 1) {
        detail.append(element("dt", "", "合并账单"));
        detail.append(
          element("dd", "", `${Number(record.rawRowCount)} 条同产品记录`)
        );
      }
      main.append(
        line,
        element("div", "cp-meta", metaParts.join(" · ")),
        detail
      );
      row.append(value, main);
      return row;
    }

    function render() {
      const quotaSummary = couponState?.summary || null;
      const hasQuota = couponState?.ok !== false && Boolean(quotaSummary);
      if (hasQuota) {
        statRemaining.set(
          formatGroups(quotaSummary.availableRemainingValues),
          "当前可用额度余额"
        );
        statTotal.set(
          formatGroups(quotaSummary.availableFaceValues),
          "当前可用额度面值合计"
        );
      } else {
        statRemaining.set("—", "当前可用额度余额");
        statTotal.set("—", "当前可用额度面值合计");
      }

      const errorMessage =
        usageState?.error?.message || couponState?.error?.message || "";
      errorBanner.hidden = !errorMessage;
      errorBanner.textContent = errorMessage;

      for (const [key, button] of rangeButtons) {
        button.classList.toggle("active", usageRange === key);
      }

      const usageSummary = usageState?.summary || null;
      const hasUsage = usageState?.ok !== false && Boolean(usageSummary);
      if (hasUsage) {
        usageMeta.textContent =
          `${usageSummary.fromDate || "—"} 至 ${usageSummary.toDate || "—"} · ` +
          `${number(usageSummary.recordCount)} 条 · ` +
          `抵扣 ${formatGroups(usageSummary.totalDeductions)}`;
      } else if (usageState?.ok === false) {
        usageMeta.textContent = "读取失败";
      } else {
        usageMeta.textContent = "等待读取";
      }

      list.replaceChildren();
      const records = Array.isArray(usageState?.records) ? usageState.records : [];
      if (!hasUsage) {
        const empty = element("div", "cp-empty");
        empty.append(
          element(
            "strong",
            "",
            usageState?.ok === false ? "无法读取使用记录" : "正在读取使用记录"
          ),
          document.createTextNode(
            usageState?.ok === false
              ? "请查看上方提示。"
              : "正在按日汇总额度抵扣账单。"
          )
        );
        list.append(empty);
      } else if (!records.length) {
        const empty = element("div", "cp-empty");
        empty.append(
          element("strong", "", "所选范围内没有额度抵扣记录"),
          document.createTextNode("可切换上方范围查看更早记录")
        );
        list.append(empty);
      } else {
        const fragment = document.createDocumentFragment();
        records.forEach((record) => fragment.append(usageRow(record)));
        list.append(fragment);
      }

      const fetchedAt = Math.max(
        number(couponState?.fetchedAt, 0),
        number(usageState?.fetchedAt, 0)
      );
      refreshed.textContent = fetchedAt
        ? `最后刷新 ${new Date(fetchedAt).toLocaleString("zh-CN", { hour12: false })}`
        : "最后刷新 —";

      const account = usageState?.account || couponState?.account;
      subtitle.textContent = account?.maskedAccessKey
        ? `AccessKey ${account.maskedAccessKey} · 只读查询`
        : "请在「阿里云额度 → 设置」中配置 AccessKey";

      const warnings = [];
      if (usageState?.truncated) {
        warnings.push("部分日期的账单超过 900 条，本次仅展示已读取的记录。");
      }
      warningBanner.hidden = warnings.length === 0;
      warningBanner.textContent = warnings.join("；");
    }

    async function load(force = false) {
      if (busy || disposed) return;
      const requestedRange = usageRange;
      busy = true;
      refresh.disabled = true;
      setStatus("刷新中…", "busy");
      try {
        const [quotaResult, usageResult] = await Promise.all([
          ctx.backend.call(
            "getCoupons",
            { force: Boolean(force) },
            { timeout: 24000 }
          ),
          ctx.backend.call(
            "getUsageRecords",
            { range: requestedRange, force: Boolean(force) },
            { timeout: 45000 }
          )
        ]);
        couponState = quotaResult || {};
        usageState = usageResult || {};
        loadedUsageRange = requestedRange;
        render();
        if (couponState.ok === false || usageState.ok === false) {
          setStatus("读取失败", "error");
        } else {
          setStatus("已更新");
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const failedState = {
          ok: false,
          error: { message },
          fetchedAt: Date.now()
        };
        couponState = failedState;
        usageState = failedState;
        loadedUsageRange = requestedRange;
        render();
        setStatus("读取失败", "error");
      } finally {
        busy = false;
        refresh.disabled = false;
        if (!disposed && loadedUsageRange !== usageRange) {
          void load(false);
        }
      }
    }

    function schedule() {
      clearInterval(timer);
      timer = setInterval(() => {
        if (!document.hidden) void load(false);
      }, refreshSeconds() * 1000);
    }

    refresh.addEventListener("click", () => void load(true));

    return {
      root,
      begin() {
        schedule();
        void load(true);
      },
      refreshConfig() {
        schedule();
      },
      dispose() {
        disposed = true;
        clearInterval(timer);
      }
    };
  }

  function createSettingsPanel() {
    let disposed = false;
    const root = element("div", "cp-root cp-compact cp-settings");
    const shell = element("div", "cp-shell");
    const top = element("header", "cp-top");
    const logo = element("div", "cp-logo");
    logo.innerHTML = iconMarkup();
    const head = element("div", "cp-head");
    head.append(
      element("h1", "", "阿里云额度"),
      element("div", "cp-sub", "本机 AccessKey 设置")
    );
    top.append(logo, head);

    const state = element("div", "cp-settings-state", "正在读取当前凭据…");
    const message = element("div", "cp-banner");
    message.hidden = true;
    const form = element("form", "cp-form");

    const idInput = element("input");
    idInput.type = "text";
    idInput.autocomplete = "off";
    idInput.spellcheck = false;
    idInput.placeholder = "AccessKey ID";
    const idField = element("label", "cp-field");
    idField.append(element("span", "", "AccessKey ID"), idInput);

    const secretInput = element("input");
    secretInput.type = "password";
    secretInput.autocomplete = "new-password";
    secretInput.placeholder = "AccessKey Secret";
    const secretField = element("label", "cp-field");
    secretField.append(element("span", "", "AccessKey Secret"), secretInput);

    const note = element(
      "div",
      "cp-settings-note",
      "凭据只保存在本机，由本机后台请求阿里云只读接口，不会发送给模型。"
    );
    const actions = element("div", "cp-form-actions");
    const save = element("button", "cp-btn primary", "保存");
    save.type = "submit";
    actions.append(save);
    form.append(idField, secretField, note, actions);
    shell.append(top, state, message, form);
    root.append(shell);

    function showMessage(text, kind = "") {
      message.className = `cp-banner ${kind}`.trim();
      message.hidden = !text;
      message.textContent = text;
    }

    async function refreshAccount() {
      try {
        const result = await ctx.backend.call("getAccount", {}, { timeout: 8000 });
        if (disposed) return;
        state.textContent = result?.maskedAccessKey
          ? `当前凭据：${result.maskedAccessKey}`
          : "尚未配置 AccessKey";
      } catch {
        if (!disposed) state.textContent = "尚未配置 AccessKey";
      }
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (disposed) return;
      const accessKeyId = idInput.value.trim();
      const accessKeySecret = secretInput.value.trim();
      if (!accessKeyId || !accessKeySecret) {
        showMessage("请填写 AccessKey ID 和 AccessKey Secret。");
        return;
      }

      save.disabled = true;
      save.textContent = "保存中…";
      showMessage("");
      try {
        const result = await ctx.backend.call(
          "saveCredentials",
          { accessKeyId, accessKeySecret },
          { timeout: 10000 }
        );
        if (result?.ok === false) {
          showMessage(result.error?.message || "保存凭据失败。");
          return;
        }
        const masked = result?.account?.maskedAccessKey;
        idInput.value = "";
        secretInput.value = "";
        state.textContent = masked
          ? `当前凭据：${masked}`
          : "AccessKey 已保存";
        showMessage("AccessKey 已保存，返回「阿里云额度」即可读取。", "ok");
      } catch (error) {
        showMessage(
          error instanceof Error ? error.message : String(error)
        );
      } finally {
        save.disabled = false;
        save.textContent = "保存";
      }
    });

    void refreshAccount();
    return {
      root,
      dispose() {
        disposed = true;
      }
    };
  }

  ctx.onConfigUpdate((next) => {
    runtimeConfig = next || {};
    for (const page of pages) page.refreshConfig();
    return true;
  });

  try {
    ctx.registerPage(
      {
        title: "阿里云额度",
        render: ({ container }) => {
          ensureStyle();
          const page = createDashboard();
          container.replaceChildren(page.root);
          pages.add(page);
          page.begin();
          return () => {
            pages.delete(page);
            page.dispose();
          };
        }
      },
      { navLabel: "阿里云额度", icon: NAV_ICON }
    );
  } catch (error) {
    ctx.fail?.(error);
  }

  try {
    ctx.registerSettingsPanel({
      render: ({ container }) => {
        ensureStyle();
        const panel = createSettingsPanel();
        container.replaceChildren(panel.root);
        return () => panel.dispose();
      }
    });
  } catch (error) {
    ctx.fail?.(error);
  }
});

(() => {
  // console.cloud.google.com 页面自动化：激活 Cloud Shell → 点击 Verify 弹窗
  // 面板放左下角，避开其他验证类扩展的右下角面板
  const panel = document.createElement("div");
  panel.style.cssText = "position:fixed;bottom:20px;left:20px;z-index:999999;background:#188038;color:#fff;padding:12px 16px;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,0.25);font-family:system-ui,sans-serif;font-size:13px;display:flex;flex-direction:column;gap:8px;min-width:260px;max-width:340px;";

  const title = document.createElement("div");
  title.style.cssText = "font-weight:600;font-size:14px;";
  title.textContent = "🚌 Cloud Shell 短信验证直通车";
  panel.appendChild(title);

  const statusEl = document.createElement("div");
  statusEl.style.cssText = "font-size:12px;color:#e6f4ea;word-break:break-word;line-height:1.5;";
  statusEl.textContent = "点击下方按钮自动触发 Cloud Shell 验证流程";
  panel.appendChild(statusEl);

  const btn = document.createElement("button");
  btn.style.cssText = "background:#fff;color:#188038;border:none;padding:8px 12px;border-radius:6px;font-weight:600;cursor:pointer;font-size:13px;";
  btn.textContent = "▶ 自动触发 Cloud Shell 验证";
  panel.appendChild(btn);

  document.body.appendChild(panel);

  const setStatus = (t) => { statusEl.textContent = t; };

  // 深度查找（穿透 shadow DOM）
  function deepQueryAll(root, pred, out = [], depth = 0) {
    if (depth > 25 || out.length > 50) return out;
    for (const el of root.querySelectorAll("*")) {
      try {
        if (pred(el)) out.push(el);
        if (el.shadowRoot) deepQueryAll(el.shadowRoot, pred, out, depth + 1);
      } catch (e) {}
    }
    return out;
  }

  function findShellButton() {
    const pred = (el) => {
      if (el.tagName !== "BUTTON" && el.getAttribute("role") !== "button") return false;
      const label = ((el.getAttribute("aria-label") || "") + " " + (el.getAttribute("title") || "") + " " + (el.getAttribute("mattooltip") || "") + " " + (el.textContent || "") + " " + (el.id || "")).toLowerCase();
      if (!label.includes("cloud shell") && !label.includes("终端")) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    const hits = deepQueryAll(document, pred);
    return hits.length > 0 ? hits[hits.length - 1] : null;
  }

  function findVerifyButton() {
    const pred = (el) => {
      if (el.tagName !== "BUTTON" && el.getAttribute("role") !== "button") return false;
      const t = (el.textContent || "").trim();
      if (t !== "验证" && t !== "Verify") return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };
    const hits = deepQueryAll(document, pred);
    return hits.length > 0 ? hits[0] : null;
  }

  function isTerminalUp() {
    // Cloud Shell 终端面板出现（无验证需求时直接连接）
    return !!deepQueryAll(document, (el) =>
      typeof el.className === "string" && /cloud-shell|cloudshell/i.test(el.className)
    ).length;
  }

  let running = false;

  async function runFlow() {
    if (running) return;
    running = true;
    btn.disabled = true;
    try {
      // 步骤 1：找到并点击 Cloud Shell 终端图标（重试最多 45 秒，控制台头部渲染较慢）
      setStatus("正在查找 Cloud Shell 终端图标...");
      let shellBtn = null;
      for (let i = 0; i < 45 && !shellBtn; i++) {
        shellBtn = findShellButton();
        if (!shellBtn) await new Promise(r => setTimeout(r, 1000));
      }
      if (!shellBtn) throw new Error("未找到 Cloud Shell 终端图标，请确认当前在 console.cloud.google.com 页面");
      shellBtn.click();
      setStatus("✅ 已点击终端图标，等待验证弹窗...");

      // 步骤 2：等待 "验证您的账户" 弹窗并点击 验证（重试最多 60 秒）
      let verifyBtn = null;
      for (let i = 0; i < 60 && !verifyBtn; i++) {
        verifyBtn = findVerifyButton();
        if (!verifyBtn && isTerminalUp()) {
          setStatus("ℹ️ Cloud Shell 直接连接中，本会话无需验证。若 Antigravity 仍提示验证，请点击 Antigravity 里的 Verify 重试。");
          running = false;
          btn.disabled = false;
          btn.textContent = "▶ 重新执行";
          return;
        }
        if (!verifyBtn) await new Promise(r => setTimeout(r, 1000));
      }
      if (!verifyBtn) throw new Error("等待验证弹窗超时，请检查页面是否弹出「验证您的账户」");
      verifyBtn.click();
      setStatus("✅ 已点击「验证」，正在打开验证方式选择页...");

      // 步骤 3：选择页由 accounts.google.com 的脚本接管（自动选择短信）
      setStatus("⏳ 跳转中：验证方式选择页将自动选择「验证您的电话号码」...");
      setTimeout(() => {
        running = false;
        btn.disabled = false;
        btn.textContent = "▶ 重新执行";
        setStatus("若页面未跳转，请检查是否被其他窗口拦截，或重新点击执行。");
      }, 15000);
    } catch (e) {
      setStatus("❌ " + e.message);
      running = false;
      btn.disabled = false;
      btn.textContent = "▶ 重新执行";
    }
  }

  btn.addEventListener("click", runFlow);

  // 图标点击 / 二维码页引导跳转过来时自动执行（3 分钟内的标记有效）
  chrome.storage.local.get(["cs_flow"]).then(({ cs_flow }) => {
    if (cs_flow && cs_flow.ts && Date.now() - cs_flow.ts < 3 * 60 * 1000) {
      chrome.storage.local.remove("cs_flow");
      runFlow();
    }
  });
})();

(() => {
  const path = location.pathname;
  const isSelection = path.includes("/uplevelingstep/selection");
  const isQr = path.includes("/challenge/iap/qrcode");
  const isOtherChallenge = path.includes("/challenge/") && !isQr;
  if (!isSelection && !isQr && !isOtherChallenge) return;

  // 面板放左下角
  const panel = document.createElement("div");
  panel.style.cssText = "position:fixed;bottom:20px;left:20px;z-index:999999;background:#188038;color:#fff;padding:12px 16px;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,0.25);font-family:system-ui,sans-serif;font-size:13px;display:flex;flex-direction:column;gap:8px;min-width:260px;max-width:340px;";

  const title = document.createElement("div");
  title.style.cssText = "font-weight:600;font-size:14px;";
  title.textContent = "🚌 Cloud Shell 短信验证直通车";
  panel.appendChild(title);

  const statusEl = document.createElement("div");
  statusEl.style.cssText = "font-size:12px;color:#e6f4ea;word-break:break-word;line-height:1.5;";
  panel.appendChild(statusEl);

  document.body.appendChild(panel);
  const setStatus = (t) => { statusEl.textContent = t; };

  function deepQueryAll(root, pred, out = [], depth = 0) {
    if (depth > 25 || out.length > 80) return out;
    for (const el of root.querySelectorAll("*")) {
      try {
        if (pred(el)) out.push(el);
        if (el.shadowRoot) deepQueryAll(el.shadowRoot, pred, out, depth + 1);
      } catch (e) {}
    }
    return out;
  }

  if (isSelection) {
    // 原生选择页：自动点击 "验证您的电话号码"（短信）选项
    setStatus("检测到验证方式选择页，即将自动选择「验证您的电话号码」...");
    setTimeout(() => {
      const pred = (el) => /验证您的电话号码|verify your phone number|text message/i.test(el.textContent || "");
      const hits = deepQueryAll(document, pred).filter(el => el.children.length <= 3);
      if (hits.length === 0) {
        setStatus("⚠️ 未找到短信选项。若列表中确实没有，说明当前流程不提供短信，请回 Antigravity 重试 Verify。");
        return;
      }
      // 取最深（最具体）的命中，向上找可点击容器
      let target = hits[hits.length - 1];
      for (let i = 0; i < 4 && target.parentElement; i++) {
        const rect = target.getBoundingClientRect();
        if (rect.height > 40) break;
        target = target.parentElement;
      }
      target.click();
      setStatus("✅ 已选择「验证您的电话号码」，请在下方输入手机号并提交收到的验证码。");
    }, 1500);
  } else if (isQr) {
    // 二维码挑战页：实测第三方授权流原地降级会被 Google 弹回，引导走 Cloud Shell 路线
    setStatus("⚠️ 这是二维码挑战页。实测表明：第三方授权流程（Antigravity/Gemini）会服务端强制扫码，原地注入降级无效。");
    const btn = document.createElement("button");
    btn.style.cssText = "background:#fff;color:#188038;border:none;padding:8px 12px;border-radius:6px;font-weight:600;cursor:pointer;font-size:13px;";
    btn.textContent = "🚌 一键走 Cloud Shell 短信验证路线";
    btn.addEventListener("click", () => {
      setStatus("正在跳转 Cloud Console...");
      chrome.runtime.sendMessage({ action: "openConsoleShell" });
    });
    panel.appendChild(btn);
  } else if (isOtherChallenge) {
    setStatus("📝 当前为短信/电话验证步骤：请输入手机号 → 提交 → 输入收到的 G-xxxxxx 验证码。完成后回 Antigravity 点 Sign in again 即可通过。");
  }
})();

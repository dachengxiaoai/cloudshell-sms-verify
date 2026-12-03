const IPAD_MINI_UA = "Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";

function setupRules() {
  // 只伪装 accounts.google.com（验证选择页/短信页）。Cloud Console 本身保持真实环境。
  chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [101],
    addRules: [
      {
        id: 101,
        priority: 1,
        action: {
          type: "modifyHeaders",
          requestHeaders: [
            { header: "User-Agent", operation: "set", value: IPAD_MINI_UA },
            { header: "Sec-CH-UA", operation: "remove" },
            { header: "Sec-CH-UA-Mobile", operation: "remove" },
            { header: "Sec-CH-UA-Platform", operation: "remove" },
            { header: "Sec-CH-UA-Platform-Version", operation: "remove" },
            { header: "Sec-CH-UA-Model", operation: "remove" },
            { header: "Sec-CH-UA-Full-Version-List", operation: "remove" },
            { header: "Sec-CH-UA-Arch", operation: "remove" },
            { header: "Sec-CH-UA-Bitness", operation: "remove" }
          ]
        },
        condition: {
          urlFilter: "||accounts.google.com/*",
          resourceTypes: ["main_frame", "sub_frame", "xmlhttprequest", "other"]
        }
      }
    ]
  });
}

chrome.runtime.onInstalled.addListener(setupRules);
chrome.runtime.onStartup.addListener(setupRules);
setupRules();

// 点击工具栏图标：打开/激活 Cloud Console 并标记"自动流程已请求"
chrome.action.onClicked.addListener(async () => {
  await chrome.storage.local.set({ cs_flow: { ts: Date.now() } });
  const tabs = await chrome.tabs.query({ url: "https://console.cloud.google.com/*" });
  if (tabs.length > 0) {
    await chrome.tabs.update(tabs[0].id, { active: true, url: "https://console.cloud.google.com/welcome/new" });
  } else {
    await chrome.tabs.create({ url: "https://console.cloud.google.com/welcome/new" });
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "openConsoleShell") {
    // 二维码页引导：跳去 Cloud Shell 路线
    chrome.storage.local.set({ cs_flow: { ts: Date.now() } }).then(async () => {
      const tabs = await chrome.tabs.query({ url: "https://console.cloud.google.com/*" });
      if (tabs.length > 0) {
        await chrome.tabs.update(tabs[0].id, { active: true, url: "https://console.cloud.google.com/welcome/new" });
      } else {
        await chrome.tabs.create({ url: "https://console.cloud.google.com/welcome/new" });
      }
      sendResponse({ ok: true });
    });
    return true;
  }
});

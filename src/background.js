const STORAGE_KEY = "sites";
const BADGE_ON = "ON";
const BADGE_OFF = "OFF";
const COLOR_ON = "#16a34a";
const COLOR_OFF = "#6b7280";

function hostnameFromUrl(url) {
  if (!url) return null;
  try {
    return new URL(url).hostname || null;
  } catch (_) {
    return null;
  }
}

async function getSites() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || {};
}

async function updateBadgeForTab(tabId, url) {
  const host = hostnameFromUrl(url);
  if (!host) {
    await chrome.action.setBadgeText({ tabId, text: "" });
    return;
  }
  const sites = await getSites();
  const entry = sites[host];
  if (!entry) {
    await chrome.action.setBadgeText({ tabId, text: "" });
    return;
  }
  if (entry.enabled) {
    await chrome.action.setBadgeBackgroundColor({ tabId, color: COLOR_ON });
    await chrome.action.setBadgeText({ tabId, text: BADGE_ON });
  } else {
    await chrome.action.setBadgeBackgroundColor({ tabId, color: COLOR_OFF });
    await chrome.action.setBadgeText({ tabId, text: BADGE_OFF });
  }
}

async function refreshAllTabs() {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.id == null) continue;
    await updateBadgeForTab(tab.id, tab.url);
  }
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url || changeInfo.status === "complete") {
    updateBadgeForTab(tabId, tab.url);
  }
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    await updateBadgeForTab(tabId, tab.url);
  } catch (_) {}
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") return;
  if (!changes[STORAGE_KEY]) return;
  refreshAllTabs();
});

chrome.runtime.onInstalled.addListener(() => {
  refreshAllTabs();
});

chrome.runtime.onStartup.addListener(() => {
  refreshAllTabs();
});

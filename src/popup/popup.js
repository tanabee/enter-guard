const STORAGE_KEY = "sites";

const hostEl = document.getElementById("host");
const unregisteredEl = document.getElementById("unregistered");
const registeredEl = document.getElementById("registered");
const addBtn = document.getElementById("add-btn");
const removeBtn = document.getElementById("remove-btn");
const enabledInput = document.getElementById("enabled");
const openOptionsLink = document.getElementById("open-options");

let currentHost = null;

async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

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

async function setSites(sites) {
  await chrome.storage.local.set({ [STORAGE_KEY]: sites });
}

function render(entry) {
  if (!entry) {
    unregisteredEl.hidden = false;
    registeredEl.hidden = true;
    return;
  }
  unregisteredEl.hidden = true;
  registeredEl.hidden = false;
  enabledInput.checked = entry.enabled !== false;
}

async function load() {
  const tab = await getCurrentTab();
  currentHost = hostnameFromUrl(tab && tab.url);
  if (!currentHost) {
    hostEl.textContent = "（このタブには適用できません）";
    unregisteredEl.hidden = true;
    registeredEl.hidden = true;
    return;
  }
  hostEl.textContent = currentHost;
  const sites = await getSites();
  render(sites[currentHost]);
}

addBtn.addEventListener("click", async () => {
  if (!currentHost) return;
  const sites = await getSites();
  sites[currentHost] = { enabled: true };
  await setSites(sites);
  render(sites[currentHost]);
});

removeBtn.addEventListener("click", async () => {
  if (!currentHost) return;
  const sites = await getSites();
  delete sites[currentHost];
  await setSites(sites);
  render(null);
});

enabledInput.addEventListener("change", async () => {
  if (!currentHost) return;
  const sites = await getSites();
  const entry = sites[currentHost] || {};
  entry.enabled = enabledInput.checked;
  sites[currentHost] = entry;
  await setSites(sites);
});

openOptionsLink.addEventListener("click", (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

load();

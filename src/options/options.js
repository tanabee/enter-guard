const STORAGE_KEY = "sites";

const addForm = document.getElementById("add-form");
const hostInput = document.getElementById("host-input");
const errorEl = document.getElementById("error");
const emptyEl = document.getElementById("empty");
const tableEl = document.getElementById("sites-table");
const bodyEl = document.getElementById("sites-body");

function showError(message) {
  if (!message) {
    errorEl.hidden = true;
    errorEl.textContent = "";
    return;
  }
  errorEl.hidden = false;
  errorEl.textContent = message;
}

function normalizeHost(raw) {
  if (!raw) return null;
  let value = raw.trim().toLowerCase();
  if (!value) return null;
  if (value.includes("://")) {
    try {
      value = new URL(value).hostname;
    } catch (_) {
      return null;
    }
  }
  value = value.replace(/\/.*$/, "");
  if (!/^[a-z0-9.-]+$/.test(value)) return null;
  if (!value.includes(".")) return null;
  return value;
}

async function getSites() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || {};
}

async function setSites(sites) {
  await chrome.storage.local.set({ [STORAGE_KEY]: sites });
}

function render(sites) {
  bodyEl.textContent = "";
  const hosts = Object.keys(sites).sort();
  if (hosts.length === 0) {
    emptyEl.hidden = false;
    tableEl.hidden = true;
    return;
  }
  emptyEl.hidden = true;
  tableEl.hidden = false;

  for (const host of hosts) {
    const entry = sites[host];
    const tr = document.createElement("tr");

    const hostTd = document.createElement("td");
    const hostSpan = document.createElement("span");
    hostSpan.className = "host";
    hostSpan.textContent = host;
    hostTd.appendChild(hostSpan);

    const enabledTd = document.createElement("td");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = entry.enabled !== false;
    checkbox.addEventListener("change", async () => {
      const next = await getSites();
      if (!next[host]) return;
      next[host].enabled = checkbox.checked;
      await setSites(next);
    });
    enabledTd.appendChild(checkbox);

    const actionTd = document.createElement("td");
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "link";
    removeBtn.textContent = "削除";
    removeBtn.addEventListener("click", async () => {
      const next = await getSites();
      delete next[host];
      await setSites(next);
    });
    actionTd.appendChild(removeBtn);

    tr.appendChild(hostTd);
    tr.appendChild(enabledTd);
    tr.appendChild(actionTd);
    bodyEl.appendChild(tr);
  }
}

async function load() {
  render(await getSites());
}

addForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  showError(null);
  const host = normalizeHost(hostInput.value);
  if (!host) {
    showError("ホスト名の形式が不正です（例: calendar.google.com）。");
    return;
  }
  const sites = await getSites();
  if (sites[host]) {
    showError("このホストはすでに登録されています。");
    return;
  }
  sites[host] = { enabled: true };
  await setSites(sites);
  hostInput.value = "";
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") return;
  if (!changes[STORAGE_KEY]) return;
  render(changes[STORAGE_KEY].newValue || {});
});

load();

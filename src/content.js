(() => {
  const STORAGE_KEY = "sites";
  const host = location.hostname;
  if (!host) return;

  let enabled = false;

  function isEditableTarget(target) {
    if (!target || target.nodeType !== 1) return false;
    const tag = target.tagName;
    if (tag === "TEXTAREA") return true;
    if (tag === "INPUT") return true;
    if (target.isContentEditable) return true;
    return false;
  }

  function isComposingEvent(e) {
    if (e.isComposing) return true;
    if (e.keyCode === 229) return true;
    return false;
  }

  function insertNewlineIntoTextarea(target) {
    try {
      if (document.execCommand("insertText", false, "\n")) return;
    } catch (_) {}
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? target.value.length;
    const value = target.value;
    target.value = value.slice(0, start) + "\n" + value.slice(end);
    target.selectionStart = target.selectionEnd = start + 1;
    target.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function insertNewlineIntoContentEditable(target) {
    try {
      if (document.execCommand("insertLineBreak")) return;
    } catch (_) {}
    try {
      if (document.execCommand("insertHTML", false, "<br>")) return;
    } catch (_) {}
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    range.deleteContents();
    const br = document.createElement("br");
    range.insertNode(br);
    range.setStartAfter(br);
    range.setEndAfter(br);
    sel.removeAllRanges();
    sel.addRange(range);
    target.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertLineBreak" }));
  }

  function insertNewline(target) {
    const tag = target.tagName;
    if (tag === "TEXTAREA") {
      insertNewlineIntoTextarea(target);
      return;
    }
    if (target.isContentEditable) {
      insertNewlineIntoContentEditable(target);
      return;
    }
  }

  function onKeyDown(e) {
    if (e.key !== "Enter") return;
    if (isComposingEvent(e)) return;
    if (!enabled) return;
    if (e.metaKey || e.ctrlKey) return;
    const target = e.target;
    if (!isEditableTarget(target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    insertNewline(target);
  }

  function updateEnabled(sites) {
    const entry = sites && sites[host];
    enabled = !!(entry && entry.enabled);
  }

  document.addEventListener("keydown", onKeyDown, true);

  chrome.storage.local.get(STORAGE_KEY, (result) => {
    updateEnabled(result[STORAGE_KEY] || {});
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    if (!changes[STORAGE_KEY]) return;
    updateEnabled(changes[STORAGE_KEY].newValue || {});
  });
})();

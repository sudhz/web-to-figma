const STORAGE_KEY = "enableAssetProxyFetch";
const CONCURRENCY_KEY = "proxyFetchConcurrency";
const DEFAULT_CONCURRENCY = "8";
const ALLOWED_CONCURRENCY = new Set(["4", "6", "8", "10", "12", "16", "20", "infinite"]);

const toggle = document.getElementById("assetProxyToggle");
const concurrency = document.getElementById("proxyConcurrency");
const captureBtn = document.getElementById("captureBtn");
const status = document.getElementById("status");

function setStatus(text) {
  status.textContent = text || "";
}

function setBusy(busy) {
  captureBtn.disabled = busy;
  captureBtn.textContent = busy ? "Capturing..." : "Start Capture";
}

function normalizeConcurrency(value) {
  const str = String(value ?? "");
  return ALLOWED_CONCURRENCY.has(str) ? str : DEFAULT_CONCURRENCY;
}

chrome.storage.local.get(
  { [STORAGE_KEY]: false, [CONCURRENCY_KEY]: DEFAULT_CONCURRENCY },
  (res) => {
    toggle.checked = Boolean(res[STORAGE_KEY]);
    concurrency.value = normalizeConcurrency(res[CONCURRENCY_KEY]);
  }
);

toggle.addEventListener("change", () => {
  chrome.storage.local.set({ [STORAGE_KEY]: toggle.checked }, () => {
    setStatus(toggle.checked ? "Cross-origin image proxy enabled" : "Cross-origin image proxy disabled");
  });
});

concurrency.addEventListener("change", () => {
  const value = normalizeConcurrency(concurrency.value);
  concurrency.value = value;
  chrome.storage.local.set({ [CONCURRENCY_KEY]: value }, () => {
    setStatus(`Image capture concurrency set to: ${value === "infinite" ? "Unlimited" : value}`);
  });
});

captureBtn.addEventListener("click", () => {
  setBusy(true);
  setStatus("");
  chrome.runtime.sendMessage({ type: "FIGMA_CAPTURE_START" }, (res) => {
    setBusy(false);
    const err = chrome.runtime.lastError;
    if (err) {
      setStatus(`Capture failed: ${err.message}`);
      return;
    }
    if (!res || !res.ok) {
      setStatus(`Capture failed: ${(res && res.error) || "Unknown error"}`);
      return;
    }
    setStatus("Capture started. Check the downloaded file.");
    setTimeout(() => window.close(), 600);
  });
});

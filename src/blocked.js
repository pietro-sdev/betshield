const blockedUrlElement = document.getElementById("blockedUrl");
const countdownStateElement = document.getElementById("countdownState");

const STORAGE_KEYS = {
  protectionEnabled: "protectionEnabled",
  disableWaitLevel: "disableWaitLevel",
  disableUnlockAt: "disableUnlockAt"
};

const BASE_DISABLE_WAIT_SECONDS = 30;
const WAIT_INCREMENT_SECONDS = 30;

let intervalId = null;

const params = new URLSearchParams(window.location.search);
const blockedUrl = params.get("url");

if (blockedUrl) {
  blockedUrlElement.textContent = `URL bloqueada: ${blockedUrl}`;
} else {
  blockedUrlElement.textContent = "URL bloqueada";
}

function getDisableWaitSeconds(level) {
  return BASE_DISABLE_WAIT_SECONDS + level * WAIT_INCREMENT_SECONDS;
}

function formatDuration(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safe / 60);
  const remainingSeconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

async function renderCountdownState() {
  const data = await chrome.storage.sync.get([
    STORAGE_KEYS.protectionEnabled,
    STORAGE_KEYS.disableWaitLevel,
    STORAGE_KEYS.disableUnlockAt
  ]);

  const protectionEnabled =
    typeof data[STORAGE_KEYS.protectionEnabled] === "boolean"
      ? data[STORAGE_KEYS.protectionEnabled]
      : true;
  const disableWaitLevel = Number.isInteger(data[STORAGE_KEYS.disableWaitLevel])
    ? data[STORAGE_KEYS.disableWaitLevel]
    : 0;
  const disableUnlockAt = Number.isFinite(data[STORAGE_KEYS.disableUnlockAt])
    ? data[STORAGE_KEYS.disableUnlockAt]
    : 0;

  if (!protectionEnabled) {
    countdownStateElement.textContent = "Proteção está desativada no momento.";
    countdownStateElement.style.color = "#fca5a5";
    return;
  }

  const remainingMs = disableUnlockAt - Date.now();
  if (disableUnlockAt > 0 && remainingMs > 0) {
    countdownStateElement.textContent = `Cronômetro para desativar: ${formatDuration(remainingMs / 1000)}`;
    countdownStateElement.style.color = "#86efac";
    return;
  }

  if (disableUnlockAt > 0) {
    countdownStateElement.textContent = "Cronômetro concluído. A proteção pode ser desativada no popup.";
    countdownStateElement.style.color = "#86efac";
    return;
  }

  countdownStateElement.textContent = `Para desativar a proteção, cronômetro exigido: ${formatDuration(
    getDisableWaitSeconds(disableWaitLevel)
  )}.`;
  countdownStateElement.style.color = "#93c5fd";
}

if (intervalId === null) {
  intervalId = setInterval(() => {
    renderCountdownState().catch((error) => {
      console.error(error);
    });
  }, 1000);
}

renderCountdownState().catch((error) => {
  console.error(error);
  countdownStateElement.textContent = "Erro ao carregar cronômetro.";
  countdownStateElement.style.color = "#fca5a5";
});

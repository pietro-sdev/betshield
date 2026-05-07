const STORAGE_KEYS = {
  customDomains: "customDomains",
  strictMode: "strictMode",
  protectionEnabled: "protectionEnabled",
  disableWaitLevel: "disableWaitLevel",
  disableUnlockAt: "disableUnlockAt"
};

const strictModeInput = document.getElementById("strictMode");
const domainsTextarea = document.getElementById("domains");
const saveBtn = document.getElementById("saveBtn");
const status = document.getElementById("status");
const protectionState = document.getElementById("protectionState");
const timerState = document.getElementById("timerState");
const startDisableTimerBtn = document.getElementById("startDisableTimerBtn");
const disableProtectionBtn = document.getElementById("disableProtectionBtn");
const enableProtectionBtn = document.getElementById("enableProtectionBtn");

const BASE_DISABLE_WAIT_SECONDS = 30;
const WAIT_INCREMENT_SECONDS = 30;

let timerIntervalId = null;
let currentSettings = {
  customDomains: [],
  strictMode: true,
  protectionEnabled: true,
  disableWaitLevel: 0,
  disableUnlockAt: 0
};

function normalizeDomain(rawValue) {
  return String(rawValue || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "")
    .replace(/:\d+$/, "")
    .replace(/\.$/, "");
}

function parseDomainsText(text) {
  const lines = text.split(/\r?\n/g).map((line) => normalizeDomain(line));
  return [...new Set(lines.filter(Boolean))];
}

function setStatus(message, isError = false) {
  status.textContent = message;
  status.style.color = isError ? "#fca5a5" : "#93c5fd";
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

function clearTimerTick() {
  if (timerIntervalId !== null) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

function updateProtectionUi() {
  const now = Date.now();
  const isEnabled = currentSettings.protectionEnabled;
  const waitSecondsForCurrentLevel = getDisableWaitSeconds(currentSettings.disableWaitLevel);
  const unlockAt = Number(currentSettings.disableUnlockAt || 0);
  const remainingMs = unlockAt - now;
  const hasActiveCountdown = isEnabled && remainingMs > 0;
  const canDisableNow = isEnabled && unlockAt > 0 && remainingMs <= 0;

  protectionState.textContent = isEnabled
    ? "Proteção: ATIVADA"
    : "Proteção: DESATIVADA";
  protectionState.style.color = isEnabled ? "#86efac" : "#fca5a5";

  if (!isEnabled) {
    timerState.textContent = `Ao reativar, o próximo cronômetro será ${formatDuration(waitSecondsForCurrentLevel + WAIT_INCREMENT_SECONDS)}.`;
    startDisableTimerBtn.disabled = true;
    disableProtectionBtn.disabled = true;
    enableProtectionBtn.disabled = false;
    clearTimerTick();
    return;
  }

  enableProtectionBtn.disabled = true;

  if (hasActiveCountdown) {
    timerState.textContent = `Cronômetro em andamento: ${formatDuration(remainingMs / 1000)} restante.`;
    startDisableTimerBtn.disabled = true;
    disableProtectionBtn.disabled = true;

    if (timerIntervalId === null) {
      timerIntervalId = setInterval(updateProtectionUi, 1000);
    }
    return;
  }

  clearTimerTick();

  if (canDisableNow) {
    timerState.textContent = "Cronômetro concluído. Você já pode desativar a proteção.";
    startDisableTimerBtn.disabled = true;
    disableProtectionBtn.disabled = false;
    return;
  }

  timerState.textContent = `Para desativar, inicie o cronômetro (${formatDuration(waitSecondsForCurrentLevel)}).`;
  startDisableTimerBtn.disabled = false;
  disableProtectionBtn.disabled = true;
}

async function loadSettings() {
  const data = await chrome.storage.sync.get([
    STORAGE_KEYS.customDomains,
    STORAGE_KEYS.strictMode,
    STORAGE_KEYS.protectionEnabled,
    STORAGE_KEYS.disableWaitLevel,
    STORAGE_KEYS.disableUnlockAt
  ]);

  const customDomains = Array.isArray(data[STORAGE_KEYS.customDomains])
    ? data[STORAGE_KEYS.customDomains]
    : [];
  const strictMode =
    typeof data[STORAGE_KEYS.strictMode] === "boolean"
      ? data[STORAGE_KEYS.strictMode]
      : true;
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

  currentSettings = {
    customDomains,
    strictMode,
    protectionEnabled,
    disableWaitLevel,
    disableUnlockAt
  };

  strictModeInput.checked = strictMode;
  domainsTextarea.value = customDomains.join("\n");
  updateProtectionUi();
}

async function saveSettings() {
  try {
    const domains = parseDomainsText(domainsTextarea.value);

    await chrome.storage.sync.set({
      [STORAGE_KEYS.customDomains]: domains,
      [STORAGE_KEYS.strictMode]: strictModeInput.checked
    });

    setStatus(`Salvo com sucesso. Domínios bloqueados: ${domains.length}`);
  } catch (error) {
    console.error(error);
    setStatus("Erro ao salvar configurações.", true);
  }
}

async function startDisableTimer() {
  const waitSeconds = getDisableWaitSeconds(currentSettings.disableWaitLevel);
  const unlockAt = Date.now() + waitSeconds * 1000;

  try {
    await chrome.storage.sync.set({
      [STORAGE_KEYS.disableUnlockAt]: unlockAt
    });
    currentSettings.disableUnlockAt = unlockAt;
    updateProtectionUi();
    setStatus(`Cronômetro iniciado: aguarde ${formatDuration(waitSeconds)} para desativar.`);
  } catch (error) {
    console.error(error);
    setStatus("Erro ao iniciar cronômetro.", true);
  }
}

async function disableProtection() {
  const now = Date.now();
  if (now < currentSettings.disableUnlockAt) {
    setStatus("Ainda não pode desativar: aguarde o cronômetro terminar.", true);
    updateProtectionUi();
    return;
  }

  if (currentSettings.disableUnlockAt <= 0) {
    setStatus("Inicie o cronômetro antes de desativar.", true);
    updateProtectionUi();
    return;
  }

  try {
    await chrome.storage.sync.set({
      [STORAGE_KEYS.protectionEnabled]: false,
      [STORAGE_KEYS.disableUnlockAt]: 0
    });

    currentSettings.protectionEnabled = false;
    currentSettings.disableUnlockAt = 0;
    updateProtectionUi();
    setStatus("Proteção desativada.");
  } catch (error) {
    console.error(error);
    setStatus("Erro ao desativar proteção.", true);
  }
}

async function enableProtection() {
  try {
    const nextLevel = currentSettings.disableWaitLevel + 1;
    await chrome.storage.sync.set({
      [STORAGE_KEYS.protectionEnabled]: true,
      [STORAGE_KEYS.disableWaitLevel]: nextLevel,
      [STORAGE_KEYS.disableUnlockAt]: 0
    });

    currentSettings.protectionEnabled = true;
    currentSettings.disableWaitLevel = nextLevel;
    currentSettings.disableUnlockAt = 0;
    updateProtectionUi();
    setStatus(
      `Proteção reativada. Próximo cronômetro para desativar: ${formatDuration(
        getDisableWaitSeconds(nextLevel)
      )}.`
    );
  } catch (error) {
    console.error(error);
    setStatus("Erro ao reativar proteção.", true);
  }
}

saveBtn.addEventListener("click", saveSettings);
startDisableTimerBtn.addEventListener("click", startDisableTimer);
disableProtectionBtn.addEventListener("click", disableProtection);
enableProtectionBtn.addEventListener("click", enableProtection);

loadSettings().catch((error) => {
  console.error(error);
  setStatus("Erro ao carregar configurações.", true);
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "sync") {
    return;
  }

  if (
    changes[STORAGE_KEYS.protectionEnabled] ||
    changes[STORAGE_KEYS.disableUnlockAt] ||
    changes[STORAGE_KEYS.disableWaitLevel]
  ) {
    loadSettings().catch((error) => {
      console.error(error);
      setStatus("Erro ao atualizar estado de proteção.", true);
    });
  }
});

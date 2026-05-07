const STORAGE_KEYS = {
  protectionEnabled: "protectionEnabled",
  disableWaitLevel: "disableWaitLevel",
  disableUnlockAt: "disableUnlockAt"
};

const BASE_DISABLE_WAIT_SECONDS = 30;
const WAIT_INCREMENT_SECONDS = 30;

const protectionState = document.getElementById("protectionState");
const timerState = document.getElementById("timerState");
const status = document.getElementById("status");
const startDisableTimerBtn = document.getElementById("startDisableTimerBtn");
const disableProtectionBtn = document.getElementById("disableProtectionBtn");
const enableProtectionBtn = document.getElementById("enableProtectionBtn");

let timerIntervalId = null;
let current = {
  protectionEnabled: true,
  disableWaitLevel: 0,
  disableUnlockAt: 0
};

function getDisableWaitSeconds(level) {
  return BASE_DISABLE_WAIT_SECONDS + level * WAIT_INCREMENT_SECONDS;
}

function formatDuration(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safe / 60);
  const remainingSeconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function setStatus(message, isError = false) {
  status.textContent = message;
  status.style.color = isError ? "#fca5a5" : "#93c5fd";
}

function clearTimerTick() {
  if (timerIntervalId !== null) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

function render() {
  const now = Date.now();
  const isEnabled = current.protectionEnabled;
  const waitNow = getDisableWaitSeconds(current.disableWaitLevel);
  const remainingMs = Number(current.disableUnlockAt || 0) - now;
  const hasActiveCountdown = isEnabled && remainingMs > 0;
  const canDisableNow = isEnabled && current.disableUnlockAt > 0 && remainingMs <= 0;

  protectionState.textContent = isEnabled ? "Proteção ATIVADA" : "Proteção DESATIVADA";
  protectionState.style.color = isEnabled ? "#86efac" : "#fca5a5";

  if (!isEnabled) {
    timerState.textContent = `Próximo cronômetro ao reativar: ${formatDuration(waitNow + WAIT_INCREMENT_SECONDS)}.`;
    startDisableTimerBtn.disabled = true;
    disableProtectionBtn.disabled = true;
    enableProtectionBtn.disabled = false;
    clearTimerTick();
    return;
  }

  enableProtectionBtn.disabled = true;

  if (hasActiveCountdown) {
    timerState.textContent = `Aguarde para desativar: ${formatDuration(remainingMs / 1000)}`;
    startDisableTimerBtn.disabled = true;
    disableProtectionBtn.disabled = true;
    if (timerIntervalId === null) {
      timerIntervalId = setInterval(render, 1000);
    }
    return;
  }

  clearTimerTick();

  if (canDisableNow) {
    timerState.textContent = "Cronômetro concluído. Você pode desativar.";
    startDisableTimerBtn.disabled = true;
    disableProtectionBtn.disabled = false;
    return;
  }

  timerState.textContent = `Para desativar, inicie o cronômetro (${formatDuration(waitNow)}).`;
  startDisableTimerBtn.disabled = false;
  disableProtectionBtn.disabled = true;
}

async function loadState() {
  const data = await chrome.storage.sync.get([
    STORAGE_KEYS.protectionEnabled,
    STORAGE_KEYS.disableWaitLevel,
    STORAGE_KEYS.disableUnlockAt
  ]);

  current.protectionEnabled =
    typeof data[STORAGE_KEYS.protectionEnabled] === "boolean"
      ? data[STORAGE_KEYS.protectionEnabled]
      : true;
  current.disableWaitLevel = Number.isInteger(data[STORAGE_KEYS.disableWaitLevel])
    ? data[STORAGE_KEYS.disableWaitLevel]
    : 0;
  current.disableUnlockAt = Number.isFinite(data[STORAGE_KEYS.disableUnlockAt])
    ? data[STORAGE_KEYS.disableUnlockAt]
    : 0;

  render();
}

async function startDisableTimer() {
  const waitSeconds = getDisableWaitSeconds(current.disableWaitLevel);
  const unlockAt = Date.now() + waitSeconds * 1000;
  await chrome.storage.sync.set({ [STORAGE_KEYS.disableUnlockAt]: unlockAt });
  current.disableUnlockAt = unlockAt;
  setStatus(`Cronômetro iniciado: ${formatDuration(waitSeconds)}.`);
  render();
}

async function disableProtection() {
  if (Date.now() < current.disableUnlockAt || current.disableUnlockAt <= 0) {
    setStatus("Ainda não pode desativar.", true);
    render();
    return;
  }

  await chrome.storage.sync.set({
    [STORAGE_KEYS.protectionEnabled]: false,
    [STORAGE_KEYS.disableUnlockAt]: 0
  });
  current.protectionEnabled = false;
  current.disableUnlockAt = 0;
  setStatus("Proteção desativada.");
  render();
}

async function enableProtection() {
  const nextLevel = current.disableWaitLevel + 1;
  await chrome.storage.sync.set({
    [STORAGE_KEYS.protectionEnabled]: true,
    [STORAGE_KEYS.disableWaitLevel]: nextLevel,
    [STORAGE_KEYS.disableUnlockAt]: 0
  });
  current.protectionEnabled = true;
  current.disableWaitLevel = nextLevel;
  current.disableUnlockAt = 0;
  setStatus(`Proteção reativada. Próximo tempo: ${formatDuration(getDisableWaitSeconds(nextLevel))}.`);
  render();
}

startDisableTimerBtn.addEventListener("click", () => {
  startDisableTimer().catch((error) => {
    console.error(error);
    setStatus("Erro ao iniciar cronômetro.", true);
  });
});

disableProtectionBtn.addEventListener("click", () => {
  disableProtection().catch((error) => {
    console.error(error);
    setStatus("Erro ao desativar.", true);
  });
});

enableProtectionBtn.addEventListener("click", () => {
  enableProtection().catch((error) => {
    console.error(error);
    setStatus("Erro ao reativar.", true);
  });
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "sync") {
    return;
  }
  if (
    changes[STORAGE_KEYS.protectionEnabled] ||
    changes[STORAGE_KEYS.disableWaitLevel] ||
    changes[STORAGE_KEYS.disableUnlockAt]
  ) {
    loadState().catch((error) => {
      console.error(error);
      setStatus("Erro ao atualizar estado.", true);
    });
  }
});

loadState().catch((error) => {
  console.error(error);
  setStatus("Erro ao carregar estado.", true);
});

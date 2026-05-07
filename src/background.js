const CUSTOM_RULE_BASE_ID = 100000;
const MAX_DYNAMIC_RULES = 5000;
const BLOCKED_PAGE_PATH = "src/blocked.html";
const DEFAULT_BLOCKED_DOMAINS = [
  "bet365.com",
  "sportingbet.com",
  "betano.com",
  "pixbet.com",
  "betfair.com",
  "superbet.com",
  "kto.com",
  "stake.com",
  "novibet.com",
  "blaze.com",
  "bodog.com",
  "esportesdasorte.com",
  "f12.bet",
  "vaidebob.bet",
  "mcgames.bet",
  "onabet.com",
  "estrela.bet",
  "jonbet.bet.br"
];

const STORAGE_KEYS = {
  customDomains: "customDomains",
  strictMode: "strictMode",
  protectionEnabled: "protectionEnabled",
  disableWaitLevel: "disableWaitLevel",
  disableUnlockAt: "disableUnlockAt"
};

const DEFAULT_STRICT_MODE = true;

const STRICT_MODE_HOST_WHITELIST = [
  "google.com",
  "google.com.br",
  "bing.com",
  "duckduckgo.com",
  "yahoo.com",
  "youtube.com",
  "github.com",
  "gitlab.com",
  "bitbucket.org",
  "stackoverflow.com",
  "wikipedia.org",
  "reddit.com",
  "twitter.com",
  "x.com",
  "facebook.com",
  "instagram.com",
  "linkedin.com",
  "whatsapp.com",
  "telegram.org",
  "openai.com",
  "chatgpt.com",
  "claude.ai",
  "anthropic.com",
  "cursor.com",
  "cursor.sh",
  "gov.br",
  "globo.com",
  "uol.com.br"
];

const STRICT_HOST_SUBSTRING_KEYWORDS = [
  "aposta",
  "cassino",
  "casino",
  "sportsbook",
  "roleta",
  "roulette",
  "blackjack"
];

const STRICT_HOST_TOKEN_KEYWORDS = [
  "bet",
  "bets",
  "betting",
  "slot",
  "slots",
  "poker"
];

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

function uniqueDomains(domains) {
  return [...new Set(domains.map(normalizeDomain).filter(Boolean))];
}

function getSubresourceRuleForDomain(domain, index) {
  return {
    id: CUSTOM_RULE_BASE_ID + index,
    priority: 3,
    action: { type: "block" },
    condition: {
      requestDomains: [domain],
      resourceTypes: [
        "sub_frame",
        "script",
        "xmlhttprequest",
        "image",
        "media",
        "font",
        "stylesheet",
        "other"
      ]
    }
  };
}

function getStrictRules(startingId) {
  const gamblingKeywordsRegex =
    ".*(cassino|casino|aposta|bets|betting|sportsbook|slot|slots|poker|roleta|roulette|blackjack).*";

  return [
    {
      id: startingId,
      priority: 1,
      action: { type: "block" },
      condition: {
        regexFilter: ".*bet.*",
        resourceTypes: ["sub_frame"]
      }
    },
    {
      id: startingId + 1,
      priority: 1,
      action: { type: "block" },
      condition: {
        regexFilter: gamblingKeywordsRegex,
        resourceTypes: ["sub_frame"]
      }
    }
  ];
}

async function getSettings() {
  const stored = await chrome.storage.sync.get([
    STORAGE_KEYS.customDomains,
    STORAGE_KEYS.strictMode,
    STORAGE_KEYS.protectionEnabled,
    STORAGE_KEYS.disableWaitLevel,
    STORAGE_KEYS.disableUnlockAt
  ]);

  return {
    customDomains: uniqueDomains(stored[STORAGE_KEYS.customDomains] || []),
    strictMode:
      typeof stored[STORAGE_KEYS.strictMode] === "boolean"
        ? stored[STORAGE_KEYS.strictMode]
        : DEFAULT_STRICT_MODE,
    protectionEnabled:
      typeof stored[STORAGE_KEYS.protectionEnabled] === "boolean"
        ? stored[STORAGE_KEYS.protectionEnabled]
        : true,
    disableWaitLevel: Number.isInteger(stored[STORAGE_KEYS.disableWaitLevel])
      ? stored[STORAGE_KEYS.disableWaitLevel]
      : 0,
    disableUnlockAt: Number.isFinite(stored[STORAGE_KEYS.disableUnlockAt])
      ? stored[STORAGE_KEYS.disableUnlockAt]
      : 0
  };
}

async function syncStaticRulesetState(enabled) {
  const currentEnabled = await chrome.declarativeNetRequest.getEnabledRulesets();
  const hasDefault = currentEnabled.includes("default_blocklist");

  if (enabled && !hasDefault) {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: ["default_blocklist"],
      disableRulesetIds: []
    });
    return;
  }

  if (!enabled && hasDefault) {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: [],
      disableRulesetIds: ["default_blocklist"]
    });
  }
}

async function rebuildDynamicRules() {
  const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
  const existingRuleIds = existingRules.map((rule) => rule.id);

  const { customDomains, strictMode, protectionEnabled } = await getSettings();

  await syncStaticRulesetState(protectionEnabled);

  if (customDomains.length > MAX_DYNAMIC_RULES) {
    const trimmed = customDomains.slice(0, MAX_DYNAMIC_RULES);
    await chrome.storage.sync.set({ [STORAGE_KEYS.customDomains]: trimmed });
  }

  if (!protectionEnabled) {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: existingRuleIds,
      addRules: []
    });
    return;
  }

  const finalDomains = customDomains.slice(0, MAX_DYNAMIC_RULES);
  const domainRules = finalDomains.map((domain, index) =>
    getSubresourceRuleForDomain(domain, index)
  );

  const strictRules = strictMode
    ? getStrictRules(CUSTOM_RULE_BASE_ID + MAX_DYNAMIC_RULES + 1)
    : [];

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existingRuleIds,
    addRules: [...domainRules, ...strictRules]
  });
}

function hostMatchesBlockedDomain(host, blockedDomain) {
  return host === blockedDomain || host.endsWith(`.${blockedDomain}`);
}

function isHostWhitelistedForStrictMode(host) {
  return STRICT_MODE_HOST_WHITELIST.some((whitelisted) =>
    host === whitelisted || host.endsWith(`.${whitelisted}`)
  );
}

function getHostTokens(host) {
  return host.split(/[.\-_]/).filter(Boolean);
}

function strictModeMatchesHost(host) {
  for (const keyword of STRICT_HOST_SUBSTRING_KEYWORDS) {
    if (host.includes(keyword)) {
      return true;
    }
  }

  const tokens = getHostTokens(host);
  for (const token of tokens) {
    if (STRICT_HOST_TOKEN_KEYWORDS.includes(token)) {
      return true;
    }
  }

  return false;
}

function shouldBlockTopNavigation(targetUrl, settings) {
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return false;
  }

  const host = parsed.hostname.toLowerCase();

  const mergedDomains = [...DEFAULT_BLOCKED_DOMAINS, ...settings.customDomains];
  const inBlockedDomainList = mergedDomains.some((blockedDomain) =>
    hostMatchesBlockedDomain(host, blockedDomain)
  );

  if (inBlockedDomainList) {
    return true;
  }

  if (!settings.strictMode) {
    return false;
  }

  if (isHostWhitelistedForStrictMode(host)) {
    return false;
  }

  return strictModeMatchesHost(host);
}

chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId !== 0 || details.tabId < 0) {
    return;
  }

  const blockedPageUrlBase = chrome.runtime.getURL(BLOCKED_PAGE_PATH);
  if (details.url.startsWith(blockedPageUrlBase)) {
    return;
  }

  const settings = await getSettings();
  if (!settings.protectionEnabled) {
    return;
  }

  if (!shouldBlockTopNavigation(details.url, settings)) {
    return;
  }

  const blockedUrl = `${blockedPageUrlBase}?url=${encodeURIComponent(details.url)}`;
  await chrome.tabs.update(details.tabId, { url: blockedUrl });
});

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.sync.get([
    STORAGE_KEYS.customDomains,
    STORAGE_KEYS.strictMode,
    STORAGE_KEYS.protectionEnabled,
    STORAGE_KEYS.disableWaitLevel,
    STORAGE_KEYS.disableUnlockAt
  ]);

  const initialPayload = {};

  if (!Array.isArray(existing[STORAGE_KEYS.customDomains])) {
    initialPayload[STORAGE_KEYS.customDomains] = [];
  }

  if (typeof existing[STORAGE_KEYS.strictMode] !== "boolean") {
    initialPayload[STORAGE_KEYS.strictMode] = DEFAULT_STRICT_MODE;
  }

  if (typeof existing[STORAGE_KEYS.protectionEnabled] !== "boolean") {
    initialPayload[STORAGE_KEYS.protectionEnabled] = true;
  }

  if (!Number.isInteger(existing[STORAGE_KEYS.disableWaitLevel])) {
    initialPayload[STORAGE_KEYS.disableWaitLevel] = 0;
  }

  if (!Number.isFinite(existing[STORAGE_KEYS.disableUnlockAt])) {
    initialPayload[STORAGE_KEYS.disableUnlockAt] = 0;
  }

  if (Object.keys(initialPayload).length > 0) {
    await chrome.storage.sync.set(initialPayload);
  }

  await rebuildDynamicRules();
});

chrome.runtime.onStartup.addListener(async () => {
  await rebuildDynamicRules();
});

chrome.storage.onChanged.addListener(async (changes, areaName) => {
  if (areaName !== "sync") {
    return;
  }

  if (
    changes[STORAGE_KEYS.customDomains] ||
    changes[STORAGE_KEYS.strictMode] ||
    changes[STORAGE_KEYS.protectionEnabled]
  ) {
    await rebuildDynamicRules();
  }
});

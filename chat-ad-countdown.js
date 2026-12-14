(function () {
  "use strict";

  const limits = { search: 3, block: 3, private: 5 };
  const remaining = {};
  const blocked = {};

  function storageKey(kind) {
    return "gaicani_ad_countdown_" + kind;
  }

  function render(kind) {
    for (const badge of document.querySelectorAll('[data-chat-ad-counter="' + kind + '"]')) {
      const compact = badge.classList.contains("chat-ad-button-count");
      badge.textContent = compact ? String(remaining[kind]) : "რეკლამამდე · " + remaining[kind];
      if (compact) badge.setAttribute("aria-label", "რეკლამამდე " + remaining[kind] + " დაჭერა");
      if (blocked[kind] && window.GaicaniAds?.adsEnabled?.() === true) {
        const link = document.createElement("a");
        link.className = "chat-ad-open";
        link.href = window.GaicaniAds.directUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.referrerPolicy = "no-referrer";
        link.textContent = compact ? "↗" : "გახსენი რეკლამა ↗";
        link.setAttribute("aria-label", "გახსენი რეკლამა");
        link.title = "გახსენი რეკლამა";
        badge.append(" · ", link);
      }
    }
  }

  function syncCounterVisibility() {
    const visible = window.GaicaniAds?.adsEnabled?.() === true;
    document.querySelectorAll(".chat-ad-countdown").forEach((badge) => { badge.hidden = !visible; });
  }

  for (const [kind, limit] of Object.entries(limits)) {
    let stored;
    try { stored = Number(sessionStorage.getItem(storageKey(kind))); } catch {}
    remaining[kind] = Number.isInteger(stored) && stored > 0 && stored <= limit ? stored : limit;
    render(kind);
  }

  window.addEventListener("gaicani-ads-eligibility", () => {
    if (window.GaicaniAds?.adsEnabled?.() !== true) {
      for (const kind of Object.keys(blocked)) blocked[kind] = false;
    }
    for (const kind of Object.keys(limits)) render(kind);
    syncCounterVisibility();
  });
  syncCounterVisibility();

  window.GaicaniChatAds = {
    count(kind) {
      if (document.documentElement.dataset.gaicaniAds !== "enabled" || document.documentElement.hasAttribute("data-gaicani-vip") || window.gaicaniAuthUser?.isPro) return;
      if (!Object.hasOwn(limits, kind)) return;
      remaining[kind]--;
      const showAd = remaining[kind] === 0;
      if (showAd) remaining[kind] = limits[kind];
      try { sessionStorage.setItem(storageKey(kind), String(remaining[kind])); } catch {}
      // Called directly by the user's click or send key, so browsers can
      // open the new tab without delaying the chat action.
      if (showAd) blocked[kind] = !window.GaicaniAds.openDirect();
      render(kind);
    },
  };
})();

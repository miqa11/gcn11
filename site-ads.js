(function () {
  "use strict";

  const adUrl = "https://asiafilm.org/4/571e76e282a4fd87910b5d148c88fd3f";
  const html = document.documentElement;
  let adsStarted = false;
  let adsEnabled = false;
  let settingReady = false;

  function enableAds() {
    if (adsStarted) return;
    const template = document.getElementById("gaicani-ad-tags");
    if (!template) return;
    adsStarted = true;
    html.dataset.gaicaniAds = "enabled";
    for (const source of template.content.querySelectorAll("script")) {
      const script = document.createElement("script");
      for (const { name, value } of source.attributes) script.setAttribute(name, value);
      script.textContent = source.textContent;
      document.head.appendChild(script);
    }
  }

  function applySetting(enabled) {
    const wasEnabled = adsEnabled;
    settingReady = true;
    adsEnabled = enabled === true;
    if (adsEnabled) {
      html.dataset.gaicaniAds = "enabled";
      enableAds();
    } else {
      delete html.dataset.gaicaniAds;
      // Third-party scripts cannot be unloaded once they have registered
      // click handlers. Reload this already-open page once to fully clear
      // them; the server setting keeps them from loading again.
      if (wasEnabled && adsStarted) window.location.reload();
    }
    window.gaicaniAdsEligibility = { adsAllowed: adsEnabled, isGuest: false, sessionAdFree: false, vipUntil: 0 };
    window.gaicaniAdEligibilityReady = true;
    window.dispatchEvent(new Event("gaicani-ads-eligibility"));
  }

  async function refreshSetting() {
    try {
      const response = await fetch("/api/site-ads-status", { cache: "no-store", credentials: "same-origin" });
      if (!response.ok) throw new Error("ad setting unavailable");
      const data = await response.json();
      applySetting(data.enabled === true);
    } catch {
      // Fail closed: if the site setting cannot be checked, don't load ads.
      applySetting(false);
    }
  }

  function openDirect() {
    let popup;
    try {
      // Open synchronously during the click so browsers treat it as user-initiated.
      popup = window.open("about:blank", "_blank");
      if (!popup) return false;
      popup.opener = null;
      const link = popup.document.createElement("a");
      link.href = adUrl;
      link.rel = "noreferrer";
      link.referrerPolicy = "no-referrer";
      popup.document.body.appendChild(link);
      link.click();
      return true;
    } catch {
      try { popup?.close(); } catch {}
      return false;
    }
  }

  // Preserve compatibility for existing VIP UI callbacks; VIP no longer
  // changes ad delivery.
  window.GaicaniAds = {
    directUrl: adUrl,
    adsEnabled: () => settingReady && adsEnabled,
    openDirect: () => settingReady && adsEnabled ? openDirect() : false,
    setVip() {},
    setGuestVip() {},
  };
  window.gaicaniAdsEligibility = { adsAllowed: false, isGuest: false, sessionAdFree: false, vipUntil: 0 };
  window.gaicaniAdEligibilityReady = false;
  refreshSetting();
  window.setInterval(refreshSetting, 10_000);
})();

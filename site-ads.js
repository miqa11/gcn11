(function () {
  "use strict";

  const adUrl = "https://asiafilm.org/4/571e76e282a4fd87910b5d148c88fd3f";
  const html = document.documentElement;
  let adsStarted = false;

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
  window.GaicaniAds = { directUrl: adUrl, openDirect, setVip() {}, setGuestVip() {} };
  window.gaicaniAdsEligibility = { adsAllowed: true, isGuest: false, sessionAdFree: false, vipUntil: 0 };
  window.gaicaniAdEligibilityReady = true;
  window.dispatchEvent(new Event("gaicani-ads-eligibility"));
  enableAds();
})();

(async function () {
  "use strict";

  const adUrl = "https://asiafilm.org/4/571e76e282a4fd87910b5d148c88fd3f";
  const guestVipStorageKey = "gaicani_guest_vip_until";
  function openAd() {
    let popup;
    try {
      // Open synchronously during the click so the browser treats it as a user action.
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

  const html = document.documentElement;
  let liveVip;
  let eligibilityResolved = false;
  let adsStarted = false;
  try {
    const savedVipUntil = Number(localStorage.getItem(guestVipStorageKey)) || 0;
    if (savedVipUntil > Date.now()) {
      window.gaicaniGuestVip = true;
      liveVip = true;
      html.setAttribute("data-gaicani-vip", "");
    } else localStorage.removeItem(guestVipStorageKey);
  } catch {}
  function enableAds() {
    if (liveVip === true || adsStarted) return;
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

  function setVip(isVip) {
    const wasVip = liveVip === true || html.hasAttribute("data-gaicani-vip");
    liveVip = !!isVip;
    html.toggleAttribute("data-gaicani-vip", liveVip);
    if (wasVip && !liveVip && eligibilityResolved) enableAds();
  }

  function setGuestVip(isVip, vipUntil = 0) {
    const until = Number(vipUntil) || 0;
    const active = !!isVip && until > Date.now();
    window.gaicaniGuestVip = active;
    try {
      if (active) localStorage.setItem(guestVipStorageKey, String(until));
      else localStorage.removeItem(guestVipStorageKey);
    } catch {}
    setVip(active);
  }

  window.GaicaniAds = {
    directUrl: adUrl,
    openDirect: openAd,
    setVip,
    setGuestVip,
  };

  // Use the server's guest wallet cookie as the source of truth, so a guest's
  // ad-free reward survives page changes without relying on a registered token.
  let token = "";
  try { token = localStorage.getItem("gaicani_auth_token") || ""; } catch {}
  try {
    const headers = token ? { Authorization: "Bearer " + token } : {};
    const response = await fetch("/api/ads/eligibility", { headers, cache: "no-store" });
    if (!response.ok) {
      eligibilityResolved = true;
      if (!token) enableAds();
      return;
    }
    const { adsAllowed, isGuest, vipUntil } = await response.json();
    eligibilityResolved = true;
    if (isGuest) setGuestVip(adsAllowed !== true, vipUntil);
    else {
      setGuestVip(false, 0);
      setVip(adsAllowed !== true);
    }
    if (adsAllowed === true && liveVip !== true) enableAds();
  } catch {
    eligibilityResolved = true;
    if (!token && liveVip !== true) enableAds();
  }
})();

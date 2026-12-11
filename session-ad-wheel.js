(() => {
  "use strict";

  const panel = document.getElementById("sessionAdWheel");
  const fields = document.getElementById("guestIdentityFields");
  if (!panel || !fields) return;

  const disk = document.getElementById("sessionAdWheelDisk");
  const status = document.getElementById("sessionAdWheelStatus");
  const spinButton = document.getElementById("sessionAdWheelSpin");
  const continueButton = document.getElementById("sessionAdWheelContinue");
  const doneKey = "gaicani_ad_wheel_done";
  let currentRotation = 0;
  let spinning = false;

  function storageGet(key) {
    try { return sessionStorage.getItem(key); } catch (_) { return null; }
  }
  function storageSet(key, value) {
    try { sessionStorage.setItem(key, value); } catch (_) {}
  }
  function revealNameFields() { fields.hidden = false; }
  function completeWithoutReward() {
    storageSet(doneKey, "1");
    try { sessionStorage.removeItem("gaicani_ad_wheel_pending"); } catch (_) {}
    window.GaicaniAds?.resolveWheel(false);
    panel.hidden = true;
    revealNameFields();
  }
  function finishSpin(result) {
    const won = !!(result && (result.won || result.sessionAdFree));
    const extraDegrees = won ? 0 : (1 + Math.floor(Math.random() * 4)) * 72;
    const target = currentRotation + 5 * 360 + extraDegrees;
    currentRotation = target;
    disk.style.transform = `rotate(${target}deg)`;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
      spinning = false;
      spinButton.disabled = false;
      revealNameFields();
      if (won) {
        storageSet(doneKey, "1");
        try { sessionStorage.removeItem("gaicani_ad_wheel_pending"); } catch (_) {}
        status.textContent = "🎉 მოიგე! რეკლამები ამ სესიის განმავლობაში გამორთულია.";
        spinButton.hidden = true;
        window.GaicaniAds?.resolveWheel(true);
      } else {
        status.textContent = "✨ ამჯერად არ გამოვიდა — შეგიძლია კიდევ სცადო ან გააგრძელო.";
      }
    }, reducedMotion ? 60 : 4900);
  }

  const alreadyDone = storageGet(doneKey) === "1";
  const pending = window.gaicaniAdWheelPending === true || storageGet("gaicani_ad_wheel_pending") === "1";
  if (!pending || alreadyDone) {
    panel.hidden = true;
    revealNameFields();
    if (!alreadyDone) window.GaicaniAds?.resolveWheel(false);
    return;
  }

  panel.hidden = false;
  fields.hidden = true;
  spinButton.disabled = true;
  status.textContent = "იტვირთება…";

  function applyEligibility() {
    const eligibility = window.gaicaniAdsEligibility;
    if (!eligibility) return;
    if (eligibility.sessionAdFree) {
      storageSet(doneKey, "1");
      try { sessionStorage.removeItem("gaicani_ad_wheel_pending"); } catch (_) {}
      panel.hidden = true;
      revealNameFields();
      window.GaicaniAds?.resolveWheel(true);
      return;
    }
    if (!eligibility.adsAllowed) {
      storageSet(doneKey, "1");
      try { sessionStorage.removeItem("gaicani_ad_wheel_pending"); } catch (_) {}
      panel.hidden = true;
      revealNameFields();
      window.GaicaniAds?.resolveWheel(false);
      return;
    }
    spinButton.disabled = false;
    status.textContent = "მოიგე და რეკლამები ამ სესიისთვის გაითიშება.";
  }
  window.addEventListener("gaicani-ads-eligibility", applyEligibility);
  applyEligibility();

  continueButton.addEventListener("click", completeWithoutReward);
  spinButton.addEventListener("click", async () => {
    if (spinning) return;

    // Open the site's existing direct ad synchronously inside the gesture.
    // If the browser blocks the popup, no wheel attempt is consumed.
    const opened = window.GaicaniAds?.openDirect?.();
    if (!opened) {
      status.textContent = "რეკლამის ფანჯარა ვერ გაიხსნა. დაუშვი ამ საიტის ამომხტარი ფანჯრები და სცადე თავიდან.";
      return;
    }

    spinning = true;
    spinButton.disabled = true;
    status.textContent = "🎡 ბორბალი ტრიალებს…";
    try {
      const response = await fetch("/api/ads/wheel-spin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: "{}",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "spin_failed");
      finishSpin(result);
    } catch (_) {
      spinning = false;
      spinButton.disabled = false;
      status.textContent = "შედეგი ვერ დადგინდა. რეკლამა გაიხსნა — შეგიძლია ცდა ხელახლა დაიწყო ან გააგრძელო.";
      revealNameFields();
    }
  });
})();

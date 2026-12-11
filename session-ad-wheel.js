(() => {
  "use strict";

  const offer = document.getElementById("sessionAdWheelOffer");
  const dialog = document.getElementById("sessionAdWheel");
  const fields = document.getElementById("guestIdentityFields");
  const saveNameButton = document.getElementById("saveNameBtn");
  if (!offer || !dialog || !fields) return;

  const disk = document.getElementById("sessionAdWheelDisk");
  const status = document.getElementById("sessionAdWheelStatus");
  const spinButton = document.getElementById("sessionAdWheelSpin");
  const closeButton = document.getElementById("sessionAdWheelClose");
  const wonKey = "gaicani_ad_wheel_won";
  let currentRotation = 0;
  let spinning = false;
  let settled = false;

  function storageGet(key) {
    try { return sessionStorage.getItem(key); } catch (_) { return null; }
  }
  function storageSet(key, value) {
    try { sessionStorage.setItem(key, value); } catch (_) {}
  }
  function clearPendingFlag() {
    try { sessionStorage.removeItem("gaicani_ad_wheel_pending"); } catch (_) {}
  }
  function closeDialog() {
    if (dialog.open) dialog.close();
    else dialog.removeAttribute("open");
  }
  function completeWithoutReward() {
    if (settled || spinning) return;
    // Leaving the offer only releases this page's ad hold; it remains
    // available to reopen until the session actually wins.
    clearPendingFlag();
    window.GaicaniAds?.resolveWheel(false);
    closeDialog();
  }
  function finishSpin(result) {
    const won = !!(result && (result.won || result.sessionAdFree));
    // Each of the five slices is 72°. Choose the final slice relative to the
    // wheel's accumulated rotation; otherwise a second spin can visually land
    // on the previous slice even though the server returned a different result.
    const winningOffset = 0;
    const losingOffset = (1 + Math.floor(Math.random() * 4)) * 72;
    const desiredOffset = won ? winningOffset : losingOffset;
    const baseRotation = currentRotation + 5 * 360;
    const currentOffset = ((baseRotation % 360) + 360) % 360;
    const extraDegrees = (desiredOffset - currentOffset + 360) % 360;
    const target = baseRotation + extraDegrees;
    currentRotation = target;
    disk.style.transform = `rotate(${target}deg)`;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
      spinning = false;
      spinButton.disabled = false;
      closeButton.disabled = false;
      if (won) {
        settled = true;
        storageSet(wonKey, "1");
        clearPendingFlag();
        status.textContent = "🎉 მოიგე! რეკლამები ამ სესიის განმავლობაში გამორთულია.";
        spinButton.hidden = true;
        offer.hidden = true;
        window.GaicaniAds?.resolveWheel(true);
        closeDialog();
      } else {
        status.textContent = "✨ ამჯერად არ გამოვიდა — შეგიძლია კიდევ სცადო.";
      }
    }, reducedMotion ? 60 : 4900);
  }

  const alreadyWon = storageGet(wonKey) === "1";
  const pending = window.gaicaniAdWheelPending === true || storageGet("gaicani_ad_wheel_pending") === "1";
  fields.hidden = false;
  offer.hidden = true;
  if (!pending || alreadyWon) {
    if (!alreadyWon) window.GaicaniAds?.resolveWheel(false);
    return;
  }
  offer.hidden = false;
  spinButton.disabled = true;
  status.textContent = "სესიის სტატუსი მოწმდება…";

  function applyEligibility() {
    if (settled) return;
    const eligibility = window.gaicaniAdsEligibility;
    if (!eligibility) return;
    if (eligibility.sessionAdFree) {
      settled = true;
      storageSet(wonKey, "1");
      clearPendingFlag();
      offer.hidden = true;
      window.GaicaniAds?.resolveWheel(true);
      return;
    }
    if (!eligibility.adsAllowed) {
      settled = true;
      storageSet(wonKey, "1");
      clearPendingFlag();
      offer.hidden = true;
      window.GaicaniAds?.resolveWheel(false);
      return;
    }
    offer.hidden = false;
    spinButton.disabled = false;
    status.textContent = "მოიგე და რეკლამები ამ სესიისთვის გაითიშება.";
  }

  window.addEventListener("gaicani-ads-eligibility", applyEligibility);
  applyEligibility();
  offer.addEventListener("click", () => {
    if (settled) return;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  });
  closeButton.addEventListener("click", completeWithoutReward);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    completeWithoutReward();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) completeWithoutReward();
  });
  saveNameButton?.addEventListener("click", completeWithoutReward);

  spinButton.addEventListener("click", async () => {
    if (spinning || settled) return;

    // Open the site's existing direct ad synchronously inside the gesture.
    // If the browser blocks the popup, no wheel attempt is consumed.
    const opened = window.GaicaniAds?.openDirect?.();
    if (!opened) {
      status.textContent = "რეკლამის ფანჯარა ვერ გაიხსნა. დაუშვი ამ საიტის ამომხტარი ფანჯრები და სცადე თავიდან.";
      return;
    }

    spinning = true;
    spinButton.disabled = true;
    closeButton.disabled = true;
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
      closeButton.disabled = false;
      status.textContent = "შედეგი ვერ დადგინდა. რეკლამა გაიხსნა — შეგიძლია ცდა ხელახლა დაიწყო ან დახურო.";
    }
  });
})();

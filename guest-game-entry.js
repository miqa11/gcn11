(() => {
  "use strict";
  let hasAccount = false, guestName = null;
  try {
    hasAccount = !!(localStorage.getItem("gaicani_auth_token") && localStorage.getItem("gaicani_auth_user"));
    guestName = sessionStorage.getItem("gaicani_guest_username");
  } catch (_) {}
  if (!hasAccount && (!guestName || /^სტუმარი\d{4}$/i.test(guestName))) {
    window.location.replace("/?continue=games");
  }
})();

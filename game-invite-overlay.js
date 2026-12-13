(function () {
  "use strict";

  const games = {
    drawGuess: { title: "დახატე და გამოიცანი", icon: "🎨", page: "/draw-guess.html" },
    poker: { title: "პოკერი", icon: "🃏", page: "/poker.html" },
    chess: { title: "ჭადრაკი", icon: "♟️", page: "/chess.html" },
    checkers: { title: "დამა", icon: "⚪", page: "/checkers.html" },
    joker: { title: "ჯოკერი", icon: "🃏", page: "/joker.html" },
    imposter: { title: "იმპოსტერი", icon: "🕵️", page: "/imposter.html" },
    blackjack: { title: "ბლექჯეკი", icon: "🂡", page: "/blackjack.html" },
    bura: { title: "ბურა", icon: "♠️", page: "/bura.html" },
    nardi: { title: "ნარდი", icon: "🎲", page: "/nardi.html" },
  };
  const path = location.pathname.toLowerCase();
  const currentGame = Object.keys(games).find(key => games[key].page === path);
  const bound = new WeakSet();
  let closeTimer = 0;

  function hideInvite() {
    clearTimeout(closeTimer);
    document.getElementById("gameInviteOverlay")?.remove();
  }

  function showInvite(socket, game, data) {
    hideInvite();
    const panel = document.createElement("section");
    panel.id = "gameInviteOverlay";
    panel.dataset.room = String(data.roomId || "");
    panel.setAttribute("role", "alertdialog");
    panel.setAttribute("aria-live", "assertive");
    panel.innerHTML = `
      <div class="gio-card">
        <div class="gio-title"><span>${game.icon}</span><span></span></div>
        <div class="gio-actions">
          <button type="button" class="gio-accept">მიღება</button>
          <button type="button" class="gio-decline">უარი</button>
        </div>
      </div>`;
    panel.querySelector(".gio-title span:last-child").textContent = `${data.fromUsername || "მოთამაშე"} გიწვევს თამაშში: ${game.title}`;
    panel.querySelector(".gio-accept").addEventListener("click", () => {
      hideInvite();
      location.assign(`${game.page}?room=${encodeURIComponent(data.roomId || "")}`);
    });
    panel.querySelector(".gio-decline").addEventListener("click", () => {
      hideInvite();
      socket.emit(`${game.key}:declineInvite`, { roomId: data.roomId });
    });
    document.body.appendChild(panel);
    closeTimer = setTimeout(hideInvite, 60_000);
  }

  function injectStyles() {
    if (document.getElementById("gameInviteOverlayStyles")) return;
    const style = document.createElement("style");
    style.id = "gameInviteOverlayStyles";
    style.textContent = `
      #gameInviteOverlay{position:fixed;z-index:2147483000;inset:max(12px,env(safe-area-inset-top)) 12px auto;display:flex;justify-content:center;pointer-events:none}
      #gameInviteOverlay .gio-card{pointer-events:auto;width:min(100%,460px);padding:14px;border:1px solid rgba(227,194,117,.55);border-radius:16px;background:rgba(22,17,39,.97);color:#fff;box-shadow:0 14px 45px #0008;font:600 15px/1.4 system-ui,sans-serif}
      #gameInviteOverlay .gio-title{display:flex;align-items:center;gap:10px;margin-bottom:12px}
      #gameInviteOverlay .gio-title span:first-child{font-size:1.4rem}
      #gameInviteOverlay .gio-actions{display:flex;gap:8px}
      #gameInviteOverlay button{flex:1;min-height:42px;border:0;border-radius:10px;font:700 14px system-ui,sans-serif;cursor:pointer}
      #gameInviteOverlay .gio-accept{background:#8752ed;color:#fff}
      #gameInviteOverlay .gio-decline{background:#302a40;color:#eee}
    `;
    document.head.appendChild(style);
  }

  function bind(socket) {
    if (!socket || bound.has(socket)) return;
    bound.add(socket);
    injectStyles();
    for (const [key, game] of Object.entries(games)) {
      game.key = key;
      if (key === currentGame) continue; // This page already renders its own invitation.
      socket.on(`${key}:invited`, data => showInvite(socket, game, data || {}));
      if (key === "bura" || key === "nardi") {
        socket.on(`${key}:inviteClosed`, ({ roomId } = {}) => {
          if (document.getElementById("gameInviteOverlay")?.dataset.room === String(roomId || "")) hideInvite();
        });
      }
    }
  }

  // Add a live name filter to each lobby's existing selectable player list.
  function addNameSearch(list) {
    if (!list || list.dataset.inviteSearchReady === "1") return;
    list.dataset.inviteSearchReady = "1";
    const input = document.createElement("input");
    input.type = "search";
    input.className = "game-invite-search";
    input.placeholder = "მოძებნე მოთამაშე სახელით...";
    input.setAttribute("aria-label", "მოძებნე მოთამაშე სახელით");
    input.autocomplete = "off";
    input.style.cssText = "box-sizing:border-box;width:100%;margin:0 0 8px;padding:10px 12px;border:1px solid rgba(227,194,117,.38);border-radius:10px;background:rgba(12,10,24,.72);color:inherit;font:inherit;";
    list.before(input);
    const filter = () => {
      const query = input.value.trim().toLocaleLowerCase();
      for (const row of list.children) {
        const isEmpty = /empty|no-users|no-friends/i.test(row.className || "");
        row.hidden = !!query && (isEmpty || !row.textContent.toLocaleLowerCase().includes(query));
      }
    };
    input.addEventListener("input", filter);
    new MutationObserver(filter).observe(list, { childList: true, subtree: true });
  }

  function initSearch() {
    ["onlineFriendsList", "inviteList", "inviteMoreList"].forEach(id => addNameSearch(document.getElementById(id)));
  }

  window.addEventListener("gaicani:game-socket", event => bind(event.detail));
  if (window.gaicaniGameSocket) bind(window.gaicaniGameSocket);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initSearch, { once: true });
  else initSearch();
})();

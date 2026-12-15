/* WhatsApp-style chat. Messages are shown for 24 hours. With a Supabase project set in
   chat.config.js, everyone sees the same messages; without one, they stay on this device. */
(() => {
  const cfg = window.CHAT_CONFIG || {};
  const LIVE = !!(cfg.url && cfg.anonKey);
  const TABLE = cfg.table || "messages";
  const DAY = 24 * 60 * 60 * 1000;
  const MAX = 300;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  };

  // a random id for this browser, so your own messages sit on the right
  let me = store.get("chat-me");
  if (!me) { me = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set("chat-me", me); }
  let name = store.get("chat-name") || "";
  let messages = [];
  let lastSend = 0;

  const status = text => { $("chatStatus").textContent = text; };
  const time = iso => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  /* ---------- storage: the server when set up, otherwise this device ---------- */
  const headers = () => ({ apikey: cfg.anonKey, Authorization: `Bearer ${cfg.anonKey}` });

  async function fetchLive() {
    const since = new Date(Date.now() - DAY).toISOString();
    const url = `${cfg.url}/rest/v1/${TABLE}?select=name,text,sender,created_at`
      + `&created_at=gte.${encodeURIComponent(since)}&order=created_at.asc&limit=300`;
    const res = await fetch(url, { headers: headers() });
    if (!res.ok) throw new Error(`read ${res.status}`);
    return res.json();
  }

  async function postLive(row) {
    const res = await fetch(`${cfg.url}/rest/v1/${TABLE}`, {
      method: "POST",
      headers: { ...headers(), "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row),
    });
    if (!res.ok) throw new Error(`post ${res.status}`);
  }

  function localMessages() {
    let list = [];
    try { list = JSON.parse(store.get("chat-local") || "[]"); } catch {}
    list = list.filter(m => Date.now() - Date.parse(m.created_at) < DAY);
    store.set("chat-local", JSON.stringify(list));
    return list;
  }

  function addLocal(row) {
    const list = localMessages();
    list.push(row);
    store.set("chat-local", JSON.stringify(list));
  }

  /* ---------- screen ---------- */
  function render() {
    const log = $("log");
    const now = Date.now();
    const shown = messages.filter(m => now - Date.parse(m.created_at) < DAY);
    log.innerHTML = shown.length
      ? shown.map(m => `<div class="msg${m.sender === me ? " msg--me" : ""}">
          <small>${esc(m.name)}</small><p>${esc(m.text)}</p><time>${esc(time(m.created_at))}</time>
        </div>`).join("")
      : `<p class="chat__empty">No messages yet. Say hi.</p>`;
    log.scrollTop = log.scrollHeight;
  }

  async function refresh() {
    try {
      messages = LIVE ? await fetchLive() : localMessages();
      status(LIVE ? "everyone · live" : "this device only");
    } catch {
      status("offline · trying again");
    }
    render();
  }

  function rename() {
    const typed = prompt("Your name (max 20 letters)", name);
    const clean = (typed || "").trim().slice(0, 20);
    if (clean) { name = clean; store.set("chat-name", name); }
    return name;
  }

  $("renameBtn").addEventListener("click", rename);

  $("form").addEventListener("submit", async e => {
    e.preventDefault();
    const text = $("text").value.trim().slice(0, MAX);
    if (!text) return;
    if (Date.now() - lastSend < 2000) { status("slow down a little"); return; }
    if (!name && !rename()) return;
    lastSend = Date.now();
    $("text").value = "";
    try {
      if (LIVE) await postLive({ name, text, sender: me });
      else addLocal({ name, text, sender: me, created_at: new Date().toISOString() });
      await refresh();
    } catch {
      $("text").value = text;
      status("could not send · try again");
    }
  });

  // on this device only: other tabs update too
  addEventListener("storage", e => { if (!LIVE && e.key === "chat-local") refresh(); });

  refresh();
  setInterval(refresh, 3000);
})();

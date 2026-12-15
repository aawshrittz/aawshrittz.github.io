/* Osaragi page chat tab. Friends sign in with their name and password (see chat-members.js),
   then chat. Messages vanish after 24 hours. With a Supabase project set in chat.config.js,
   everyone sees the same messages; without one, they stay on this device. */
(() => {
  const cfg = window.CHAT_CONFIG || {};
  const LIVE = !!(cfg.url && cfg.anonKey);
  const TABLE = cfg.table || "messages";
  const DAY = 24 * 60 * 60 * 1000;
  const MAX = 300;
  const members = window.CHAT_MEMBERS || [];
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
    del: k => { try { localStorage.removeItem(k); } catch {} },
  };

  let me = store.get("chat-me");
  if (!me) { me = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set("chat-me", me); }
  let user = null;            // the signed-in member's name
  let messages = [];
  let lastSend = 0;

  const status = text => { $("chatStatus").textContent = text; };
  const time = iso => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const member = name => members.find(m => m.name.toLowerCase() === String(name).trim().toLowerCase());

  async function sha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  }

  /* ---------- sign in ---------- */
  function setUser(name) {
    user = name;
    if (name) store.set("chat-user", name); else store.del("chat-user");
    $("chatWho").textContent = name ? `hi, ${name}` : "Chat";
    $("chatSignIn").hidden = !!name;
    $("chatOut").hidden = !name;
    $("chatForm").hidden = !name;
    status(name ? (LIVE ? "live" : "this device only") : "sign in to chat");
  }

  function openSignIn() {
    $("signErr").textContent = "";
    $("signPass").value = "";
    $("signin").showModal();
    $("signName").focus();
  }

  $("chatSignIn").addEventListener("click", openSignIn);
  $("chatOut").addEventListener("click", () => setUser(null));
  $("signCancel").addEventListener("click", () => $("signin").close());

  $("signForm").addEventListener("submit", async e => {
    e.preventDefault();
    const m = member($("signName").value);
    const ok = m && (await sha256($("signPass").value)) === m.hash;
    if (!ok) { $("signErr").textContent = "not quite, check your name and password"; return; }
    $("signin").close();
    setUser(m.name);
    refresh();
  });

  /* ---------- storage ---------- */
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
    const log = $("chatLog");
    const now = Date.now();
    const shown = messages.filter(m => now - Date.parse(m.created_at) < DAY);
    log.innerHTML = shown.length
      ? shown.map(m => `<div class="msg${m.sender === me ? " msg--me" : ""}">
          <small>${esc(m.name)}</small><p>${esc(m.text)}</p><time>${esc(time(m.created_at))}</time>
        </div>`).join("")
      : `<p class="chat__empty">!! say hi</p>`;
    log.scrollTop = log.scrollHeight;
  }

  async function refresh() {
    if (!user) return;
    try {
      messages = LIVE ? await fetchLive() : localMessages();
      status(LIVE ? "live" : "this device only");
    } catch {
      status("offline · trying again");
    }
    render();
  }

  $("chatForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!user) { openSignIn(); return; }
    const text = $("chatText").value.trim().slice(0, MAX);
    if (!text) return;
    if (Date.now() - lastSend < 2000) { status("slow down a little"); return; }
    lastSend = Date.now();
    $("chatText").value = "";
    try {
      if (LIVE) await postLive({ name: user, text, sender: me });
      else addLocal({ name: user, text, sender: me, created_at: new Date().toISOString() });
      await refresh();
    } catch {
      $("chatText").value = text;
      status("could not send · try again");
    }
  });

  addEventListener("storage", e => { if (!LIVE && e.key === "chat-local") refresh(); });

  // restore the last signed-in member, if still on the list
  const saved = store.get("chat-user");
  setUser(saved && member(saved) ? member(saved).name : null);
  refresh();
  setInterval(refresh, 3000);
})();

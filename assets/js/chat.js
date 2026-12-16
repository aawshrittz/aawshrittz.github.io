/* Osaragi page chat tab. Friends sign in with name and password (chat-members.js).
   Messages: text, voice notes, photos and replies. Everything is kept for a week.
   With Supabase set in chat.config.js, everyone sees the same messages; otherwise they stay on this device. */
(() => {
  const cfg = window.CHAT_CONFIG || {};
  const LIVE = !!(cfg.url && cfg.anonKey);
  const TABLE = cfg.table || "messages";
  const BUCKET = "chat-media";
  const WEEK = 7 * 24 * 60 * 60 * 1000;   // messages and photos are kept for a week
  const ONLINE_MS = 60 * 1000;            // seen in the last minute = online
  const TYPING_MS = 5 * 1000;             // typed in the last 5 seconds = typing
  const MAX_TEXT = 300;
  const MAX_VOICE_MS = 60000;
  const members = window.CHAT_MEMBERS || [];
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
    del: k => { try { localStorage.removeItem(k); } catch {} },
  };

  let me = store.get("chat-me");
  if (!me) { me = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set("chat-me", me); }
  let user = null;
  let messages = [];
  let replyTo = null;      // the message being replied to
  let lastSend = 0;
  let recorder = null, chunks = [], recStart = 0, recTimer = null;

  const status = text => { $("chatStatus").textContent = text; };
  const time = iso => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const member = name => members.find(m => m.name.toLowerCase() === String(name).trim().toLowerCase());
  const busy = () => !!recorder;

  async function sha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  }

  /* ---------- sign in ---------- */
  function setUser(name) {
    user = name;
    if (name) store.set("chat-user", name); else store.del("chat-user");
    if (name && LIVE) { touchPresence(); refreshPresence(); }
    $("chatWho").textContent = name ? `hi, ${name}` : "Chat";
    $("chatSignIn").hidden = !!name;
    $("chatOut").hidden = !name;
    $("chatForm").hidden = !name;
    status(name ? (LIVE ? "live" : "this device only") : "sign in to chat");
  }

  function openSignIn() {
    $("signErr").textContent = "";
    $("signPass").value = "";
    $("signPass").type = "password";
    $("signShow").textContent = "show";
    $("signShow").setAttribute("aria-pressed", "false");
    $("signin").showModal();
    $("signName").focus();
  }

  $("chatSignIn").addEventListener("click", openSignIn);
  $("chatOut").addEventListener("click", () => setUser(null));
  $("signCancel").addEventListener("click", () => $("signin").close());
  // show or hide the password while typing, so a typo is easy to spot
  $("signShow").addEventListener("click", () => {
    const show = $("signPass").type === "password";
    $("signPass").type = show ? "text" : "password";
    $("signShow").textContent = show ? "hide" : "show";
    $("signShow").setAttribute("aria-pressed", String(show));
    $("signPass").focus();
  });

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
  const SELECT = "select=id,name,text,sender,created_at,kind,media_url,reply_name,reply_preview";

  async function fetchLive() {
    const since = new Date(Date.now() - WEEK).toISOString();
    const url = `${cfg.url}/rest/v1/${TABLE}?${SELECT}&created_at=gte.${encodeURIComponent(since)}&order=created_at.asc&limit=300`;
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

  /* ---------- presence: who is online, typing, or last seen ---------- */
  async function touchPresence(extra = {}) {
    if (!LIVE || !user) return;
    try {
      await fetch(`${cfg.url}/rest/v1/presence?on_conflict=name`, {
        method: "POST",
        headers: { ...headers(), "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ name: user, last_seen: new Date().toISOString(), ...extra }),
      });
    } catch {}
  }

  async function fetchPresence() {
    const res = await fetch(`${cfg.url}/rest/v1/presence?select=name,last_seen,typing_at`, { headers: headers() });
    if (!res.ok) throw new Error(`presence ${res.status}`);
    return res.json();
  }

  function ago(ms) {
    const m = Math.round(ms / 60000);
    if (m < 60) return `${Math.max(m, 1)} min ago`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} h ago`;
    return `${Math.round(h / 24)} d ago`;
  }

  let presence = [];
  function renderPresence() {
    const el = $("chatPresence");
    if (!user || !LIVE) { el.hidden = true; return; }
    const now = Date.now();
    const byName = Object.fromEntries(presence.map(p => [p.name, p]));
    const parts = members.map(m => {
      const p = byName[m.name];
      if (p && p.typing_at && now - Date.parse(p.typing_at) < TYPING_MS) return `<span class="pres pres--typing">${esc(m.name)} is typing…</span>`;
      if (p && now - Date.parse(p.last_seen) < ONLINE_MS) return `<span class="pres pres--on">● ${esc(m.name)} online</span>`;
      if (p) return `<span class="pres">${esc(m.name)} · last seen ${ago(now - Date.parse(p.last_seen))}</span>`;
      return `<span class="pres">${esc(m.name)} · not seen yet</span>`;
    });
    el.innerHTML = parts.join(" ");
    el.hidden = false;
  }

  async function refreshPresence() {
    if (!user || !LIVE) return;
    try { presence = await fetchPresence(); } catch {}
    renderPresence();
  }

  let typingSent = 0;
  $("chatText").addEventListener("input", () => {
    if (!user || Date.now() - typingSent < 2000) return;
    typingSent = Date.now();
    touchPresence({ typing_at: new Date().toISOString() });
  });

  async function uploadLive(blob, ext) {
    const path = `${me}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const res = await fetch(`${cfg.url}/storage/v1/object/${BUCKET}/${path}`, {
      method: "POST",
      headers: { ...headers(), "Content-Type": blob.type, "x-upsert": "false" },
      body: blob,
    });
    if (!res.ok) throw new Error(`upload ${res.status}`);
    return `${cfg.url}/storage/v1/object/public/${BUCKET}/${path}`;
  }

  // on this device only: media is kept as a data URL (small, so it fits in local storage)
  const blobToDataURL = blob => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });

  function localMessages() {
    let list = [];
    try { list = JSON.parse(store.get("chat-local") || "[]"); } catch {}
    list = list.filter(m => Date.now() - Date.parse(m.created_at) < WEEK);
    store.set("chat-local", JSON.stringify(list));
    return list;
  }

  function addLocal(row) {
    const list = localMessages();
    list.push({ ...row, id: Math.random().toString(36).slice(2) });
    try { store.set("chat-local", JSON.stringify(list)); }
    catch { throw new Error("storage full"); }
  }

  /* ---------- screen ---------- */
  function bodyOf(m) {
    if (m.kind === "voice" && m.media_url) return `<audio controls preload="metadata" src="${esc(m.media_url)}"></audio>
      <a class="msg__dl" href="${esc(m.media_url)}" target="_blank" rel="noopener">open voice note</a>`;
    if (m.kind === "photo" && m.media_url) return `<img class="msg__photo" loading="lazy" src="${esc(m.media_url)}" alt="photo from ${esc(m.name)}">`;
    return "";
  }

  let lastHtml = "";
  function render() {
    const log = $("chatLog");
    const now = Date.now();
    const shown = messages.filter(m => now - Date.parse(m.created_at) < WEEK);
    const html = shown.length
      ? shown.map(m => `<div class="msg${m.sender === me ? " msg--me" : ""}" data-id="${esc(m.id)}">
          <small>${esc(m.name)}</small>
          ${m.reply_preview ? `<blockquote class="msg__reply"><b>${esc(m.reply_name)}</b> ${esc(m.reply_preview)}</blockquote>` : ""}
          ${bodyOf(m)}${m.text ? `<p>${esc(m.text)}</p>` : ""}
          <time>${esc(time(m.created_at))}</time>
          <button type="button" class="msg__reply-btn" data-reply="${esc(m.id)}" aria-label="Reply">↩</button>
        </div>`).join("")
      : `<p class="chat__empty">!! say hi</p>`;
    // redraw only when something changed, and keep the reader's place unless they were at the bottom
    if (html === lastHtml) return;
    lastHtml = html;
    const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
    const keep = log.scrollTop;
    log.innerHTML = html;
    log.scrollTop = atBottom ? log.scrollHeight : keep;
  }

  async function refresh() {
    if (!user) return;
    if (busy()) return;   // do not redraw while a voice note is being recorded
    try {
      messages = LIVE ? await fetchLive() : localMessages();
      status(LIVE ? "live" : "this device only");
    } catch {
      status("offline · trying again");
    }
    render();
  }

  /* ---------- replies ---------- */
  function setReply(m) {
    replyTo = m;
    $("chatReplying").hidden = !m;
    if (m) {
      const preview = m.kind === "voice" ? "🎤 voice note" : m.kind === "photo" ? "📷 photo" : m.text;
      $("chatReplyTxt").textContent = `replying to ${m.name}: ${String(preview).slice(0, 60)}`;
      $("chatText").focus();
    }
  }
  $("chatReplyX").addEventListener("click", () => setReply(null));
  $("chatLog").addEventListener("click", e => {
    const b = e.target.closest("[data-reply]");
    if (!b) return;
    setReply(messages.find(m => String(m.id) === b.dataset.reply) || null);
  });

  // what gets stored with a reply, so the quote still shows after the original is gone
  const replyFields = () => replyTo ? {
    reply_name: replyTo.name,
    reply_preview: replyTo.kind === "voice" ? "🎤 voice note" : replyTo.kind === "photo" ? "📷 photo" : String(replyTo.text).slice(0, 120),
  } : {};

  async function send(fields) {
    const row = { name: user, sender: me, text: "", kind: "text", ...replyFields(), ...fields };
    try {
      if (LIVE) await postLive(row);
      else addLocal({ ...row, created_at: new Date().toISOString() });
      setReply(null);
      await refresh();
    } catch (err) {
      status(err.message === "storage full" ? "too much on this device, try later" : "could not send · try again");
      throw err;
    }
  }

  /* ---------- text ---------- */
  $("chatForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!user) { openSignIn(); return; }
    const text = $("chatText").value.trim().slice(0, MAX_TEXT);
    if (!text) return;
    if (Date.now() - lastSend < 2000) { status("slow down a little"); return; }
    lastSend = Date.now();
    const keep = $("chatText").value;
    $("chatText").value = "";
    try { await send({ text }); }
    catch { $("chatText").value = keep; }
  });

  /* ---------- photos ---------- */
  // shrink to 1280 px and JPEG so phones send quickly and the file stays small
  async function shrinkPhoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = url; });
      const scale = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * scale);
      c.height = Math.round(img.naturalHeight * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return await new Promise(resolve => c.toBlob(resolve, "image/jpeg", 0.8));
    } finally { URL.revokeObjectURL(url); }
  }

  $("chatPhoto").addEventListener("change", async e => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file || !user) return;
    status("sending photo…");
    try {
      const blob = await shrinkPhoto(file);
      const media_url = LIVE ? await uploadLive(blob, "jpg") : await blobToDataURL(blob);
      await send({ kind: "photo", media_url });
    } catch {
      status("could not send photo");
    }
  });

  /* ---------- voice notes ---------- */
  const micBtn = $("chatMic");
  const pickMime = () => ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"]
    .find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || "";

  async function startRec() {
    if (!navigator.mediaDevices || !window.MediaRecorder) { status("voice notes not supported here"); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { status("allow the microphone to send voice notes"); return; }
    const type = pickMime();
    recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    chunks = [];
    recorder.ondataavailable = ev => { if (ev.data.size) chunks.push(ev.data); };
    recorder.onstop = () => finishRec(stream, recorder.mimeType || type || "audio/webm");
    recorder.start();
    recStart = Date.now();
    micBtn.classList.add("is-rec");
    status("recording… tap 🎤 to send");
    recTimer = setTimeout(stopRec, MAX_VOICE_MS);
  }

  function stopRec() {
    clearTimeout(recTimer);
    if (recorder && recorder.state !== "inactive") recorder.stop();
  }

  // decode whatever was recorded and write 16 kHz mono 16-bit WAV (about 2 MB for a minute)
  async function toWav(blob) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    ctx.close();
    const rate = 16000;
    const off = new OfflineAudioContext(1, Math.ceil(decoded.duration * rate), rate);
    const src = off.createBufferSource();
    src.buffer = decoded;
    src.connect(off.destination);
    src.start();
    const pcm = (await off.startRendering()).getChannelData(0);
    const out = new DataView(new ArrayBuffer(44 + pcm.length * 2));
    const put = (o, t) => [...t].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
    put(0, "RIFF"); out.setUint32(4, 36 + pcm.length * 2, true); put(8, "WAVE"); put(12, "fmt ");
    out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
    out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
    put(36, "data"); out.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) {
      const v = Math.max(-1, Math.min(1, pcm[i]));
      out.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
    }
    return new Blob([out], { type: "audio/wav" });
  }

  async function finishRec(stream, mime) {
    stream.getTracks().forEach(t => t.stop());
    const blob = new Blob(chunks, { type: mime });
    const secs = Math.round((Date.now() - recStart) / 1000);
    recorder = null;
    micBtn.classList.remove("is-rec");
    if (blob.size < 1000 || secs < 1) { status("too short, hold it a little longer"); return; }
    status("sending voice note…");
    try {
      // WAV plays in every browser (iPhone Safari cannot play WebM audio)
      const wav = await toWav(blob);
      const media_url = LIVE ? await uploadLive(wav, "wav") : await blobToDataURL(wav);
      await send({ kind: "voice", media_url });
    } catch {
      status("could not send voice note");
    }
  }

  micBtn.addEventListener("click", () => {
    if (!user) { openSignIn(); return; }
    if (recorder) stopRec(); else startRec();
  });

  addEventListener("storage", e => { if (!LIVE && e.key === "chat-local") refresh(); });

  // The chat opens full screen from the Chat tab (#chat) and closes with ✕.
  const section = $("chat");
  const syncFullscreen = () => {
    const on = location.hash === "#chat";
    section.classList.toggle("is-open", on);
    document.body.classList.toggle("chat-open", on);
    if (on) window.scrollTo(0, 0);
  };
  $("chatClose").addEventListener("click", () => {
    history.replaceState(null, "", location.pathname + location.search);
    syncFullscreen();
  });
  addEventListener("hashchange", syncFullscreen);
  syncFullscreen();

  const saved = store.get("chat-user");
  setUser(saved && member(saved) ? member(saved).name : null);
  refresh();
  setInterval(refresh, 3000);
  setInterval(() => { touchPresence(); refreshPresence(); }, 20000);   // I'm online, every 20 s
  setInterval(renderPresence, 5000);                                    // keeps "last seen" ages fresh
})();

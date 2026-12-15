/* Chat box for the AI helper. It sends messages to the proxy, which talks to Groq. */
(() => {
  const cfg = window.AI_CONFIG || {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const history = [];
  let busy = false;
  const picker = $("character");
  const character = () => picker.value;

  const status = text => { $("aiStatus").textContent = text; };
  function add(who, text) {
    const div = document.createElement("div");
    div.className = "msg" + (who === "you" ? " msg--me" : "");
    div.innerHTML = `<small>${who === "you" ? "You" : "AI"}</small><p>${esc(text)}</p>`;
    $("log").appendChild(div);
    $("log").scrollTop = $("log").scrollHeight;
  }

  async function ask(text) {
    history.push({ role: "user", content: text });
    const res = await fetch(cfg.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ character: character(), messages: history.slice(-12) }),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const data = await res.json();
    const reply = String(data.reply || "").slice(0, 4000);
    history.push({ role: "assistant", content: reply });
    return reply;
  }

  $("form").addEventListener("submit", async e => {
    e.preventDefault();
    const text = $("text").value.trim().slice(0, 500);
    if (!text || busy) return;
    if (!cfg.endpoint) { add("ai", "Not connected yet. The site owner still needs to set up the AI proxy."); return; }
    busy = true;
    $("text").value = "";
    add("you", text);
    status("thinking…");
    try {
      add("ai", await ask(text));
      status("ready");
    } catch {
      history.pop();
      $("text").value = text;
      status("could not reach the AI · try again");
    } finally {
      busy = false;
    }
  });
})();

// changing character starts a fresh conversation with that character
picker.addEventListener("change", () => {
  history.length = 0;
  $("log").innerHTML = "";
  add("ai", `Hi! I'm ${picker.options[picker.selectedIndex].text}. What's up?`);
});

/* Games corner: well-known games only.
   Board games draw DOM cells; arcade games draw on a canvas.
   Bots exist only where there is an opponent (Tic-Tac-Toe, Connect Four, Pong).
   Friend battles exist only for the turn-based games (Tic-Tac-Toe, Connect Four). */
(function () {
  const CFG = window.CHAT_CONFIG;
  const $ = (s, r = document) => r.querySelector(s);
  const H = { apikey: CFG.anonKey, Authorization: "Bearer " + CFG.anonKey, "Content-Type": "application/json" };
  const sb = (path, opts = {}) => fetch(`${CFG.url}/rest/v1/${path}`, Object.assign({ headers: H }, opts))
    .then(r => { if (!r.ok) throw new Error(r.status); return r.status === 204 ? null : r.json(); });
  const signedIn = () => { try { return localStorage.getItem("chess-user") || null; } catch (e) { return null; } };
  const bestOf = id => +(localStorage.getItem("games-best-" + id) || 0);
  const keepBest = (id, v) => { if (v > bestOf(id)) localStorage.setItem("games-best-" + id, String(v)); return bestOf(id); };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  // colours for the canvas games; the page itself uses CSS variables (body.dark / body.light)
  const PAL = { dark: { bg: "#120c18", sky: "#1d1530", ink: "#f3e6ff", line: "#3a2a52" }, light: { bg: "#fff6fb", sky: "#c9f7f1", ink: "#2b1a33", line: "#cfc3d8" } };
  let theme = "dark";
  try { theme = localStorage.getItem("games-theme") || "dark"; } catch (e) {}
  const P = () => PAL[theme];
  function setTheme(t) {
    theme = t === "light" ? "light" : "dark";
    try { localStorage.setItem("games-theme", theme); } catch (e) {}
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.classList.toggle("light", theme === "light");
    const b = document.getElementById("theme");
    if (b) b.textContent = theme === "dark" ? "☀ Light" : "🌙 Dark";
  }
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // a row of on-screen buttons under the game
  function toolbar(host, items) {
    const bar = el("div", "toolbar");
    items.forEach(([label, fn, cls]) => { const b = el("button", "btn" + (cls ? " " + cls : ""), label); b.type = "button"; b.onclick = fn; bar.appendChild(b); });
    host.appendChild(bar);
    return bar;
  }
  // arrow pad + swipe, used by Snake and 2048
  function directions(host, onDir) {
    const pad = el("div", "dpad");
    [["▲", "up", 1, 2], ["◀", "left", 2, 1], ["▼", "down", 2, 2], ["▶", "right", 2, 3]].forEach(([label, d, row, col]) => {
      const b = el("button", "btn dir", label); b.type = "button"; b.style.gridRow = row; b.style.gridColumn = col;
      b.onclick = () => onDir(d); pad.appendChild(b);
    });
    host.appendChild(pad);
    return pad;
  }
  function swipe(target, onDir) {
    let sx = 0, sy = 0;
    const down = e => { sx = e.clientX; sy = e.clientY; };
    const up = e => {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      onDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    };
    target.addEventListener("pointerdown", down); target.addEventListener("pointerup", up);
    return () => { target.removeEventListener("pointerdown", down); target.removeEventListener("pointerup", up); };
  }
  // canvas helper: fixed logical size, pointer coordinates converted to it
  function canvasFor(host, w, h) {
    const c = el("canvas"); c.width = w; c.height = h; c.style.aspectRatio = w + " / " + h;
    host.appendChild(c);
    const pos = e => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * w / r.width, y: (e.clientY - r.top) * h / r.height }; };
    return { c, ctx: c.getContext("2d"), pos };
  }
  function frames(fn) {
    let raf = 0, last = 0, running = true;
    const tick = now => { if (!running) return; const dt = Math.min(50, now - (last || now)); last = now; fn(dt); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => { running = false; cancelAnimationFrame(raf); };
  }

  /* ============ Turn-based games (bot or friend battle) ============ */
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const TTT = {
    init: () => ({ b: Array(9).fill(""), turn: 0 }),
    turn: s => s.turn,
    legal: s => s.b.map((v, i) => (v ? null : String(i))).filter(x => x !== null),
    apply: (s, t) => { const b = s.b.slice(); b[+t] = s.turn === 0 ? "X" : "O"; return { b, turn: 1 - s.turn }; },
    over: s => {
      for (const [a, b, c] of LINES) if (s.b[a] && s.b[a] === s.b[b] && s.b[a] === s.b[c]) return { winner: s.b[a] === "X" ? 0 : 1, text: s.b[a] + " made three in a row!" };
      if (s.b.every(Boolean)) return { winner: -1, text: "It's a draw." };
      return null;
    },
    bot: s => {
      // perfect play: minimax on the tiny board
      const score = (st, me) => {
        const o = TTT.over(st);
        if (o) return o.winner === me ? 10 : o.winner === -1 ? 0 : -10;
        const vals = TTT.legal(st).map(t => score(TTT.apply(st, t), me));
        return st.turn === me ? Math.max(...vals) : Math.min(...vals);
      };
      let best = null, bv = -Infinity;
      for (const t of shuffle(TTT.legal(s))) { const v = score(TTT.apply(s, t), s.turn); if (v > bv) { bv = v; best = t; } }
      return best;
    },
    render(host, s, ctx) {
      host.innerHTML = ""; host.className = "board ttt";
      const over = TTT.over(s);
      s.b.forEach((v, i) => {
        const b = el("button", "cell" + (v ? " " + (v === "X" ? "x" : "o") : ""), v);
        b.type = "button";
        b.disabled = !ctx.canMove || !!v;
        b.onclick = () => ctx.onMove(String(i));
        host.appendChild(b);
      });
      void over;
    },
  };

  const C4W = 7, C4H = 6;
  const c4Drop = (s, c) => { const b = s.b.slice(); for (let r = C4H - 1; r >= 0; r--) if (b[r * C4W + c] < 0) { b[r * C4W + c] = s.turn; break; } return { b, turn: 1 - s.turn }; };
  const c4WinAt = (b, r, c) => {
    const v = b[r * C4W + c]; if (v < 0) return false;
    for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
      let n = 1;
      for (const sg of [1, -1]) for (let k = 1; k < 4; k++) { const rr = r + dr * k * sg, cc = c + dc * k * sg; if (rr < 0 || rr >= C4H || cc < 0 || cc >= C4W || b[rr * C4W + cc] !== v) break; n++; }
      if (n >= 4) return true;
    }
    return false;
  };
  const C4 = {
    init: () => ({ b: Array(C4W * C4H).fill(-1), turn: 0, last: -1 }),
    turn: s => s.turn,
    legal: s => { const out = []; for (let c = 0; c < C4W; c++) if (s.b[c] < 0) out.push(String(c)); return out; },
    apply: (s, t) => { const n = c4Drop(s, +t); n.last = +t; return n; },
    over: s => {
      if (s.last >= 0) for (let r = 0; r < C4H; r++) { const c = s.last; if (c4WinAt(s.b, r, c)) return { winner: s.b[r * C4W + c], text: (s.b[r * C4W + c] === 0 ? "Red" : "Yellow") + " connected four!" }; }
      if (!C4.legal(s).length) return { winner: -1, text: "The board is full. It's a draw." };
      return null;
    },
    bot: s => {
      const legal = C4.legal(s).map(Number);
      const landRow = (b, c) => { for (let r = C4H - 1; r >= 0; r--) if (b[r * C4W + c] < 0) return r; return -1; };
      // 1. a move that wins now, 2. a move that blocks the friend's win, 3. centre first
      const wins = (side, c) => {
        const st = { b: s.b, turn: side };
        const n = c4Drop(st, c); const r = landRow(s.b, c);
        return r >= 0 && c4WinAt(n.b, r, c);
      };
      const mine = legal.find(c => wins(s.turn, c));
      if (mine !== undefined) return String(mine);
      const block = legal.find(c => wins(1 - s.turn, c));
      if (block !== undefined) return String(block);
      const order = [3, 2, 4, 1, 5, 0, 6].filter(c => legal.includes(c));
      return String(order[0]);
    },
    render(host, s, ctx) {
      host.innerHTML = ""; host.className = "board c4";
      const legal = ctx.canMove ? C4.legal(s).map(Number) : [];
      for (let r = 0; r < C4H; r++) for (let c = 0; c < C4W; c++) {
        const v = s.b[r * C4W + c];
        const b = el("button", "disc" + (v === 0 ? " red" : v === 1 ? " yellow" : ""));
        b.type = "button";
        b.disabled = !legal.includes(c);
        b.onclick = () => ctx.onMove(String(c));
        host.appendChild(b);
      }
    },
  };

  // Runs a turn-based game against the bot (api.mode "bot") or a friend (api.mode "friend" with a room).
  function runTurn(def, host, api, room) {
    let S = def.init(), moves = [], busy = false, stopped = false, poll = null;
    const botMode = api.mode === "bot";
    const me = room && room.role === "guest" ? 1 : 0;
    const canPlayNow = () => botMode || (room && room.guest);

    function refresh() {
      if (stopped) return;
      const over = def.over(S);
      const myTurn = def.turn(S) === me;
      def.render(host, S, { canMove: !over && myTurn && !busy && !!canPlayNow(), onMove });
      if (over) {
        const outcome = over.winner === -1 ? "draw" : over.winner === me ? "win" : "lose";
        api.end(over.text, outcome);
        return;
      }
      if (botMode) api.status(myTurn ? "Your turn." : "The bot is thinking…");
      else if (!room.guest) api.status("Waiting for your friend to open the link…");
      else api.status(myTurn ? "Your turn." : "Your friend's turn…");
    }
    function play(t) { S = def.apply(S, t); moves.push(t); }
    function onMove(t) {
      if (stopped || busy || def.over(S) || def.turn(S) !== me || !def.legal(S).includes(t)) return;
      const before = moves.join(" ");
      play(t);
      if (botMode) {
        busy = true; refresh();
        setTimeout(() => {
          busy = false;
          if (stopped) return;
          if (!def.over(S)) play(def.bot(S));
          refresh();
        }, 450);
        return;
      }
      refresh();
      sendMove(before, moves.join(" "));
    }
    async function sendMove(before, after) {
      try {
        const rows = await sb(`game_rooms?code=eq.${room.code}&moves=eq.${encodeURIComponent(before)}`, {
          method: "PATCH", headers: Object.assign({ Prefer: "return=representation" }, H),
          body: JSON.stringify({ moves: after, status: "playing", updated_at: new Date().toISOString() }) });
        if (!rows.length) await sync();
      } catch (e) { await sync(); }
    }
    function replay(str) {
      S = def.init(); moves = [];
      for (const t of str.split(" ").filter(Boolean)) if (def.legal(S).includes(t) && !def.over(S)) play(t);
    }
    async function sync() {
      if (stopped || !room) return;
      try {
        const rows = await sb(`game_rooms?code=eq.${room.code}&select=*`);
        const r = rows && rows[0];
        if (!r) return;
        room.guest = r.guest;
        const str = (r.moves || "");
        if (str !== moves.join(" ")) replay(str);
        refresh();
      } catch (e) { /* try again on the next tick */ }
    }
    if (room) poll = setInterval(sync, 1500);
    refresh();
    if (room) sync();
    return () => { stopped = true; if (poll) clearInterval(poll); };
  }

  /* ============ Arcade and puzzle games (solo, or bot for Pong) ============ */
  function runSnake(host, api) {
    const N = 16, cell = 20;
    const cv = canvasFor(host, N * cell, N * cell);
    let snake, dir, nextDir, food, score, over = false, stopTimer = null;
    const place = () => { let f; do { f = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; } while (snake.some(p => p.x === f.x && p.y === f.y)); return f; };
    const reset = () => { snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }]; dir = { x: 1, y: 0 }; nextDir = dir; score = 0; food = place(); over = false; api.status("Eat the food. Don't hit a wall or yourself."); draw(); tick(); };
    const turn = d => {
      const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[d];
      if (v[0] === -dir.x && v[1] === -dir.y) return;
      nextDir = { x: v[0], y: v[1] };
    };
    function step() {
      if (over) return;
      dir = nextDir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N || snake.some(p => p.x === head.x && p.y === head.y)) {
        over = true; api.end("Score " + score + ". Best " + keepBest("snake", score) + ".", "done"); draw(); return;
      }
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) { score++; food = place(); } else snake.pop();
      draw();
    }
    function draw() {
      const c = cv.ctx; c.fillStyle = P().bg; c.fillRect(0, 0, N * cell, N * cell);
      c.fillStyle = "#ff8fb8"; c.beginPath(); c.arc(food.x * cell + cell / 2, food.y * cell + cell / 2, cell * 0.38, 0, Math.PI * 2); c.fill();
      snake.forEach((p, i) => { c.fillStyle = i ? "#39c5bb" : P().ink; c.fillRect(p.x * cell + 1, p.y * cell + 1, cell - 2, cell - 2); });
      api.score(score);
    }
    let timer = null;
    function tick() { clearInterval(timer); timer = setInterval(step, 140); }
    const offSwipe = swipe(cv.c, turn);
    const offKeys = e => { const m = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key]; if (m) { e.preventDefault(); turn(m); } };
    document.addEventListener("keydown", offKeys);
    directions(host, turn);
    api.restart = reset;
    reset();
    return () => { clearInterval(timer); offSwipe(); document.removeEventListener("keydown", offKeys); };
  }

  function run2048(host, api) {
    const board = el("div", "board g2048"); host.appendChild(board);
    let g, score, over;
    const add = () => { const empty = g.map((v, i) => (v ? -1 : i)).filter(i => i >= 0); if (empty.length) g[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4; };
    const line = vals => {
      const v = vals.filter(Boolean), out = []; let gain = 0;
      for (let i = 0; i < v.length; i++) { if (v[i] === v[i + 1]) { out.push(v[i] * 2); gain += v[i] * 2; i++; } else out.push(v[i]); }
      while (out.length < 4) out.push(0);
      return { out, gain };
    };
    const idx = (d, k) => ({
      left: [0, 1, 2, 3].map(j => k * 4 + j), right: [0, 1, 2, 3].map(j => k * 4 + 3 - j),
      up: [0, 1, 2, 3].map(j => j * 4 + k), down: [0, 1, 2, 3].map(j => (3 - j) * 4 + k) }[d]);
    function move(d) {
      if (over) return;
      let changed = false;
      for (let k = 0; k < 4; k++) {
        const ids = idx(d, k), r = line(ids.map(i => g[i]));
        r.out.forEach((v, j) => { if (g[ids[j]] !== v) changed = true; g[ids[j]] = v; });
        score += r.gain;
      }
      if (!changed) return;
      add(); draw();
      if (!canMove()) { over = true; api.end("Score " + score + ". Best " + keepBest("2048", score) + ".", "done"); }
    }
    const canMove = () => {
      if (g.some(v => !v)) return true;
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        const v = g[r * 4 + c];
        if (c < 3 && g[r * 4 + c + 1] === v) return true;
        if (r < 3 && g[(r + 1) * 4 + c] === v) return true;
      }
      return false;
    };
    function draw() {
      board.innerHTML = "";
      g.forEach(v => { const t = el("div", "tile t" + v, v ? String(v) : ""); board.appendChild(t); });
      api.score(score);
    }
    const reset = () => { g = Array(16).fill(0); score = 0; over = false; add(); add(); api.status("Slide the tiles. Merge equal numbers."); draw(); };
    const offSwipe = swipe(board, move);
    const offKeys = e => { const m = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key]; if (m) { e.preventDefault(); move(m); } };
    document.addEventListener("keydown", offKeys);
    directions(host, move);
    api.restart = reset;
    reset();
    return () => { offSwipe(); document.removeEventListener("keydown", offKeys); };
  }

  function runMinesweeper(host, api) {
    const N = 9, M = 10;
    const board = el("div", "board ms"); host.appendChild(board);
    let cells, flagMode = false, done = false, first = true;
    const neighbours = i => { const r = Math.floor(i / N), c = i % N, out = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if ((dr || dc) && rr >= 0 && rr < N && cc >= 0 && cc < N) out.push(rr * N + cc); } return out; };
    function placeMines(safe) {
      const pool = [...Array(N * N).keys()].filter(i => i !== safe && !neighbours(safe).includes(i));
      shuffle(pool).slice(0, M).forEach(i => { cells[i].mine = true; });
      cells.forEach((c, i) => { c.n = neighbours(i).filter(j => cells[j].mine).length; });
    }
    function open(i) {
      const c = cells[i];
      if (c.open || c.flag) return;
      c.open = true;
      if (c.mine) { lose(); return; }
      if (c.n === 0) neighbours(i).forEach(open);
    }
    function lose() { done = true; cells.forEach(c => { if (c.mine) c.open = true; }); draw(); api.end("Boom! You hit a mine.", "lose"); }
    function checkWin() {
      if (cells.every(c => c.mine || c.open)) { done = true; draw(); api.end("Cleared the board!", "win"); return true; }
      return false;
    }
    function tap(i) {
      if (done) return;
      if (flagMode) { if (!cells[i].open) cells[i].flag = !cells[i].flag; draw(); return; }
      if (cells[i].flag || cells[i].open) return;
      if (first) { placeMines(i); first = false; }
      open(i);
      if (!done && checkWin()) return;
      draw();
    }
    function draw() {
      board.innerHTML = "";
      cells.forEach((c, i) => {
        const b = el("button", "cell ms-cell" + (c.open ? " open" : ""));
        b.type = "button";
        if (c.open && c.mine) { b.textContent = "💣"; b.classList.add("boom"); }
        else if (c.open && c.n) { b.textContent = c.n; b.classList.add("n" + c.n); }
        else if (c.flag) b.textContent = "🚩";
        b.onclick = () => tap(i);
        board.appendChild(b);
      });
      api.score(cells.filter(c => c.flag).length + " flags");
    }
    const reset = () => { cells = Array.from({ length: N * N }, () => ({ mine: false, open: false, flag: false, n: 0 })); done = false; first = true; api.status("Tap a square. Flag mode marks mines."); draw(); };
    const tools = toolbar(host, []);
    const flagBtn = el("button", "btn", "🚩 Flag: off"); flagBtn.type = "button";
    flagBtn.onclick = () => { flagMode = !flagMode; flagBtn.textContent = "🚩 Flag: " + (flagMode ? "on" : "off"); flagBtn.classList.toggle("on", flagMode); };
    tools.appendChild(flagBtn);
    api.restart = reset;
    reset();
    return () => {};
  }

  function runSudoku(host, api) {
    const grid = el("div", "board sd"); host.appendChild(grid);
    let sol, cur, givenMask, sel = -1, mistakes = 0, done = false;
    const pad = el("div", "pad9"); host.appendChild(pad);
    function make() {
      const perm = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      sol = Array.from({ length: 81 }, (_, i) => { const r = Math.floor(i / 9), c = i % 9; return perm[(r * 3 + Math.floor(r / 3) + c) % 9]; });
      givenMask = Array.from({ length: 81 }, () => Math.random() < 0.55);
      cur = sol.map((v, i) => (givenMask[i] ? v : 0));
    }
    function entry(d) {
      if (done || sel < 0 || givenMask[sel]) return;
      if (d === 0) { cur[sel] = 0; draw(); return; }
      if (d === sol[sel]) { cur[sel] = d; }
      else { mistakes++; }
      if (cur.every((v, i) => v === sol[i])) { done = true; draw(); api.end("Solved with " + mistakes + " mistake" + (mistakes === 1 ? "" : "s") + ".", "win"); return; }
      draw();
    }
    function draw() {
      grid.innerHTML = "";
      cur.forEach((v, i) => {
        const r = Math.floor(i / 9), c = i % 9;
        const b = el("button", "cell sdc" + (givenMask[i] ? " given" : "") + (i === sel ? " sel" : "") + (c % 3 === 2 && c < 8 ? " bx" : "") + (r % 3 === 2 && r < 8 ? " by" : ""), v ? String(v) : "");
        b.type = "button"; b.onclick = () => { sel = i; draw(); };
        grid.appendChild(b);
      });
      pad.innerHTML = "";
      for (let d = 1; d <= 9; d++) { const b = el("button", "btn num", String(d)); b.type = "button"; b.onclick = () => entry(d); pad.appendChild(b); }
      const x = el("button", "btn num", "⌫"); x.type = "button"; x.onclick = () => entry(0); pad.appendChild(x);
      api.score("Mistakes: " + mistakes);
    }
    const reset = () => { make(); sel = -1; mistakes = 0; done = false; api.status("Pick a square, then a number. Wrong numbers count as mistakes."); draw(); };
    api.restart = reset;
    reset();
    return () => {};
  }

  function runSimon(host, api) {
    const grid = el("div", "board simon"); host.appendChild(grid);
    const colors = ["#e4002b", "#ffd23f", "#39c5bb", "#7b5cff"];
    const pads = colors.map((col, i) => { const b = el("button", "pad-btn"); b.type = "button"; b.style.background = col; b.onclick = () => press(i); grid.appendChild(b); return b; });
    let seq, input, phase, timers = [];
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); };
    function show() {
      phase = "show"; input = 0; api.status("Watch…");
      seq.forEach((k, n) => {
        later(() => { pads[k].classList.add("lit"); }, 500 + n * 600);
        later(() => { pads[k].classList.remove("lit"); }, 500 + n * 600 + 380);
      });
      later(() => { phase = "input"; api.status("Your turn: repeat it (" + seq.length + ")."); }, 500 + seq.length * 600);
    }
    function press(i) {
      if (phase !== "input") return;
      pads[i].classList.add("lit"); later(() => pads[i].classList.remove("lit"), 180);
      if (seq[input] !== i) { phase = "over"; api.end("You reached round " + (seq.length - 1) + ".", "done"); keepBest("simon", seq.length - 1); return; }
      input++;
      if (input === seq.length) { phase = "wait"; api.score("Round " + seq.length); later(() => { seq.push(Math.floor(Math.random() * 4)); show(); }, 800); }
    }
    const reset = () => { timers.forEach(clearTimeout); timers = []; seq = [Math.floor(Math.random() * 4)]; phase = "wait"; api.score("Round 1"); show(); };
    api.restart = reset;
    reset();
    return () => timers.forEach(clearTimeout);
  }

  function runFlappy(host, api) {
    const W = 320, H = 480;
    const cv = canvasFor(host, W, H);
    let bird, vy, pipes, score, over, stop;
    const reset = () => { bird = { x: 80, y: 220 }; vy = 0; pipes = []; score = 0; over = false; api.status("Tap to flap. Fly between the pipes."); };
    const flap = () => { if (over) { reset(); return; } vy = -5.4; };
    cv.c.addEventListener("pointerdown", e => { e.preventDefault(); flap(); });
    const onKey = e => { if (e.code === "Space") { e.preventDefault(); flap(); } };
    document.addEventListener("keydown", onKey);
    function update() {
      if (over) return;
      vy += 0.32; bird.y += vy;
      if (!pipes.length || pipes[pipes.length - 1].x < W - 170) pipes.push({ x: W + 20, gap: 120 + Math.random() * 230, passed: false });
      pipes.forEach(p => { p.x -= 2.4; if (!p.passed && p.x + 52 < bird.x) { p.passed = true; score++; api.score(score); } });
      pipes = pipes.filter(p => p.x > -60);
      for (const p of pipes) {
        if (bird.x + 12 > p.x && bird.x - 12 < p.x + 52 && (bird.y - 12 < p.gap - 75 || bird.y + 12 > p.gap + 75)) over = true;
      }
      if (bird.y > H - 14 || bird.y < 0) over = true;
      if (over) api.end("Score " + score + ". Best " + keepBest("flappy", score) + ". Tap to play again.", "done");
    }
    function draw() {
      const c = cv.ctx;
      c.fillStyle = P().sky; c.fillRect(0, 0, W, H);
      c.fillStyle = "#39c5bb";
      pipes.forEach(p => { c.fillRect(p.x, 0, 52, p.gap - 75); c.fillRect(p.x, p.gap + 75, 52, H); });
      c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(bird.x, bird.y, 12, 0, Math.PI * 2); c.fill();
      c.fillStyle = P().ink; c.font = "bold 28px sans-serif"; c.textAlign = "center"; c.fillText(String(score), W / 2, 40);
    }
    reset();
    stop = frames(() => { update(); draw(); });
    return () => { stop(); document.removeEventListener("keydown", onKey); };
  }

  function runBreakout(host, api) {
    const W = 320, H = 480;
    const cv = canvasFor(host, W, H);
    let pad, ball, stuck, bricks, lives, score, over;
    const colors = ["#e4002b", "#ff8fb8", "#ffd23f", "#39c5bb", "#7b5cff"];
    const reset = () => {
      pad = { x: W / 2 - 40, y: H - 36, w: 80, h: 10 };
      ball = { x: W / 2, y: H - 50, vx: 0, vy: 0 }; stuck = true;
      bricks = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) bricks.push({ x: 8 + c * 39, y: 60 + r * 20, w: 35, h: 14, col: colors[r], alive: true });
      lives = 3; score = 0; over = false; api.score(0); api.status("Move to steer. Tap to launch the ball.");
    };
    const pointer = e => { if (over) return; const p = cv.pos(e); pad.x = Math.max(0, Math.min(W - pad.w, p.x - pad.w / 2)); if (stuck) ball.x = pad.x + pad.w / 2; };
    cv.c.addEventListener("pointermove", pointer);
    cv.c.addEventListener("pointerdown", e => { e.preventDefault(); if (over) { reset(); return; } pointer(e); if (stuck) { stuck = false; ball.vx = 2.6 * (Math.random() < 0.5 ? -1 : 1); ball.vy = -3.4; } });
    function update() {
      if (over || stuck) return;
      ball.x += ball.vx; ball.y += ball.vy;
      if (ball.x < 6 || ball.x > W - 6) ball.vx = -ball.vx;
      if (ball.y < 6) ball.vy = Math.abs(ball.vy);
      if (ball.y + 6 >= pad.y && ball.y < pad.y + pad.h && ball.x > pad.x && ball.x < pad.x + pad.w && ball.vy > 0) {
        const off = (ball.x - (pad.x + pad.w / 2)) / (pad.w / 2);
        ball.vy = -Math.abs(ball.vy); ball.vx = 3.2 * off;
      }
      for (const b of bricks) if (b.alive && ball.x > b.x && ball.x < b.x + b.w && ball.y > b.y - 6 && ball.y < b.y + b.h + 6) {
        b.alive = false; ball.vy = -ball.vy; score += 10; api.score(score); break;
      }
      if (bricks.every(b => !b.alive)) { over = true; api.end("Cleared the wall! Score " + score + ".", "win"); keepBest("breakout", score); }
      if (ball.y > H) {
        lives--; if (lives <= 0) { over = true; api.end("Score " + score + ". Best " + keepBest("breakout", score) + ".", "done"); }
        else { stuck = true; ball.y = H - 50; ball.x = pad.x + pad.w / 2; api.status("Lives left: " + lives + ". Tap to launch."); }
      }
    }
    function draw() {
      const c = cv.ctx; c.fillStyle = P().bg; c.fillRect(0, 0, W, H);
      bricks.forEach(b => { if (b.alive) { c.fillStyle = b.col; c.fillRect(b.x, b.y, b.w, b.h); } });
      c.fillStyle = P().ink; c.fillRect(pad.x, pad.y, pad.w, pad.h);
      c.beginPath(); c.arc(ball.x, ball.y, 6, 0, Math.PI * 2); c.fillStyle = "#e4002b"; c.fill();
      c.fillStyle = P().ink; c.font = "bold 14px sans-serif"; c.textAlign = "left"; c.fillText("Lives " + lives, 8, H - 8);
    }
    reset();
    const stop = frames(() => { update(); draw(); });
    return () => { stop(); };
  }

  function runPong(host, api) {
    const W = 320, H = 480, TO = 5;
    const cv = canvasFor(host, W, H);
    let me, bot, ball, pw, bw, over;
    const serve = toward => { ball = { x: W / 2, y: H / 2, vx: (Math.random() < 0.5 ? -1 : 1) * 2.2, vy: toward * 3 }; };
    const reset = () => { me = { x: W / 2 - 40 }; bot = { x: W / 2 - 40, err: 0 }; pw = 0; bw = 0; over = false; serve(Math.random() < 0.5 ? 1 : -1); api.status("First to " + TO + ". Drag your paddle."); show(); };
    const show = () => api.score("You " + pw + " · Bot " + bw);
    cv.c.addEventListener("pointermove", e => { me.x = Math.max(0, Math.min(W - 70, cv.pos(e).x - 35)); });
    cv.c.addEventListener("pointerdown", e => { e.preventDefault(); if (over) { reset(); return; } me.x = Math.max(0, Math.min(W - 70, cv.pos(e).x - 35)); });
    function update() {
      if (over) return;
      // bot follows the ball with a small delay and limited speed
      const target = ball.x - 35 + bot.err;
      bot.x += Math.max(-2.3, Math.min(2.3, target - bot.x));
      bot.x = Math.max(0, Math.min(W - 70, bot.x));
      ball.x += ball.vx; ball.y += ball.vy;
      if (ball.x < 6 || ball.x > W - 6) ball.vx = -ball.vx;
      if (ball.vy > 0 && ball.y + 6 >= H - 40 && ball.y < H - 30 && ball.x > me.x - 6 && ball.x < me.x + 76) {
        ball.vy = -Math.abs(ball.vy) * 1.03; ball.vx += ((ball.x - (me.x + 35)) / 35) * 1.2;
        bot.err = (Math.random() - 0.5) * 30;
      }
      if (ball.vy < 0 && ball.y - 6 <= 40 && ball.y > 30 && ball.x > bot.x - 6 && ball.x < bot.x + 76) {
        ball.vy = Math.abs(ball.vy) * 1.03; ball.vx += ((ball.x - (bot.x + 35)) / 35) * 1.2;
      }
      ball.vx = Math.max(-5, Math.min(5, ball.vx)); ball.vy = Math.max(-6, Math.min(6, ball.vy));
      if (ball.y < -10) { pw++; serve(1); show(); }
      if (ball.y > H + 10) { bw++; serve(-1); show(); }
      if (pw >= TO || bw >= TO) {
        over = true;
        api.end(pw >= TO ? "You win " + pw + " to " + bw + "!" : "The bot wins " + bw + " to " + pw + ".", pw >= TO ? "win" : "lose");
      }
    }
    function draw() {
      const c = cv.ctx; c.fillStyle = P().bg; c.fillRect(0, 0, W, H);
      c.setLineDash([8, 8]); c.strokeStyle = P().line; c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke(); c.setLineDash([]);
      c.fillStyle = "#ff8fb8"; c.fillRect(bot.x, 30, 70, 10);
      c.fillStyle = "#39c5bb"; c.fillRect(me.x, H - 40, 70, 10);
      c.fillStyle = P().ink; c.beginPath(); c.arc(ball.x, ball.y, 6, 0, Math.PI * 2); c.fill();
    }
    reset();
    const stop = frames(() => { update(); draw(); });
    return () => stop();
  }

  /* ============ Game list ============ */
  const GAMES = [
    { id: "aawshrit", name: "Aawshrit: The Lost Kingdom", look: "Adventure", modes: ["solo"], href: "game/index.html", desc: "A platformer adventure. Fight monsters, beat the Corrupted Beast, and save Aishal from Kirito." },
    { id: "tictactoe", name: "Tic-Tac-Toe", look: "Classic", modes: ["bot", "friend"], turn: TTT, desc: "Three in a row wins. Play the bot or a friend." },
    { id: "connectfour", name: "Connect Four", look: "Classic", modes: ["bot", "friend"], turn: C4, desc: "Drop discs. Four in a row wins. Play the bot or a friend." },
    { id: "pong", name: "Pong", look: "Arcade", modes: ["bot"], run: runPong, desc: "Return the ball. First to five points wins against the bot." },
    { id: "snake", name: "Snake", look: "Arcade", modes: ["solo"], run: runSnake, desc: "Eat the food and grow. Swipe, use the arrows or the keyboard." },
    { id: "flappy", name: "Flappy Bird", look: "Arcade", modes: ["solo"], run: runFlappy, desc: "Tap to flap between the pipes." },
    { id: "breakout", name: "Breakout", look: "Arcade", modes: ["solo"], run: runBreakout, desc: "Bounce the ball and clear the bricks." },
    { id: "2048", name: "2048", look: "Puzzle", modes: ["solo"], run: run2048, desc: "Slide tiles and merge equal numbers to reach 2048." },
    { id: "minesweeper", name: "Minesweeper", look: "Puzzle", modes: ["solo"], run: runMinesweeper, desc: "Open every safe square without hitting a mine." },
    { id: "sudoku", name: "Sudoku", look: "Puzzle", modes: ["solo"], run: runSudoku, desc: "Fill the 9×9 grid so every row, column and box has 1–9." },
    { id: "simon", name: "Simon Says", look: "Memory", modes: ["solo"], run: runSimon, desc: "Repeat the growing pattern of colours." },
  ];
  window.GAME_LIST = GAMES;

  /* ============ Page ============ */
  let current = null, currentGame = null, currentMode = null, waitStop = null;
  const stage = $("#stage"), panel = $("#panel"), statusEl = $("#status"), scoreEl = $("#score"), result = $("#result");

  function stopCurrent() { if (waitStop) { waitStop(); waitStop = null; } if (current) { try { current(); } catch (e) {} } current = null; stage.innerHTML = ""; panel.innerHTML = ""; result.classList.add("hidden"); }
  function showList() { stopCurrent(); currentGame = null; $("#play").classList.add("hidden"); $("#list").classList.remove("hidden"); history.replaceState(null, "", "games.html"); }
  function drawList() {
    const grid = $("#grid"); grid.innerHTML = "";
    GAMES.forEach(g => {
      // Games with an href open their own page; the others play inside this page.
      const b = g.href ? el("a", "gcard") : el("button", "gcard");
      if (g.href) { b.href = g.href; } else { b.type = "button"; b.onclick = () => openGame(g); }
      b.appendChild(el("span", "tag", g.look + " · " + g.modes.map(m => m === "solo" ? "Solo" : m === "bot" ? "Bot" : "Friend").join(" · ")));
      b.appendChild(el("h2", "", g.name)); b.appendChild(el("p", "", g.desc));
      grid.appendChild(b);
    });
  }

  function openGame(g, mode, room) {
    stopCurrent();
    currentGame = g;
    $("#list").classList.add("hidden"); $("#play").classList.remove("hidden");
    $("#gname").textContent = g.name;
    window.scrollTo(0, 0);
    if (!mode) {
      if (g.modes.length === 1) return start(g, g.modes[0]);
      panel.innerHTML = "";
      panel.appendChild(el("p", "", "Choose how to play:"));
      const row = el("div", "toolbar");
      g.modes.forEach(m => {
        const b = el("button", "btn", m === "bot" ? "🤖 Play the bot" : "🔗 Friend battle"); b.type = "button";
        b.onclick = () => m === "bot" ? start(g, "bot") : startFriend(g);
        row.appendChild(b);
      });
      panel.appendChild(row);
      stage.innerHTML = "";
      return;
    }
    start(g, mode, room);
  }

  function start(g, mode, room) {
    stopCurrent();
    currentMode = mode; currentGame = g;
    panel.innerHTML = "";
    const api = {
      mode,
      status: t => { statusEl.textContent = t; },
      score: v => { scoreEl.textContent = typeof v === "number" ? "Score " + v : v; },
      end: (text, outcome) => {
        statusEl.textContent = text;
        result.classList.remove("hidden", "win", "lose", "draw", "done");
        result.classList.add(outcome);
        $("#resultText").textContent = text;
        $("#again").onclick = () => start(g, mode, room);
      },
      restart: null,
    };
    if (g.turn) {
      const sub = el("div", "game-host"); stage.appendChild(sub);
      current = runTurn(g.turn, sub, api, room || null);
    } else {
      const sub = el("div", "game-host"); stage.appendChild(sub);
      current = g.run(sub, api);
      api.restart = api.restart || null;
    }
    if (mode === "friend" && room) {
      panel.appendChild(el("p", "small", "Battle link: " + location.origin + location.pathname + "?room=" + room.code + "&game=" + g.id));
    }
    result.classList.add("hidden");
  }

  /* friend battle: create a room, share the link, play */
  async function nameFor() {
    let name = signedIn();
    if (!name) { name = (prompt("Your name for this battle?", "Friend") || "").trim().slice(0, 20); }
    return name || null;
  }
  async function startFriend(g) {
    const name = await nameFor(); if (!name) return;
    const code = Array.from({ length: 6 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 32)]).join("");
    try {
      await sb("game_rooms", { method: "POST", headers: Object.assign({ Prefer: "return=minimal" }, H), body: JSON.stringify({ code, game: g.id, host: name, host_side: 0, moves: "", status: "waiting" }) });
    } catch (e) { statusEl.textContent = "Could not make the link. Try again."; return; }
    const room = { code, role: "host", guest: null };
    start(g, "friend", room);
    panel.appendChild(linkBox(code, g));
    // when a friend joins, the turn game starts; room.guest is filled by the polling
    const wait = setInterval(async () => { try { const r = await sb(`game_rooms?code=eq.${code}&select=guest`); if (r[0] && r[0].guest) room.guest = r[0].guest; } catch (e) {} }, 1500);
    waitStop = () => clearInterval(wait);
  }
  function linkBox(code, g) {
    const box = el("div", "linkbox");
    const link = location.origin + location.pathname + "?room=" + code + "&game=" + g.id;
    const input = el("input"); input.value = link; input.readOnly = true; input.className = "link";
    const copy = el("button", "btn", "Copy link"); copy.type = "button";
    copy.onclick = () => navigator.clipboard.writeText(link).then(() => { copy.textContent = "Copied!"; }).catch(() => input.select());
    box.append(el("p", "small", "Send this link to your friend. They open it, no login needed:"), input, copy);
    return box;
  }
  async function joinFriend(code, gameId) {
    const g = GAMES.find(x => x.id === gameId);
    if (!g || !g.turn) { alert("That battle link is not for a game here."); return; }
    try {
      const rows = await sb(`game_rooms?code=eq.${encodeURIComponent(code)}&select=*`);
      const r = rows && rows[0];
      if (!r || r.game !== g.id) { alert("That battle link does not exist."); return; }
      const name = await nameFor(); if (!name) return;
      if (!r.guest) {
        const got = await sb(`game_rooms?code=eq.${encodeURIComponent(code)}&guest=is.null`, { method: "PATCH", headers: Object.assign({ Prefer: "return=representation" }, H), body: JSON.stringify({ guest: name, status: "playing", updated_at: new Date().toISOString() }) });
        if (!got.length) { alert("This battle already has two players."); return; }
      }
      start(g, "friend", { code, role: "guest", guest: r.guest || name });
    } catch (e) { alert("Could not open the battle. Check your connection."); }
  }

  /* ============ Boot ============ */
  drawList();
  $("#back").addEventListener("click", showList);
  setTheme(theme);
  $("#theme").addEventListener("click", () => setTheme(theme === "dark" ? "light" : "dark"));
  const params = new URLSearchParams(location.search);
  if (params.get("room") && params.get("game")) {
    $("#list").classList.add("hidden"); $("#play").classList.remove("hidden");
    joinFriend(params.get("room").toLowerCase(), params.get("game"));
  }
})();

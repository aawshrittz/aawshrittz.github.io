/* Complex games: Go, Hex, Breakthrough, Amazons, Ataxx, Lines of Action, Sudoku Duel, Konane.
   Same contract as the other game files: init, turn, legal, apply, over, bot, draw.
   Board clicks go through ctx.tap(sq) for two-step moves ("a>b" or "a>b>c") and ctx.onMove(token) otherwise. */
(function () {
  const GAMES = window.GAME_LIST;
  const other = s => 1 - s;
  const add = g => GAMES.push(g);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const DIR8 = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const inB = (r, c, n) => r >= 0 && r < n && c >= 0 && c < n;
  const board = (el, cls, cols) => { el.innerHTML = ""; el.className = "g-board " + cls; el.style.setProperty("--cols", cols); };
  const passBtn = (el, ctx) => { const p = document.createElement("button"); p.type = "button"; p.className = "btn"; p.textContent = "Pass"; p.style.gridColumn = "1 / -1"; p.addEventListener("click", () => ctx.onMove("pass")); el.appendChild(p); };
  // squares that can be picked up (first click) and the squares a picked piece can reach next
  const starts = legal => new Set(legal.filter(t => t.includes(">")).map(t => +t.split(">")[0]));
  const nextSq = (legal, path) => {
    const out = new Set(); if (!path || !path.length) return out;
    for (const t of legal) { if (!t.includes(">")) continue; const p = t.split(">").map(Number); if (path.every((v, i) => p[i] === v) && p.length > path.length) out.add(p[path.length]); }
    return out;
  };
  const cellBtn = (cls, on, onClick) => { const c = document.createElement("button"); c.type = "button"; c.className = "g-sq " + cls + (on ? " can" : ""); c.disabled = !on; if (on) c.addEventListener("click", onClick); return c; };
  const piece = (cell, cls) => { const d = document.createElement("span"); d.className = "g-piece " + cls; cell.appendChild(d); };

  /* ---------- 1. Go 9x9 (Osaragi) ---------- */
  const GO_N = 9;
  const goNb = i => { const r = Math.floor(i / GO_N), c = i % GO_N, out = []; if (r > 0) out.push(i - GO_N); if (r < GO_N - 1) out.push(i + GO_N); if (c > 0) out.push(i - 1); if (c < GO_N - 1) out.push(i + 1); return out; };
  function goGroup(b, i) {
    const col = b[i], seen = new Set([i]), st = [i], libs = new Set();
    while (st.length) { const x = st.pop(); for (const n of goNb(x)) { if (b[n] === 0) libs.add(n); else if (b[n] === col && !seen.has(n)) { seen.add(n); st.push(n); } } }
    return { stones: [...seen], libs };
  }
  function goPlay(s, sq, c) {
    const b = s.b.slice(); b[sq] = c;
    const cap = new Set();
    for (const n of goNb(sq)) if (b[n] === 3 - c && !cap.has(n)) { const g = goGroup(b, n); if (g.libs.size === 0) g.stones.forEach(x => cap.add(x)); }
    cap.forEach(x => { b[x] = 0; });
    if (goGroup(b, sq).libs.size === 0) return null; // suicide
    return { b, captured: [...cap] };
  }
  function goLegal(s) {
    const c = s.turn === 0 ? 1 : 2, out = [];
    for (let i = 0; i < GO_N * GO_N; i++) { if (s.b[i] || i === s.ko) continue; if (goPlay(s, i, c)) out.push(String(i)); }
    out.push("pass"); return out;
  }
  function goApply(s, t) {
    if (t === "pass") return { b: s.b, turn: other(s.turn), ko: -1, passes: s.passes + 1, ply: s.ply + 1 };
    const c = s.turn === 0 ? 1 : 2, sq = +t, r = goPlay(s, sq, c);
    const ko = r.captured.length === 1 && goGroup(r.b, sq).stones.length === 1 ? r.captured[0] : -1;
    return { b: r.b, turn: other(s.turn), ko, passes: 0, ply: s.ply + 1 };
  }
  function goScore(b) {
    let bs = 0, ws = 0; const seen = new Set();
    for (const v of b) { if (v === 1) bs++; else if (v === 2) ws++; }
    for (let i = 0; i < b.length; i++) {
      if (b[i] !== 0 || seen.has(i)) continue;
      const st = [i], region = []; let tB = false, tW = false; seen.add(i);
      while (st.length) {
        const x = st.pop(); region.push(x);
        for (const n of goNb(x)) {
          if (b[n] === 0) { if (!seen.has(n)) { seen.add(n); st.push(n); } }
          else if (b[n] === 1) tB = true; else tW = true;
        }
      }
      if (tB && !tW) bs += region.length; else if (tW && !tB) ws += region.length;
    }
    return { bs, ws: ws + 6.5 };
  }
  function goBot(s) {
    const c = s.turn === 0 ? 1 : 2; let best = null, bv = -Infinity;
    for (const t of shuffle(goLegal(s))) {
      if (t === "pass") continue;
      const sq = +t;
      if (goNb(sq).every(n => s.b[n] === c)) continue; // do not fill your own eye
      const r = goPlay(s, sq, c);
      const v = r.captured.length * 10 + Math.min(goGroup(r.b, sq).libs.size, 4) + Math.random() * 2;
      if (v > bv) { bv = v; best = t; }
    }
    if (best === null || (s.ply > 140 && bv < 2)) return "pass";
    return best;
  }
  add({
    id: "go", name: "Go", theme: "osaragi", tier: "complex",
    desc: "Surround territory and capture stones by taking their last breathing space. Black starts; white gets 6.5 points. Pass twice to finish.",
    init: () => ({ b: Array(GO_N * GO_N).fill(0), turn: 0, ko: -1, passes: 0, ply: 0 }),
    turn: s => s.turn,
    legal: goLegal,
    apply: goApply,
    over: s => {
      if (s.passes < 2 && s.ply < 160) return null;
      const sc = goScore(s.b);
      return { winner: sc.bs > sc.ws ? 0 : 1, text: "Black " + sc.bs + ", White " + sc.ws + " (with 6.5 komi)." };
    },
    bot: goBot,
    draw(el, s, ctx) {
      board(el, "g-go", GO_N);
      const legal = ctx.canMove ? ctx.legal : [];
      const ok = new Set(legal.filter(t => t !== "pass").map(Number));
      for (let i = 0; i < GO_N * GO_N; i++) {
        const c = cellBtn("goban" + (s.ko === i ? " ko" : ""), ok.has(i), () => ctx.onMove(String(i)));
        if (s.b[i]) piece(c, s.b[i] === 1 ? "black" : "white");
        el.appendChild(c);
      }
      if (ctx.canMove) passBtn(el, ctx);
    },
  });

  /* ---------- 2. Hex 9x9 (Reze) ---------- */
  const HX_N = 9;
  const hxNb = i => {
    const r = Math.floor(i / HX_N), c = i % HX_N, out = [];
    for (const [dr, dc] of [[0,-1],[0,1],[-1,0],[-1,1],[1,-1],[1,0]]) if (inB(r + dr, c + dc, HX_N)) out.push((r + dr) * HX_N + c + dc);
    return out;
  };
  // cost for side p (0 connects top-bottom, 1 connects left-right); 0 means a finished connection
  function hxDist(b, p) {
    const me = p + 1, INF = 1e9, d = new Array(HX_N * HX_N).fill(INF);
    const onStart = i => (p === 0 ? Math.floor(i / HX_N) === 0 : i % HX_N === 0);
    const onGoal = i => (p === 0 ? Math.floor(i / HX_N) === HX_N - 1 : i % HX_N === HX_N - 1);
    for (let i = 0; i < HX_N * HX_N; i++) if (onStart(i) && b[i] !== 3 - me) d[i] = b[i] === me ? 0 : 1;
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < HX_N * HX_N; i++) {
        if (d[i] === INF) continue;
        for (const n of hxNb(i)) {
          if (b[n] === 3 - me) continue;
          const w = b[n] === me ? 0 : 1;
          if (d[i] + w < d[n]) { d[n] = d[i] + w; changed = true; }
        }
      }
    }
    let best = INF;
    for (let i = 0; i < HX_N * HX_N; i++) if (onGoal(i) && d[i] < best) best = d[i];
    return best;
  }
  add({
    id: "hex", name: "Hex", theme: "reze", tier: "complex",
    desc: "Pink joins the top and bottom edges, teal joins the left and right. Place a stone each turn. Stones never move, and no game can end in a draw.",
    init: () => ({ b: Array(HX_N * HX_N).fill(0), turn: 0 }),
    turn: s => s.turn,
    legal: s => s.b.map((v, i) => (v ? null : String(i))).filter(x => x !== null),
    apply: (s, t) => { const b = s.b.slice(); b[+t] = s.turn + 1; return { b, turn: other(s.turn) }; },
    over: s => {
      if (hxDist(s.b, 0) === 0) return { winner: 0, text: "Pink joined the top and bottom." };
      if (hxDist(s.b, 1) === 0) return { winner: 1, text: "Teal joined the left and right." };
      return null;
    },
    bot: s => {
      const me = s.turn; let best = null, bv = -Infinity;
      for (const t of shuffle(s.b.map((v, i) => (v ? null : i)).filter(x => x !== null))) {
        const b2 = s.b.slice(); b2[t] = me + 1;
        const v = hxDist(b2, 1 - me) - hxDist(b2, me) + Math.random() * 0.5;
        if (v > bv) { bv = v; best = String(t); }
      }
      return best;
    },
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-hex";
      const legal = new Set(ctx.canMove ? ctx.legal : []);
      for (let r = 0; r < HX_N; r++) {
        const row = document.createElement("div"); row.className = "g-hexrow"; row.style.marginLeft = (r * 20) + "px";
        for (let c = 0; c < HX_N; c++) {
          const i = r * HX_N + c, cell = cellBtn("hx" + (s.b[i] === 1 ? " pinkc" : s.b[i] === 2 ? " tealc" : ""), legal.has(String(i)), () => ctx.onMove(String(i)));
          row.appendChild(cell);
        }
        el.appendChild(row);
      }
    },
  });

  /* ---------- 3. Breakthrough 6x6 (Miku) ---------- */
  const BT_N = 6;
  function btLegal(s) {
    const mine = s.turn === 0 ? "w" : "b", fwd = s.turn === 0 ? 1 : -1, out = [];
    for (let sq = 0; sq < 36; sq++) {
      if (s.b[sq] !== mine) continue;
      const r = Math.floor(sq / BT_N), c = sq % BT_N, nr = r + fwd;
      if (nr < 0 || nr >= BT_N) continue;
      for (const dc of [-1, 0, 1]) {
        const nc = c + dc; if (nc < 0 || nc >= BT_N) continue;
        const t = s.b[nr * BT_N + nc];
        if (dc === 0 ? t === "" : t !== mine) out.push(sq + ">" + (nr * BT_N + nc));
      }
    }
    return out;
  }
  function btApply(s, t) {
    const [a, c] = t.split(">").map(Number), b = s.b.slice();
    b[c] = b[a]; b[a] = "";
    return { b, turn: other(s.turn) };
  }
  function btOver(s) {
    for (let i = 30; i < 36; i++) if (s.b[i] === "w") return { winner: 0, text: "White reached the far row." };
    for (let i = 0; i < 6; i++) if (s.b[i] === "b") return { winner: 1, text: "Black reached the far row." };
    if (!btLegal(s).length) return { winner: other(s.turn), text: "No moves left for the side to play." };
    return null;
  }
  function btEval(b, me) {
    let v = 0;
    for (let i = 0; i < 36; i++) {
      const p = b[i]; if (!p) continue;
      const side = p === "w" ? 0 : 1, row = Math.floor(i / BT_N);
      const val = 10 + (side === 0 ? row : BT_N - 1 - row) * 1.5;
      v += side === me ? val : -val;
    }
    return v;
  }
  function btSearch(s, depth, me) {
    const o = btOver(s);
    if (o) return { v: o.winner === me ? 1000 : -1000 };
    if (depth === 0) return { v: btEval(s.b, me) };
    let best = null, v = s.turn === me ? -Infinity : Infinity;
    for (const t of btLegal(s)) {
      const r = btSearch(btApply(s, t), depth - 1, me);
      if (s.turn === me ? r.v > v : r.v < v) { v = r.v; best = t; }
    }
    return { v, t: best };
  }
  add({
    id: "breakthrough", name: "Breakthrough", theme: "miku", tier: "complex",
    desc: "Each side has two rows of pawns. Move forward, or diagonally to capture. First pawn to reach the far row wins.",
    init: () => { const b = Array(36).fill(""); for (let i = 0; i < 12; i++) b[i] = "w"; for (let i = 24; i < 36; i++) b[i] = "b"; return { b, turn: 0 }; },
    turn: s => s.turn,
    legal: btLegal,
    apply: btApply,
    over: btOver,
    bot: s => {
      let best = null, bv = -Infinity;
      for (const t of shuffle(btLegal(s))) {
        const v = btSearch(btApply(s, t), 2, s.turn).v + Math.random() * 0.5;
        if (v > bv) { bv = v; best = t; }
      }
      return best;
    },
    draw(el, s, ctx) {
      board(el, "g-breakthrough", BT_N);
      const legal = ctx.canMove ? ctx.legal : [];
      const path = ctx.path || [];
      const st = starts(legal), tg = nextSq(legal, path);
      for (let i = 0; i < 36; i++) {
        const r = Math.floor(i / BT_N), c = i % BT_N;
        const cell = cellBtn(((r + c) % 2 ? "dark" : "light") + (tg.has(i) ? " target" : ""), st.has(i) || tg.has(i), () => ctx.tap(i));
        if (path[0] === i) cell.classList.add("picked");
        if (s.b[i]) piece(cell, s.b[i] === "w" ? "white" : "black");
        el.appendChild(cell);
      }
    },
  });

  /* ---------- 4. Amazons 6x6 (Osaragi) ---------- */
  const AM_N = 6;
  function rays(b, from) {
    const out = [], r0 = Math.floor(from / AM_N), c0 = from % AM_N;
    for (const [dr, dc] of DIR8) {
      let r = r0 + dr, c = c0 + dc;
      while (inB(r, c, AM_N) && b[r * AM_N + c] === 0) { out.push(r * AM_N + c); r += dr; c += dc; }
    }
    return out;
  }
  function amLegal(s) {
    const own = s.turn === 0 ? 1 : 2, out = [];
    for (let a = 0; a < 36; a++) {
      if (s.b[a] !== own) continue;
      const b1 = s.b.slice(); b1[a] = 0;
      for (const m of rays(b1, a)) {
        const b2 = b1.slice(); b2[m] = own;
        for (const x of rays(b2, m)) out.push(a + ">" + m + ">" + x);
      }
    }
    return out;
  }
  function amApply(s, t) {
    const [a, m, x] = t.split(">").map(Number), b = s.b.slice(), own = s.turn === 0 ? 1 : 2;
    b[a] = 0; b[m] = own; b[x] = -1;
    return { b, turn: other(s.turn) };
  }
  function amMob(b, own) { let n = 0; for (let a = 0; a < 36; a++) if (b[a] === own) n += rays(b, a).length; return n; }
  add({
    id: "amazons", name: "Amazons", theme: "osaragi", tier: "complex",
    desc: "Move one of your amazons like a chess queen, then shoot an arrow from its new square. Arrows block squares for good. A player with no moves loses.",
    init: () => { const b = Array(36).fill(0); for (const i of [1, 6, 4, 11]) b[i] = 1; for (const i of [24, 31, 29, 34]) b[i] = 2; return { b, turn: 0 }; },
    turn: s => s.turn,
    legal: amLegal,
    apply: amApply,
    over: s => (amLegal(s).length ? null : { winner: other(s.turn), text: "No moves left for the side to play." }),
    bot: s => {
      const own = s.turn === 0 ? 1 : 2; let best = null, bv = -Infinity;
      for (const t of shuffle(amLegal(s))) {
        const n = amApply(s, t);
        const v = amMob(n.b, own) - amMob(n.b, 3 - own) + Math.random() * 0.5;
        if (v > bv) { bv = v; best = t; }
      }
      return best;
    },
    draw(el, s, ctx) {
      board(el, "g-amazons", AM_N);
      const legal = ctx.canMove ? ctx.legal : [];
      const path = ctx.path || [];
      const st = starts(legal), tg = nextSq(legal, path);
      for (let i = 0; i < 36; i++) {
        const r = Math.floor(i / AM_N), c = i % AM_N;
        const cell = cellBtn(((r + c) % 2 ? "dark" : "light") + (tg.has(i) ? " target" : ""), st.has(i) || tg.has(i), () => ctx.tap(i));
        if (path[0] === i) cell.classList.add("picked");
        if (s.b[i] === 1) piece(cell, "white"); else if (s.b[i] === 2) piece(cell, "black"); else if (s.b[i] === -1) piece(cell, "arrow");
        el.appendChild(cell);
      }
    },
  });

  /* ---------- 5. Ataxx 7x7 (Miku) ---------- */
  const AX_N = 7;
  const axAdj = i => { const r = Math.floor(i / AX_N), c = i % AX_N, out = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if ((dr || dc) && inB(r + dr, c + dc, AX_N)) out.push((r + dr) * AX_N + c + dc); return out; };
  const axNear = i => { const r = Math.floor(i / AX_N), c = i % AX_N, out = []; for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) if ((dr || dc) && inB(r + dr, c + dc, AX_N)) out.push((r + dr) * AX_N + c + dc); return out; };
  const axMoves = (b, own) => {
    const out = [];
    for (let a = 0; a < AX_N * AX_N; a++) if (b[a] === own) for (const t of axNear(a)) if (b[t] === 0) out.push(a + ">" + t);
    return out.length ? out : ["pass"];
  };
  const axCount = (b, side) => b.filter(v => v === side).length;
  add({
    id: "ataxx", name: "Ataxx", theme: "miku", tier: "complex",
    desc: "Step a piece next to an empty square to copy it, or jump two squares to move it. Every piece you land next to switches sides. Most pieces when the board fills wins.",
    init: () => { const b = Array(AX_N * AX_N).fill(0); b[0] = 1; b[AX_N * AX_N - 1] = 1; b[AX_N - 1] = 2; b[AX_N * (AX_N - 1)] = 2; return { b, turn: 0 }; },
    turn: s => s.turn,
    legal: s => axMoves(s.b, s.turn === 0 ? 1 : 2),
    apply: (s, t) => {
      const own = s.turn === 0 ? 1 : 2, b = s.b.slice();
      if (t !== "pass") {
        const [a, to] = t.split(">").map(Number);
        const dist = Math.max(Math.abs(Math.floor(a / AX_N) - Math.floor(to / AX_N)), Math.abs(a % AX_N - to % AX_N));
        if (dist === 2) b[a] = 0;
        b[to] = own;
        for (const n of axAdj(to)) if (b[n] === 3 - own) b[n] = own;
      }
      return { b, turn: other(s.turn) };
    },
    over: s => {
      const n1 = axCount(s.b, 1), n2 = axCount(s.b, 2);
      const empties = s.b.filter(v => v === 0).length;
      const can1 = axMoves(s.b, 1)[0] !== "pass", can2 = axMoves(s.b, 2)[0] !== "pass";
      if (empties === 0 || n1 === 0 || n2 === 0 || (!can1 && !can2)) {
        return { winner: n1 > n2 ? 0 : n2 > n1 ? 1 : -1, text: "Pieces: " + n1 + " to " + n2 + "." };
      }
      return null;
    },
    bot: s => {
      const own = s.turn === 0 ? 1 : 2; let best = null, bv = -Infinity;
      for (const t of shuffle(axMoves(s.b, own))) {
        const n = ATAXX_APPLY(s, t);
        const v = axCount(n.b, own) - axCount(n.b, 3 - own) + (t.includes(">") && Math.abs(Math.floor(+t.split(">")[0] / AX_N) - Math.floor(+t.split(">")[1] / AX_N)) === 2 ? -0.5 : 0) + Math.random() * 0.3;
        if (v > bv) { bv = v; best = t; }
      }
      return best;
    },
    draw(el, s, ctx) {
      board(el, "g-ataxx", AX_N);
      const legal = ctx.canMove ? ctx.legal : [];
      const path = ctx.path || [];
      const st = starts(legal), tg = nextSq(legal, path);
      for (let i = 0; i < AX_N * AX_N; i++) {
        const cell = cellBtn((tg.has(i) ? "target" : ""), st.has(i) || tg.has(i), () => ctx.tap(i));
        if (path[0] === i) cell.classList.add("picked");
        if (s.b[i] === -1) { cell.classList.add("hole"); cell.disabled = true; }
        if (s.b[i] === 1) piece(cell, "white"); else if (s.b[i] === 2) piece(cell, "black");
        el.appendChild(cell);
      }
      if (ctx.canMove && legal.length === 1 && legal[0] === "pass") passBtn(el, ctx);
    },
  });
  function ATAXX_APPLY(s, t) {
    const own = s.turn === 0 ? 1 : 2, b = s.b.slice();
    if (t !== "pass") {
      const [a, to] = t.split(">").map(Number);
      const dist = Math.max(Math.abs(Math.floor(a / AX_N) - Math.floor(to / AX_N)), Math.abs(a % AX_N - to % AX_N));
      if (dist === 2) b[a] = 0;
      b[to] = own;
      for (const n of axAdj(to)) if (b[n] === 3 - own) b[n] = own;
    }
    return { b, turn: other(s.turn) };
  }

  /* ---------- 6. Lines of Action 6x6 (Osaragi) ---------- */
  const LA_N = 6;
  function loaCount(b, p, d) {
    const r0 = Math.floor(p / LA_N), c0 = p % LA_N; let n = 1;
    for (const sg of [1, -1]) { let r = r0 + d[0] * sg, c = c0 + d[1] * sg; while (inB(r, c, LA_N)) { if (b[r * LA_N + c]) n++; r += d[0] * sg; c += d[1] * sg; } }
    return n;
  }
  function loaLegal(s) {
    const own = s.turn === 0 ? 1 : 2, out = [];
    for (let p = 0; p < 36; p++) {
      if (s.b[p] !== own) continue;
      const r0 = Math.floor(p / LA_N), c0 = p % LA_N;
      for (const d of DIR8) {
        const n = loaCount(s.b, p, d), r = r0 + d[0] * n, c = c0 + d[1] * n;
        if (!inB(r, c, LA_N)) continue;
        const t = r * LA_N + c;
        if (s.b[t] === own) continue;
        out.push(p + ">" + t);
      }
    }
    return out;
  }
  function comps(b, side) {
    const seen = new Set(); let k = 0;
    for (let i = 0; i < 36; i++) {
      if (b[i] !== side || seen.has(i)) continue;
      k++; const st = [i]; seen.add(i);
      while (st.length) {
        const x = st.pop(), r = Math.floor(x / LA_N), c = x % LA_N;
        for (const [dr, dc] of DIR8) { const rr = r + dr, cc = c + dc; if (!inB(rr, cc, LA_N)) continue; const y = rr * LA_N + cc; if (b[y] === side && !seen.has(y)) { seen.add(y); st.push(y); } }
      }
    }
    return k;
  }
  function loaApply(s, t) {
    const [p, q] = t.split(">").map(Number), b = s.b.slice(), own = s.turn === 0 ? 1 : 2;
    b[p] = 0; b[q] = own;
    return { b, turn: other(s.turn) };
  }
  add({
    id: "loa", name: "Lines of Action", theme: "osaragi", tier: "complex",
    desc: "A piece moves in a line exactly as many squares as there are pieces on that line. Jump over anything, land on an enemy to capture. Make all your pieces one connected group to win.",
    init: () => { const b = Array(36).fill(0); for (let c = 1; c <= 4; c++) { b[c] = 1; b[30 + c] = 1; } for (let r = 1; r <= 4; r++) { b[r * 6] = 2; b[r * 6 + 5] = 2; } return { b, turn: 0 }; },
    turn: s => s.turn,
    legal: loaLegal,
    apply: loaApply,
    over: s => {
      const last = other(s.turn);
      // comps takes the piece value (1 or 2), which is side + 1
      if (comps(s.b, last + 1) === 1) return { winner: last, text: "All of that side's pieces are connected." };
      if (comps(s.b, s.turn + 1) === 1) return { winner: s.turn, text: "All of that side's pieces are connected." };
      if (!loaLegal(s).length) return { winner: last, text: "No moves left for the side to play." };
      return null;
    },
    bot: s => {
      const own = s.turn === 0 ? 1 : 2; let best = null, bv = -Infinity;
      for (const t of shuffle(loaLegal(s))) {
        const n = loaApply(s, t);
        const v = -comps(n.b, own) * 4 + (s.b[+t.split(">")[1]] ? 3 : 0) + Math.random();
        if (v > bv) { bv = v; best = t; }
      }
      return best;
    },
    draw(el, s, ctx) {
      board(el, "g-loa", LA_N);
      const legal = ctx.canMove ? ctx.legal : [];
      const path = ctx.path || [];
      const st = starts(legal), tg = nextSq(legal, path);
      for (let i = 0; i < 36; i++) {
        const r = Math.floor(i / LA_N), c = i % LA_N;
        const cell = cellBtn(((r + c) % 2 ? "dark" : "light") + (tg.has(i) ? " target" : ""), st.has(i) || tg.has(i), () => ctx.tap(i));
        if (path[0] === i) cell.classList.add("picked");
        if (s.b[i] === 1) piece(cell, "black"); else if (s.b[i] === 2) piece(cell, "white");
        el.appendChild(cell);
      }
    },
  });

  /* ---------- 7. Sudoku Duel 4x4 (Reze) ---------- */
  const SD_SOL = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
  const SD_BLANK = [1, 3, 5, 6, 9, 10, 12, 15];
  add({
    id: "sudoku", name: "Sudoku Duel", theme: "reze", tier: "complex",
    desc: "Both of you fill the same 4×4 grid, one number per turn. Rows, columns and 2×2 boxes must hold 1–4 once each. A wrong number loses your turn. More correct numbers wins.",
    init: () => ({ b: SD_SOL.map((v, i) => (SD_BLANK.includes(i) ? 0 : v)), turn: 0, sc: [0, 0], tries: 0 }),
    turn: s => s.turn,
    legal: s => { const out = []; s.b.forEach((v, i) => { if (!v) for (let d = 1; d <= 4; d++) out.push(i + ":" + d); }); return out; },
    apply: (s, t) => {
      const [i, d] = t.split(":").map(Number), ok = d === SD_SOL[i];
      const b = s.b.slice(), sc = s.sc.slice();
      if (ok) { b[i] = d; sc[s.turn]++; }
      return { b, turn: other(s.turn), sc, tries: s.tries + 1 };
    },
    over: s => {
      if (!s.b.some(v => v === 0) || s.tries >= 40) return { winner: s.sc[0] > s.sc[1] ? 0 : s.sc[1] > s.sc[0] ? 1 : -1, text: "Correct numbers: " + s.sc[0] + " to " + s.sc[1] + "." };
      return null;
    },
    bot: s => {
      const empties = s.b.map((v, i) => (v ? -1 : i)).filter(i => i >= 0);
      const i = empties[Math.floor(Math.random() * empties.length)];
      if (Math.random() < 0.85) return i + ":" + SD_SOL[i];
      const wrong = [1, 2, 3, 4].filter(d => d !== SD_SOL[i]);
      return i + ":" + wrong[Math.floor(Math.random() * wrong.length)];
    },
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-sudoku";
      const grid = document.createElement("div"); grid.className = "g-grid"; grid.style.setProperty("--cols", 4);
      const sel = ctx.path && ctx.path.length ? ctx.path[0] : -1;
      for (let i = 0; i < 16; i++) {
        const r = Math.floor(i / 4), c = i % 4;
        const blank = SD_BLANK.includes(i);
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "g-sq sd" + (c === 1 ? " box-r" : "") + (r === 1 ? " box-b" : "") + (i === sel ? " picked" : "") + (blank && !s.b[i] ? " can" : "");
        cell.textContent = s.b[i] || "";
        cell.disabled = !(ctx.canMove && blank && !s.b[i]);
        if (!cell.disabled) cell.addEventListener("click", () => ctx.select(i));
        grid.appendChild(cell);
      }
      el.appendChild(grid);
      if (ctx.canMove && sel >= 0 && !s.b[sel]) {
        const row = document.createElement("div"); row.className = "btns";
        for (let d = 1; d <= 4; d++) {
          const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = d;
          b.addEventListener("click", () => ctx.onMove(sel + ":" + d));
          row.appendChild(b);
        }
        el.appendChild(row);
      }
    },
  });

  /* ---------- 8. Konane 6x6 (Reze) ---------- */
  const KO_N = 6;
  function konaneJumps(b, own) {
    const enemy = 3 - own, out = [];
    for (let p = 0; p < 36; p++) {
      if (b[p] !== own) continue;
      const r = Math.floor(p / KO_N), c = p % KO_N;
      for (const [dr, dc] of [[0,1],[0,-1],[1,0],[-1,0]]) {
        const mr = r + dr, mc = c + dc, lr = r + 2 * dr, lc = c + 2 * dc;
        if (!inB(lr, lc, KO_N)) continue;
        if (b[mr * KO_N + mc] === enemy && b[lr * KO_N + lc] === 0) out.push(p + ">" + (lr * KO_N + lc));
      }
    }
    return out;
  }
  function konaneLegal(s) {
    const own = s.turn === 0 ? 1 : 2;
    if (s.open === 0) return s.b.map((v, i) => (v === 1 ? String(i) : null)).filter(Boolean);
    if (s.open === 1) {
      const out = [], r = Math.floor(s.hole / KO_N), c = s.hole % KO_N;
      for (const [dr, dc] of [[0,1],[0,-1],[1,0],[-1,0]]) if (inB(r + dr, c + dc, KO_N) && s.b[(r + dr) * KO_N + c + dc] === 2) out.push(String((r + dr) * KO_N + c + dc));
      return out;
    }
    return konaneJumps(s.b, own);
  }
  add({
    id: "konane", name: "Konane", theme: "reze", tier: "complex",
    desc: "Hawaiian checkers. Black opens by removing one of its stones, then white removes a neighbour. After that, jump over a neighbouring enemy stone into an empty square to take it. No moves left loses.",
    init: () => ({ b: Array.from({ length: 36 }, (_, i) => ((Math.floor(i / KO_N) + (i % KO_N)) % 2 === 0 ? 1 : 2)), turn: 0, open: 0, hole: -1 }),
    turn: s => s.turn,
    legal: konaneLegal,
    apply: (s, t) => {
      const b = s.b.slice();
      if (s.open === 0) { b[+t] = 0; return { b, turn: 1, open: 1, hole: +t }; }
      if (s.open === 1) { b[+t] = 0; return { b, turn: 0, open: 2, hole: -1 }; }
      const [p, q] = t.split(">").map(Number), own = s.turn === 0 ? 1 : 2;
      const mid = (Math.floor(p / KO_N) + Math.floor(q / KO_N)) / 2 * KO_N + (p % KO_N + q % KO_N) / 2;
      b[p] = 0; b[mid] = 0; b[q] = own;
      return { b, turn: other(s.turn), open: 2, hole: -1 };
    },
    over: s => (s.open === 2 && !konaneLegal(s).length ? { winner: other(s.turn), text: "No jumps left for the side to play." } : null),
    bot: s => {
      const moves = konaneLegal(s);
      if (s.open < 2) return moves[Math.floor(Math.random() * moves.length)];
      const own = s.turn === 0 ? 1 : 2; let best = null, bv = -Infinity;
      for (const t of shuffle(moves)) {
        const n = konaneApplyPreview(s, t);
        const v = konaneJumps(n.b, own).length - konaneJumps(n.b, 3 - own).length + Math.random() * 0.5;
        if (v > bv) { bv = v; best = t; }
      }
      return best;
    },
    draw(el, s, ctx) {
      board(el, "g-konane", KO_N);
      const legal = ctx.canMove ? ctx.legal : [];
      const direct = new Set(legal.filter(t => !t.includes(">")).map(Number));
      const path = ctx.path || [];
      const st = starts(legal), tg = nextSq(legal, path);
      for (let i = 0; i < 36; i++) {
        const r = Math.floor(i / KO_N), c = i % KO_N;
        const on = direct.has(i) || st.has(i) || tg.has(i);
        const cell = cellBtn(((r + c) % 2 ? "dark" : "light") + (tg.has(i) ? " target" : ""), on, () => (direct.has(i) ? ctx.onMove(String(i)) : ctx.tap(i)));
        if (path[0] === i) cell.classList.add("picked");
        if (s.b[i] === 1) piece(cell, "black"); else if (s.b[i] === 2) piece(cell, "white");
        el.appendChild(cell);
      }
    },
  });
  function konaneApplyPreview(s, t) {
    const b = s.b.slice(), [p, q] = t.split(">").map(Number), own = s.turn === 0 ? 1 : 2;
    const mid = (Math.floor(p / KO_N) + Math.floor(q / KO_N)) / 2 * KO_N + (p % KO_N + q % KO_N) / 2;
    b[p] = 0; b[mid] = 0; b[q] = own;
    return { b };
  }

  // Ataxx's apply is reused by its bot; keep one definition.
  GAMES.forEach(g => { if (g.id === "ataxx") g.apply = (s, t) => ATAXX_APPLY(s, t); });
})();

/* Games for the Games page. Each game is a small rules engine plus a bot and a board drawing.
   A game state is plain data; a move is a short string (a "token"). Moves are stored as a
   space-separated list of tokens, so a friend battle can be rebuilt by replaying them. */
(function () {
  const GAMES = [];
  const other = s => 1 - s;
  const add = g => GAMES.push(g);

  /* ---------- 1. Tic-Tac-Toe (Reze) ---------- */
  const TTT_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function tttOver(s) {
    for (const [a, b, c] of TTT_LINES) {
      if (s.b[a] && s.b[a] === s.b[b] && s.b[a] === s.b[c]) return { winner: s.b[a] === "X" ? 0 : 1, text: s.b[a] === "X" ? "X wins!" : "O wins!", line: [a, b, c] };
    }
    if (s.b.every(v => v)) return { winner: -1, text: "A draw." };
    return null;
  }
  function tttScore(s, sideToMove, me, depth) {
    const o = tttOver(s);
    if (o) return o.winner === -1 ? 0 : (o.winner === me ? 10 - depth : depth - 10);
    let best = sideToMove === me ? -Infinity : Infinity;
    for (let i = 0; i < 9; i++) if (!s.b[i]) {
      const b = s.b.slice(); b[i] = sideToMove === 0 ? "X" : "O";
      const v = tttScore({ b, turn: other(sideToMove) }, other(sideToMove), me, depth + 1);
      best = sideToMove === me ? Math.max(best, v) : Math.min(best, v);
    }
    return best;
  }
  add({
    id: "tictactoe", name: "Tic-Tac-Toe", theme: "reze", tier: "simple",
    desc: "Get three in a row before your friend does. The bot never misses a trick.",
    init: () => ({ b: Array(9).fill(""), turn: 0 }),
    turn: s => s.turn,
    legal: s => s.b.map((v, i) => (v ? null : String(i))).filter(x => x !== null),
    apply: (s, t) => { const b = s.b.slice(); b[+t] = s.turn === 0 ? "X" : "O"; return { b, turn: other(s.turn) }; },
    over: s => tttOver(s),
    bot: s => {
      let best = null, bestV = -Infinity;
      for (const t of shuffle(this_legal_ttt(s))) {
        const n = { b: s.b.slice(), turn: other(s.turn) }; n.b[+t] = s.turn === 0 ? "X" : "O";
        const v = tttScore(n, other(s.turn), s.turn, 1);
        if (v > bestV) { bestV = v; best = t; }
      }
      return best;
    },
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-ttt";
      const o = tttOver(s);
      for (let i = 0; i < 9; i++) {
        const c = document.createElement("button");
        c.type = "button"; c.className = "g-cell" + (o && o.line && o.line.includes(i) ? " win" : "");
        c.textContent = s.b[i] || "";
        const playable = ctx.canMove && !s.b[i];
        c.disabled = !playable;
        if (playable) c.addEventListener("click", () => ctx.onMove(String(i)));
        el.appendChild(c);
      }
    },
  });
  function this_legal_ttt(s) { return s.b.map((v, i) => (v ? null : String(i))).filter(x => x !== null); }

  /* ---------- 2. Connect Four (Miku) ---------- */
  const C4_R = 6, C4_C = 7;
  function c4Winner(b) {
    const dirs = [[0,1],[1,0],[1,1],[1,-1]];
    for (let r = 0; r < C4_R; r++) for (let c = 0; c < C4_C; c++) {
      const v = b[r * C4_C + c]; if (v < 0) continue;
      for (const [dr, dc] of dirs) {
        let ok = true, line = [r * C4_C + c];
        for (let k = 1; k < 4; k++) {
          const rr = r + dr * k, cc = c + dc * k;
          if (rr < 0 || rr >= C4_R || cc < 0 || cc >= C4_C || b[rr * C4_C + cc] !== v) { ok = false; break; }
          line.push(rr * C4_C + cc);
        }
        if (ok) return { winner: v, line };
      }
    }
    return null;
  }
  function c4Drop(s, c) {
    const b = s.b.slice();
    for (let r = C4_R - 1; r >= 0; r--) if (b[r * C4_C + c] < 0) { b[r * C4_C + c] = s.turn; break; }
    return { b, turn: other(s.turn) };
  }
  function c4Legal(s) { const out = []; for (let c = 0; c < C4_C; c++) if (s.b[c] < 0) out.push(String(c)); return out; }
  function c4Eval(b, me) {
    let score = 0;
    const centre = [0, 1, 2, 3, 4, 5].map(r => b[r * C4_C + 3]).filter(v => v === me).length;
    score += centre * 3;
    const w = c4Winner(b);
    if (w) return w.winner === me ? 1000 : -1000;
    return score;
  }
  function c4Search(s, depth, alpha, beta, me) {
    const w = c4Winner(s.b);
    if (w) return { v: w.winner === me ? 1000 + depth : -1000 - depth };
    const moves = shuffle(c4Legal(s));
    if (!moves.length) return { v: 0 };
    if (depth === 0) return { v: c4Eval(s.b, me) };
    let best = null;
    if (s.turn === me) {
      let v = -Infinity;
      for (const t of moves) {
        const r = c4Search(c4Drop(s, +t), depth - 1, alpha, beta, me);
        if (r.v > v) { v = r.v; best = t; }
        alpha = Math.max(alpha, v); if (beta <= alpha) break;
      }
      return { v, t: best };
    }
    let v = Infinity;
    for (const t of moves) {
      const r = c4Search(c4Drop(s, +t), depth - 1, alpha, beta, me);
      if (r.v < v) { v = r.v; best = t; }
      beta = Math.min(beta, v); if (beta <= alpha) break;
    }
    return { v, t: best };
  }
  add({
    id: "connectfour", name: "Connect Four", theme: "miku", tier: "simple",
    desc: "Drop discs into columns. Four in a row, straight or diagonal, wins.",
    init: () => ({ b: Array(C4_R * C4_C).fill(-1), turn: 0 }),
    turn: s => s.turn,
    legal: c4Legal,
    apply: (s, t) => c4Drop(s, +t),
    over: s => {
      const w = c4Winner(s.b);
      if (w) return { winner: w.winner, text: w.winner === 0 ? "Red wins!" : "Yellow wins!", line: w.line };
      if (!c4Legal(s).length) return { winner: -1, text: "A draw." };
      return null;
    },
    bot: s => c4Search(s, 4, -Infinity, Infinity, s.turn).t,
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-c4";
      const w = c4Winner(s.b);
      const legal = ctx.canMove ? c4Legal(s) : [];
      for (let r = 0; r < C4_R; r++) for (let c = 0; c < C4_C; c++) {
        const v = s.b[r * C4_C + c];
        const d = document.createElement("button");
        d.type = "button";
        d.className = "g-disc " + (v === 0 ? "red" : v === 1 ? "yellow" : "") + (w && w.line.includes(r * C4_C + c) ? " win" : "");
        d.disabled = !(legal.includes(String(c)));
        if (!d.disabled) d.addEventListener("click", () => ctx.onMove(String(c)));
        el.appendChild(d);
      }
    },
  });

  /* ---------- 3. Nim (Osaragi) ---------- */
  function nimOver(s) {
    if (s.p.every(n => n === 0)) return { winner: other(s.turn), text: "The last stone was taken!" };
    return null;
  }
  add({
    id: "nim", name: "Nim", theme: "osaragi", tier: "simple",
    desc: "Take any number of stones from one pile. Whoever takes the last stone wins.",
    init: () => ({ p: [3, 5, 7], turn: 0 }),
    turn: s => s.turn,
    legal: s => { const out = []; s.p.forEach((n, i) => { for (let k = 1; k <= n; k++) out.push(i + ":" + k); }); return out; },
    apply: (s, t) => { const [i, k] = t.split(":").map(Number); const p = s.p.slice(); p[i] -= k; return { p, turn: other(s.turn) }; },
    over: s => nimOver(s),
    bot: s => {
      const x = s.p.reduce((a, n) => a ^ n, 0);
      if (x) {
        for (let i = 0; i < s.p.length; i++) {
          const target = s.p[i] ^ x;
          if (target < s.p[i]) return i + ":" + (s.p[i] - target);
        }
      }
      let big = 0; s.p.forEach((n, i) => { if (n > s.p[big]) big = i; });
      return big + ":1";
    },
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-nim";
      s.p.forEach((n, i) => {
        const row = document.createElement("div"); row.className = "g-pile";
        const lab = document.createElement("span"); lab.textContent = "Pile " + (i + 1); row.appendChild(lab);
        for (let j = 0; j < n; j++) {
          const st = document.createElement("button");
          st.type = "button"; st.className = "g-stone"; st.textContent = "●";
          st.disabled = !ctx.canMove;
          st.title = "Take " + (n - j);
          if (ctx.canMove) st.addEventListener("click", () => ctx.onMove(i + ":" + (n - j)));
          row.appendChild(st);
        }
        el.appendChild(row);
      });
    },
  });

  /* ---------- 4. Mancala (Reze) ---------- */
  // board: 0-5 your pits, 6 your store, 7-12 their pits, 13 their store
  function mancalaOver(s) {
    const sideEmpty = side => { for (let p = 0; p < 6; p++) if (s.b[side * 7 + p]) return false; return true; };
    if (!sideEmpty(0) && !sideEmpty(1)) return null;
    const b = s.b.slice();
    for (let side = 0; side < 2; side++) for (let p = 0; p < 6; p++) { b[side * 7 + 6] += b[side * 7 + p]; b[side * 7 + p] = 0; }
    if (b[6] === b[13]) return { winner: -1, text: "A draw: " + b[6] + " each.", b };
    return { winner: b[6] > b[13] ? 0 : 1, text: "Stores: " + b[6] + " to " + b[13] + ".", b };
  }
  function mancalaApply(s, t) {
    const b = s.b.slice(), side = s.turn, p = +t;
    let stones = b[side * 7 + p]; b[side * 7 + p] = 0;
    let pos = side * 7 + p;
    const oppStore = (1 - side) * 7 + 6, myStore = side * 7 + 6;
    while (stones > 0) { pos = (pos + 1) % 14; if (pos === oppStore) continue; b[pos]++; stones--; }
    let turn = other(side);
    if (pos === myStore) turn = side;
    else if (pos < 13 && pos !== 6 && pos !== 13 && (pos >= side * 7 && pos < side * 7 + 6) && b[pos] === 1) {
      const opp = 12 - pos;
      if (b[opp] > 0) { b[myStore] += b[opp] + 1; b[opp] = 0; b[pos] = 0; }
    }
    const n = { b, turn };
    const over = mancalaOver(n);
    if (over) n.b = over.b;
    return n;
  }
  function mancalaSearch(s, depth, me) {
    const o = mancalaOver(s);
    if (o || depth === 0) {
      const b = o ? o.b : s.b;
      return { v: b[me * 7 + 6] - b[(1 - me) * 7 + 6] };
    }
    const moves = [];
    for (let p = 0; p < 6; p++) if (s.b[s.turn * 7 + p]) moves.push(String(p));
    let best = null, v = s.turn === me ? -Infinity : Infinity;
    for (const t of moves) {
      const r = mancalaSearch(mancalaApply(s, t), depth - 1, me);
      if (s.turn === me ? r.v > v : r.v < v) { v = r.v; best = t; }
    }
    return { v, t: best };
  }
  add({
    id: "mancala", name: "Mancala", theme: "reze", tier: "simple",
    desc: "Sow your stones around the board. Land in your own store for a free turn, and collect the most.",
    init: () => ({ b: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], turn: 0 }),
    turn: s => s.turn,
    legal: s => { const out = []; for (let p = 0; p < 6; p++) if (s.b[s.turn * 7 + p]) out.push(String(p)); return out; },
    apply: (s, t) => mancalaApply(s, t),
    over: s => mancalaOver(s),
    bot: s => mancalaSearch(s, 4, s.turn).t,
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-mancala";
      const me = ctx.side, them = 1 - me;
      const legal = ctx.canMove ? this_legal_mancala(s) : [];
      const row = (side, rev) => {
        const r = document.createElement("div"); r.className = "g-row";
        const idxs = [0, 1, 2, 3, 4, 5]; (rev ? idxs.reverse() : idxs).forEach(p => {
          const idx = side * 7 + p;
          const b = document.createElement("button"); b.type = "button"; b.className = "g-pit" + (side === me ? " mine" : "");
          b.innerHTML = `<small>${side === me ? "You" : "Friend"}</small>${s.b[idx]}`;
          b.disabled = !(side === me && legal.includes(String(p)));
          if (!b.disabled) b.addEventListener("click", () => ctx.onMove(String(p)));
          r.appendChild(b);
        });
        return r;
      };
      const store = side => { const d = document.createElement("div"); d.className = "g-store"; d.innerHTML = `<small>${side === me ? "Your store" : "Their store"}</small>${s.b[side * 7 + 6]}`; return d; };
      const mid = document.createElement("div"); mid.className = "g-mid";
      mid.appendChild(store(them));
      const pits = document.createElement("div"); pits.className = "g-pits";
      pits.appendChild(row(them, true)); pits.appendChild(row(me, false));
      mid.appendChild(pits); mid.appendChild(store(me));
      el.appendChild(mid);
    },
  });
  function this_legal_mancala(s) { const out = []; for (let p = 0; p < 6; p++) if (s.b[s.turn * 7 + p]) out.push(String(p)); return out; }

  /* ---------- 5. Dots and Boxes (Miku) ---------- */
  // 3x3 boxes, 4x4 dots. h[r*3+c]: edge across the top of row r; v[r*4+c]: edge on the left of column c.
  function dbEdges(s) { return [...s.h.map((x, i) => (x ? null : "h" + i)), ...s.v.map((x, i) => (x ? null : "v" + i))].filter(Boolean); }
  function dbBoxEdges(r, c) { return [["h", r * 3 + c], ["h", (r + 1) * 3 + c], ["v", r * 4 + c], ["v", r * 4 + c + 1]]; }
  function dbApply(s, t) {
    const h = s.h.slice(), v = s.v.slice(), box = s.box.slice(), sc = s.sc.slice();
    const kind = t[0], idx = +t.slice(1);
    (kind === "h" ? h : v)[idx] = 1;
    let got = false;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const bi = r * 3 + c;
      if (box[bi] >= 0) continue;
      if (dbBoxEdges(r, c).every(([k, i]) => (k === "h" ? h : v)[i])) { box[bi] = s.turn; sc[s.turn]++; got = true; }
    }
    return { h, v, box, sc, turn: got ? s.turn : other(s.turn) };
  }
  function dbOver(s) {
    if (dbEdges(s).length) return null;
    if (s.sc[0] === s.sc[1]) return { winner: -1, text: "A draw: " + s.sc[0] + " boxes each." };
    return { winner: s.sc[0] > s.sc[1] ? 0 : 1, text: "Boxes: " + s.sc[0] + " to " + s.sc[1] + "." };
  }
  function dbBot(s) {
    const edges = dbEdges(s);
    // 1. take a box if one is open
    for (const t of edges) { const n = dbApply(s, t); if (n.sc[s.turn] > s.sc[s.turn]) return t; }
    // 2. otherwise avoid giving away a third side of a box
    const giveAway = t => {
      const n = dbApply(s, t);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        if (n.box[r * 3 + c] >= 0) continue;
        const have = dbBoxEdges(r, c).filter(([k, i]) => (k === "h" ? n.h : n.v)[i]).length;
        if (have === 3) return true;
      }
      return false;
    };
    const safe = edges.filter(t => !giveAway(t));
    const pick = safe.length ? safe : edges;
    return pick[Math.floor(Math.random() * pick.length)];
  }
  add({
    id: "dotsandboxes", name: "Dots and Boxes", theme: "miku", tier: "simple",
    desc: "Draw lines between the dots. Whoever closes a box writes their letter in it and plays again.",
    init: () => ({ h: Array(12).fill(0), v: Array(12).fill(0), box: Array(9).fill(-1), sc: [0, 0], turn: 0 }),
    turn: s => s.turn,
    legal: s => dbEdges(s),
    apply: (s, t) => dbApply(s, t),
    over: s => dbOver(s),
    bot: s => dbBot(s),
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-dots";
      const W = 240, P = 60, S = 4;
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 " + W + " " + W); svg.setAttribute("class", "g-svg");
      const legal = ctx.canMove ? dbEdges(s) : [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const bi = r * 3 + c;
        if (s.box[bi] < 0) continue;
        const rect = document.createElementNS(svgNS, "rect");
        rect.setAttribute("x", P + c * 60 + 3); rect.setAttribute("y", P + r * 60 + 3); rect.setAttribute("width", 54); rect.setAttribute("height", 54);
        rect.setAttribute("class", "g-box " + (s.box[bi] === ctx.side ? "mine" : "theirs"));
        svg.appendChild(rect);
      }
      const line = (x1, y1, x2, y2, key, drawn) => {
        const l = document.createElementNS(svgNS, "line");
        l.setAttribute("x1", x1); l.setAttribute("y1", y1); l.setAttribute("x2", x2); l.setAttribute("y2", y2);
        l.setAttribute("class", drawn ? "g-edge on" : "g-edge");
        svg.appendChild(l);
        if (legal.includes(key)) {
          const hit = document.createElementNS(svgNS, "line");
          hit.setAttribute("x1", x1); hit.setAttribute("y1", y1); hit.setAttribute("x2", x2); hit.setAttribute("y2", y2);
          hit.setAttribute("class", "g-hit");
          hit.addEventListener("click", () => ctx.onMove(key));
          svg.appendChild(hit);
        }
      };
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) line(P + c * 60, P + r * 60, P + (c + 1) * 60, P + r * 60, "h" + (r * 3 + c), s.h[r * 3 + c]);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) line(P + c * 60, P + r * 60, P + c * 60, P + (r + 1) * 60, "v" + (r * 4 + c), s.v[r * 4 + c]);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        const d = document.createElementNS(svgNS, "circle");
        d.setAttribute("cx", P + c * 60); d.setAttribute("cy", P + r * 60); d.setAttribute("r", S + 2); d.setAttribute("class", "g-dot");
        svg.appendChild(d);
      }
      el.appendChild(svg);
    },
  });

  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  window.GAME_LIST = GAMES;
})();

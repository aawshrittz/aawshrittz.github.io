/* Mid-level games: Checkers, Gomoku, Othello, Pente, Pig, Snakes and Ladders, Teeko.
   Same contract as games.js: init, turn, legal, apply, over, bot, draw. Moves are tokens. */
(function () {
  const GAMES = window.GAME_LIST;
  const other = s => 1 - s;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const add = g => GAMES.push(g);
  const svgNone = () => {};

  /* ---------- Checkers (Reze) ---------- */
  // squares 0..63 (row*8+col). Dark squares are (row+col) odd. Side 0 = white (moves up), side 1 = black (moves down).
  // piece codes: "w" white man, "W" white king, "b" black man, "B" black king, "" empty.
  const CK_OWN = s => (s.turn === 0 ? ["w", "W"] : ["b", "B"]);
  const CK_OPP = s => (s.turn === 0 ? ["b", "B"] : ["w", "W"]);
  function ckDirs(piece) {
    if (piece === "W" || piece === "B") return [[-1,-1],[-1,1],[1,-1],[1,1]];
    return piece === "w" ? [[-1,-1],[-1,1]] : [[1,-1],[1,1]];
  }
  // all sequences of jumps starting from sq for a piece; returns arrays of squares [sq, land1, land2...]
  function ckJumps(b, from, piece, path, captured, out) {
    let extended = false;
    const [r, c] = [Math.floor(from / 8), from % 8];
    for (const [dr, dc] of ckDirs(piece)) {
      const mr = r + dr, mc = c + dc, lr = r + 2 * dr, lc = c + 2 * dc;
      if (lr < 0 || lr > 7 || lc < 0 || lc > 7) continue;
      const mid = mr * 8 + mc, land = lr * 8 + lc;
      const mp = b[mid];
      if (!mp || captured.includes(mid) || b[land]) continue;
      const enemy = piece === "w" || piece === "W" ? ["b", "B"] : ["w", "W"];
      if (!enemy.includes(mp)) continue;
      extended = true;
      ckJumps(b, land, piece, path.concat([land]), captured.concat([mid]), out);
    }
    if (!extended && captured.length) out.push({ path, captured });
  }
  function ckMoves(s) {
    const b = s.b, own = CK_OWN(s), jumps = [], steps = [];
    for (let sq = 0; sq < 64; sq++) {
      const p = b[sq];
      if (!own.includes(p)) continue;
      const r = Math.floor(sq / 8), c = sq % 8;
      ckJumps(b, sq, p, [sq], [], jumps);
      for (const [dr, dc] of ckDirs(p)) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
        if (!b[nr * 8 + nc]) steps.push({ path: [sq, nr * 8 + nc], captured: [] });
      }
    }
    const list = jumps.length ? jumps : steps;
    return list.map(m => ({ t: m.path.join(">"), path: m.path, captured: m.captured }));
  }
  function ckApply(s, t) {
    const m = ckMoves(s).find(x => x.t === t);
    const b = s.b.slice();
    const from = m.path[0];
    let piece = b[from];
    b[from] = "";
    for (const cap of m.captured) b[cap] = "";
    const last = m.path[m.path.length - 1];
    const row = Math.floor(last / 8);
    if (piece === "w" && row === 0) piece = "W";
    if (piece === "b" && row === 7) piece = "B";
    b[last] = piece;
    return { b, turn: other(s.turn), plies: (s.plies || 0) + 1 };
  }
  function ckOver(s) {
    if (ckMoves(s).length === 0) return { winner: other(s.turn), text: "No moves left for the side to play." };
    if ((s.plies || 0) >= 200) return { winner: -1, text: "A draw: too many moves." };
    return null;
  }
  function ckScore(b, me) {
    let v = 0;
    for (let sq = 0; sq < 64; sq++) {
      const p = b[sq]; if (!p) continue;
      const side = p.toLowerCase() === "w" ? 0 : 1;
      const val = (p === "W" || p === "B" ? 3 : 1) + (side === 0 ? (7 - Math.floor(sq / 8)) * 0.05 : Math.floor(sq / 8) * 0.05);
      v += side === me ? val : -val;
    }
    return v;
  }
  function ckSearch(s, depth, me) {
    const o = ckOver(s);
    if (o || depth === 0) return { v: o ? (o.winner === me ? 100 : o.winner === -1 ? 0 : -100) : ckScore(s.b, me) };
    let best = null, v = s.turn === me ? -Infinity : Infinity;
    for (const m of ckMoves(s)) {
      const r = ckSearch(ckApply(s, m.t), depth - 1, me);
      if (s.turn === me ? r.v > v : r.v < v) { v = r.v; best = m.t; }
    }
    return { v, t: best };
  }
  add({
    id: "checkers", name: "Checkers", theme: "reze", tier: "mid",
    desc: "Jump the other side's pieces and crown your men on the far row. Jumps are forced when you can take.",
    init: () => {
      const b = Array(64).fill("");
      for (let sq = 0; sq < 64; sq++) { const r = Math.floor(sq / 8), c = sq % 8; if ((r + c) % 2 === 0) continue; if (r < 3) b[sq] = "b"; else if (r > 4) b[sq] = "w"; }
      return { b, turn: 0, plies: 0 };
    },
    turn: s => s.turn,
    legal: s => ckMoves(s).map(m => m.t),
    apply: (s, t) => ckApply(s, t),
    over: s => ckOver(s),
    bot: s => ckSearch(s, 3, s.turn).t,
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-checkers";
      const flip = ctx.side === 1;
      const legal = ctx.canMove ? ckMoves(s) : [];
      const path = ctx.path || [];
      const starts = new Set(legal.map(m => m.path[0]));
      const targets = new Set();
      if (path.length) legal.forEach(m => { if (path.every((v, i) => m.path[i] === v) && m.path.length > path.length) targets.add(m.path[path.length]); });
      for (let k = 0; k < 64; k++) {
        const sq = flip ? 63 - k : k;
        const r = Math.floor(sq / 8), c = sq % 8;
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "g-sq " + ((r + c) % 2 === 0 ? "light" : "dark");
        const p = s.b[sq];
        if (p) {
          const d = document.createElement("span");
          d.className = "g-piece " + (p.toLowerCase() === "w" ? "white" : "black") + (p === "W" || p === "B" ? " king" : "");
          cell.appendChild(d);
        }
        if (targets.has(sq)) cell.classList.add("target");
        else if (starts.has(sq)) cell.classList.add("can");
        if (path.length && path[0] === sq) cell.classList.add("picked");
        cell.disabled = !(targets.has(sq) || starts.has(sq));
        if (!cell.disabled) cell.addEventListener("click", () => ctx.tap(sq));
        el.appendChild(cell);
      }
    },
  });

  /* ---------- Gomoku (Miku): five in a row on an 11x11 board ---------- */
  const GM_N = 11;
  function gmWin(b, sq, p) {
    const r = Math.floor(sq / GM_N), c = sq % GM_N;
    for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
      let n = 1;
      for (const sg of [1, -1]) for (let k = 1; k < 5; k++) {
        const rr = r + dr * k * sg, cc = c + dc * k * sg;
        if (rr < 0 || rr >= GM_N || cc < 0 || cc >= GM_N || b[rr * GM_N + cc] !== p) break;
        n++;
      }
      if (n >= 5) return true;
    }
    return false;
  }
  function gmLine(b, sq, p) {
    // how many stones of p would be in a row through sq (both ways), used for the bot
    const r = Math.floor(sq / GM_N), c = sq % GM_N; let best = 0;
    for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
      let n = 1;
      for (const sg of [1, -1]) for (let k = 1; k < 5; k++) {
        const rr = r + dr * k * sg, cc = c + dc * k * sg;
        if (rr < 0 || rr >= GM_N || cc < 0 || cc >= GM_N || b[rr * GM_N + cc] !== p) break;
        n++;
      }
      best = Math.max(best, n);
    }
    return best;
  }
  add({
    id: "gomoku", name: "Gomoku", theme: "miku", tier: "mid",
    desc: "Black and white take turns on an 11×11 board. First to five in a row wins.",
    init: () => ({ b: Array(GM_N * GM_N).fill(""), turn: 0, last: null }),
    turn: s => s.turn,
    legal: s => s.b.map((v, i) => (v ? null : String(i))).filter(x => x !== null),
    apply: (s, t) => { const b = s.b.slice(); b[+t] = s.turn === 0 ? "X" : "O"; return { b, turn: other(s.turn), last: +t }; },
    over: s => {
      if (s.last !== null && s.last !== undefined) {
        const p = s.b[s.last];
        if (p && gmWin(s.b, s.last, p)) return { winner: p === "X" ? 1 : 0, text: (p === "X" ? "Black" : "White") + " made five!" };
      }
      if (s.b.every(v => v)) return { winner: -1, text: "A draw." };
      return null;
    },
    bot: s => {
      let best = null, bestV = -Infinity;
      const me = s.turn === 0 ? "X" : "O", them = me === "X" ? "O" : "X";
      for (const t of shuffle(s.b.map((v, i) => (v ? null : i)).filter(x => x !== null))) {
        const sq = +t;
        const a = gmLine(s.b.map((v, i) => (i === sq ? me : v)), sq, me);
        const d = gmLine(s.b.map((v, i) => (i === sq ? them : v)), sq, them);
        const v = (a >= 5 ? 1e6 : a >= 4 ? 5000 : a * a * 10) + (d >= 5 ? 9e5 : d >= 4 ? 4000 : d * d * 8) + Math.random();
        if (v > bestV) { bestV = v; best = String(sq); }
      }
      return best;
    },
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-gomoku";
      const legal = ctx.canMove ? new Set(this_legal_gomoku(s)) : new Set();
      for (let i = 0; i < GM_N * GM_N; i++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "g-cell g-small " + (s.b[i] === "X" ? "black" : s.b[i] === "O" ? "white" : "");
        cell.disabled = !legal.has(String(i));
        if (!cell.disabled) cell.addEventListener("click", () => ctx.onMove(String(i)));
        el.appendChild(cell);
      }
    },
  });
  function this_legal_gomoku(s) { return s.b.map((v, i) => (v ? null : String(i))).filter(x => x !== null); }

  /* ---------- Othello (Osaragi) ---------- */
  const OT_DIRS = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  function otFlips(b, sq, side) {
    const r = Math.floor(sq / 8), c = sq % 8, mine = side === 0 ? "B" : "W", theirs = side === 0 ? "W" : "B";
    const out = [];
    if (b[sq]) return out;
    for (const [dr, dc] of OT_DIRS) {
      const line = []; let rr = r + dr, cc = c + dc;
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === theirs) { line.push(rr * 8 + cc); rr += dr; cc += dc; }
      if (line.length && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === mine) out.push(...line);
    }
    return out;
  }
  function otLegal(s) {
    const out = [];
    for (let sq = 0; sq < 64; sq++) if (otFlips(s.b, sq, s.turn).length) out.push(String(sq));
    return out.length ? out : ["pass"];
  }
  function otApply(s, t) {
    if (t === "pass") return { b: s.b, turn: other(s.turn), passed: true };
    const sq = +t, b = s.b.slice(), mine = s.turn === 0 ? "B" : "W";
    b[sq] = mine;
    for (const f of otFlips(s.b, sq, s.turn)) b[f] = mine;
    return { b, turn: other(s.turn), passed: false };
  }
  function otCount(b) { let B = 0, W = 0; for (const p of b) { if (p === "B") B++; else if (p === "W") W++; } return { B, W }; }
  function otOver(s) {
    const can = side => { for (let sq = 0; sq < 64; sq++) if (otFlips(s.b, sq, side).length) return true; return false; };
    if (can(0) || can(1)) return null;
    const { B, W } = otCount(s.b);
    if (B === W) return { winner: -1, text: "A draw: " + B + " each." };
    return { winner: B > W ? 0 : 1, text: "Discs: " + Math.max(B, W) + " to " + Math.min(B, W) + "." };
  }
  const OT_W = [[100,-20,10,5,5,10,-20,100],[-20,-50,-2,-2,-2,-2,-50,-20],[10,-2,-1,-1,-1,-1,-2,10],[5,-2,-1,-1,-1,-1,-2,5],[5,-2,-1,-1,-1,-1,-2,5],[10,-2,-1,-1,-1,-1,-2,10],[-20,-50,-2,-2,-2,-2,-50,-20],[100,-20,10,5,5,10,-20,100]];
  function otEval(b, me) {
    const mine = me === 0 ? "B" : "W", theirs = me === 0 ? "W" : "B";
    let v = 0;
    for (let sq = 0; sq < 64; sq++) {
      const r = Math.floor(sq / 8), c = sq % 8;
      if (b[sq] === mine) v += OT_W[r][c]; else if (b[sq] === theirs) v -= OT_W[r][c];
    }
    return v;
  }
  function otSearch(s, depth, me) {
    const o = otOver(s);
    if (o) return { v: o.winner === me ? 10000 : o.winner === -1 ? 0 : -10000 };
    if (depth === 0) return { v: otEval(s.b, me) };
    let best = null, v = s.turn === me ? -Infinity : Infinity;
    for (const t of otLegal(s)) {
      const r = otSearch(otApply(s, t), depth - 1, me);
      if (s.turn === me ? r.v > v : r.v < v) { v = r.v; best = t; }
    }
    return { v, t: best };
  }
  add({
    id: "othello", name: "Othello", theme: "osaragi", tier: "mid",
    desc: "Place discs so you trap your friend's discs between yours. Whoever has more discs at the end wins.",
    init: () => { const b = Array(64).fill(""); b[27] = "W"; b[36] = "W"; b[28] = "B"; b[35] = "B"; return { b, turn: 0 }; },
    turn: s => s.turn,
    legal: s => otLegal(s),
    apply: (s, t) => otApply(s, t),
    over: s => otOver(s),
    bot: s => otSearch(s, 3, s.turn).t,
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-othello";
      const legal = ctx.canMove ? otLegal(s) : [];
      const mine = ctx.side === 0 ? "B" : "W";
      for (let sq = 0; sq < 64; sq++) {
        const cell = document.createElement("button");
        cell.type = "button"; cell.className = "g-sq green";
        const p = s.b[sq];
        if (p) { const d = document.createElement("span"); d.className = "g-piece " + (p === "B" ? "black" : "white"); cell.appendChild(d); }
        cell.disabled = !legal.includes(String(sq));
        if (legal.length === 1 && legal[0] === "pass") cell.disabled = true;
        if (!cell.disabled) { cell.classList.add("can"); cell.addEventListener("click", () => ctx.onMove(String(sq))); }
        el.appendChild(cell);
      }
      if (legal.length === 1 && legal[0] === "pass" && ctx.canMove) {
        const p = document.createElement("button"); p.type = "button"; p.className = "btn"; p.textContent = "Pass";
        p.addEventListener("click", () => ctx.onMove("pass")); p.style.gridColumn = "1 / -1"; el.appendChild(p);
      }
      void mine;
    },
  });

  /* ---------- Pente (Miku): five in a row, and capture pairs to win ---------- */
  const PN_N = 13;
  function pnCaptures(b, sq, p) {
    // a stone placed at sq captures X O O X patterns along 8 directions
    const r = Math.floor(sq / PN_N), c = sq % PN_N, opp = p === "X" ? "O" : "X";
    const out = [];
    for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1],[0,-1],[-1,0],[-1,-1],[-1,1]]) {
      const pts = [];
      for (let k = 1; k <= 3; k++) {
        const rr = r + dr * k, cc = c + dc * k;
        if (rr < 0 || rr >= PN_N || cc < 0 || cc >= PN_N) break;
        pts.push(rr * PN_N + cc);
      }
      if (pts.length === 3 && b[pts[0]] === opp && b[pts[1]] === opp && b[pts[2]] === p) out.push(pts[0], pts[1]);
    }
    return out;
  }
  function pnWin(b, sq, p) {
    const r = Math.floor(sq / PN_N), c = sq % PN_N;
    for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
      let n = 1;
      for (const sg of [1, -1]) for (let k = 1; k < 5; k++) {
        const rr = r + dr * k * sg, cc = c + dc * k * sg;
        if (rr < 0 || rr >= PN_N || cc < 0 || cc >= PN_N || b[rr * PN_N + cc] !== p) break;
        n++;
      }
      if (n >= 5) return true;
    }
    return false;
  }
  add({
    id: "pente", name: "Pente", theme: "miku", tier: "mid",
    desc: "Five in a row wins, but capturing a pair of your friend's stones (X O O X) also counts. Ten captures wins too.",
    init: () => ({ b: Array(PN_N * PN_N).fill(""), turn: 0, caps: [0, 0], last: null }),
    turn: s => s.turn,
    legal: s => s.b.map((v, i) => (v ? null : String(i))).filter(x => x !== null),
    apply: (s, t) => {
      const b = s.b.slice(), p = s.turn === 0 ? "X" : "O", sq = +t;
      b[sq] = p;
      const caps = s.caps.slice();
      for (const c of pnCaptures(b, sq, p)) { if (b[c]) { b[c] = ""; } }
      caps[s.turn] += pnCaptures(s.b.map((v, i) => (i === sq ? p : v)), sq, p).length / 2;
      return { b, turn: other(s.turn), caps, last: sq };
    },
    over: s => {
      if (s.last !== null) {
        const p = s.b[s.last];
        if (p && pnWin(s.b, s.last, p)) return { winner: p === "X" ? 0 : 1, text: (p === "X" ? "Black" : "White") + " made five!" };
      }
      if (s.caps[0] >= 5) return { winner: 0, text: "Black took five pairs!" };
      if (s.caps[1] >= 5) return { winner: 1, text: "White took five pairs!" };
      if (s.b.every(v => v)) return { winner: -1, text: "A draw." };
      return null;
    },
    bot: s => {
      const me = s.turn === 0 ? "X" : "O", center = (PN_N - 1) / 2;
      let best = null, bestV = -Infinity;
      for (const t of shuffle(s.b.map((v, i) => (v ? null : i)).filter(x => x !== null))) {
        const sq = +t;
        const r = Math.floor(sq / PN_N), c = sq % PN_N;
        const caps = pnCaptures(s.b.map((v, i) => (i === sq ? me : v)), sq, me).length;
        const near = [-1,0,1].reduce((n, dr) => n + [-1,0,1].filter(dc => { const rr = r + dr, cc = c + dc; return rr >= 0 && rr < PN_N && cc >= 0 && cc < PN_N && s.b[rr * PN_N + cc]; }).length, 0);
        const v = caps * 50 + near * 3 - (Math.abs(r - center) + Math.abs(c - center)) * 0.5 + Math.random();
        if (v > bestV) { bestV = v; best = String(sq); }
      }
      return best;
    },
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-pente";
      const legal = ctx.canMove ? new Set(s.b.map((v, i) => (v ? null : String(i))).filter(x => x !== null)) : new Set();
      for (let i = 0; i < PN_N * PN_N; i++) {
        const cell = document.createElement("button");
        cell.type = "button"; cell.className = "g-cell g-tiny " + (s.b[i] === "X" ? "black" : s.b[i] === "O" ? "white" : "");
        cell.disabled = !legal.has(String(i));
        if (!cell.disabled) cell.addEventListener("click", () => ctx.onMove(String(i)));
        el.appendChild(cell);
      }
    },
  });

  /* ---------- Pig (Reze): race to 30 with dice ---------- */
  // tokens: roll1..roll6 (a roll), hold. A roll of 1 wipes the turn's points.
  add({
    id: "pig", name: "Pig", theme: "reze", tier: "mid",
    desc: "Roll a die and add to your turn total, or hold to bank it. A 1 wipes out the turn. First to 30 wins.",
    init: () => ({ score: [0, 0], turn: 0, total: 0 }),
    turn: s => s.turn,
    legal: s => ["roll1","roll2","roll3","roll4","roll5","roll6","hold"],
    apply: (s, t) => {
      if (t === "hold") { const score = s.score.slice(); score[s.turn] += s.total; return { score, turn: other(s.turn), total: 0 }; }
      const n = +t.slice(4);
      if (n === 1) return { score: s.score.slice(), turn: other(s.turn), total: 0 };
      return { score: s.score.slice(), turn: s.turn, total: s.total + n };
    },
    over: s => {
      if (s.score[0] >= 30) return { winner: 0, text: "Reached 30 first." };
      if (s.score[1] >= 30) return { winner: 1, text: "Reached 30 first." };
      return null;
    },
    bot: s => (s.total >= 20 || (s.score[s.turn] + s.total >= 30 && s.total > 0) ? "hold" : "roll" + (1 + Math.floor(Math.random() * 6))),
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-pig";
      const row = document.createElement("div"); row.className = "g-scores";
      row.innerHTML = `<div><small>You</small><b>${s.score[ctx.side]}</b></div><div><small>Turn total</small><b>${s.total}</b></div><div><small>Friend</small><b>${s.score[1 - ctx.side]}</b></div>`;
      el.appendChild(row);
      const b = document.createElement("button"); b.type = "button"; b.className = "btn btn--on";
      b.textContent = "🎲 Roll"; b.disabled = !ctx.canMove;
      b.addEventListener("click", () => ctx.onMove("roll" + (1 + Math.floor(Math.random() * 6))));
      const h = document.createElement("button"); h.type = "button"; h.className = "btn";
      h.textContent = "Hold " + s.total; h.disabled = !ctx.canMove || s.total === 0;
      h.addEventListener("click", () => ctx.onMove("hold"));
      const btns = document.createElement("div"); btns.className = "btns"; btns.append(b, h); el.appendChild(btns);
    },
  });

  /* ---------- Snakes and Ladders (Miku): race to 100 ---------- */
  const SL_JUMP = { 4: 14, 9: 31, 17: 7, 20: 38, 28: 84, 40: 59, 51: 67, 54: 34, 62: 19, 63: 81, 64: 60, 71: 91, 87: 24, 93: 73, 95: 75, 99: 78, 22: 58, 37: 3, 46: 25, 49: 11 };
  add({
    id: "snakes", name: "Snakes and Ladders", theme: "miku", tier: "mid",
    desc: "Roll and climb the board to 100. Ladders lift you up, snakes drop you down. You must land exactly on 100.",
    init: () => ({ pos: [0, 0], turn: 0 }),
    turn: s => s.turn,
    legal: s => ["roll1","roll2","roll3","roll4","roll5","roll6"],
    apply: (s, t) => {
      const n = +t.slice(4), pos = s.pos.slice();
      let p = pos[s.turn] + n;
      if (p <= 100) { p = SL_JUMP[p] || p; pos[s.turn] = p; }
      return { pos, turn: other(s.turn) };
    },
    over: s => (s.pos[0] === 100 ? { winner: 0, text: "Reached 100 first." } : s.pos[1] === 100 ? { winner: 1, text: "Reached 100 first." } : null),
    bot: () => "roll" + (1 + Math.floor(Math.random() * 6)),
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-snakes";
      const grid = document.createElement("div"); grid.className = "g-sl-grid";
      for (let k = 0; k < 100; k++) {
        const rb = 9 - Math.floor(k / 10), ci = k % 10; const n = rb % 2 === 0 ? rb * 10 + ci + 1 : rb * 10 + (10 - ci);
        const d = document.createElement("div"); d.className = "g-sl-cell";
        d.textContent = n;
        if (s.pos[0] === n) d.innerHTML += '<span class="mk you">Y</span>';
        if (s.pos[1] === n) d.innerHTML += '<span class="mk fr">F</span>';
        if (SL_JUMP[n]) d.classList.add(SL_JUMP[n] > n ? "ladder" : "snake");
        grid.appendChild(d);
      }
      el.appendChild(grid);
      const b = document.createElement("button"); b.type = "button"; b.className = "btn btn--on";
      b.textContent = "🎲 Roll"; b.disabled = !ctx.canMove;
      b.addEventListener("click", () => ctx.onMove("roll" + (1 + Math.floor(Math.random() * 6))));
      el.appendChild(b);
    },
  });

  /* ---------- Teeko (Reze): four in a row (or a square) on 5x5 ---------- */
  // each side places 4 stones, then moves one of its stones to a neighbour square each turn.
  function tkWin(b, p) {
    const sq = i => b[i] === p;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      const i = r * 5 + c;
      if (c <= 1 && sq(i) && sq(i + 1) && sq(i + 2) && sq(i + 3)) return true;
      if (r <= 1 && sq(i) && sq(i + 5) && sq(i + 10) && sq(i + 15)) return true;
      if (r <= 1 && c <= 1 && sq(i) && sq(i + 6) && sq(i + 12) && sq(i + 18)) return true;
      if (r <= 1 && c >= 3 && sq(i) && sq(i + 4) && sq(i + 8) && sq(i + 12)) return true;
      if (r <= 3 && c <= 3 && sq(i) && sq(i + 1) && sq(i + 5) && sq(i + 6)) return true;
    }
    return false;
  }
  const tkNeighbours = i => { const r = Math.floor(i / 5), c = i % 5, out = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < 5 && cc >= 0 && cc < 5) out.push(rr * 5 + cc); } return out; };
  function tkLegal(s) {
    const mine = s.turn === 0 ? "X" : "O", placed = s.b.filter(v => v === "X" || v === "O").length;
    const count = s.stones[s.turn];
    const out = [];
    if (count < 4) { s.b.forEach((v, i) => { if (!v) out.push(String(i)); }); return out; }
    s.b.forEach((v, i) => { if (v === mine) tkNeighbours(i).forEach(j => { if (!s.b[j]) out.push(i + ">" + j); }); });
    return out.length ? out : [];
    void placed;
  }
  add({
    id: "teeko", name: "Teeko", theme: "reze", tier: "mid",
    desc: "Place four stones, then slide one stone each turn to get four in a row or a square.",
    init: () => ({ b: Array(25).fill(""), turn: 0, stones: [0, 0] }),
    turn: s => s.turn,
    legal: s => tkLegal(s),
    apply: (s, t) => {
      const b = s.b.slice(), p = s.turn === 0 ? "X" : "O", stones = s.stones.slice();
      if (t.includes(">")) { const [a, c] = t.split(">").map(Number); b[a] = ""; b[c] = p; }
      else { b[+t] = p; stones[s.turn]++; }
      return { b, turn: other(s.turn), stones };
    },
    over: s => {
      for (const p of ["X", "O"]) if (tkWin(s.b, p)) return { winner: p === "X" ? 0 : 1, text: (p === "X" ? "Player 1" : "Player 2") + " made four!" };
      if (!tkLegal(s).length) return { winner: other(s.turn), text: "No moves left." };
      return null;
    },
    bot: s => {
      const moves = shuffle(tkLegal(s));
      for (const t of moves) { const n = this_tk_apply(s, t); if (tkWin(n.b, s.turn === 0 ? "X" : "O")) return t; }
      return moves[0];
    },
    draw(el, s, ctx) {
      el.innerHTML = ""; el.className = "g-board g-teeko";
      const legal = ctx.canMove ? tkLegal(s) : [];
      const path = ctx.path || [];
      const placeable = new Set(legal.filter(t => !t.includes(">")).map(Number));
      const movable = new Set(legal.filter(t => t.includes(">")).map(t => +t.split(">")[0]));
      const targets = new Set(path.length ? legal.filter(t => t.includes(">") && +t.split(">")[0] === path[0]).map(t => +t.split(">")[1]) : []);
      for (let i = 0; i < 25; i++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "g-cell g-small " + (s.b[i] === "X" ? "black" : s.b[i] === "O" ? "white" : "");
        if (path.length && path[0] === i) cell.classList.add("picked");
        const on = placeable.has(i) || movable.has(i) || targets.has(i);
        if (on) cell.classList.add("can");
        cell.disabled = !on;
        if (on) cell.addEventListener("click", () => ctx.tap(i));
        el.appendChild(cell);
      }
    },
  });
  function this_tk_apply(s, t) {
    const b = s.b.slice(), p = s.turn === 0 ? "X" : "O", stones = s.stones.slice();
    if (t.includes(">")) { const [a, c] = t.split(">").map(Number); b[a] = ""; b[c] = p; } else { b[+t] = p; stones[s.turn]++; }
    return { b, turn: other(s.turn), stones };
  }
  void svgNone;
})();

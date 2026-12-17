/* Chess rules and a simple bot search, with no outside libraries.
   Board: 64 squares, index = row * 8 + col. Row 0 is rank 8 (top), row 7 is rank 1 (bottom).
   White pieces are upper case (P N B R Q K), black pieces are lower case. Empty square = "". */
(function (root) {
  const KN = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  const KG = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const DIAG = [[-1,-1],[-1,1],[1,-1],[1,1]];
  const ORTH = [[-1,0],[1,0],[0,-1],[0,1]];
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const CENTER = [0,0,0,0,0,0,0,0, 0,4,4,4,4,4,4,0, 0,4,8,8,8,8,4,0, 0,4,8,12,12,8,4,0, 0,4,8,12,12,8,4,0, 0,4,8,8,8,8,4,0, 0,4,4,4,4,4,4,0, 0,0,0,0,0,0,0,0];

  const color = p => (p === "" ? null : p === p.toUpperCase() ? "w" : "b");
  const rc = i => [i >> 3, i & 7];
  const idx = (r, c) => r * 8 + c;
  const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  function start() {
    const back = "rnbqkbnr";
    const b = new Array(64).fill("");
    for (let c = 0; c < 8; c++) {
      b[c] = back[c];
      b[8 + c] = "p";
      b[48 + c] = "P";
      b[56 + c] = back[c].toUpperCase();
    }
    return { board: b, turn: "w", castle: { K: true, Q: true, k: true, q: true }, ep: -1 };
  }

  function attacked(board, sq, by) {
    const [r, c] = rc(sq);
    const pawn = by === "w" ? "P" : "p";
    const pr = by === "w" ? r + 1 : r - 1; // a white pawn attacks upward, so it sits below the target
    for (const dc of [-1, 1]) if (inside(pr, c + dc) && board[idx(pr, c + dc)] === pawn) return true;
    const knight = by === "w" ? "N" : "n";
    for (const [dr, dc] of KN) if (inside(r + dr, c + dc) && board[idx(r + dr, c + dc)] === knight) return true;
    const king = by === "w" ? "K" : "k";
    for (const [dr, dc] of KG) if (inside(r + dr, c + dc) && board[idx(r + dr, c + dc)] === king) return true;
    const bishop = by === "w" ? "B" : "b", rook = by === "w" ? "R" : "r", queen = by === "w" ? "Q" : "q";
    for (const [dr, dc] of DIAG) {
      let rr = r + dr, cc = c + dc;
      while (inside(rr, cc)) { const p = board[idx(rr, cc)]; if (p) { if (p === bishop || p === queen) return true; break; } rr += dr; cc += dc; }
    }
    for (const [dr, dc] of ORTH) {
      let rr = r + dr, cc = c + dc;
      while (inside(rr, cc)) { const p = board[idx(rr, cc)]; if (p) { if (p === rook || p === queen) return true; break; } rr += dr; cc += dc; }
    }
    return false;
  }

  function kingSq(board, col) {
    const k = col === "w" ? "K" : "k";
    return board.indexOf(k);
  }
  const inCheck = (s, col) => attacked(s.board, kingSq(s.board, col), col === "w" ? "b" : "w");

  // pseudo-legal moves: {f, t, promo, ep, castle}
  function pseudo(s) {
    const { board, turn: col } = s;
    const out = [];
    const opp = col === "w" ? "b" : "w";
    for (let from = 0; from < 64; from++) {
      const p = board[from];
      if (!p || color(p) !== col) continue;
      const [r, c] = rc(from);
      const t = p.toLowerCase();
      if (t === "p") {
        const dir = col === "w" ? -1 : 1;
        const startRow = col === "w" ? 6 : 1, lastRow = col === "w" ? 0 : 7;
        const push = (to, extra) => {
          const m = Object.assign({ f: from, t: to, promo: "" }, extra || {});
          if (rc(to)[0] === lastRow) for (const pr of ["q", "r", "b", "n"]) out.push(Object.assign({}, m, { promo: pr }));
          else out.push(m);
        };
        if (inside(r + dir, c) && !board[idx(r + dir, c)]) {
          push(idx(r + dir, c));
          if (r === startRow && !board[idx(r + 2 * dir, c)]) push(idx(r + 2 * dir, c));
        }
        for (const dc of [-1, 1]) {
          if (!inside(r + dir, c + dc)) continue;
          const to = idx(r + dir, c + dc);
          const target = board[to];
          if (target && color(target) === opp) push(to);
          else if (to === s.ep) push(to, { ep: true });
        }
      } else if (t === "n" || t === "k") {
        const dirs = t === "n" ? KN : KG;
        for (const [dr, dc] of dirs) {
          if (!inside(r + dr, c + dc)) continue;
          const to = idx(r + dr, c + dc);
          if (!board[to] || color(board[to]) === opp) out.push({ f: from, t: to, promo: "" });
        }
        if (t === "k") castles(s, col, from, out);
      } else {
        const dirs = t === "b" ? DIAG : t === "r" ? ORTH : KG;
        const slide = t !== "k";
        for (const [dr, dc] of dirs) {
          let rr = r + dr, cc = c + dc;
          while (inside(rr, cc)) {
            const to = idx(rr, cc), target = board[to];
            if (target) { if (color(target) === opp) out.push({ f: from, t: to, promo: "" }); break; }
            out.push({ f: from, t: to, promo: "" });
            if (!slide) break;
            rr += dr; cc += dc;
          }
        }
      }
    }
    return out;
  }

  function castles(s, col, from, out) {
    const { board } = s;
    const opp = col === "w" ? "b" : "w";
    const home = col === "w" ? 60 : 4;
    if (from !== home) return;
    const k = s.castle, ks = col === "w" ? k.K : k.k, qs = col === "w" ? k.Q : k.q;
    const rook = col === "w" ? "R" : "r";
    if (ks && board[home + 3] === rook && !board[home + 1] && !board[home + 2] &&
        !attacked(board, home, opp) && !attacked(board, home + 1, opp) && !attacked(board, home + 2, opp))
      out.push({ f: from, t: home + 2, promo: "", castle: true });
    if (qs && board[home - 4] === rook && !board[home - 1] && !board[home - 2] && !board[home - 3] &&
        !attacked(board, home, opp) && !attacked(board, home - 1, opp) && !attacked(board, home - 2, opp))
      out.push({ f: from, t: home - 2, promo: "", castle: true });
  }

  function make(s, m) {
    const board = s.board.slice();
    const piece = board[m.f];
    const col = s.turn;
    const castle = Object.assign({}, s.castle);
    let ep = -1;
    board[m.t] = piece;
    board[m.f] = "";
    if (m.ep) board[idx(rc(m.f)[0], rc(m.t)[1])] = "";
    if (m.promo) board[m.t] = col === "w" ? m.promo.toUpperCase() : m.promo;
    if (m.castle) {
      const row = rc(m.f)[0];
      if (rc(m.t)[1] === 6) { board[idx(row, 5)] = board[idx(row, 7)]; board[idx(row, 7)] = ""; }
      else { board[idx(row, 3)] = board[idx(row, 0)]; board[idx(row, 0)] = ""; }
    }
    if (piece === "K") { castle.K = false; castle.Q = false; }
    if (piece === "k") { castle.k = false; castle.q = false; }
    for (const sq of [m.f, m.t]) {
      if (sq === 63) castle.K = false;
      if (sq === 56) castle.Q = false;
      if (sq === 7) castle.k = false;
      if (sq === 0) castle.q = false;
    }
    if (piece.toLowerCase() === "p" && Math.abs(rc(m.t)[0] - rc(m.f)[0]) === 2) ep = (m.f + m.t) / 2;
    return { board, turn: col === "w" ? "b" : "w", castle, ep };
  }

  function legal(s) {
    return pseudo(s).filter(m => !inCheck(make(s, m), s.turn));
  }

  function evaluate(s) {
    // score from the point of view of the side to move
    let score = 0;
    for (let i = 0; i < 64; i++) {
      const p = s.board[i];
      if (!p) continue;
      const t = p.toLowerCase();
      const v = VAL[t] + (t === "k" ? 0 : CENTER[color(p) === "w" ? i : 63 - i] * 1.5);
      score += color(p) === "w" ? v : -v;
    }
    return s.turn === "w" ? score : -score;
  }

  // negamax with alpha-beta
  function ordered(s) {
    const moves = legal(s);
    return moves.sort((a, b) => (s.board[b.t] ? VAL[s.board[b.t].toLowerCase()] : 0) - (s.board[a.t] ? VAL[s.board[a.t].toLowerCase()] : 0));
  }

  function search(s, depth, alpha, beta) {
    const moves = ordered(s);
    if (moves.length === 0) return inCheck(s, s.turn) ? -100000 + (10 - depth) : 0;
    if (depth === 0) return evaluate(s);
    let best = -Infinity;
    for (const m of moves) {
      const v = -search(make(s, m), depth - 1, -beta, -alpha);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }

  // score of every legal move at a depth (for ranking and for the review)
  function scoreMoves(s, depth) {
    return legal(s).map(m => ({ m, v: -search(make(s, m), depth - 1, -Infinity, Infinity) }))
      .sort((a, b) => b.v - a.v);
  }

  /* bot: search depth and mistakes grow with its Elo */
  function botMove(s, elo, rand = Math.random) {
    const moves = legal(s);
    if (!moves.length) return null;
    const depth = elo < 500 ? 1 : elo < 1300 ? 2 : 3;
    const blunder = Math.max(0, (1500 - elo) / 1500) * 0.55; // weaker bots sometimes pick a random move
    if (rand() < blunder) return moves[Math.floor(rand() * moves.length)];
    // root search with alpha-beta: keep the best move found so far
    let best = null, alpha = -Infinity;
    for (const m of ordered(s)) {
      const v = -search(make(s, m), depth - 1, -Infinity, -alpha);
      if (best === null || v > alpha) { alpha = v; best = m; }
    }
    return best;
  }

  // a position's identity for repetition: board, side to move, castling rights, en passant square
  function key(s) {
    return s.board.join("") + s.turn + (s.castle.K ? "K" : "") + (s.castle.Q ? "Q" : "") + (s.castle.k ? "k" : "") + (s.castle.q ? "q" : "") + s.ep;
  }

  // dead position: neither side can ever checkmate (king alone, or king with one minor piece)
  function insufficient(s) {
    const minors = [];
    for (const p of s.board) {
      if (!p) continue;
      const t = p.toLowerCase();
      if (t === "k") continue;
      if (t === "n" || t === "b") minors.push(t);
      else return false; // pawn, rook or queen left
    }
    return minors.length === 0 || (minors.length === 1);
  }

  // game end. history: keys of every position so far (for threefold repetition);
  // halfmoves: plies since the last pawn move or capture (for the 50-move rule)
  function status(s, history = [], halfmoves = 0) {
    const moves = legal(s);
    if (!moves.length) {
      if (inCheck(s, s.turn)) return { over: true, result: s.turn === "w" ? "0-1" : "1-0", text: "checkmate" };
      return { over: true, result: "1/2-1/2", text: "stalemate" };
    }
    if (insufficient(s)) return { over: true, result: "1/2-1/2", text: "insufficient material" };
    if (halfmoves >= 100) return { over: true, result: "1/2-1/2", text: "50-move rule" };
    const k = key(s);
    if (history.filter(x => x === k).length >= 3) return { over: true, result: "1/2-1/2", text: "threefold repetition" };
    return { over: false };
  }

  function sqName(i) { const [r, c] = rc(i); return "abcdefgh"[c] + (8 - r); }
  function moveName(m) { return sqName(m.f) + sqName(m.t) + (m.promo ? m.promo : ""); }

  const api = { start, legal, make, status, key, insufficient, botMove, scoreMoves, inCheck, sqName, moveName, kingSq, color, rc, idx, search };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ChessEngine = api;
})(typeof window !== "undefined" ? window : globalThis);

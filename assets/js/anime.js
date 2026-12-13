/* Original cel-shaded anime portraits, drawn in SVG (300 x 360 space). */
window.Anime = (() => {
  let uid = 0;
  const LINE = "#2a1c2c";

  /* one eye, drawn around 0,0 for the left side; the right side is mirrored */
  function eye(o, id) {
    const h = o.eyeH;                       // openness
    return `
      <path d="M-19 ${-h * .55}C-8 ${-h - 4} 10 ${-h - 3} 18 ${-h * .5}L15 ${h * .7}C6 ${h + 3} -9 ${h + 3} -15 ${h * .6}Z" fill="#fff"/>
      <clipPath id="${id}"><path d="M-19 ${-h * .55}C-8 ${-h - 4} 10 ${-h - 3} 18 ${-h * .5}L15 ${h * .7}C6 ${h + 3} -9 ${h + 3} -15 ${h * .6}Z"/></clipPath>
      <g clip-path="url(#${id})">
        <ellipse cx="1" cy="1" rx="12.5" ry="${Math.max(h + 3, 13)}" fill="url(#${id}g)" stroke="${o.eyeDark}" stroke-width="2"/>
        <ellipse cx="1" cy="2" rx="5" ry="${Math.min(h * .65, 9)}" fill="${o.eyeDark}"/>
        <path d="M-10 ${h * .45}Q1 ${h + 4} 12 ${h * .45}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>
        <path d="M-20 ${-h - 6}H20V${-h * .35}H-20Z" fill="${o.eyeDark}" opacity=".35"/>
      </g>
      <ellipse cx="-4" cy="${-h * .35}" rx="4.5" ry="5.5" fill="#fff"/>
      <circle cx="7" cy="${h * .4}" r="2.2" fill="#fff"/>
      <path d="M-23 ${-h * .4}L-19 ${-h * .7}C-8 ${-h - 7} 10 ${-h - 6} 20 ${-h * .55}L18 ${-h * .2}C8 ${-h - 1} -7 ${-h - 1} -19 ${-h * .4}Z" fill="${LINE}"/>
      <path d="M-9 ${h + 2}Q2 ${h + 4} 11 ${h}" fill="none" stroke="${LINE}" stroke-width="1.6"/>`;
  }

  const BACK = {
    spiky: "M82 120L48 168L76 166L54 214L90 196L94 232L120 190L182 190L208 232L212 196L248 214L224 166L252 166L218 120C214 40 86 40 82 120Z",
    neat:  "M84 210C62 160 66 66 150 58C236 66 238 160 216 210L190 196L110 196Z",
    messy: "M80 214L58 198L74 186L50 158L76 152C62 70 110 46 156 48C216 46 244 96 226 152L252 162L228 184L244 204L212 208L190 186L110 186Z",
    long:  "M86 110C70 180 68 260 34 346C62 342 74 330 80 316C82 340 76 352 70 360L132 360L140 250L164 250L170 360L232 360C224 350 220 336 222 316C230 332 244 344 268 344C232 262 232 180 214 110C200 44 100 44 86 110Z",
    sweep: "M84 222L76 190C54 120 90 52 154 54C222 56 246 120 226 188L236 226L204 206L194 228L182 188L112 188L106 226L96 206Z",
    under: "M90 170C74 90 104 56 150 54C200 56 230 90 210 170L198 150L102 150Z",
  };
  const FRONT = {
    spiky: "M86 162L76 112C78 62 112 44 150 44C196 44 226 70 224 118L214 160L204 118L198 150L180 100L174 146L158 92L142 142L140 100L118 150L114 108L98 138L94 118Z",
    neat:  "M86 176C72 90 104 56 152 56C204 56 230 92 214 176C208 140 202 122 190 108C182 130 150 144 108 146C132 132 150 112 158 92C136 116 112 122 100 128C92 140 88 156 86 176Z",
    messy: "M88 170C70 96 100 56 152 54C206 52 236 94 212 170L206 126L192 152L188 112L170 142L166 104L148 136L134 100L124 146L112 118L100 148L98 126Z",
    long:  "M88 196C72 108 90 56 150 54C212 54 232 108 212 196C208 168 204 152 196 134L190 154C184 130 176 116 166 104C168 126 164 138 156 148C154 128 148 114 142 106C136 128 124 144 106 154C110 140 112 128 112 118C98 138 92 164 88 196Z",
    sweep: "M84 180C74 90 102 54 154 54C208 56 232 96 218 164C212 138 204 122 190 110L186 134C176 118 164 108 150 104C158 130 162 160 152 196C142 178 140 164 140 152C130 170 116 180 100 186C104 170 104 156 102 146C94 156 90 166 84 180Z",
    under: "M94 140C88 82 116 58 152 58C194 58 216 84 208 136L196 112C188 128 172 138 150 140C160 126 164 112 164 102C148 124 122 134 94 140Z",
  };
  const MOUTH = {
    smirk: `<path d="M139 222Q154 226 167 215" fill="none"/>`,
    soft:  `<path d="M140 219Q150 226 160 219" fill="none"/>`,
    grin:  `<path d="M133 214Q150 220 168 214Q164 234 150 235Q137 234 133 214Z" fill="#7d2238"/><path d="M135 216Q150 222 166 216L164 219Q150 225 137 219Z" fill="#fff" stroke="none"/>`,
    calm:  `<path d="M142 221H158" fill="none"/>`,
  };

  function hair(o, g, d) {
    return `<path d="${d}" fill="url(#${g})" stroke="${o.hairLine}" stroke-width="2.5"/>`;
  }

  /* face, eyes and hair; front and back are returned apart so a body can sit between */
  function head(o) {
    const id = `an${++uid}`;
    const face = "M94 134C92 182 104 208 124 228Q140 244 150 246Q160 244 176 228C196 208 208 182 206 134C204 86 180 74 150 74C120 74 96 86 94 134Z";
    const defs = `
      <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.hairTop}"/><stop offset="1" stop-color="${o.hairEnd}"/></linearGradient>
      <linearGradient id="${id}Lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.eyeDark}"/><stop offset=".85" stop-color="${o.eye}"/></linearGradient>
      <linearGradient id="${id}Rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.eyeDark}"/><stop offset=".85" stop-color="${o.eye}"/></linearGradient>
      <clipPath id="${id}f"><path d="${face}"/></clipPath>
      <clipPath id="${id}t"><path d="${FRONT[o.style]}"/></clipPath>`;
    const back = `<defs>${defs}</defs>${hair(o, id + "h", BACK[o.style])}`;
    const front = `
      <g stroke="${LINE}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M96 156C80 148 80 184 100 190ZM204 156C220 148 220 184 200 190Z" fill="#fbd9c5"/>
        <path d="${face}" fill="#ffe6d6"/>
      </g>
      <g clip-path="url(#${id}f)">
        <path d="${FRONT[o.style]}" transform="translate(0 11)" fill="#e9b4a6" opacity=".75"/>
        <path d="M206 140C206 200 176 236 150 248C180 232 192 196 190 150Z" fill="#f2c4b2"/>
      </g>
      <g transform="translate(123 174)">${eye(o, id + "L")}</g>
      <g transform="translate(177 174) scale(-1 1)">${eye(o, id + "R")}</g>
      <g fill="none" stroke="${o.hairLine}" stroke-width="3" stroke-linecap="round">${o.brow === "fierce"
        ? `<path d="M106 144L139 153M194 144L161 153"/>`
        : `<path d="M106 149Q121 142 138 147M194 149Q179 142 162 147"/>`}</g>
      <g stroke="${LINE}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <path d="M152 196L148 204L152 205" fill="none" stroke="#c9877a" stroke-width="2"/>
        ${MOUTH[o.mouth]}
      </g>
      ${o.blush ? `<g stroke="#f0808f" stroke-width="2" stroke-linecap="round"><path d="M103 198l-4 8M111 198l-4 8M119 198l-4 8M188 198l-4 8M196 198l-4 8M204 198l-4 8"/></g>` : ""}
      ${hair(o, id + "h", FRONT[o.style])}
      <g clip-path="url(#${id}t)" fill="#fff">
        <path d="M80 108Q150 66 226 104L218 112L206 104L196 116L182 99L170 112L152 96L138 112L122 100L112 118L100 108L86 122Z" opacity=".42"/>
      </g>
      <g fill="none" stroke="${o.hairLine}" stroke-width="1.6" opacity=".7" stroke-linecap="round">
        <path d="M150 58Q122 74 108 112M156 58Q184 72 196 108M142 62Q138 80 130 94"/>
      </g>`;
    return { back, front };
  }

  return { head };
})();

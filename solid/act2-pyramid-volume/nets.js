// 전개도 그리기 (SVG 문자열 반환)
window.NETS = (() => {
  const C = { base: "#cfe3f7", side: "#f8e7b0", line: "#2b2b3a", lab: "#3b3bc4", dash: "#8a8aa8" };
  const R = d => d * Math.PI / 180;
  const f = n => +n.toFixed(3);

  function wrap(body, pts, extra = 0) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const pad = Math.max(x1 - x0, y1 - y0) * (0.1 + extra);
    x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    return `<svg viewBox="${f(x0)} ${f(y0)} ${f(x1 - x0)} ${f(y1 - y0)}" class="net" role="img" aria-label="전개도">${body}</svg>`;
  }
  const sizeOf = pts => {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  };
  const poly = (ps, fill, sw) => `<polygon points="${ps.map(p => f(p[0]) + "," + f(p[1])).join(" ")}" fill="${fill}" stroke="${C.line}" stroke-width="${f(sw)}" stroke-linejoin="round"/>`;
  const line = (a, b, sw, dash) => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${dash ? C.dash : C.line}" stroke-width="${f(sw)}" ${dash ? `stroke-dasharray="${f(sw * 4)} ${f(sw * 3)}"` : ""}/>`;
  const txt = (x, y, s, fs, anchor = "middle", color = C.lab) =>
    `<text x="${f(x)}" y="${f(y)}" font-size="${f(fs)}" fill="${color}" text-anchor="${anchor}" dominant-baseline="middle" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="${f(fs * 0.28)}" stroke-linejoin="round">${s}</text>`;
  const circ = (c, r, fill, sw) => `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="${fill}" stroke="${C.line}" stroke-width="${f(sw)}"/>`;

  // 정사각뿔: 밑변 a, 옆면 삼각형 높이 hs
  function pyramid(a, hs, lab) {
    const h = a / 2, top = [0, -h - hs];
    const pts = [[-h, -h], [h, -h], [h, h], [-h, h], top, [0, h + hs], [-h - hs, 0], [h + hs, 0]];
    const S = sizeOf(pts), sw = S * 0.006, fs = S * 0.06;
    let b = "";
    b += poly([[-h, -h], [h, -h], top], C.side, sw);
    b += poly([[-h, h], [h, h], [0, h + hs]], C.side, sw);
    b += poly([[-h, -h], [-h, h], [-h - hs, 0]], C.side, sw);
    b += poly([[h, -h], [h, h], [h + hs, 0]], C.side, sw);
    b += poly([[-h, -h], [h, -h], [h, h], [-h, h]], C.base, sw);
    b += line([0, -h], top, sw, true);
    b += txt(0, 0, "밑면", fs * 0.85, "middle", C.line);
    b += txt(0, h - fs * 0.8, lab.a, fs);
    b += txt(fs * 0.4, -h - hs * 0.45, lab.hs, fs, "start");
    b += txt(-h - hs * 0.38, 0, "옆면", fs * 0.75, "middle", C.line);
    return wrap(b, pts);
  }

  // 원뿔: 모선 l, 밑면 반지름 r (중심각은 자동 계산, deg로 직접 줄 수도 있음)
  function cone(l, r, lab, deg) {
    deg = deg ?? 360 * r / l;
    const a1 = R(90 - deg / 2), a2 = R(90 + deg / 2);
    const A = [l * Math.cos(a1), l * Math.sin(a1)], B = [l * Math.cos(a2), l * Math.sin(a2)];
    const pts = [[0, 0], [0, l + 2 * r], [r, l + r], [-r, l + r]];
    for (let t = a1; t <= a2; t += 0.05) pts.push([l * Math.cos(t), l * Math.sin(t)]);
    const S = sizeOf(pts), sw = S * 0.006, fs = S * 0.075;
    pts.push([0, l + 2 * r + fs * 2.2]);
    let b = `<path d="M0 0 L${f(A[0])} ${f(A[1])} A${f(l)} ${f(l)} 0 ${deg > 180 ? 1 : 0} 1 ${f(B[0])} ${f(B[1])} Z" fill="${C.side}" stroke="${C.line}" stroke-width="${f(sw)}"/>`;
    const O = [0, l + r];
    b += circ(O, r, C.base, sw);
    b += line(O, [O[0] + r, O[1]], sw, true);
    b += txt(O[0] + r / 2, O[1] - fs * 0.7, lab.r, fs * 0.9);
    b += txt(B[0] / 2 - fs * 0.4, B[1] / 2 - fs * 0.3, lab.l, fs, "end");
    if (lab.deg) b += txt(0, Math.min(l * 0.22, l - fs * 2), lab.deg, fs * 0.9, "middle", C.line);
    b += txt(0, l + 2 * r + fs * 1.4, lab.arc, fs);
    return wrap(b, pts, 0.12);
  }

  // 정사각뿔대: 윗면 t, 아랫면 bb, 옆면 사다리꼴 높이 h
  function squareFrustum(t, bb, h, lab) {
    const B = bb / 2, T = t / 2;
    const trap = [[-B, -B], [B, -B], [T, -B - h], [-T, -B - h]];
    const rot = (p, k) => { let [x, y] = p; for (let i = 0; i < k; i++) [x, y] = [-y, x]; return [x, y]; };
    const topSq = [[-T, -B - h], [T, -B - h], [T, -B - h - t], [-T, -B - h - t]];
    const pts = [...topSq, ...[0, 1, 2, 3].flatMap(k => trap.map(p => rot(p, k)))];
    const S = sizeOf(pts), sw = S * 0.006, fs = S * 0.062;
    let b = "";
    for (let k = 0; k < 4; k++) b += poly(trap.map(p => rot(p, k)), C.side, sw);
    b += poly([[-B, -B], [B, -B], [B, B], [-B, B]], C.base, sw);
    b += poly(topSq, C.base, sw);
    b += line([0, -B], [0, -B - h], sw, true);
    b += txt(fs * 0.4, -B - h / 2, lab.h, fs, "start");
    b += txt(0, B - fs * 0.8, lab.b, fs);
    b += txt(0, -B - h - t / 2, lab.t, fs * 0.9);
    b += txt(0, 0, "아랫면", fs * 0.85, "middle", C.line);
    return wrap(b, pts);
  }

  // 원뿔대: 큰 원뿔 모선 L, 작은 원뿔 모선 l, 큰 반지름 R0, 작은 반지름 r
  function coneFrustum(L, l, R0, r, lab) {
    const deg = 360 * R0 / L, a1 = R(90 - deg / 2), a2 = R(90 + deg / 2);
    const P = (rad, a) => [rad * Math.cos(a), rad * Math.sin(a)];
    const oA = P(L, a1), oB = P(L, a2), iA = P(l, a1), iB = P(l, a2);
    const big = deg > 180 ? 1 : 0;
    const pts = [[0, L + 2 * R0], [R0, L + R0], [-R0, L + R0], [0, 0]];
    for (let t = a1; t <= a2; t += 0.05) pts.push(P(L, t));
    const S = sizeOf(pts), sw = S * 0.006, fs = S * 0.07;
    let b = `<path d="M${f(iA[0])} ${f(iA[1])} L${f(oA[0])} ${f(oA[1])} A${f(L)} ${f(L)} 0 ${big} 1 ${f(oB[0])} ${f(oB[1])} L${f(iB[0])} ${f(iB[1])} A${f(l)} ${f(l)} 0 ${big} 0 ${f(iA[0])} ${f(iA[1])} Z" fill="${C.side}" stroke="${C.line}" stroke-width="${f(sw)}"/>`;
    b += line([0, 0], iA, sw, true) + line([0, 0], iB, sw, true);
    const Ob = [0, L + R0];
    b += circ(Ob, R0, C.base, sw) + line(Ob, [R0, Ob[1]], sw, true);
    b += txt(R0 / 2, Ob[1] - fs * 0.7, lab.R, fs * 0.9);
    const Os = [0, l - r];
    b += circ(Os, r, C.base, sw) + line(Os, [r, Os[1]], sw, true);
    b += txt(r / 2, Os[1] - fs * 0.7, lab.r, fs * 0.8);
    const m1 = P((L + l) / 2, a2), m2 = P(l / 2, a2);
    b += txt(m1[0] - fs * 0.5, m1[1] - fs * 0.4, lab.side, fs, "end");
    b += txt(m2[0] - fs * 0.5, m2[1] - fs * 0.4, lab.small, fs * 0.9, "end", C.dash);
    return wrap(b, pts, 0.15);
  }

  // 각기둥: V = 밑면 꼭짓점들, H = 높이, m = 밑면을 붙일 변 번호
  function prism(V, H, m, lab) {
    const n = V.length, len = V.map((p, k) => Math.hypot(V[(k + 1) % n][0] - p[0], V[(k + 1) % n][1] - p[1]));
    const s = []; let acc = 0; for (const x of len) { s.push(acc); acc += x; }
    const P = acc, A = V[m], Bv = V[(m + 1) % n], ang = Math.atan2(Bv[1] - A[1], Bv[0] - A[0]);
    let loc = V.map(p => { const dx = p[0] - A[0], dy = p[1] - A[1]; return [dx * Math.cos(-ang) - dy * Math.sin(-ang), dx * Math.sin(-ang) + dy * Math.cos(-ang)]; });
    if (loc.reduce((t, p) => t + p[1], 0) > 0) loc = loc.map(p => [p[0], -p[1]]);
    const topP = loc.map(p => [s[m] + p[0], p[1]]), botP = loc.map(p => [s[m] + p[0], H - p[1]]);
    const pts = [[0, 0], [P, H], ...topP, ...botP];
    const S = sizeOf(pts), sw = S * 0.006, fs = S * 0.065;
    const bottomY = Math.max(H, ...botP.map(p => p[1])) + fs * 1.3;
    if (lab.P) pts.push([P / 2, bottomY + fs]);
    let b = poly([[0, 0], [P, 0], [P, H], [0, H]], C.side, sw);
    for (let k = 1; k < n; k++) b += line([s[k], 0], [s[k], H], sw, true);
    b += poly(topP, C.base, sw) + poly(botP, C.base, sw);
    len.forEach((x, k) => { if (lab.edges[k]) b += txt(s[k] + x / 2, H - fs * 0.9, lab.edges[k], fs * 0.8); });
    b += txt(P + fs * 0.4, H / 2, lab.H, fs, "start");
    if (lab.P) b += txt(P / 2, bottomY, lab.P, fs);
    const cx = topP.reduce((t, p) => t + p[0], 0) / n, cy = topP.reduce((t, p) => t + p[1], 0) / n;
    b += txt(cx, cy, "밑면", fs * 0.8, "middle", C.line);
    return wrap(b, pts, 0.12);
  }

  // 원기둥: 반지름 r, 높이 h
  function cylinder(r, h, lab) {
    const W = 2 * Math.PI * r, c1 = [W / 2, -r], c2 = [W / 2, h + r];
    const pts = [[0, 0], [W, h], [W / 2, -2 * r], [W / 2, h + 2 * r]];
    const S = sizeOf(pts), sw = S * 0.006, fs = S * 0.062;
    let b = `<rect x="0" y="0" width="${f(W)}" height="${f(h)}" fill="${C.side}" stroke="${C.line}" stroke-width="${f(sw)}"/>`;
    b += circ(c1, r, C.base, sw) + circ(c2, r, C.base, sw);
    if (lab.d) { b += line([c1[0] - r, c1[1]], [c1[0] + r, c1[1]], sw, true); b += txt(c1[0], c1[1] - fs * 0.7, lab.d, fs * 0.9); }
    else { b += line(c1, [c1[0] + r, c1[1]], sw, true); b += txt(c1[0] + r / 2, c1[1] - fs * 0.7, lab.r, fs * 0.9); }
    b += txt(W / 2, h / 2, lab.W, fs);
    b += txt(W + fs * 0.4, h / 2, lab.h, fs, "start");
    return wrap(b, pts, 0.12);
  }

  return { pyramid, cone, squareFrustum, coneFrustum, prism, cylinder };
})();

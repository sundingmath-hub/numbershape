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

  // 직각 표시: 꼭짓점 c에서 d1, d2 방향
  const ra = (c, d1, d2, k, sw) => `<path d="M${f(c[0] + d1[0] * k)} ${f(c[1] + d1[1] * k)} L${f(c[0] + (d1[0] + d2[0]) * k)} ${f(c[1] + (d1[1] + d2[1]) * k)} L${f(c[0] + d2[0] * k)} ${f(c[1] + d2[1] * k)}" fill="none" stroke="${C.line}" stroke-width="${f(sw * 0.8)}"/>`;
  const rectMarks = (x0, y0, x1, y1, k, sw) => ra([x0, y0], [1, 0], [0, 1], k, sw) + ra([x1, y0], [-1, 0], [0, 1], k, sw) + ra([x1, y1], [-1, 0], [0, -1], k, sw) + ra([x0, y1], [1, 0], [0, -1], k, sw);

  // 치수선: a에서 b까지 양쪽 화살표, 라벨은 법선 방향 side(±1)쪽
  const dim = (a, b, label, fs, sw, side = -1) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy * side, ny = ux * side;
    const k = fs * 0.45, w = fs * 0.22;
    const head = (p, s2) => `<path d="M${f(p[0])} ${f(p[1])} L${f(p[0] + s2 * ux * k + nx * w)} ${f(p[1] + s2 * uy * k + ny * w)} L${f(p[0] + s2 * ux * k - nx * w)} ${f(p[1] + s2 * uy * k - ny * w)} Z" fill="${C.lab}"/>`;
    return `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${C.lab}" stroke-width="${f(sw * 0.9)}"/>` + head(a, 1) + head(b, -1)
      + txt((a[0] + b[0]) / 2 + nx * fs * 0.75, (a[1] + b[1]) / 2 + ny * fs * 0.75, label, fs * 0.9);
  };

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
    const k = S * 0.03;
    b += rectMarks(-h, -h, h, h, k, sw) + ra([0, -h], [-1, 0], [0, -1], k, sw);
    b += txt(0, -h * 0.45, "밑면", fs * 0.85, "middle", C.line);
    b += dim([-h, h * 0.5], [h, h * 0.5], lab.a, fs, sw, -1);
    b += txt(fs * 0.4, -h - hs * 0.45, "높이 " + lab.hs, fs * 0.9, "start");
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
    const O = [0, l + r], HL = "#e0482f";
    // 호와 원의 둘레를 같은 색으로 강조
    b += `<path d="M${f(A[0])} ${f(A[1])} A${f(l)} ${f(l)} 0 ${deg > 180 ? 1 : 0} 1 ${f(B[0])} ${f(B[1])}" fill="none" stroke="${HL}" stroke-width="${f(sw * 3)}"/>`;
    b += `<circle cx="${f(O[0])}" cy="${f(O[1])}" r="${f(r)}" fill="${C.base}" stroke="${HL}" stroke-width="${f(sw * 3)}"/>`;
    b += line(O, [O[0] + r, O[1]], sw, true);
    b += txt(O[0] + r / 2, O[1] - fs * 0.7, lab.r, fs * 0.9);
    // 모선(부채꼴의 반지름): 꼭짓점에서 호까지 점선, 이름은 왼쪽 바깥에
    const tm = R(90 + deg / 4), E = [l * Math.cos(tm), l * Math.sin(tm)], M = [E[0] * 0.5, E[1] * 0.5];
    b += line([0, 0], E, sw * 1.6, true);
    b += `<circle cx="0" cy="0" r="${f(sw * 2.2)}" fill="${C.line}"/>`;
    const lx = -l - fs * 0.6;
    b += `<line x1="${f(lx + fs * 0.3)}" y1="${f(M[1])}" x2="${f(M[0])}" y2="${f(M[1])}" stroke="${C.lab}" stroke-width="${f(sw * 0.8)}"/>`;
    b += `<circle cx="${f(M[0])}" cy="${f(M[1])}" r="${f(sw * 1.8)}" fill="${C.lab}"/>`;
    b += txt(lx, M[1] - fs * 0.6, "부채꼴의 반지름", fs, "end");
    b += txt(lx, M[1] + fs * 0.6, "= 모선 " + lab.l, fs, "end");
    pts.push([lx - fs * 7.5, M[1]]);
    if (lab.deg) b += txt(fs * 1.2, fs * 1.6, lab.deg, fs * 0.9, "start", C.line);
    b += txt(0, l + 2 * r + fs * 1.4, lab.arc, fs, "middle", HL);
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
    pts.push([0, -B - h - t - fs * 2]);
    let b = "";
    for (let k = 0; k < 4; k++) b += poly(trap.map(p => rot(p, k)), C.side, sw);
    b += poly([[-B, -B], [B, -B], [B, B], [-B, B]], C.base, sw);
    b += poly(topSq, C.base, sw);
    b += line([0, -B], [0, -B - h], sw, true);
    const k = S * 0.025;
    b += rectMarks(-B, -B, B, B, k, sw) + rectMarks(-T, -B - h - t, T, -B - h, k * 0.8, sw) + ra([0, -B], [-1, 0], [0, -1], k, sw);
    b += txt(fs * 0.4, -B - h / 2, "높이 " + lab.h, fs * 0.9, "start");
    b += dim([-B, B * 0.5], [B, B * 0.5], lab.b, fs, sw, -1);
    const yTop = -B - h - t - fs * 0.5;
    b += dim([-T, yTop], [T, yTop], lab.t, fs, sw, -1);
    b += txt(0, -B - h - t / 2, "윗면", fs * 0.7, "middle", C.line);
    b += txt(0, -B * 0.45, "아랫면", fs * 0.85, "middle", C.line);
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
    const Ob = [0, L + R0], Os = [R0 + r + R0 * 0.35, L + R0], HL = "#e0482f", HS = "#1f9d55";
    pts.push([Os[0] + r, Os[1]], [Os[0], Os[1] + r + fs * 1.6]);
    // 바깥 호 = 큰 원 둘레(빨강), 안쪽 호 = 작은 원 둘레(초록)
    b += `<path d="M${f(oA[0])} ${f(oA[1])} A${f(L)} ${f(L)} 0 ${big} 1 ${f(oB[0])} ${f(oB[1])}" fill="none" stroke="${HL}" stroke-width="${f(sw * 3)}"/>`;
    b += `<path d="M${f(iA[0])} ${f(iA[1])} A${f(l)} ${f(l)} 0 ${big} 1 ${f(iB[0])} ${f(iB[1])}" fill="none" stroke="${HS}" stroke-width="${f(sw * 3)}"/>`;
    b += `<circle cx="${f(Ob[0])}" cy="${f(Ob[1])}" r="${f(R0)}" fill="${C.base}" stroke="${HL}" stroke-width="${f(sw * 3)}"/>` + line(Ob, [R0, Ob[1]], sw, true);
    b += txt(R0 / 2, Ob[1] - fs * 0.7, lab.R, fs * 0.9);
    b += `<circle cx="${f(Os[0])}" cy="${f(Os[1])}" r="${f(r)}" fill="${C.base}" stroke="${HS}" stroke-width="${f(sw * 3)}"/>` + line(Os, [Os[0] + r, Os[1]], sw, true);
    b += txt(r / 2 + Os[0], Os[1] - fs * 0.7, lab.r, fs * 0.8);
    b += txt(Os[0], Os[1] + r + fs * 1.0, "윗면", fs * 0.8, "middle", C.line) + txt(0, Ob[1] + R0 * 0.45, "아랫면", fs * 0.8, "middle", C.line);
    // 꼭짓점에서 왼쪽 아래로 한 줄: 안쪽 구간(작은 부채꼴 반지름) + 바깥 구간(원뿔대 모선)
    const tm = a2, U = [Math.cos(tm), Math.sin(tm)];
    const pIn = [U[0] * l, U[1] * l], pOut = [U[0] * L, U[1] * L];
    b += `<line x1="0" y1="0" x2="${f(pIn[0])}" y2="${f(pIn[1])}" stroke="${HS}" stroke-width="${f(sw * 1.8)}" stroke-dasharray="${f(sw * 4)} ${f(sw * 3)}"/>`;
    b += `<line x1="${f(pIn[0])}" y1="${f(pIn[1])}" x2="${f(pOut[0])}" y2="${f(pOut[1])}" stroke="${C.lab}" stroke-width="${f(sw * 2.2)}"/>`;
    b += `<circle cx="0" cy="0" r="${f(sw * 2.2)}" fill="${C.line}"/><circle cx="${f(pIn[0])}" cy="${f(pIn[1])}" r="${f(sw * 2.2)}" fill="${C.line}"/>`;
    const lx = -L - fs * 0.6;
    const callout = (pt, y, l1, l2, col) => {
      let o = `<line x1="${f(lx + fs * 0.3)}" y1="${f(y)}" x2="${f(pt[0])}" y2="${f(pt[1])}" stroke="${col}" stroke-width="${f(sw * 0.8)}"/><circle cx="${f(pt[0])}" cy="${f(pt[1])}" r="${f(sw * 1.8)}" fill="${col}"/>`;
      return o + txt(lx, y - fs * 0.55, l1, fs, "end", col) + txt(lx, y + fs * 0.6, l2, fs, "end", col);
    };
    const mIn = [pIn[0] * 0.5, pIn[1] * 0.5], mOut = [(pIn[0] + pOut[0]) / 2, (pIn[1] + pOut[1]) / 2];
    const yIn = Math.min(mIn[1], mOut[1]) - fs * 3, yOut = Math.max(mIn[1], mOut[1]) + fs * 3;
    b += callout(mIn, yIn, "작은 부채꼴의 반지름", lab.small, HS);
    b += callout(mOut, yOut, "원뿔대의 모선", lab.side, C.lab);
    pts.push([lx - fs * 8.5, yIn - fs * 1.5], [lx - fs * 8.5, yOut + fs * 1.5]);
    if (lab.big) { b += txt(0, L + 2 * R0 + fs * 1.4, lab.big, fs, "middle", HL); pts.push([0, L + 2 * R0 + fs * 2.2]); }
    return wrap(b, pts, 0.15);
  }

  // 각기둥: V = 밑면 꼭짓점들, H = 높이, m = 밑면을 붙일 변 번호
  function prism(V, H, m, lab) {
    const n = V.length, len = V.map((p, k) => Math.hypot(V[(k + 1) % n][0] - p[0], V[(k + 1) % n][1] - p[1]));
    const s = []; let acc = 0; for (const x of len) { s.push(acc); acc += x; }
    const P = acc, A = V[m], Bv = V[(m + 1) % n], ang = Math.atan2(Bv[1] - A[1], Bv[0] - A[0]);
    const rot = p => { const dx = p[0] - A[0], dy = p[1] - A[1]; return [dx * Math.cos(-ang) - dy * Math.sin(-ang), dx * Math.sin(-ang) + dy * Math.cos(-ang)]; };
    let loc = V.map(rot);
    const flip = loc.reduce((t, p) => t + p[1], 0) > 0;
    if (flip) loc = loc.map(p => [p[0], -p[1]]);
    const T = p => { const q = rot(p); return [s[m] + q[0], flip ? -q[1] : q[1]]; };
    const topP = loc.map(p => [s[m] + p[0], p[1]]), botP = loc.map(p => [s[m] + p[0], H - p[1]]);
    const pts = [[0, 0], [P, H], ...topP, ...botP];
    const S = sizeOf(pts), sw = S * 0.006, fs = S * 0.078;
    const bottomY = Math.max(H, ...botP.map(p => p[1])) + fs * 1.3;
    if (lab.P) pts.push([P / 2, bottomY + fs]);
    let b = poly([[0, 0], [P, 0], [P, H], [0, H]], C.side, sw);
    for (let k = 1; k < n; k++) b += line([s[k], 0], [s[k], H], sw, true);
    b += poly(topP, C.base, sw) + poly(botP, C.base, sw);
    // 밑면 도형의 직각 표시
    for (const Pg of [topP, botP]) Pg.forEach((c, i) => {
      const p0 = Pg[(i + n - 1) % n], p1 = Pg[(i + 1) % n];
      const u = [p0[0] - c[0], p0[1] - c[1]], v = [p1[0] - c[0], p1[1] - c[1]];
      const lu = Math.hypot(...u), lv = Math.hypot(...v);
      if (Math.abs((u[0] * v[0] + u[1] * v[1]) / (lu * lv)) < 1e-6) b += ra(c, [u[0] / lu, u[1] / lu], [v[0] / lv, v[1] / lv], S * 0.04, sw * 1.2);
    });
    b += rectMarks(0, 0, P, H, S * 0.025, sw);
    len.forEach((x, k) => { if (lab.edges[k]) b += dim([s[k], H - fs * 0.6], [s[k] + x, H - fs * 0.6], lab.edges[k], fs * 0.95, sw, -1); });
    const xh = P + fs * 0.7;
    b += `<line x1="${f(P)}" y1="0" x2="${f(xh + fs * 0.3)}" y2="0" stroke="${C.lab}" stroke-width="${f(sw * 0.6)}"/><line x1="${f(P)}" y1="${f(H)}" x2="${f(xh + fs * 0.3)}" y2="${f(H)}" stroke="${C.lab}" stroke-width="${f(sw * 0.6)}"/>`;
    b += dim([xh, 0], [xh, H], "", fs, sw, 1) + txt(xh + fs * 0.5, H / 2, "기둥의 높이 " + lab.H, fs, "start");
    pts.push([xh + fs * 8, H / 2]);
    if (lab.P) b += txt(P / 2, bottomY, lab.P, fs);
    const cx = topP.reduce((t, p) => t + p[0], 0) / n, cy = topP.reduce((t, p) => t + p[1], 0) / n;
    const HL = "#e0242f";
    (lab.match || []).forEach(k => {
      const p1 = topP[k], p2 = topP[(k + 1) % n];
      b += `<line x1="${f(p1[0])}" y1="${f(p1[1])}" x2="${f(p2[0])}" y2="${f(p2[1])}" stroke="${HL}" stroke-width="${f(sw * 4)}" stroke-linecap="round"/>`;
      b += `<line x1="${f(s[k])}" y1="0" x2="${f(s[k] + len[k])}" y2="0" stroke="${HL}" stroke-width="${f(sw * 4)}" stroke-linecap="round"/>`;
      // 접으면 만나는 두 변을 잇는 화살표 곡선
      const m1 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2], m2 = [s[k] + len[k] / 2, 0];
      const c = [(m1[0] + m2[0]) / 2 + fs * 1.2, Math.min(m1[1], m2[1]) - fs * 1.8];
      b += `<path d="M${f(m1[0])} ${f(m1[1])} Q${f(c[0])} ${f(c[1])} ${f(m2[0])} ${f(m2[1] - sw * 3)}" fill="none" stroke="${HL}" stroke-width="${f(sw * 1.2)}" stroke-dasharray="${f(sw * 3)} ${f(sw * 2)}"/>`;
      b += `<path d="M${f(m2[0])} ${f(m2[1] - sw * 2)} l${f(-fs * 0.3)} ${f(-fs * 0.45)} l${f(fs * 0.6)} 0 Z" fill="${HL}"/>`;
      if (lab.matchText) { b += txt(c[0] + fs * 0.4, c[1] - fs * 0.3, lab.matchText, fs * 0.8, "start", HL); pts.push([c[0] + fs * 9, c[1] - fs]); }
    });
    if (lab.baseH) {
      const [p1, p2] = [T(lab.baseH.from), T(lab.baseH.to)];
      b += line(p1, p2, sw * 1.2, true);
      const ux = T([lab.baseH.to[0] + 1, lab.baseH.to[1]]), uy = T([lab.baseH.to[0], lab.baseH.to[1] + (lab.baseH.from[1] > lab.baseH.to[1] ? 1 : -1)]);
      const n1 = [ux[0] - p2[0], ux[1] - p2[1]], n2 = [uy[0] - p2[0], uy[1] - p2[1]], l1 = Math.hypot(...n1), l2 = Math.hypot(...n2);
      b += ra(p2, [n1[0] / l1, n1[1] / l1], [n2[0] / l2, n2[1] / l2], S * 0.03, sw);
      b += txt((p1[0] + p2[0]) / 2 + fs * 0.35, (p1[1] + p2[1]) / 2, lab.baseH.label, fs * 0.85, "start");
    }
    (lab.topEdges || []).forEach((t, k) => {
      if (!t) return;
      const p1 = topP[k], p2 = topP[(k + 1) % n], mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
      let dx = mx - cx, dy = my - cy; const d = Math.hypot(dx, dy) || 1;
      b += txt(mx + dx / d * fs * 1.4, my + dy / d * fs * 1.4, t, fs * 0.9, "middle", (lab.match || []).includes(k) ? HL : C.lab);
    });
    if (!lab.baseH) b += txt(cx, cy, "밑면", fs * 0.75, "middle", C.line);
    if (lab.baseName) { const mx = Math.min(...topP.map(p => p[0])); b += txt(mx - fs * 0.4, cy, "밑면: " + lab.baseName, fs * 0.8, "end", C.line); pts.push([mx - fs * 8, cy]); }
    return wrap(b, pts, 0.12);
  }

  // 밑면 도형만 크게: V 꼭짓점, edges 변 라벨, h = {from, to, label} 높이
  function baseFig(V, edges, h, title) {
    const n = V.length, P = V.map(p => [p[0], -p[1]]);
    const cx = P.reduce((t, p) => t + p[0], 0) / n, cy = P.reduce((t, p) => t + p[1], 0) / n;
    const pts = [...P];
    const S = sizeOf(pts), sw = S * 0.008, fs = S * 0.075;
    let b = poly(P, C.base, sw);
    P.forEach((c, i) => {
      const p0 = P[(i + n - 1) % n], p1 = P[(i + 1) % n];
      const u = [p0[0] - c[0], p0[1] - c[1]], v = [p1[0] - c[0], p1[1] - c[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
      if (Math.abs((u[0] * v[0] + u[1] * v[1]) / (lu * lv)) < 1e-6) b += ra(c, [u[0] / lu, u[1] / lu], [v[0] / lv, v[1] / lv], S * 0.05, sw);
    });
    edges.forEach((t, k) => {
      if (!t) return;
      const p1 = P[k], p2 = P[(k + 1) % n], mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
      let dx = mx - cx, dy = my - cy; const d = Math.hypot(dx, dy) || 1;
      const q = [mx + dx / d * fs * 1.6, my + dy / d * fs * 1.1];
      b += txt(q[0], q[1], t, fs, "middle");
      pts.push([q[0] - fs * 2.5, q[1] - fs], [q[0] + fs * 2.5, q[1] + fs]);
    });
    for (const g of (h && h.diag ? [h.diag] : [])) {
      const a = [g.from[0], -g.from[1]], c = [g.to[0], -g.to[1]];
      b += line(a, c, sw, false);
      b += txt((a[0] + c[0]) / 2 + fs * 0.6, (a[1] + c[1]) / 2 - fs * 0.5, g.label, fs * 0.9, "start");
    }
    for (const g of (h ? (Array.isArray(h) ? h : (h.from ? [h] : (h.list || []))) : [])) {
      const a = [g.from[0], -g.from[1]], c = [g.to[0], -g.to[1]];
      b += line(a, c, sw * 1.2, true);
      const al = g.along ? [g.along[0], -g.along[1]] : [1, 0], la = Math.hypot(...al);
      const up = [a[0] - c[0], a[1] - c[1]], lu = Math.hypot(...up);
      b += ra(c, [al[0] / la, al[1] / la], [up[0] / lu, up[1] / lu], S * 0.05, sw);
      const hl = g.label.split(" "), mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2;
      b += txt(mx + fs * 0.35, my - fs * 0.6, hl[0], fs * 0.9, "start") + txt(mx + fs * 0.35, my + fs * 0.6, hl.slice(1).join(" "), fs * 0.9, "start");
    }
    if (title) { const top = Math.min(...pts.map(p => p[1])); b += txt(cx, top - fs * 0.8, title, fs, "middle", C.line); pts.push([cx, top - fs * 1.6]); }
    return wrap(b, pts, 0.06);
  }

  // 부채꼴 밑면
  function sectorFig(r, deg, lab) {
    const a1 = R(-90 - deg / 2), a2 = R(-90 + deg / 2), A = [r * Math.cos(a1), r * Math.sin(a1)], B = [r * Math.cos(a2), r * Math.sin(a2)];
    const pts = [[0, 0]]; for (let t = a1; t <= a2; t += 0.05) pts.push([r * Math.cos(t), r * Math.sin(t)]);
    const S = sizeOf(pts), sw = S * 0.008, fs = S * 0.075;
    let b = `<path d="M0 0 L${f(A[0])} ${f(A[1])} A${f(r)} ${f(r)} 0 ${deg > 180 ? 1 : 0} 1 ${f(B[0])} ${f(B[1])} Z" fill="${C.base}" stroke="${C.line}" stroke-width="${f(sw)}"/>`;
    b += `<path d="M${f(Math.cos(a1) * r * 0.18)} ${f(Math.sin(a1) * r * 0.18)} A${f(r * 0.18)} ${f(r * 0.18)} 0 ${deg > 180 ? 1 : 0} 1 ${f(Math.cos(a2) * r * 0.18)} ${f(Math.sin(a2) * r * 0.18)}" fill="none" stroke="${C.lab}" stroke-width="${f(sw)}"/>`;
    b += txt(0, -r * 0.3, lab.deg, fs, "middle");
    b += txt(B[0] / 2 + fs * 0.5, B[1] / 2 + fs * 0.5, lab.r, fs, "start");
    pts.push([B[0] / 2 + fs * 5, B[1] / 2]);
    if (lab.title) { const top = Math.min(...pts.map(p => p[1])); b += txt(0, top - fs, lab.title, fs, "middle", C.line); pts.push([0, top - fs * 1.8]); }
    return wrap(b, pts, 0.08);
  }

  // 구멍 뚫린 원(밑면)
  function ringFig(Ro, ri, lab) {
    const pts = [[-Ro, -Ro], [Ro, Ro]], S = 2 * Ro, sw = S * 0.008, fs = S * 0.07;
    let b = `<path d="M${-Ro} 0 a${Ro} ${Ro} 0 1 0 ${2 * Ro} 0 a${Ro} ${Ro} 0 1 0 ${-2 * Ro} 0 Z M${-ri} 0 a${ri} ${ri} 0 1 0 ${2 * ri} 0 a${ri} ${ri} 0 1 0 ${-2 * ri} 0 Z" fill="${C.base}" fill-rule="evenodd" stroke="${C.line}" stroke-width="${f(sw)}"/>`;
    b += `<circle cx="0" cy="0" r="${f(sw * 2)}" fill="${C.line}"/>`;
    b += line([0, 0], [ri, 0], sw, true) + txt(ri / 2, -fs * 0.7, lab.r, fs * 0.85);
    b += line([ri, 0], [Ro, 0], sw * 1.5, false) + txt((ri + Ro) / 2, fs * 0.8, lab.w, fs * 0.85);
    if (lab.title) { b += txt(0, -Ro - fs, lab.title, fs, "middle", C.line); pts.push([0, -Ro - fs * 1.8]); }
    return wrap(b, pts, 0.08);
  }

  // 회전체: 축(x=0) 오른쪽 도형 Vr(아래가 +y가 아닌 수학 좌표)과 결과 설명
  function revolve(Vr, lab) {
    const P = Vr.map(p => [p[0], -p[1]]), M = P.map(p => [-p[0], p[1]]);
    const ys = P.map(p => p[1]), y0 = Math.min(...ys, ...(lab.apex ? [-lab.apex[1]] : [])), y1 = Math.max(...ys);
    const pts = [...P, ...M, [0, y0 - 1], [0, y1 + 1]];
    const S = sizeOf(pts), sw = S * 0.008, fs = S * 0.065;
    let b = poly(M, "none", sw).replace(`stroke="${C.line}"`, `stroke="${C.dash}" stroke-dasharray="${f(sw * 4)} ${f(sw * 3)}"`);
    b += poly(P, C.side, sw);
    if (lab.apex) { const ap = [lab.apex[0], -lab.apex[1]]; (lab.apexTo || []).forEach(q => { b += line(ap, [q[0], -q[1]], sw, true); b += line(ap, [-q[0], -q[1]], sw, true); }); }
    b += `<line x1="0" y1="${f(y0 - S * 0.08)}" x2="0" y2="${f(y1 + S * 0.08)}" stroke="${C.line}" stroke-width="${f(sw)}" stroke-dasharray="${f(sw * 6)} ${f(sw * 2)} ${f(sw)} ${f(sw * 2)}"/>`;
    b += txt(fs * 0.4, y0 - S * 0.08, "l (회전축)", fs * 0.8, "start", C.line);
    (lab.texts || []).forEach(t => b += txt(t[0], -t[1], t[2], fs * 0.9, t[3] || "middle"));
    if (lab.title) { b += txt(0, y1 + S * 0.08 + fs * 1.2, lab.title, fs * 0.9, "middle", C.line); pts.push([0, y1 + S * 0.08 + fs * 2]); }
    return wrap(b, pts, 0.1);
  }

  // 원뿔을 굴린 자취: 꼭짓점 O 중심, 반지름 = 모선 인 큰 원을 n등분
  function rollFig(n, lab) {
    const l = 8, cols = ["#e0482f", "#1c7ed6", "#2f9e44", "#f08c00", "#ae3ec9", "#0c8599"];
    const pts = [[-l, -l], [l, l]], S = 2 * l, sw = S * 0.008, fs = S * 0.06;
    let b = `<circle cx="0" cy="0" r="${l}" fill="#fbfbff" stroke="${C.dash}" stroke-width="${f(sw)}" stroke-dasharray="${f(sw * 4)} ${f(sw * 3)}"/>`;
    const P = a => [l * Math.cos(a), l * Math.sin(a)], st = R(-90), d = 2 * Math.PI / n;
    // 첫 구간 = 원뿔의 옆면(부채꼴)
    const A0 = P(st), A1 = P(st + d);
    b += `<path d="M0 0 L${f(A0[0])} ${f(A0[1])} A${l} ${l} 0 ${d > Math.PI ? 1 : 0} 1 ${f(A1[0])} ${f(A1[1])} Z" fill="${C.side}" stroke="${C.line}" stroke-width="${f(sw)}"/>`;
    const mid0 = st + d / 2;
    b += txt(l * 0.55 * Math.cos(mid0), l * 0.55 * Math.sin(mid0) - fs * 0.6, "원뿔의 옆면", fs * 0.85, "middle", C.line);
    b += txt(l * 0.55 * Math.cos(mid0), l * 0.55 * Math.sin(mid0) + fs * 0.6, "(부채꼴)", fs * 0.8, "middle", C.line);
    for (let i = 0; i < n; i++) {
      const a = st + d * i, Ps = P(a), Pe = P(a + d);
      b += `<path d="M${f(Ps[0])} ${f(Ps[1])} A${l} ${l} 0 0 1 ${f(Pe[0])} ${f(Pe[1])}" fill="none" stroke="${cols[i % cols.length]}" stroke-width="${f(sw * 4.5)}"/>`;
      b += line([0, 0], Ps, sw * 0.8, true);
      const m = a + d / 2, q = [(l + fs * 3.2) * Math.cos(m), (l + fs * 2.6) * Math.sin(m)];
      b += txt(q[0], q[1] - fs * 0.55, ["①","②","③","④","⑤","⑥"][i] + " " + (i + 1) + "바퀴", fs * 0.9, "middle", cols[i % cols.length]);
      b += txt(q[0], q[1] + fs * 0.6, lab.arc, fs * 0.8, "middle", cols[i % cols.length]);
      pts.push([q[0] - fs * 3.5, q[1] - fs], [q[0] + fs * 3.5, q[1] + fs]);
    }
    b += `<circle cx="0" cy="0" r="${f(sw * 3)}" fill="${C.line}"/>` + txt(-fs * 0.5, fs * 0.7, "O", fs, "end", C.line);
    const Lp = P(R(180));
    b += line([0, 0], Lp, sw * 1.5, false).replace(`stroke="${C.line}"`, `stroke="${C.lab}"`) + txt(Lp[0] / 2, -fs * 0.7, lab.l, fs * 0.9);
    b += txt(0, l + fs * 3.2, lab.title, fs * 0.95, "middle", C.line);
    pts.push([0, l + fs * 4]);
    return wrap(b, pts, 0.04);
  }

  // 원기둥: 반지름 r, 높이 h
  function cylinder(r, h, lab) {
    const W = 2 * Math.PI * r, c1 = [W / 2, -r], c2 = [W / 2, h + r];
    const pts = [[0, 0], [W, h], [W / 2, -2 * r], [W / 2, h + 2 * r]];
    const S = sizeOf(pts), sw = S * 0.006, fs = S * 0.08;
    let b = `<rect x="0" y="0" width="${f(W)}" height="${f(h)}" fill="${C.side}" stroke="${C.line}" stroke-width="${f(sw)}"/>`;
    b += circ(c1, r, C.base, sw) + circ(c2, r, C.base, sw);
    b += rectMarks(0, 0, W, h, S * 0.025, sw);
    if (lab.match) {
      const HL = "#e0242f";
      b += `<circle cx="${f(c1[0])}" cy="${f(c1[1])}" r="${f(r)}" fill="none" stroke="${HL}" stroke-width="${f(sw * 4)}"/>`;
      b += `<line x1="0" y1="0" x2="${f(W)}" y2="0" stroke="${HL}" stroke-width="${f(sw * 4)}" stroke-linecap="round"/>`;
      b += txt(c1[0] + r + fs * 0.6, c1[1] - fs * 0.2, lab.matchText || "", fs * 0.85, "start", HL); pts.push([c1[0] + r + fs * 9.5, c1[1]]);
    }
    if (lab.d) { b += line([c1[0] - r, c1[1]], [c1[0] + r, c1[1]], sw, true); b += txt(c1[0], c1[1] - fs * 0.7, lab.d, fs * 0.9); }
    else { b += line(c1, [c1[0] + r, c1[1]], sw, true); b += txt(c1[0] + r / 2, c1[1] - fs * 0.7, lab.r, fs * 0.9); }
    if (h > fs * 2.6) b += dim([0, h - fs * 0.6], [W, h - fs * 0.6], "옆면의 가로 " + lab.W, fs * 0.95, sw, -1);
    else {
      const yd = h + 2 * r + fs * 0.8;
      b += line([0, h], [0, yd + fs * 0.3], sw * 0.6, true) + line([W, h], [W, yd + fs * 0.3], sw * 0.6, true);
      b += dim([0, yd], [W, yd], "", fs * 0.95, sw, -1);
      b += txt(W / 2, yd + fs * 0.9, "옆면의 가로 = " + lab.W, fs * 0.95);
      pts.push([W / 2, yd + fs * 1.6]);
    }
    const xh = W + fs * 0.7;
    b += `<line x1="${f(W)}" y1="0" x2="${f(xh + fs * 0.3)}" y2="0" stroke="${C.lab}" stroke-width="${f(sw * 0.6)}"/><line x1="${f(W)}" y1="${f(h)}" x2="${f(xh + fs * 0.3)}" y2="${f(h)}" stroke="${C.lab}" stroke-width="${f(sw * 0.6)}"/>`;
    b += dim([xh, 0], [xh, h], "", fs, sw, 1) + txt(xh + fs * 0.5, h / 2, "기둥의 높이 " + lab.h, fs, "start");
    pts.push([xh + fs * 8, h / 2]);
    return wrap(b, pts, 0.12);
  }

  return { pyramid, cone, squareFrustum, coneFrustum, prism, cylinder, baseFig, sectorFig, ringFig, revolve, rollFig };
})();

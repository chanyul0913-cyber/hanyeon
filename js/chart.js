"use strict";
// 합연 — 명반 탭: 두 사람의 사주 8자 표(천간·지지·지장간·십신·12운성), 오행 분포, 대운, 별자리.
// 카드 빌더(myeongbanCardHTML)는 이별·재회 상담(consult.js)에서도 재사용한다.
function myeongbanCardHTML(p, gen) {
    // 4주 → 3행(주이름/천간/지지) 표
    const names = p.pillars.map(x => x ? x.name : "시주");
    const gans = p.pillars.map(x => x ? `<div class="han" style="color:${OH_COLOR[GAN_OH[x.gan]]}">${GAN[x.gan]}</div><span class="oh-tag" style="background:${OH_COLOR[GAN_OH[x.gan]]}">${GAN_OH[x.gan]}</span><div style="font-size:11px;color:var(--sub)">${x.name === "일주" ? "일간" : shiShen(p.dmGan, x.gan)}</div>` : "<div style='color:var(--sub);font-size:12px'>시간 모름</div>");
    const jis = p.pillars.map(x => x ? `<div class="han" style="color:${OH_COLOR[JI_OH[x.ji]]}">${JI[x.ji]}</div><span class="oh-tag" style="background:${OH_COLOR[JI_OH[x.ji]]}">${JI_OH[x.ji]}</span><div style="font-size:11px;color:var(--sub)">${woonseong(p.dmGan, x.ji)} · ${JJI_JANG[x.ji].map(g => GAN[g]).join("·")}</div>` : "<div style='color:var(--sub);font-size:12px'>—</div>");
    const tbl = `<table class="saju-tbl"><tr><th></th>${names.map((n, i) => `<th style="${i === 2 ? "background:rgba(212,175,55,.12)" : ""}">${n}</th>`).join("")}</tr>
      <tr><th>天干</th>${gans.map((g, i) => `<td class="${i === 2 ? "dm-cell" : ""}" style="${i === 3 ? "border-bottom-style:dashed" : ""}">${g}</td>`).join("")}</tr>
      <tr><th>地支</th>${jis.map((j, i) => `<td class="${i === 2 ? "dm-cell" : ""}" style="${i === 3 ? "border-bottom-style:dashed" : ""}">${j}</td>`).join("")}</tr></table>`;
    const maxC = Math.max(...OHS.map(o => p.cnt[o]), 1);
    const bars = OHS.map(o => `<div class="oh-bar-row"><span class="lb">${o}</span><div class="oh-bar"><i style="width:${(p.cnt[o] / maxC * 100).toFixed(0)}%;background:${OH_COLOR[o]}"></i></div><span class="ct">${p.cnt[o]}</span></div>`).join("");
    const dayun = daYunHTML(p, gen);
    // 전문가 고도화 — 일간 강약·공망·세운 시계열 그래프
    const st = p.strength || { kind: "중화", ratio: 0.5, dueRyeok: false };
    const gm = Array.isArray(p.gongmang) ? p.gongmang : [];
    const series = yearToneSeries(p, new Date().getFullYear() - 2, 13);
    const W2 = 320, mid = 44, amp = 26; // tone 범위는 −3~+3 (정재·정관 2 + 본기 1) → /3 스케일
    const pts = series.map((s2, i) => { const x2 = 10 + i * (W2 - 20) / (series.length - 1); const y2 = mid - (Math.max(-3, Math.min(3, s2.tone)) / 3) * amp; return { x: x2, y: y2, s: s2 }; });
    const line = pts.map(x2 => `${x2.x.toFixed(1)},${x2.y.toFixed(1)}`).join(" ");
    const svg = `<svg viewBox="0 0 ${W2} 88" style="width:100%;height:auto">
      <line x1="8" y1="${mid}" x2="${W2 - 8}" y2="${mid}" stroke="rgba(255,255,255,.15)" stroke-dasharray="3 3"/>
      <polyline points="${line}" fill="none" stroke="#d4af37" stroke-width="1.6"/>
      ${pts.map(x2 => `<circle cx="${x2.x.toFixed(1)}" cy="${x2.y.toFixed(1)}" r="2.4" fill="#f0d98c"/>
        <text x="${x2.x.toFixed(1)}" y="${mid + 30}" font-size="7.5" fill="#9aa0b0" text-anchor="middle">${String(x2.s.y).slice(2)}</text>
        <text x="${x2.x.toFixed(1)}" y="${x2.y.toFixed(1) - 6}" font-size="7" fill="#f0d98c" text-anchor="middle">${x2.s.gz}</text>`).join("")}
    </svg>`;
    return `<div class="card"><div class="sec-t">${esc(p.name)} 명반 <small>${esc(p.profile.name)} · ${p.solarYmd} (음력 ${esc(p.lunarYmd)})</small></div>
      ${p.known && p.corr !== 30 ? `<div class="reason">태어난 때의 ${p.corr >= 60 ? "서머타임" : "옛 표준시"}을 반영해 시계보다 ${p.corr}분 이른 시각으로 시주를 세웠습니다.</div>` : ""}
      ${tbl}
      <div style="margin:10px 0 4px;font-size:13px"><b class="today-ilju">일주 ${p.dmHanja}</b> · 일간 오행 <b style="color:${OH_COLOR[p.dmOh]}">${p.dmOh}</b> · 용신 <b style="color:${OH_COLOR[p.yongsin]}">${p.yongsin}</b> · 별자리 ${p.zodiac.name}(${p.zodiac.el})</div>
      <table class="mini-tbl" style="margin-bottom:4px">
        <tr><td>일간 강약</td><td><b style="color:var(--gold2)">${st.kind}</b> — 돕는 기운 ${st.help} : 누르는 기운 ${st.drain}${st.dueRyeok ? " · 월지 득령(제일 강한 자리를 차지)" : ""} <small>(신강=추진·자주, 신약=수렴·유연)</small></td></tr>
        <tr><td>공망(空亡)</td><td>${gm.length ? gm.map(g => JI_K[g] + JI[g]).join("·") + " — 이 두 지지의 기운이 빈 자리" : "?"}</td></tr>
      </table>
      <div class="sec-t" style="margin-top:14px">오행 분포</div>${bars}
      <div class="sec-t" style="margin-top:14px">대운 <small>(10년 주기 — 현재 위치)</small></div>${dayun}
      <div class="sec-t" style="margin-top:14px">세운 흐름 — 연도별 기운 <small>(위가 좋은 해 · 아래는 조심한 해)</small></div>${svg}</div>`;
}

function renderMyeongban(targetId) {
  if (!targetId) $("myeongbanNav").innerHTML = [[ST.p1, "m"], [ST.p2, "f"]].map(([p, k]) => `<button type="button" onclick="openConsultFrom('nature','${k}',ymdOf(today()))">${esc(p.name)} 성격·대운 풀이 ▸</button>`).join("");
  $(targetId || "myeongbanCards").innerHTML = myeongbanCardHTML(ST.p1, 1) + myeongbanCardHTML(ST.p2, 0); // 남자(1)·여자(0) — 양남음녀 대운 방향
  const cmp = $("myeongbanCompare");
  if (cmp) cmp.innerHTML = coupleSeriesHTML();
}

// 세운 비교 — 두 사람의 연도별 기운을 한 그래프에 겹쳐 보고, 함께 기운이 좋은 해를 짚는다
function coupleSeriesHTML() {
  const Y0 = new Date().getFullYear() - 2, N = 13;
  const a = yearToneSeries(ST.p1, Y0, N), b = yearToneSeries(ST.p2, Y0, N);
  const W2 = 340, mid = 46, amp = 26;
  const pt = (s2, i) => { const x2 = 10 + i * (W2 - 20) / (N - 1); const y2 = mid - (Math.max(-3, Math.min(3, s2.tone)) / 3) * amp; return { x: x2, y: y2 }; };
  const line = s => s.map((s2, i) => { const q = pt(s2, i); return `${q.x.toFixed(1)},${q.y.toFixed(1)}`; }).join(" ");
  const lineA = line(a), lineB = line(b);
  const both = a.map((s2, i) => ({ y: s2.y, gz: s2.gz, t1: s2.tone, t2: b[i].tone })).filter(x => x.y >= Y0 + 2 && Math.min(x.t1, x.t2) >= 1.5); // 지난 2년은 그래프에만, 목록은 올해부터
  return `<div class="card"><div class="sec-t">세운 비교 — 두 사람 ${Y0}~${Y0 + N - 1} <small>(위가 좋은 해)</small></div>
    <svg viewBox="0 0 ${W2} 96" style="width:100%;height:auto">
      <line x1="8" y1="${mid}" x2="${W2 - 8}" y2="${mid}" stroke="rgba(255,255,255,.15)" stroke-dasharray="3 3"/>
      <polyline points="${lineB}" fill="none" stroke="#5d9fd6" stroke-width="1.5" opacity=".85"/>
      <polyline points="${lineA}" fill="none" stroke="#d4af37" stroke-width="1.6"/>
      ${a.map((s2, i) => { const pA = pt(s2, i), pB = pt(b[i], i); return `<circle cx="${pA.x.toFixed(1)}" cy="${pA.y.toFixed(1)}" r="2.4" fill="#f0d98c"/><circle cx="${pB.x.toFixed(1)}" cy="${pB.y.toFixed(1)}" r="2.4" fill="#5d9fd6"/><text x="${pA.x.toFixed(1)}" y="${mid + 34}" font-size="7.5" fill="#9aa0b0" text-anchor="middle">${String(s2.y).slice(2)}</text>`; }).join("")}
    </svg>
    <div class="legend" style="margin-top:6px"><span style="color:var(--gold2)">— 남자(${esc(ST.p1.name)})</span><span style="color:#5d9fd6;margin-left:10px">— 여자(${esc(ST.p2.name)})</span></div>
    <div class="reason"><b>🌸 함께 기운이 좋은 해</b> — ${both.length ? both.map(x => `${x.y}년 ${x.gz}`).join(" · ") : "올해부터 두 라인이 함께 오르는 해는 없습니다"} <div class="rx">두 라인이 함께 오르는 해에는 만남·약속·큰 결정이 두 사람 모두에게 유리합니다.</div></div>
    <div style="font-size:12px;color:var(--sub)">세운 톤 = 그 해 천간·지지 십신의 길흉 가중치(−3~+3). 개인 사주 대비 값이며, 두 사람의 기준이 다를 수 있습니다.</div></div>`;
}

function daYunHTML(p, gen) {
  try {
    const rows = daYunOf(p, gen);
    // 현재 나이에 해당하는 대운 강조
    const nowAge = new Date().getFullYear() - p.born.getYear() + 1;
    const cur = rows.find(x => nowAge >= x.a && nowAge < x.a + 10);
    const chips = rows.map(x => `<span class="badge ${cur && x.a === cur.a ? "b-charge" : "b-neutral"}" style="font-weight:${cur && x.a === cur.a ? 800 : 500}">${x.a}세 ${x.gz}</span>`).join(" ");
    const curTxt = cur ? `<div style="font-size:12.5px;color:var(--sub);margin-top:6px">현재: 한국식 나이 약 ${nowAge}세 → <b style="color:var(--gold2)">${cur.a}세~ ${cur.gz} 대운</b>${cur.gz.length === 2 ? ` (대운 오행: ${GAN_OH[GAN.indexOf(cur.gz[0])]})` : ""}</div>` : "";
    return `<div>${chips}</div>${curTxt}`;
  } catch (e) {
    return `<div style="color:var(--sub);font-size:12.5px">대운 계산 실패 (${esc(e.message)})</div>`;
  }
}

"use strict";
// 합연 — 궁합 분석 탭: 일주×일주 고정 궁합(천간·일지·오행 보완·도화·12운성) + 오행 조합 시각화.
let YEAR_CACHE = null;
// 저장한 커플 비교 — 설정에 저장된 커플(최대 8쌍)을 같은 기준으로 나란히
function coupleCompareHTML() {
  const list = loadSavedList(), t0 = today(), rows = [];
  for (const x of list) {
    try {
      const a = calcPerson(x.prof1), b = calcPerson(x.prof2), c = coupleFixed(a, b), days = Array.from({ length: 90 }, (_, i) => dailySync(a, b, addDays(t0, i)));
      rows.push({ id: x.id, label: x.label, now: JSON.stringify([x.prof1, x.prof2]) === JSON.stringify(ST.profiles), c, r: hourRange(a, b), west: window.Astronomy ? synastryOf(westPositions(a), westPositions(b)).score : null,
        good: days.filter(d => d.score >= 68).length, hap: days.filter(d => d.flags.herStrong).length, danger: days.filter(d => d.flags.danger).length,
        plus: [...c.parts].sort((p, q) => q.s - p.s)[0], minus: [...c.parts].sort((p, q) => p.s - q.s)[0] });
    } catch (e) { rows.push({ id: x.id, label: x.label, err: e && e.message || String(e) }); }
  }
  if (rows.length < 2) return `<div class="card"><div class="sec-t">커플 비교</div><div class="reason">설정(⚙️)에서 다른 상대의 생년월일을 넣고 저장하면, 저장한 커플들을 여기서 나란히 비교합니다.</div></div>`;
  const ok = rows.filter(r => !r.err).sort((a, b) => b.c.score - a.c.score), max = k => Math.max(...ok.map(k)), min = k => Math.min(...ok.map(k));
  const cell = (label, v, best) => `<div style="flex:1 1 72px;text-align:center"><div style="font-size:11.5px;color:var(--sub)">${label}</div><b style="font-family:var(--serif);font-size:17px;color:${best ? "var(--gold2)" : "var(--ink)"}">${v}</b></div>`;
  const card = r => `<div class="part"><div class="pt"><span>${esc(r.label)}${r.now ? ' <span class="pv">지금 보는 커플</span>' : ""}</span>${r.now ? "" : `<button onclick="loadSavedProfile('${esc(r.id)}')" style="font-size:12px;padding:3px 8px">이 커플 보기</button>`}</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0">${cell("사주 궁합", r.r && r.r.lo !== r.r.hi ? `${r.c.score}<small style="font-size:11px;color:var(--sub)"> (${r.r.lo}~${r.r.hi})</small>` : r.c.score, r.c.score === max(x => x.c.score))}${r.west === null ? "" : cell("서양 궁합", r.west, r.west === max(x => x.west))}${cell("좋은 날", r.good + "일", r.good === max(x => x.good))}${cell("합궁", r.hap + "일", r.hap === max(x => x.hap))}${cell("⚡ 위험", r.danger + "일", r.danger === min(x => x.danger))}</div>
      <div class="px">${r.plus && r.plus.s > 0 ? `강점: ${esc(r.plus.t)} (+${r.plus.s})` : "뚜렷한 강점 없음"} · ${r.minus && r.minus.s < 0 ? `주의: ${esc(r.minus.t)} (${r.minus.s})` : "뚜렷한 약점 없음"}</div></div>`;
  return `<div class="card"><div class="sec-t">커플 비교 <small>(저장한 ${rows.length}쌍 · 사주 궁합 높은 순)</small></div>
    ${ok.map(card).join("")}${rows.filter(r => r.err).map(r => `<div class="reason">${esc(r.label)} — 계산할 수 없습니다: ${esc(r.err)}</div>`).join("")}
    <div style="font-size:12px;color:var(--sub);margin-top:6px">좋은 날(속궁합 68점 이상)·합궁·위험은 오늘부터 90일 기준이며, 금색은 그 항목에서 가장 좋은 쪽입니다. 괄호는 태어난 시간을 몰라 생기는 점수 범위입니다. 재미용이니 사람을 고르는 기준으로 쓰지 마세요.</div></div>`;
}
// 시간 모름 — 시진마다 고정 궁합이 어떻게 달라지는지
function hourRangeHTML(p1, p2) {
  const r = hourRange(p1, p2); if (!r) return "";
  const who = !p1.known && !p2.known ? "두 사람" : p1.known ? p2.name : p1.name;
  if (r.lo === r.hi) return `<div class="reason" style="margin-top:10px"><b>${esc(who)}의 태어난 시간</b>을 몰라도 이 점수는 바뀌지 않습니다.</div>`;
  const co = (p1.known ? p2 : p1).corr, clk = m => { const v = (m + co + 1440) % 1440; return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`; };
  const by = {}; r.list.forEach(x => (by[x.score] = by[x.score] || []).push(JI_K[x.ji] + "시"));
  return `<div class="reason" style="margin-top:10px"><span class="rt">태어난 시간에 따라 ${r.lo}~${r.hi}점</span><div class="rx">${esc(who)}의 시간을 몰라 여섯 글자로 계산했습니다. ${r.list.length ? Object.entries(by).sort((a, b) => b[0] - a[0]).map(([s, h]) => `<b>${s}점</b> ${h.join("·")}`).join(" / ") + ". (자시 = ${clk(-60)}~${clk(60)}, 이후 두 시간씩)" : "시간을 알게 되면 설정에서 넣어 주세요."}</div></div>`;
}
function renderCouple() {
  const c = coupleFixed(ST.p1, ST.p2);
  const p1 = ST.p1, p2 = ST.p2;

  $("coupleTop").innerHTML = `<div class="card gold">
    <div class="sec-t">일주 궁합 — ${esc(p1.name)}의 ${p1.dmHanja} × ${esc(p2.name)}의 ${p2.dmHanja}</div>
    <div class="gauge-wrap">${gaugeSVG(c.score, c.grade)}
      <div class="gauge-label">
        <div class="today-ilju">${p1.ilju} × ${p2.ilju}</div>
        <div style="margin-top:6px;color:var(--sub);font-size:13.5px">두 사람의 마음(일간)과 삶터(일지)의 관계를 사주 규칙(천간합·지지 육합/삼합/충/형/원진·오행 생극·도화·12운성)으로 종합한 점수입니다. 이 점수는 고정 궁합이며, 일별 변화는 <b>일별 궁합</b> 탭에서 봅니다.</div>
      </div></div>${hourRangeHTML(p1, p2)}</div>`;
  $("coupleCompare").innerHTML = coupleCompareHTML();

  $("coupleParts").innerHTML = `<div class="sec-t">궁합 근거 상세</div>` +
    c.parts.map(x => `<div class="part"><div class="pt"><span>${esc(x.t)}<span class="pv">${esc(x.v)}</span></span><span class="ps" style="color:${x.s >= 0 ? "var(--good)" : "var(--bad)"}">${x.s > 0 ? "+" : ""}${x.s}</span></div><div class="px">${esc(x.x)}</div></div>`).join("");

  // 오행 나란히 비교
  const maxC = Math.max(...OHS.flatMap(o => [p1.cnt[o], p2.cnt[o]]), 1);
  const rows = OHS.map(o => `<div class="oh-bar-row"><span class="lb">${o}</span>
      <div class="oh-bar"><i style="width:${(p1.cnt[o] / maxC * 100).toFixed(0)}%;background:${OH_COLOR[o]};opacity:.9"></i></div><span class="ct">${p1.cnt[o]}</span></div>
    <div class="oh-bar-row" style="margin-left:34px"><div class="oh-bar"><i style="width:${(p2.cnt[o] / maxC * 100).toFixed(0)}%;background:${OH_COLOR[o]};opacity:.55"></i></div><span class="ct">${p2.cnt[o]}</span></div>`).join("");
  const lack = p => ohLack(p).map(o => `<b style="color:${OH_COLOR[o]}">${o}</b>`).join("·");
  $("coupleOh").innerHTML = `<div class="card"><div class="sec-t">오행 균형 비교 <small>— 위: ${esc(p1.name)}, 아래(연한 바): ${esc(p2.name)}</small></div>${rows}
    <div style="margin-top:10px;font-size:13px;color:var(--sub)">
      ${esc(josa(p1.name, "이", "가"))} 부족한 오행 ${lack(p1)} / ${esc(josa(p2.name, "이", "가"))} 부족한 오행 ${lack(p2)} —
      서로의 다수 오행이 상대의 부족 오행이면 채워주는 궁합입니다.</div>
</div>`;

  // 피크·합궁 — 향후 1년 통계 + 피크이면서 합궁인 날
  const hasW = !!window.Astronomy, t0 = today();
  // 1년치 계산은 무거워서 같은 두 사람·같은 날이면 재사용
  if (!(YEAR_CACHE && YEAR_CACHE.p1 === p1 && YEAR_CACHE.p2 === p2 && YEAR_CACHE.d === ymdOf(t0))) {
    // 행성 1년치(~0.25초, 휴대폰은 그 몇 배)는 화면을 먼저 그린 뒤 계산 — 탭이 멈춘 듯 보이지 않게
    if (!renderCouple.later) {
      $("couplePeak").innerHTML = `<div class="card"><div class="sec-t">피크 · 합궁 <small>(향후 1년)</small></div><div class="reason">향후 1년을 계산하는 중입니다…</div></div>`;
      renderCouple.later = setTimeout(() => {
        try { if (ST.tab === "couple") renderCouple(); }
        catch (e) { console.error(e); $("couplePeak").innerHTML = `<div class="card"><div class="reason">⚠ 1년 계산 중 문제가 생겼습니다: ${esc(e && e.message || e)}</div></div>`; }
        finally { renderCouple.later = null; }
      }, 30);
      return;
    }
    const days = [];
    for (let i = 0; i < 365; i++) {
      const dt = addDays(t0, i), r = dailySync(p1, p2, dt), w = hasW ? dailyWestSync(p1, p2, dt) : null;
      days.push({ r, sPeak: r.grade.k === "peak", sHap: !!r.flags.herStrong, wPeak: !!(w && w.grade.k === "peak"), wHap: !!(w && w.herStrong) });
    }
    YEAR_CACHE = { p1, p2, d: ymdOf(t0), days };
  }
  const days = YEAR_CACHE.days;
  const cnt = f => days.filter(f).length;
  const best = days.filter(o => o.sPeak && (o.sHap || o.wHap)).slice(0, 5);
  const fallback = best.length ? best : days.filter(o => o.sHap && o.wHap).sort((a, b) => b.r.score - a.r.score).slice(0, 5).sort((a, b) => a.r.date - b.r.date);
  const stat = (label, v) => `<tr><td>${label}</td><td><b>${v}일</b></td></tr>`;
  $("couplePeak").innerHTML = `<div class="card"><div class="sec-t">피크 · 합궁 <small>(향후 1년)</small></div>
    <table class="mini-tbl">${stat("⭐ 사주 피크", cnt(o => o.sPeak))}${stat("✿ 합궁", cnt(o => o.sHap))}${hasW ? stat("⭐ 서양 피크", cnt(o => o.wPeak)) + stat("✿ 서양합궁", cnt(o => o.wHap)) + stat("✿ 합궁·서양합궁 둘 다", cnt(o => o.sHap && o.wHap)) : ""}${stat("⭐✿ 피크이면서 합궁", cnt(o => o.sPeak && (o.sHap || o.wHap)))}</table>
    <div class="sec-t" style="margin-top:12px">${best.length ? "피크이면서 합궁인 날" : "합궁·서양합궁 둘 다인 날"}</div>
    ${fallback.length ? fallback.map(o => `<div class="rank-row" role="button" tabindex="0" onclick="openDayModal(${o.r.date})"><span class="today-ilju">${fmtYMD(o.r.date)}</span><span class="today-date">${o.r.dayGZ.hanja}</span><span style="flex:1">${peakBadge(o.sPeak, o.sHap, o.wHap)}</span><b style="font-family:var(--serif);font-size:16px">${o.r.score}</b></div>`).join("") : '<div class="flow-item"><span class="fx">향후 1년 안에 해당하는 날이 없습니다.</span></div>'}</div>`;
}

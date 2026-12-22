"use strict";
// 합연 — 월별 재물운·애정운 탭: 두 사람의 12개월 월운(★1~5)을 나란히 표시. 계산은 engine.js monthlyLuck.
// 월별 한두 문장 — 별점에 맞는 판단 + 그렇게 본 이유(그달 기운)
const LUCK_W = ["", "큰 지출과 투자는 미루고 돈을 지키세요.", "씀씀이를 줄이는 게 좋습니다.", "재물은 무난합니다.", "수입이 늘고 돈 흐름이 좋습니다.", "큰 재물 기회가 오니 적극적으로 움직이세요."];
const LUCK_L = ["", "감정 소모를 줄이고 말을 아끼세요.", "사소한 서운함이 생기기 쉬우니 먼저 다정하게 다가가세요.", "애정은 잔잔하고 편안합니다.", "마음이 잘 통하고 설렙니다.", "애정이 가장 뜨거운 달입니다."];
const WHY = { 재성월: "재물 기운이 들어옴", 식신생재: "일한 만큼 돈이 따라옴", "겁재(지출)": "지출·경쟁이 늘어남", 용신월: "부족한 기운이 채워짐", "일지 충": "변동·충돌이 생기기 쉬움", "일지 육합": "주변의 도움이 있음", "일지 삼합": "주변과 힘을 합침",
  "재성(이성)월": "이성 인연의 기운이 들어옴", "관성(이성)월": "이성 인연의 기운이 들어옴", 도화월: "매력과 끌림이 살아남", 천간합: "마음이 잘 맞음" };
// 별점이 같은 달이 이어져도 문장이 같지 않게 그 달 천간 십신의 한마디(consult.js SS_TIP)를 붙인다
const luckLine = (verdict, tags, tip) => verdict + (tip ? " " + tip : "") + (tags.length ? ` <span style="opacity:.9">(${tags.map(t => WHY[t] || t).join(" · ")})</span>` : "");

function renderLuck() {
  const Y = ST.fYear, p1 = ST.p1, p2 = ST.p2, now = new Date();
  $("luckTitle").textContent = `${Y}년`;
  const rows = [];
  for (let m = 1; m <= 12; m++) rows.push({ m, a: monthlyLuck(p1, true, Y, m), b: monthlyLuck(p2, false, Y, m) });
  const star = n => `<span style="color:var(--gold2)">${"★".repeat(n)}</span><span style="opacity:.25">${"★".repeat(5 - n)}</span>`;
  const line = (k, n, text) => `<div class="rx"><b>${k}</b> ${star(n)} ${text}</div>`;
  const isNow = m => Y === now.getFullYear() && m === now.getMonth() + 1;
  const best = (key, who) => { const mx = Math.max(...rows.map(r => r[who][key])); return mx < 4 ? `뚜렷이 좋은 달 없음 (최고 ★${mx})` : rows.filter(r => r[who][key] === mx).map(r => r.m + "월").join("·") + ` (★${mx})`; };
  const both = rows.filter(r => r.a.love >= 4 && r.b.love >= 4).map(r => r.m + "월");

  $("luckBody").innerHTML = `<div class="card gold"><div class="sec-t">${Y}년 한눈에 보기</div>
      <table class="mini-tbl">
        <tr><td>${esc(p1.name)} 재물운 좋은 달</td><td><b>${best("wealth", "a")}</b></td></tr>
        <tr><td>${esc(p1.name)} 애정운 좋은 달</td><td><b>${best("love", "a")}</b></td></tr>
        <tr><td>${esc(p2.name)} 재물운 좋은 달</td><td><b>${best("wealth", "b")}</b></td></tr>
        <tr><td>${esc(p2.name)} 애정운 좋은 달</td><td><b>${best("love", "b")}</b></td></tr>
        <tr><td>두 사람 애정운이 함께 좋은 달</td><td><b>${both.length ? both.join("·") : "없음"}</b></td></tr>
      </table></div>
    <div class="card"><div class="sec-t">월별 재물운 · 애정운</div>
      ${rows.map(r => `<div class="reason luck-m" style="${isNow(r.m) ? "border-left-color:var(--gold);background:rgba(240,217,140,.10)" : ""}"><b>${r.m}월</b> <small>${r.a.gz.hanja}(${r.a.gz.ilju})</small>${isNow(r.m) ? ' <b style="color:var(--gold2)">이번 달</b>' : ""}
        ${[[p1, r.a], [p2, r.b]].map(([p, x]) => `<div class="luck-p">${esc(p.name)}</div>${line("재물", x.wealth, luckLine(LUCK_W[x.wealth], x.wTags, SS_TIP.wealth[x.sg]))}${line("애정", x.love, luckLine(LUCK_L[x.love], x.lTags, SS_TIP.love[x.sg]))}`).join("")}</div>`).join("")}
      <div style="margin-top:8px;font-size:12px;color:var(--sub)">월건은 양력 그달 15일이 속한 절기월 기준. 재물운은 재성·식신·용신·일지 합충, 애정운은 남자는 재성·여자는 관성과 도화·일지 합충·천간합으로 매깁니다.</div></div>`;
}

// 오늘 탭의 새해 운세 카드 — 12월에는 다음 해, 1·2월에는 올해. 나머지 달에는 나오지 않는다
function newYearHTML(t) {
  const m = t.getMonth() + 1, Y = t.getFullYear() + (m === 12 ? 1 : 0);
  if ((m > 2 && m < 12) || Y > 2099) return "";
  const yg = getYearGZ(Y), all = [[ST.p1, true, "m"], [ST.p2, false, "f"]].map(([p, male, k]) => ({ p, k, sg: shiShen(p.dmGan, yg.gan), rel: zaRel(JI_K[p.dmJi], JI_K[yg.ji]), ms: Array.from({ length: 12 }, (_, i) => monthlyLuck(p, male, Y, i + 1)) }));
  const best = (ms, key) => { const mx = Math.max(...ms.map(x => x[key])); return mx < 4 ? "뚜렷이 좋은 달 없음" : ms.filter(x => x[key] === mx).map(x => x.m + "월").join("·"); };
  const both = all[0].ms.filter((x, i) => x.love >= 4 && all[1].ms[i].love >= 4).map(x => x.m + "월");
  return `<div class="card gold"><div class="sec-t">🎍 ${Y}년 새해 운세 <small>${yg.ilju}년(${yg.hanja})</small></div>
    ${all.map(({ p, sg, rel, ms }) => `<div class="reason"><b>${esc(p.name)} — '${toneWord(sg)}'의 해</b><div class="rx">${esc(asYear(SS_DAY[sg][2] + (rel && REL_DAY[rel] ? " " + REL_DAY[rel] : "")))}</div><div class="rx"><b>재물 좋은 달</b> ${best(ms, "wealth")}<br><b>애정 좋은 달</b> ${best(ms, "love")}</div></div>`).join("")}
    <div class="reason"><b>두 사람 애정운이 함께 좋은 달</b><div class="rx">${both.length ? both.join("·") : "겹치는 달은 없습니다. 각자 좋은 달에 먼저 다가가 보세요."}</div></div>
    <div class="day-nav">${all.map(({ p, k }) => `<button type="button" onclick="openNewYear('${k}',${Y})">${esc(p.name)} 년 운세 ▸</button>`).join("")}</div>
    <div class="day-nav" style="margin:0"><button type="button" onclick="openNewYear('tojeong',${Y})">토정비결 ▸</button><button type="button" onclick="openNewYear('luck',${Y})">월별 재물·애정 ▸</button></div>
    <div style="font-size:12px;color:var(--sub);margin-top:8px">사주의 해는 1월 1일이 아니라 입춘(2월 4일 무렵)에 바뀝니다.</div></div>`;
}
function openNewYear(k, Y) {
  if (k === "m" || k === "f") return openConsultFrom("year", k, Y === today().getFullYear() ? ymdOf(today()) : Y * 10000 + 101);
  ST.fYear = Y; switchTab(k); scrollTo(0, 0);
}

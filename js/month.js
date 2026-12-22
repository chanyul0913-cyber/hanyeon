"use strict";
// 합연 — 운세 상담의 월별 보기: 하루 단위 메뉴를 고른 달 전체로 보여 준다(그 달의 월주 풀이 + 하루하루 점수 달력 + 좋은 날·조심할 날).
// 하루 점수는 일별 보기와 같은 계산(consult.js consultRows·stockDay, engine.js personDay 등)이라 달력에서 누른 날의 일별 결과와 일치한다.

// 하루용 문장을 달용으로 — '날카롭다'의 날, 일간·일지·일정은 건드리지 않는다
const asMonth = s => s.replace(/이번 달\((\d+월)\)/g, "$1").replace(/오늘 하루/g, "한 달").replace(/하루 12시진/g, "한 달 평균으로 12시진").replace(/오늘|그날|이날/g, "이달").replace(/하루/g, "한 달")
  .replace(/(재성|관성|용신|상관|[一-鿿])일/g, "$1월").replace(/날(?!카)/g, "달");

// 메뉴별 하루 점수(of)와 좋은 날(hi 이상)·조심할 날(lo 이하) 기준, 달 전체 조언 [좋음, 보통, 조심]
const sumRows = key => c => { const why = consultRows(key, c.p, c.isMale, c.t, c.pd, c.w).filter(x => x.s); return { s: why.reduce((a, x) => a + x.s, 0), why }; };
const pdWhy = pd => [{ t: `${pd.sg}·${pd.bg}`, s: 0 }, ...(pd.rel ? [{ t: `일지 ${pd.rel}`, s: 0 }] : []), ...pd.ss.map(x => ({ t: x.name, s: 0 }))];
const MONTH_TOPIC = {
  all: { hi: 68, lo: 37, of: c => ({ s: c.pd.score, why: pdWhy(c.pd) }),
    ad: ["기운이 열린 달입니다. 미뤄 둔 시작과 만남을 좋은 날에 배치하세요.", "무난한 달입니다. 욕심내기보다 좋은 날에 중요한 일을 모으면 충분합니다.", "조심스러운 달입니다. 큰 결정은 좋은 날로 좁혀 잡고 나머지는 지키는 데 쓰세요."] },
  mind: { hi: 4, lo: -4, sign: true, of: sumRows("mind"),
    ad: ["마음이 채워지는 달입니다. 배우고 정리하고 사람에게 기대기 좋습니다.", "마음이 크게 흔들리지 않는 달입니다. 예민한 날만 알아 두면 편하게 지나갑니다.", "압박을 느끼기 쉬운 달입니다. 약속을 줄이고 혼자 쉬는 시간을 먼저 잡아 두세요."] },
  love: { hi: 7, lo: -4, sign: true, of: sumRows("love"),
    ad: ["끌림과 표현이 살아나는 달입니다. 좋은 날에 먼저 다가가 보세요.", "애정은 잔잔한 달입니다. 좋은 날에 맞춰 만남을 잡으면 분위기가 살아납니다.", "서운함이 생기기 쉬운 달입니다. 확인을 재촉하지 말고 다정한 말을 늘리세요."] },
  romance: { hi: 68, lo: 51, of: c => { const r = dailySync(ST.p1, ST.p2, c.t); return { s: r.score, r, why: r.reasons.map(x => ({ t: x.t, s: x.s })) }; },
    ad: ["두 사람의 기운이 잘 맞는 달입니다. 여행이나 깊은 이야기를 좋은 날에 잡아 보세요.", "평소처럼 편안한 달입니다. 좋은 날에 만나고 조심할 날에는 짧게 연락하세요.", "부딪히기 쉬운 달입니다. 예민한 이야기는 좋은 날까지 미루고 말투를 부드럽게 하세요."] },
  wealth: { hi: 18, lo: -4, sign: true, of: c => { const L = lottoOf(c.p, c.who, c.t, c.w); return { s: L.score, ok: L.ok, why: [...L.saju.tags.map(t => ({ t, s: /겁재|충/.test(t) ? -1 : 1 })), { t: `서양 재물 ${L.west > 0 ? "조화" : "긴장"}`, s: L.west }] }; },
    ad: ["돈이 들어오는 흐름의 달입니다. 계약·정산·협상을 좋은 날에 맞추세요.", "평범한 재물의 달입니다. 큰 결제는 좋은 날에, 나머지는 계획대로 쓰세요.", "지출이 늘기 쉬운 달입니다. 큰 결제와 보증은 피하고 한도를 정해 두세요."] },
  stock: { hi: 11, lo: 3, of: c => { const S = stockDay(c.p, c.t, c.pd); return { s: S.total, S, why: [{ t: S.verdict[0], s: 0 }, { t: `현물 ${S.spotLv[0]}`, s: 0 }, { t: `파생 ${S.derivLv[0]}`, s: 0 }] }; },
    ad: ["맞는 날이 많은 달입니다. 계획한 매매를 좋은 날에 나누어 실행하세요.", "좋은 날과 조심할 날이 섞인 달입니다. 날을 가려 짧게 움직이세요.", "조심할 날이 더 많은 달입니다. 새 진입을 줄이고 현금 비중을 지키세요."] },
  health: { hi: 2, lo: -4, sign: true, of: sumRows("health"),
    ad: ["기운이 도는 달입니다. 운동 습관을 새로 시작하기 좋습니다.", "평범한 컨디션의 달입니다. 잠과 식사 시간을 지키면 충분합니다.", "피로가 쌓이기 쉬운 달입니다. 일정을 덜고 조심할 날에는 일찍 쉬세요."] },
  job: { hi: 3, lo: -1, sign: true, of: sumRows("job"),
    ad: ["일의 기운이 살아나는 달입니다. 보고·지원·협상을 좋은 날에 배치하세요.", "하던 일을 이어 가기 좋은 달입니다. 중요한 일은 좋은 날에 모으세요.", "부담이나 변동이 생기기 쉬운 달입니다. 새로 벌이기보다 확인과 마무리에 쓰세요."] }
};
const monthDates = t => { const y = t.getFullYear(), m = t.getMonth(); return Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(y, m, i + 1, 12)); };
// 그 달 하루하루의 점수 — k: hi 좋은 날 / lo 조심할 날 / mid
const monthScan = (key, p, isMale, t) => dayScan(key, p, isMale, monthDates(t));
function dayScan(key, p, isMale, dates) {
  const T = MONTH_TOPIC[key];
  return dates.map(d => {
    const pd = personDay(p, d), w = westOf(d), x = T.of({ p, isMale, t: d, pd, w, who: isMale ? 1 : 2 });
    return { ...x, d, date: pd.date, pd, w, k: x.s >= T.hi ? "hi" : x.s <= T.lo ? "lo" : "mid" };
  });
}

const dayBtn = (x, label) => `<div class="rank-row" role="button" tabindex="0" onclick="openConsultDay(${x.date})"><span class="today-ilju">${fmtYMD(x.date)}</span><span style="flex:1;min-width:0;font-size:12.5px;color:var(--sub)">${esc(x.pd.dayGZ.hanja)}${label ? " · " + esc(label) : ""}</span><b style="font-family:var(--serif);font-size:16px">${x.show}</b></div>`;
const avgOf = a => a.reduce((s, x) => s + x.s, 0) / (a.length || 1);

// 오늘 탭 — 메뉴마다 앞으로 2주 중 가장 좋은 날(누르면 그 사람·그날의 상담 풀이로)
function homeBestHTML(t) {
  const dates = Array.from({ length: 14 }, (_, i) => addDays(t, i)), todayN = ymdOf(t);
  const cell = (key, p, male) => {
    const L = dayScan(key, p, male, dates), b = L.reduce((a, x) => x.s > a.s ? x : a), now = L[0].k === "hi" ? '<small style="color:var(--good)">오늘 좋음</small>' : L[0].k === "lo" ? '<small style="color:var(--bad)">오늘 조심</small>' : "<small>오늘 보통</small>";
    return `${b.k === "hi" ? `<button onclick="openConsultFrom('${key}','${male ? "m" : "f"}',${b.date})">${b.date === todayN ? "오늘" : fmtYMD(b.date)}</button>` : '<span style="color:var(--sub)">없음</span>'}${now}`;
  };
  const row = ([key, ic, name]) => `<tr><td>${ic} ${name.replace("운세", "")}</td>${key === "romance" ? `<td colspan="2">${cell(key, ST.p1, true)}</td>` : `<td>${cell(key, ST.p1, true)}</td><td>${cell(key, ST.p2, false)}</td>`}</tr>`;
  return `<div class="card"><div class="sec-t">다가오는 좋은 날 <small>오늘부터 2주</small></div>
    <table class="mini-tbl best-tbl"><tr><td></td><td><b>${esc(ST.p1.name)}</b></td><td><b>${esc(ST.p2.name)}</b></td></tr>${CONSULT_MENU.filter(x => MONTH_TOPIC[x[0]]).map(row).join("")}</table>
    <div class="note">2주 안에서 점수가 가장 높은 날입니다. 날짜를 누르면 그날의 풀이가 열립니다. 연애는 두 사람 공통입니다. 주식은 재미용이며 투자 권유가 아닙니다.</div></div>`;
}
function openConsultFrom(key, who, ymd) { initConsult(); Object.assign(ST.consult, { who, mode: "day", date: ymd, open: key, scrollAfter: true }); switchTab("consult"); }

function buildMonth(key, p, isMale, t) {
  const y = t.getFullYear(), m = t.getMonth() + 1;
  if (key === "hours") return monthHoursHTML(p, isMale, t);
  if (key === "week") return monthWeeksHTML(p, isMale, t);
  const T = MONTH_TOPIC[key], mp = personMonth(p, y, m), mL = monthlyLuck(p, isMale, y, m), who = isMale ? 1 : 2;
  const num = s => { const n = Math.round(s); return (T.sign && n > 0 ? "+" : "") + n; };
  const days = monthScan(key, p, isMale, t).map(x => ({ ...x, show: num(x.s) }));
  const hi = days.filter(x => x.k === "hi"), lo = days.filter(x => x.k === "lo"), avg = avgOf(days);
  let rows = [], lv; // lv: 0 좋음 1 보통 2 조심 — 조언 고르기
  const byGap = () => hi.length - lo.length >= 6 ? 0 : lo.length - hi.length >= 6 ? 2 : 1;
  const starRow = (name, n, tags) => ({ t: `${name} ★${n}`, s: 0, x: luckText(tags) });

  if (["all", "mind", "love", "health", "job"].includes(key)) {
    const raw = consultRows(key, p, isMale, t, mp, null).filter(x => x.t !== "행운 요소");
    const s = key === "all" ? mp.score : raw.reduce((a, x) => a + x.s, 0);
    lv = key === "love" ? (mL.love >= 4 ? 0 : mL.love <= 2 ? 2 : 1) : s >= T.hi ? 0 : s <= (key === "health" ? -3 : T.lo) ? 2 : 1;
    rows = raw.map(x => ({ ...x, t: asMonth(x.t), x: asMonth(x.x) }));
    if (key === "all") rows.push(starRow("재물운", mL.wealth, mL.wTags), starRow("애정운", mL.love, mL.lTags));
    if (key === "job" || key === "health") rows.unshift({ t: `이달의 기운 ${mp.dayGZ.hanja}월 — ${mp.sg}·${mp.bg}`, s: 0, x: asMonth(SS_DAY[mp.sg][1]) });
  } else if (key === "wealth") {
    lv = mL.wealth >= 4 ? 0 : mL.wealth <= 2 ? 2 : 1;
    const wm = days.reduce((a, x) => a + (x.w ? westMoney(x.w, who) : 0), 0) / days.length, lotto = days.filter(x => x.ok);
    rows.push({ t: `이달의 재물 기운 ${mp.dayGZ.hanja}월 — ${mp.sg}·${mp.bg}`, s: mL.wRaw, x: asMonth(SS_DAY[mp.sg][1]) }, starRow("재물운", mL.wealth, mL.wTags));
    if (window.Astronomy) rows.push({ t: "서양 재물 기운 (한 달 평균)", s: Math.round(wm), x: wm > 0 ? "금성·태양·달의 각이 조화 쪽으로 기운 달" : "금성·태양·달의 각이 긴장 쪽으로 기운 달" });
    rows.push({ t: `🍀 로또 사기 좋은 날 ${lotto.length}일`, s: 0, x: lotto.length ? lotto.map(x => x.d.getDate() + "일").join(" · ") + " (재미용 — 추첨은 무작위)" : "이달에는 없음 (재미용 — 추첨은 무작위)" });
  } else if (key === "stock") {
    lv = byGap();
    const cnt = {}; days.forEach(x => { cnt[x.S.verdict[0]] = (cnt[x.S.verdict[0]] || 0) + 1; });
    const spot = days.filter(x => x.S.spotLv[0] === "유리").length, deriv = days.filter(x => x.S.derivLv[0].startsWith("유리")).length, slow = days.reduce((a, x) => a + x.S.bg, 0) / days.length;
    rows.push({ t: `이달의 재물 기운 ${mp.dayGZ.hanja}월 — ${mp.sg}`, s: mL.wRaw, x: luckText(mL.wTags) });
    rows.push({ t: "하루 판정 분포", s: 0, x: ["적극 매매 유리", "분할 접근 유리", "관망", "추격·레버리지 조심", "현금 지키기"].map(k => `${k} ${cnt[k] || 0}일`).join(" · ") });
    rows.push({ t: `현물 유리 ${spot}일 · 파생 유리 ${deriv}일`, s: 0, x: spot > deriv ? "안정적인 현물 쪽이 더 맞는 달" : deriv > spot ? "변동성이 큰 파생 쪽 기운이 더 강한 달 — 손실도 함께 커지니 규모를 줄이세요" : "현물과 파생의 차이가 크지 않은 달" });
    rows.push({ t: "장기 배경 (목성·토성·명왕성)", s: Math.round(slow), x: slow > 1 ? "느린 행성이 한 달 내내 뒤를 받쳐 주는 흐름" : slow < -1 ? "느린 행성이 한 달 내내 제동을 거는 흐름" : "느린 행성의 영향이 크지 않은 흐름" });
  } else { // romance
    const q = isMale ? ST.p2 : ST.p1, mq = personMonth(q, y, m), qL = monthlyLuck(q, !isMale, y, m), list = f => { const a = days.filter(f); return a.length ? `${a.length}일 — ${a.map(x => x.d.getDate() + "일").join(" · ")}` : "없음"; };
    const both = (mp.score + mq.score) / 2; lv = both >= 64 ? 0 : both <= 47 ? 2 : 1; // 속궁합 평균은 달마다 거의 같아 두 사람의 월주 점수로 가른다
    rows.push({ t: `두 사람 속궁합 한 달 평균 ${Math.round(avg)}점`, s: Math.round(avg) - 50, x: `가장 높은 날 ${Math.max(...days.map(x => x.s))}점 · 가장 낮은 날 ${Math.min(...days.map(x => x.s))}점` });
    rows.push({ t: "✿ 합궁일", s: 0, x: list(x => x.r.flags.herStrong) }, { t: "✿ 서양합궁일", s: 0, x: list(x => x.w && x.w.herStrong) }, { t: "⚡ 최고 위험한 날", s: 0, x: list(x => x.r.flags.danger) });
    [["나", p, mp, mL], ["상대", q, mq, qL]].forEach(([n, who2, a, L]) => rows.push({ t: `${n}(${who2.name})의 이달 — ${a.score}점 · 애정 ★${L.love}`, s: a.score - 50, x: `${asMonth(SS_DAY[a.sg][1])}. ${luckText(L.lTags)}` }));
  }

  if (lv === 0 && lo.length > hi.length) lv = 1; // 조심할 날이 더 많은데 좋은 달이라고 하지 않게

  // 달력 — 칸을 누르면 그날의 일별 결과로
  const todayN = ymdOf(today()), blank = '<div class="day-cell dim"></div>', lead = days[0].d.getDay();
  const cal = dowK.map((k, i) => `<div class="dow ${i === 0 ? "sun" : i === 6 ? "sat" : ""}">${k}</div>`).join("") + blank.repeat(lead)
    + days.map(x => `<div class="day-cell m-${x.k}${x.date === todayN ? " m-now" : ""}" role="button" tabindex="0" onclick="openConsultDay(${x.date})"><div class="dc-date"><span>${x.d.getDate()}</span></div><div class="dc-score">${x.show}</div><div class="dc-flow">${x.date === todayN ? "오늘" : x.k === "hi" ? "좋음" : x.k === "lo" ? "조심" : "&nbsp;"}</div></div>`).join("")
    + blank.repeat((7 - (lead + days.length) % 7) % 7);
  // 좋은 날·조심할 날 — 이번 달이면 지난 날은 빼고 고른다
  const now = Math.floor(todayN / 100) === y * 100 + m, left = now ? days.filter(x => x.date >= todayN) : days;
  const why = (x, dir) => [...new Set(x.why.filter(r => !r.s || r.s * dir > 0).map(r => r.t.replace(/^.*: /, "").replace(/ ?\((?!고변동).*$/, "")))].slice(0, 3).join(" · ") || (dir > 0 ? "두루 무난하게 좋은 날" : "도와주는 기운이 적은 날");
  const best = left.filter(x => x.k === "hi").sort((a, b) => b.s - a.s || a.date - b.date).slice(0, 3), worst = left.filter(x => x.k === "lo").sort((a, b) => a.s - b.s || a.date - b.date).slice(0, 3);
  const none = `<div class="reason"><div class="rx">${now ? "이달 남은 날 중에는 없습니다." : "이달에는 없습니다."}</div></div>`;
  const parts = [["초순", 0, 10], ["중순", 10, 20], ["하순", 20, 31]].map(([n, a, b]) => ({ n, s: avgOf(days.slice(a, b)) })), top = parts.reduce((a, b) => b.s > a.s ? b : a), even = top.s - Math.min(...parts.map(x => x.s)) < (T.sign ? 1 : 3);
  const [, ic, menu] = CONSULT_MENU.find(x => x[0] === key), title = asMonth(menu);
  ST.monthTop = [...best, ...worst].sort((a, b) => a.date - b.date).map(x => ({ date: x.date, key: `m-${key}-${x.k}`, title: `합연 ${ic} ${menu} ${x.k === "hi" ? "좋은 날" : "조심할 날"}`, desc: why(x, x.k === "hi" ? 1 : -1) })); // 달력에 넣기(transfer.js)
  return `<div class="card gold"><div class="sec-t">${title} — ${y}년 ${m}월 <small>${esc(p.name)}${key === "all" ? ` · ${mp.score}점 · ${mp.grade.label}` : ""}</small></div>
    <div class="reason" style="border-left-color:var(--gold)"><b>좋은 날 ${hi.length}일 · 조심할 날 ${lo.length}일</b><div class="rx">${esc(T.ad[lv] + (SS_TIP[key] ? " " + SS_TIP[key][mp.sg] : ""))}</div></div>
    ${rows.map(x => x.s ? scoreRow(x) : `<div class="reason"><span class="rt">${esc(x.t)}</span><div class="rx">${esc(x.x)}</div></div>`).join("")}
    <div class="sec-t">하루하루 점수 <small>누르면 그날 풀이</small></div>
    <div class="cal mcal">${cal}</div>
    <div class="reason" style="margin-top:10px"><b>${even ? "한 달 내내 고르게 흘러갑니다" : top.n + "이 가장 좋습니다"}</b><div class="rx">${parts.map(x => `${x.n} 평균 ${num(x.s)}`).join(" · ")}</div></div>
    <div class="sec-t">${now ? "남은 날 중 " : ""}좋은 날</div>${best.map(x => dayBtn(x, why(x, 1))).join("") || none}
    <div class="sec-t">${now ? "남은 날 중 " : ""}조심할 날</div>${worst.map(x => dayBtn(x, why(x, -1))).join("") || none}
    ${ST.monthTop.length ? `<div style="text-align:center;margin:10px 0"><button onclick="icsConsult()">📅 이 날들을 휴대폰 달력에 넣기</button></div>` : ""}
    ${monthCompareHTML(key, p, isMale, t, days)}
    <div class="note">달의 기운은 절기 기준이라 매달 초(5~8일 무렵까지)는 앞 달의 기운이 남아 있습니다. 하루 점수는 일별 보기와 같은 계산입니다.${key === "stock" ? " ⚠️ 재미용 참고이며 <b>투자 판단이나 매매 권유가 아닙니다</b>. 투자 결정과 책임은 본인에게 있습니다." : ""}</div></div>`;
}
// 고른 달부터 6개월 비교 — 좋은 날에서 조심할 날을 뺀 수가 가장 큰 달을 고른다
const MONTH_CMP = 6;
function monthCompare(key, p, isMale, t, first) {
  return Array.from({ length: MONTH_CMP }, (_, i) => new Date(t.getFullYear(), t.getMonth() + i, 1, 12)).filter(d => d.getFullYear() <= 2100).map((d, i) => {
    const days = i ? monthScan(key, p, isMale, d) : first, n = k => days.filter(x => x.k === k).length;
    return { d, len: days.length, hi: n("hi"), lo: n("lo"), gap: n("hi") - n("lo") };
  });
}
function monthCompareHTML(key, p, isMale, t, first) {
  const L = monthCompare(key, p, isMale, t, first); if (L.length < 2) return "";
  const top = L.reduce((a, b) => b.gap > a.gap ? b : a), even = top.gap - Math.min(...L.map(x => x.gap)) <= 2, name = x => `${x.d.getFullYear()}년 ${x.d.getMonth() + 1}월`;
  return `<div class="sec-t">이달부터 ${L.length}개월 비교 <small>누르면 그 달로</small></div>
    <div class="reason"><b>${even ? "달마다 비슷합니다" : `${name(top)}이 가장 좋습니다`}</b></div>
    ${L.map((x, i) => `<div class="hour-row ${i ? "" : "now"}" role="button" tabindex="0" style="cursor:pointer" onclick="setConsultMonth(${x.d.getFullYear() * 100 + x.d.getMonth() + 1})"><span class="hr-t"><b>${x.d.getMonth() + 1}월</b><small>${x.d.getFullYear()}년</small></span><span class="hr-bar" style="display:flex"><i style="width:${x.hi / x.len * 100}%;background:var(--good)"></i><i style="width:${x.lo / x.len * 100}%;background:var(--bad);margin-left:auto"></i></span><b class="hr-s">${!even && x === top ? "⭐" : ""}</b><small class="hr-x">좋은 날 ${x.hi}일 · 조심할 날 ${x.lo}일</small></div>`).join("")}`;
}
const luckText = tags => tags.length ? tags.map(x => WHY[x] || x).join(" · ") : "특별한 기운이 없는 평범한 달";

// 시간대별 — 한 달 평균과 가장 좋은 날짜·시간
function monthHours(p, isMale, t) {
  const all = monthDates(t).map(d => ({ d, date: ymdOf(d), pd: { dayGZ: getDayGZ(d) }, hs: hourLuck(p, isMale, d) }));
  return { all, avg: all[0].hs.map((h, i) => ({ ...h, score: Math.round(all.reduce((a, x) => a + x.hs[i].score, 0) / all.length) })) };
}
function monthHoursHTML(p, isMale, t) {
  const { all, avg } = monthHours(p, isMale, t), awake = avg.filter(h => h.awake), todayN = ymdOf(today());
  const best = awake.reduce((a, b) => b.score > a.score ? b : a), worst = awake.reduce((a, b) => b.score < a.score ? b : a);
  const now = Math.floor(todayN / 100) === Math.floor(all[0].date / 100);
  const top = all.filter(x => !now || x.date >= todayN).map(x => { const h = x.hs.filter(q => q.awake).reduce((a, b) => b.score > a.score ? b : a); return { ...x, h, show: h.score, day: personDay(p, x.d).score }; }).sort((a, b) => b.show - a.show || b.day - a.day || a.date - b.date).slice(0, 5);
  return `<div class="card gold"><div class="sec-t">시간대별 운세 — ${t.getFullYear()}년 ${t.getMonth() + 1}월 <small>${esc(p.name)} · 한 달 평균</small></div>
    <div class="reason"><b>한 달 내내 좋은 편인 시간</b> — ${best.range} (${best.name}시) · <b>조심할 시간</b> — ${worst.range} (${worst.name}시)<div class="rx">잠자는 시간(자정~아침 7:30)은 빼고 골랐습니다.</div></div>
    ${avg.map(h => `<div class="hour-row"><span class="hr-t"><b>${h.range}</b><small>${h.name}시</small></span><span class="hr-bar"><i style="width:${h.score}%;background:${h.score >= 68 ? "var(--good)" : h.score >= 45 ? "var(--gold)" : "var(--bad)"}"></i></span><b class="hr-s">${h.score}</b></div>`).join("")}
    <div class="sec-t">${now ? "남은 날 중 " : ""}가장 좋은 날짜와 시간</div>${top.map(x => dayBtn(x, `${x.h.range} ${x.h.tags.join(" · ")}`)).join("")}
    <div class="note">하루하루의 시간 점수를 한 달 동안 평균 냈습니다. 날짜를 누르면 그날의 12시진이 열립니다.</div></div>`;
}

// 주별 흐름 — 달력의 한 줄(일~토)씩 평균과 가장 좋은 날
function monthWeeksHTML(p, isMale, t) {
  const days = monthScan("all", p, isMale, t), weeks = [];
  days.forEach((x, i) => { if (!i || x.d.getDay() === 0) weeks.push([]); weeks[weeks.length - 1].push(x); });
  const top = weeks.filter(w => w.length >= 3).reduce((a, b) => avgOf(b) > avgOf(a) ? b : a), span = w => `${w[0].d.getDate()}일~${w[w.length - 1].d.getDate()}일`;
  return `<div class="card gold"><div class="sec-t">주별 운세 — ${t.getFullYear()}년 ${t.getMonth() + 1}월 <small>${esc(p.name)}</small></div>
    <div class="reason"><b>가장 좋은 주</b> — ${span(top)} (평균 ${Math.round(avgOf(top))}점)</div>
    ${weeks.map((w, i) => { const b = w.reduce((a, c) => c.s > a.s ? c : a), n = Math.round(avgOf(w)); return `<div class="hour-row" role="button" tabindex="0" style="cursor:pointer" onclick="openConsultDay(${b.date})"><span class="hr-t"><b>${i + 1}주</b><small>${span(w)}</small></span><span class="hr-bar"><i style="width:${n}%;background:${n >= 68 ? "var(--good)" : n >= 38 ? "var(--gold)" : "var(--bad)"}"></i></span><b class="hr-s">${n}</b><small class="hr-x">가장 좋은 날 ${b.d.getDate()}일 (${b.s}점 · ${b.pd.sg})</small></div>`; }).join("")}
    <div class="note">줄을 누르면 그 주의 가장 좋은 날을 중심으로 일주일 흐름이 열립니다.</div></div>`;
}

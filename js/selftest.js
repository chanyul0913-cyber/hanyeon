"use strict";
// 합연 — 엔진 자가 점검. 콘솔에서 `await selfTest()` 실행 → ok:true(빈 problems)여야 함.
async function selfTest() {
  const P = [], ok = x => { if (!x) { const e = new Error(); P.push("무표기 실패 @ " + String((e.stack || "").split("\n")[2] || "").trim().slice(0, 70)); } }; // bare 실패도 라인 표시 } }; // bare 실패도 라인 표시 } }; // bare 실패도 라인 표시
  const eq = (a, b, tag) => { if (a !== b) P.push(`${tag}: ${a} ≠ ${b}`); };

  // 0) 라이브러리
  ok(window.Solar && window.Lunar);

  // 1) 일진 60주기 — 60일 뒤에 같은 간지
  const d1 = new Date(2026, 10, 15, 12);
  eq(getDayGZ(d1).hanja, getDayGZ(addDays(d1, 60)).hanja, "일진60주기");
  eq(getDayGZ(addDays(d1, 7)).hanja.length, 2, "일진형식");
  // 1-1) 산술 일진 = lunar.js 일진 — 1900~2100에서 97일 간격 표본 대조(경계 포함)
  for (let t = Date.UTC(1900, 0, 1); t <= Date.UTC(2100, 11, 31); t += 97 * 864e5) {
    const u = new Date(t), dt = new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), 12);
    eq(getDayGZ(dt).hanja, Solar.fromDate(dt).getLunar().getDayInGanZhi(), "산술일진" + ymdOf(dt));
  }

  // 2) 년주·월주 — 2026년은 병오년, 6월 초(입하~망종)는 癸巳月
  const ec = Solar.fromYmdHms(2026, 6, 1, 12, 0, 0).getLunar().getEightChar();
  eq(ec.getYear(), "丙午", "2026년주");
  eq(ec.getMonth(), "癸巳", "2026-06월주");

  // 3) 지지 관계 — 우선순위(인해는 육합이자 파 → 육합이 우선), 충·원진
  eq(zaRel("인", "해"), "육합", "관계우선순위");
  eq(zaRel("자", "오"), "충", "충");
  eq(zaRel("인", "유"), "원진", "원진"); eq(zaRel("사", "술"), "원진", "원진"); eq(zaRel("자", "술"), null, "자술은 원진 아님");
  eq(zaRel("신", "진"), "삼합", "삼합");

  // 4) 천간합
  ok(isGanHap(0, 5) && isGanHap(5, 0)); ok(!isGanHap(0, 6));
  eq(ganHapWith(3).with, 8, "천간합정임");

  // 5) 십신 — 갑 일간 기준
  eq(shiShen(0, 1), "겁재", "십신겁재"); eq(shiShen(0, 2), "식신", "십신식신");
  eq(shiShen(0, 4), "편재", "십신편재"); eq(shiShen(0, 6), "편관", "십신편관");
  eq(shiShen(0, 9), "정인", "십신정인"); eq(shiShen(0, 0), "비견", "십신비견");

  // 6) 12운성 — 갑 장생=해, 을 장생=오, 경 장생=사, 을 기준 인=제왕(음간 역행)
  eq(woonseong(0, 11), "장생", "운성갑"); eq(woonseong(1, 6), "장생", "운성을");
  eq(woonseong(6, 5), "장생", "운성경"); eq(woonseong(1, 2), "제왕", "운성을역행");

  // 7) 사람 계산 — 8글자(시간 있음)·6글자(없음), 오행 합
  const prof1 = { name: "테스트남", y: 1990, m: 5, d: 15, cal: "solar", leap: false, h: "10", mi: 30 };
  const p1 = calcPerson(prof1);
  eq(p1.pillars.filter(Boolean).length, 4, "사주4주");
  eq(OHS.reduce((s, o) => s + p1.cnt[o], 0), 8, "오행합8");
  eq(p1.pillars[2].hanja.length, 2, "일주형식");
  const prof2 = { name: "테스트녀", y: 1993, m: 2, d: 3, cal: "solar", leap: false, h: "", mi: 0 };
  const p2 = calcPerson(prof2);
  eq(p2.pillars.filter(Boolean).length, 3, "시주모름3주");
  eq(OHS.reduce((s, o) => s + p2.cnt[o], 0), 6, "오행합6");

  // 8) 양력↔음력 동일성 — 위 양력 생일을 음력으로 다시 계산해 같은 사주인지
  const lun = Solar.fromYmdHms(1990, 5, 15, 12, 0, 0).getLunar();
  const p1b = calcPerson({ name: "x", y: lun.getYear(), m: Math.abs(lun.getMonth()), d: lun.getDay(), cal: "lunar", leap: lun.getMonth() < 0, h: "10", mi: 30 });
  eq(p1b.dmHanja, p1.dmHanja, "양음력일주일치");
  eq(p1b.pillars[0].hanja, p1.pillars[0].hanja, "양음력년주일치");

  // 9) 일별 스코어 400일 — 범위·형식, 1년 안에 '좋음' 이상 존재
  let peak = 0;
  let d = new Date(2026, 10, 15, 12);
  for (let i = 0; i < 400; i++) {
    const r = dailySync(p1, p2, d);
    ok(r.score >= 0 && r.score <= 100 && r.grade && r.flags);
    if (r.score > peak) peak = r.score;
    d = addDays(d, 1);
  }
  ok(peak >= 68);

  // 10) 고정 궁합 — 부분 구성·점수 범위
  const c = coupleFixed(p1, p2);
  ok(c.score >= 0 && c.score <= 100 && c.parts.length >= 3 && c.grade);

  // 10-1) 합성 커플(남=수 일간, 여=금 일간) — 화일 애정 동조, 합궁(✿)은 토·금일만
  const fk1 = { name: "합성남", dmGan: 8, dmJi: 8, dmOh: "수", jaeOh: OH_KEUK["수"], gwanOh: ohKeukMe("수"), yongsin: "목", cnt: { 목: 0, 화: 1, 토: 2, 금: 2, 수: 3 } };
  const fk2 = { name: "합성녀", dmGan: 7, dmJi: 9, dmOh: "금", jaeOh: OH_KEUK["금"], gwanOh: ohKeukMe("금"), yongsin: "수", cnt: { 목: 1, 화: 0, 토: 1, 금: 4, 수: 1 } };
  let fLove = 0, fDanger = 0;
  d = new Date(2026, 0, 1, 12);
  for (let i = 0; i < 200; i++) {
    const r = dailySync(fk1, fk2, d);
    if (r.flags.love) fLove++;
    eq(!!r.flags.herStrong, ["토", "금"].includes(r.dayGZ.oh), "여자합궁" + r.date);
    const chung = r.reasons.some(q => /일지와 충/.test(q.t)), keuk = r.reasons.some(q => /긴장 유입\(관살\)/.test(q.t));
    eq(r.flags.danger, chung && keuk, "최고위험" + r.date);
    if (r.flags.danger) fDanger++;
    ok(r.score >= 0 && r.score <= 100);
    d = addDays(d, 1);
  }
  ok(fLove > 0); ok(fDanger > 0 && fDanger < 40); // 200일 중 최고 위험일은 있되 드물어야
  const fc = coupleFixed(fk1, fk2);
  ok(fc.score >= 0 && fc.score <= 100);

  // 10-4) 신살 — 일지 자(子)의 도화는 유(酉), 갑 일간 천을귀인은 축·미 (인덱스 입력)
  ok(shinsalOf(0, 0, 9).some(x => x.name === "도화살"));
  ok(shinsalOf(0, 0, 1).some(x => x.name === "천을귀인"));

  // 10-5) 월운 — 범위, 2026년 월건(양력 2월 15일 = 경인월)
  eq(getMonthGZ(2026, 2).hanja, "庚寅", "2026-02월건");
  for (let m = 1; m <= 12; m++) { const L = monthlyLuck(p1, true, 2026, m); ok(L.wealth >= 1 && L.wealth <= 5 && L.love >= 1 && L.love <= 5); }

  // 10-6) 토정비결 — 공개 조견표 값(갑자20·경자19·병오16), 괘 범위, 낭월 예시(64세+경자년 → 상괘 3)
  eq(tjNum("甲子"), 20, "태세수갑자"); eq(tjNum("庚子"), 19, "태세수경자"); eq(tjNum("丙午"), 16, "태세수병오");
  eq((64 + tjNum("庚子")) % 8 || 8, 3, "낭월예시상괘");
  const tj = tojeong(p1, 2026);
  ok(tj.up >= 1 && tj.up <= 8 && tj.mid >= 1 && tj.mid <= 6 && tj.low >= 1 && tj.low <= 3);
  if (typeof TJ === "object") { eq(Object.keys(TJ).length, 144, "토정144괘"); ok(TJ[tj.gwae]); }

  // 11) 별자리 경계
  eq(zodiacSign(2000, 1, 5).name, "염소자리", "별자리염소");
  eq(zodiacSign(2000, 3, 22).name, "양자리", "별자리양");
  eq(zodiacSign(2000, 12, 21).name, "사수자리", "별자리사수");

  // 11-1) 개인 하루 운(운세 상담) — 범위·형식·세운 년건
  const pd = personDay(p1, new Date(2026, 10, 17, 12));
  ok(pd.score >= 0 && pd.score <= 100 && pd.grade && pd.sg && pd.ws && typeof pd.wealth.raw === "number");
  d = new Date(2026, 10, 17, 12);
  for (let i = 0; i < 7; i++) { const x = personDay(p1, addDays(d, i)); ok(x.score >= 0 && x.score <= 100); }
  eq(getYearGZ(2026).hanja, "丙午", "2026세운"); eq(getYearGZ(2025).hanja, "乙巳", "2025세운");

  // 12) 서양 일별 궁합(트랜짓) — 범위·형식, 1년 안에 조화일 존재 (astronomy.js 있을 때만)
  if (window.Astronomy && typeof dailyWestSync === "function") {
    let wSync = 0, wLotto = 0; d = new Date(2026, 10, 15, 12);
    for (let i = 0; i < 365; i++) {
    const r = dailyWestSync(p1, p2, d);
    ok(r.score >= 0 && r.score <= 100 && r.grade && r.moon);
    ok(r.moon.el && ["불", "흙", "바람", "물"].includes(r.moon.el)); // 달 별자리 원소 — 심리운세 표기용
      if (r.syncList.length) wSync++;
      const mv = r.aspects.filter(x => x.who === 2 && ["Moon", "Venus"].includes(x.t.key));
      eq(r.herStrong, mv.some(x => x.a.s > 0) && !mv.some(x => x.a.s < 0), "서양합궁" + r.date);
      const L = lottoOf(p1, 1, d, r); // 로또일 = 사주 재물≥2 · 서양 재물>0 · 합산≥20
      eq(L.ok, L.saju.raw >= 2 && L.west > 0 && L.score >= 20, "로또일" + r.date);
      if (L.ok) wLotto++;
      d = addDays(d, 1);
    }
    ok(wSync > 0); ok(wLotto > 0 && wLotto < 80); // 로또일은 1년에 있되 드물게
    // 13) 투자(주식) 트랜짓 — 합산 범위·쌍 개수 상한(4×4=16)
    const iv = investSync(p1, d);
    ok(typeof iv.west === "number" && Math.abs(iv.west) <= 40 && iv.harm.length + iv.tense.length <= 16);
    ok(!iv.moon || (Math.abs(iv.moon.mood) <= 8 && iv.moon.hits.length <= 4)); // 달 심리 — 내 투자 행성 4개까지
    // 13-2) 명왕성 격자 보간 — 정밀 계산과 0.05° 이내(1900~2100 표본, 경계 포함)
    const A = window.Astronomy;
    for (const [y, m, dd] of [[1901, 3, 7], [1950, 11, 30], [1981, 9, 2], [2008, 1, 1], [2026, 11, 29], [2071, 6, 15], [2099, 12, 31]]) {
      const dt = new Date(y, m - 1, dd, 12), ex = A.Ecliptic(A.GeoVector(A.Body.Pluto, dt, true)).elon;
      let df = Math.abs(plutoElon(dt) - ex) % 360; if (df > 180) df = 360 - df;
      ok(df < 0.05);
    }
  }

  // 14) 이별·재회 — 스캔 범위·판정 단계·월 경계 순회(2026-11-30→12월 넘김)
  const rs = reunionScore(p1, p2, new Date(2026, 10, 20, 12));
  ok(typeof rs.score === "number" && rs.score >= -25 && rs.score <= 35 && Array.isArray(rs.why));
  const ba = breakupAnalysis(p1, p2, 20261130);
  ok(ba.daysSince >= 0 && ba.flow >= 0 && ba.flow <= 100 && ba.final >= 0 && ba.final <= 100 && ba.level && ba.level.k);
  ok(ba.days.length === 90 && ba.top.length <= 5);
  const ba2 = breakupAnalysis(p1, p2, 20261031); // 10월 말 시작 — 11월 넘김 순회 확인
  ok(ba2.daysSince >= ba.daysSince); // 같은 오늘 기준, 더 이른 이별 날짜면 경과 일수가 크거나 같아야 함

  // 15) 일간 강약·공망·세운 시계열 — 전문가 고도화
  ok(p1.strength && ["신강", "중화", "신약"].includes(p1.strength.kind) && p1.strength.ratio > 0 && p1.strength.ratio < 1 && typeof p1.strength.dueRyeok === "boolean");
  ok(Array.isArray(p1.gongmang) && p1.gongmang.length === 2 && p1.gongmang.every(x => x >= 0 && x < 12));
  const ys2 = yearToneSeries(p1, 2026, 13);
  ok(ys2.length === 13 && ys2.every(x2 => x2.tone >= -3 && x2.tone <= 3) && ys2[0].y === 2026 && ys2[12].y === 2038);

  // 16) 시간대별 운세·택일 — 시주 간지와 건제십이신을 lunar.js와 대조
  const JIK_Z = { 建: "건", 除: "제", 满: "만", 平: "평", 定: "정", 执: "집", 破: "파", 危: "위", 成: "성", 收: "수", 开: "개", 闭: "폐" };
  for (const x of taekilScan([[p1, true], [p2, false]], "date", new Date(2026, 0, 1, 12), 60)) {
    eq(x.jik, JIK_Z[Solar.fromYmd(Math.floor(x.date / 10000), Math.floor(x.date / 100) % 100, x.date % 100).getLunar().getZhiXing()], "건제 " + x.date);
    ok(x.score >= 0 && x.score <= 100);
  }
  hourLuck(p1, true, new Date(2026, 11, 22, 12)).forEach((h, k) => eq(h.hanja, Solar.fromYmdHms(2026, 12, 22, k * 2, 30, 0).getLunar().getTimeInGanZhi(), "시주 " + k));
  // 개인 하루 점수가 다시 가운데로 몰리지 않는지 — 1년에 4단계 이상 나와야 함
  const pg = new Set(); for (let i = 0; i < 365; i++) pg.add(personDay(p1, addDays(new Date(2026, 0, 1, 12), i)).grade.k); ok(pg.size >= 4);

  // 17) 태어난 시각·음력 생일이 행성·대운에 반영되는지 (예전엔 항상 정오, 음력 날짜를 양력으로 계산)
  if (window.Astronomy) {
    const at = h => westPositions(calcPerson({ name: "x", y: 1990, m: 5, d: 5, cal: "solar", leap: false, h, mi: 0 }))[1].elon;
    ok(Math.abs(at("23") - at("0") - 12) < 3);
    const so = Lunar.fromYmd(1990, 5, 5).getSolar();
    eq(westPositions(calcPerson({ name: "x", y: 1990, m: 5, d: 5, cal: "lunar", leap: false, h: "12", mi: 0 }))[0].elon.toFixed(3),
      westPositions(calcPerson({ name: "x", y: so.getYear(), m: so.getMonth(), d: so.getDay(), cal: "solar", leap: false, h: "12", mi: 0 }))[0].elon.toFixed(3), "음력 생일 태양");
  }
  // 18) 이별 상담 판정이 한쪽으로 쏠리지 않는지 — 여러 커플에서 세 단계가 모두 나와야 함(예전엔 전부 '회복 가능')
  const lv = new Set();
  for (let i = 0; i < 40; i++) { const q = k => calcPerson({ name: "x", y: 1965 + (i * k) % 35, m: 1 + (i * k) % 12, d: 1 + (i * k * 3) % 28, cal: "solar", leap: false, h: "10", mi: 0 });
    lv.add(breakupAnalysis(q(7), q(11), 20261101, new Date(2026, 11, 1, 12)).level.k); }
  ok(lv.size === 3);

  // 19) 시간 모름 범위 — 12시진을 모두 다르게 넣고, 실제 시간을 넣은 점수는 반드시 범위 안
  const nh = { name: "x", y: 1985, m: 7, d: 9, cal: "solar", leap: false, h: "", mi: 0 }, hr = hourRange(p1, calcPerson(nh));
  eq(new Set(Array.from({ length: 12 }, (_, i) => calcPerson({ ...nh, h: String(i * 2), mi: 45 }).pillars[3].ji)).size, 12, "시진 12개");
  for (let h = 0; h < 23; h++) { const v = coupleFixed(p1, calcPerson({ ...nh, h: String(h), mi: 45 })).score; ok(v >= hr.lo && v <= hr.hi); }
  const kn = calcPerson({ ...nh, h: "10" }); eq(hourRange(kn, kn), null, "시간 아는 두 사람");

  // 20) 옛 표준시·서머타임 — 1988년 여름은 90분, 1954~61년은 0분(여름 60분), 그 밖은 30분
  [[1981, 9, 2, 30], [1988, 7, 1, 90], [1987, 4, 1, 30], [1957, 1, 10, 0], [1957, 7, 10, 60], [1950, 7, 1, 90], [2020, 7, 1, 30]].forEach(([y, m, d, c]) => eq(solarCorr(y, m, d, 12, 15), c, `표준시 ${y}-${m}`));
  eq(calcPerson({ name: "x", y: 1988, m: 7, d: 1, cal: "solar", leap: false, h: "12", mi: 15 }).pillars[3].ji, 5, "1988 서머타임 시주(사시)");
  for (const y of [1957, 1988]) eq(hourRange(p1, calcPerson({ ...nh, y })).list.length, 12, "시간 범위 " + y);

  // 21) 해외에서 열어도 같은 결과 — 태어난 순간은 한국 시각 기준
  eq(calcPerson({ name: "x", y: 1981, m: 9, d: 2, cal: "solar", leap: false, h: "16", mi: 30 }).birthAt.toISOString().slice(0, 16), "1981-09-02T07:30", "출생 순간");
  eq(calcPerson({ name: "x", y: 1990, m: 4, d: 1, cal: "solar", leap: false, h: "2", mi: 45 }).pillars[3].ji, 1, "해외 서머타임 틈 시주(축시)");

  // 22) 한국 음력(중국과 다른 달)·절기 순간 — 설날 1988·1997·2027, 윤달 2012·2017, 2024년 입춘 한국 시각 17:27
  [[1988, 2, 18, 1988, 1, 1], [1997, 2, 7, 1996, 12, 30], [1997, 2, 8, 1997, 1, 1], [2027, 2, 7, 2027, 1, 1], [2012, 4, 21, 2012, -3, 1], [2017, 6, 24, 2017, -5, 1]].forEach(([y, m, d, Y, M, D]) => {
    const L = toKoreanLunar(y, m, d); eq([L.y, L.m, L.d].join(), [Y, M, D].join(), `한국 음력 ${y}-${m}-${d}`);
    eq(fromKoreanLunar(Y, M, D).toISOString().slice(0, 10), new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10), `음력→양력 ${Y}-${M}-${D}`);
  });
  const ip = mi => calcPerson({ name: "x", y: 2024, m: 2, d: 4, cal: "solar", leap: false, h: "17", mi }).pillars.slice(0, 2).map(x => x.hanja).join("");
  eq(ip(20), "癸卯乙丑", "입춘 직전"); eq(ip(35), "甲辰丙寅", "입춘 직후");

  // 23) 대운 시작 나이(1월 1일 0시대)·별자리 경계 — 2018-11-22 한국 시각 18:01에 태양이 사수자리로
  const jan = h => daYunOf(calcPerson({ name: "x", y: 1951, m: 1, d: 1, cal: "solar", leap: false, h, mi: 20 }), 1)[0].a;
  eq(jan("0"), jan("1"), "1월 1일 0시 대운 나이");
  if (window.Astronomy) eq(["17", "19"].map(h => calcPerson({ name: "x", y: 2018, m: 11, d: 22, cal: "solar", leap: false, h, mi: 0 }).zodiac.name).join(), "전갈자리,사수자리", "별자리 경계");

  // 24) 월별 보기 — 월주 풀이가 월운과 같은 계산인지, 문장이 달용으로 바뀌는지
  for (let m = 1; m <= 12; m++) { const a = personMonth(p1, 2027, m), b = monthlyLuck(p1, true, 2027, m); eq([a.dayGZ.hanja, a.sg, a.bg, a.wealth.raw].join(), [b.gz.hanja, b.sg, b.bg, b.wRaw].join(), `월주 풀이 ${m}월`); }
  if (typeof natureHTML === "function") { // 타고난 성격·대운 — 빈 문장 없음, 사람마다 다름, 대운은 10년 간격
    const seen = new Set();
    for (let i = 0; i < 60; i++) {
      const q = calcPerson({ name: "x", y: 1950 + i, m: i % 12 + 1, d: i % 28 + 1, cal: "solar", leap: false, h: i % 3 ? String(i % 24) : "", mi: 0 }), h = natureHTML(q, i % 2 === 0), D = daeunRead(q, i % 2 === 0);
      eq(/undefined|NaN|null/.test(h), false, "타고난 성격 문장 " + i); seen.add(h.replace(/<details>[\s\S]*$/, ""));
      eq(D.length > 6 && D.every((x, j) => !j || x.a - D[j - 1].a === 10), true, "대운 간격 " + i);
    }
    eq(seen.size, 60, "타고난 성격이 사람마다 다름");
  }
  { // 오늘의 행운 — 용신이 같은 두 사람도 시간 말고 전부 같게 나오면 안 된다
    let n = 0, same = 0; const pick = L => [L.color, L.color2, L.nums, L.dir, L.food, L.ddi].join("|");
    for (let i = 0; i < 300; i++) {
      const q = k => calcPerson({ name: "x", y: 1960 + (i * k) % 45, m: 1 + (i * k) % 12, d: 1 + (i * k * 3) % 28, cal: "solar", leap: false, h: "10", mi: 0 }), a = q(7), b = q(11), t = addDays(new Date(2026, 11, 1, 12), i);
      const A = luckyOf(a, true, t), B = luckyOf(b, false, t);
      eq(/undefined|NaN/.test(JSON.stringify([A, B])) || A.ddi.length !== 3 || A.oh === A.oh2, false, "행운 요소 값 " + i);
      if (a.yongsin === b.yongsin && a.dmHanja !== b.dmHanja) { n++; if (pick(A) === pick(B)) same++; if (a.dmOh !== b.dmOh) eq(A.color === B.color, false, "일간 오행이 다른 두 사람의 바탕색 " + i); }
    }
    ok(n > 20); eq(same, 0, "용신이 같은 두 사람의 행운이 모두 같음");
  }
  if (typeof MEET !== "undefined") for (let g = 0; g < 10; g++) { const k = shiShen(0, g); eq([MEET[k]?.length, !!MEET_ME[k]].join(), "4,true", "만남 준비 문장 " + k); }
  if (typeof scoreRow === "function") eq([0, 3, -3].map(s => (scoreRow({ t: "가", s, x: "나" }).match(/>([+-]?\d+)</) || [])[1] || "").join(), ",+3,-3", "0점 줄은 숫자 없음");
  if (typeof asYear === "function") { // 년 운세·새해 카드에 하루용 표현이 남지 않게
    [...Object.values(SS_DAY).map(x => x[2]), ...Object.values(REL_DAY)].forEach(s => eq(/오늘|하루|그날|이날|날[ .이에의을은]/.test(asYear(s)), false, "년 운세 문장: " + s));
  }
  if (typeof asMonth === "function") {
    eq(monthDates(new Date(2028, 1, 9, 12)).length, 29, "윤년 2월 날수");
    eq(asMonth("오늘은 말이 날카로워지는 날, 용신일 · 일지"), "이달은 말이 날카로워지는 달, 용신월 · 일지", "달용 문장");
  }

  // 분포 요약(참고용)
  const dist = { peak: 0, good: 0, normal: 0, care: 0, bad: 0 };
  d = new Date(2026, 10, 15, 12);
  for (let i = 0; i < 365; i++) { dist[dailySync(p1, p2, d).grade.k]++; d = addDays(d, 1); }
  const sum = { ok: P.length === 0, problems: P.filter(Boolean), peak, dist };
  console.log("[합연 selfTest]", sum);
  return sum;
}

"use strict";
// 합연(合緣) — 사주·궁합 계산 엔진 (UI 없음, 계산만)
// 사주 8글자는 lunar-javascript(6tail, MIT, js/vendor/lunar.js)로 계산한다.
// 서울은 동경 135° 표준시보다 실제 태양시가 약 30분 늦으므로 시주 경계에 30분 보정한다.
// 속궁합 점수(0~100) = 애정 동조(재성·관성) + 천간합 + 지지 육합/삼합 − 충·형·원진·파·해
//   + 오행 유입/극 + 용신(부족 오행) + 신살(도화·천을귀인).
// 합궁(✿) = 그날 일간 오행이 여자 일간을 生하거나 같은 오행인 날(+8). 일지 충은 −6.

// ---------- 기본 상수 ----------
const GAN = "甲乙丙丁戊己庚辛壬癸", GAN_K = "갑을병정무기경신임계";
const JI = "子丑寅卯辰巳午未申酉戌亥", JI_K = "자축인묘진사오미신유술해";
const GAN_OH = ["목", "목", "화", "화", "토", "토", "금", "금", "수", "수"];  // 천간 오행
const JI_OH  = ["수", "토", "목", "목", "토", "화", "화", "토", "금", "금", "토", "수"]; // 지지 오행
const OHS = ["목", "화", "토", "금", "수"];
const OH_COLOR = { 목: "#5fb98a", 화: "#e2655c", 토: "#d3a94e", 금: "#c8ccd8", 수: "#5d9fd6" };
const OH_GEN  = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" }; // 生成 (나→저)
const OH_KEUK = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" }; // 剋制 (나→저)
const ohKeukMe = o => OHS.find(x => OH_KEUK[x] === o);  // 나를 극하는 오행(관성)
const ohGenMe  = o => OHS.find(x => OH_GEN[x] === o);   // 나를 生하는 오행(인성)

// 천간합 (갑기→토, 을경→금, 병신→수, 정임→목, 무계→화)
const GAN_HAP = [[0, 5, "토"], [1, 6, "금"], [2, 7, "수"], [3, 8, "목"], [4, 9, "화"]];
const ganHapWith = g => { const h = GAN_HAP.find(p => p[0] === g || p[1] === g); return h ? { with: h[0] === g ? h[1] : h[0], to: h[2], name: GAN_K[h[0]] + GAN_K[h[1]] + "합(" + h[2] + ")" } : null; };
const isGanHap = (a, b) => GAN_HAP.some(p => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));

// 지지 관계 (우선순위: 육합 > 삼합 > 충 > 형 > 해 > 원진 > 파 — 겹칠 때 앞의 것)
const REL_TABLE = [
  ["육합", [["자", "축"], ["인", "해"], ["묘", "술"], ["진", "유"], ["사", "신"], ["오", "미"]]],
  ["삼합", [["신", "자"], ["자", "진"], ["신", "진"], ["인", "오"], ["오", "술"], ["인", "술"], ["사", "유"], ["유", "축"], ["사", "축"], ["해", "묘"], ["묘", "미"], ["해", "미"]]],
  ["충",   [["자", "오"], ["축", "미"], ["인", "신"], ["묘", "유"], ["진", "술"], ["사", "해"]]],
  ["형",   [["인", "사"], ["사", "신"], ["인", "신"], ["축", "술"], ["술", "미"], ["축", "미"], ["자", "묘"], ["진", "진"], ["오", "오"], ["유", "유"], ["해", "해"]]],
  ["해",   [["자", "미"], ["축", "오"], ["인", "사"], ["묘", "진"], ["신", "해"], ["유", "술"]]],
  ["원진", [["자", "미"], ["축", "오"], ["인", "유"], ["묘", "신"], ["진", "해"], ["사", "술"]]],
  ["파",   [["자", "유"], ["오", "묘"], ["진", "축"], ["술", "미"], ["인", "해"], ["신", "사"]]]];
const zaRel = (a, b) => { for (const [k, ps] of REL_TABLE) if (ps.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return k; return null; };

// 지장간 (본기·중기·여기) — 천간 인덱스 배열
const JJI_JANG = [[9], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 4, 6], [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0]];

// 12운성 (장생 목욕 관대 건록 제왕 쇠 병 사 묘 절 태 양) — 양간 순행·음간 역행, 장생 지지 기준
const WOONSEONG = ["장생", "목욕", "관대", "건록", "제왕", "쇠", "병", "사", "묘", "절", "태", "양"];
const WS_START = { 0: 11, 1: 6, 2: 2, 3: 9, 4: 2, 5: 9, 6: 5, 7: 0, 8: 8, 9: 3 }; // 간→장생 지지 인덱스
const woonseong = (dmGan, ji) => {
  const start = WS_START[dmGan], step = dmGan % 2 === 0 ? 1 : -1;
  const d = ((ji - start) * step % 12 + 12) % 12;
  return WOONSEONG[d];
};

// 신살 (일지 기준 삼합국) — 도화(끌림), 역마(활동), 화개(예술·고독), 천을귀인(도움)
const SAMSUNG = { 신: "자", 자: "진", 진: "신", 인: "오", 오: "술", 술: "인", 사: "유", 유: "축", 축: "사", 해: "묘", 묘: "미", 미: "해" };
const DOWHWA = { 신: "유", 자: "유", 진: "유", 인: "묘", 오: "묘", 술: "묘", 사: "오", 유: "오", 축: "오", 해: "자", 묘: "자", 미: "자" };
const YEOKMA = { 신: "인", 자: "인", 진: "인", 인: "신", 오: "신", 술: "신", 사: "해", 유: "해", 축: "해", 해: "사", 묘: "사", 미: "사" };
const HWAGAE  = { 신: "진", 자: "진", 진: "진", 인: "술", 오: "술", 술: "술", 사: "축", 유: "축", 축: "축", 해: "미", 묘: "미", 미: "미" };
const CHEONEUL = { 0: ["축", "미"], 4: ["축", "미"], 6: ["축", "미"], 1: ["자", "신"], 5: ["자", "신"], 2: ["해", "유"], 3: ["해", "유"], 8: ["사", "묘"], 9: ["사", "묘"], 7: ["오", "인"] };
function shinsalOf(dmGan, dmJiIdx, dayJiIdx) { // 지지는 인덱스로 받아 표(한글 키)에 맞게 변환
  const out = [], dmJi = JI_K[dmJiIdx], dayJi = JI_K[dayJiIdx];
  if (DOWHWA[dmJi] === dayJi) out.push({ name: "도화살", desc: "매력과 끌림이 살아나는 날" });
  if (YEOKMA[dmJi] === dayJi) out.push({ name: "역마살", desc: "움직임·외출·여행에 좋은 날" });
  if (HWAGAE[dmJi] === dayJi) out.push({ name: "화개살", desc: "혼자만의 시간과 취미가 맞는 날" });
  if (CHEONEUL[dmGan] && CHEONEUL[dmGan].includes(dayJi)) out.push({ name: "천을귀인", desc: "귀인의 도움이 따르는 날" });
  return out;
}

// 십신 (일간 기준 상대 천간의 십신) — AI로또 fortune.js 방식 재사용
function shiShen(dmGan, gan) {
  const dOh = GAN_OH[dmGan], xOh = GAN_OH[gan], dYang = dmGan % 2 === 0, xYang = gan % 2 === 0;
  if (xOh === dOh) return dYang === xYang ? "비견" : "겁재";
  if (OH_GEN[dOh] === xOh) return dYang === xYang ? "식신" : "상관";
  if (OH_KEUK[dOh] === xOh) return dYang === xYang ? "편재" : "정재";
  if (OH_KEUK[xOh] === dOh) return dYang === xYang ? "편관" : "정관";
  return dYang === xYang ? "편인" : "정인";
}
const SHISHEN_COLOR = { 비견: "#8fbf9f", 겁재: "#b98f8f", 식신: "#9fb98f", 상관: "#b9a28f", 편재: "#c8a95f", 정재: "#d3a94e", 편관: "#b96f5f", 정관: "#c86f5f", 편인: "#8f9fb9", 정인: "#5d9fd6" };

// ---------- 달력·문자 유틸 ----------
const ymdOf = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); x.setDate(x.getDate() + n); return x; };
const dowK = ["일", "월", "화", "수", "목", "금", "토"];
const josa = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); }; // 받침 있으면 a(이·은·을·과), 없으면 b
// 암호학적 난수 n개 — 신점·타로 뽑기용. crypto가 없는 환경에서는 Math.random으로 폴백(재미용이라 충분)
const randN = n => { const a = new Uint32Array(n); try { crypto.getRandomValues(a); } catch { for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 4294967296); } return a; };

// ---------- 사람 사주 계산 ----------
// 시계 시각 → 서울 태양시(동경 127.5°)로 빼는 분. 보통 30분, 서머타임이면 90분, 표준시가 동경 127.5°였던 1954~61년은 0분(그때 서머타임 60분).
// 브라우저의 표준시 자료(Asia/Seoul)를 쓴다. 자료가 없는 환경이면 30분
let SEOUL_FMT;
function solarCorr(y, m, d, h, mi) {
  try {
    SEOUL_FMT = SEOUL_FMT || new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
    const t = Date.UTC(y, m - 1, d, h - 9, mi), q = Object.fromEntries(SEOUL_FMT.formatToParts(t).map(x => [x.type, +x.value]));
    const c = Math.round((Date.UTC(q.year, q.month - 1, q.day, q.hour, q.minute) - t) / 60000) - 510;
    return [0, 30, 60, 90].includes(c) ? c : 30;
  } catch { return 30; }
}
// ---------- 한국 음력 ----------
// lunar.js의 음력·절기는 중국 표준시(UTC+8) 기준이다. 합삭이 한국 시각 0~1시인 달은 한국 음력이 하루 늦게 시작하고, 드물게 윤달도 다르다.
// 1912~2100년 합삭을 astronomy-engine으로 다시 계산해 뽑은 표(1911년까지는 두 나라가 같음). 달 이름은 lunar.js 기준, 음수 = 윤달.
const KL_LATE = new Set(("1914--5 1914-10 1916-1 1918-11 1919--7 1919-10 1920-10 1923-10 1924-2 1925--4 1927-10 1928-9 1931-4 1934-9 1936-6 1942-8 1942-10 1943-11 1944-1 1949-3 1950-2 1950-5 1952-7 1954-1 1955-2 1958-1 1966-1 1968-4 1970-6 1972-12 1973-12 1976-10 1978-3 1982-10 1987-5 1988-1 1989-10 1990-9 1995-7 1995-10 1997-1 1998-12 2001-4 2005-11 2012-5 2012-7 2013-5 2019-11 2020-2 2023-4 2026-9 2027-1 2028-1 2029-6 2031-2 2034-12 2036-11 2040-8 2041-2 2046-5 2048-11 2050-2 2051-7 2052-9 2058-6 2059-9 2060-9 2061-1 2068-6 2069-2 2070-2 2071-3 2080-10 2081-2 2082-7 2082-11 2089-1 2089-8 2092-1 2093-2 2094-2 2096-8 2096-12 2097-7 2098-8 2098-12 2099-3").split(" "));
const KL_NAME = { "2012-4": -3, "2012--4": 4, "2017-6": -5, "2017--6": 6, "2099--2": 3, "2099-3": -3 };
const KL_CACHE = {};
const dayNo = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
function koreanMonths(Y) { // 그 음력 해의 달들 [{m, from(1970-01-01부터의 날수), len}]
  if (KL_CACHE[Y]) return KL_CACHE[Y];
  const raw = y => LunarYear.fromYear(y).getMonths().filter(x => x.getYear() === y).map(x => {
    const s = Solar.fromJulianDay(x.getFirstJulianDay()), k = y + "-" + x.getMonth();
    return { m: KL_NAME[k] || x.getMonth(), from: dayNo(s.getYear(), s.getMonth(), s.getDay()) + (KL_LATE.has(k) ? 1 : 0) };
  });
  const a = raw(Y), end = raw(Y + 1)[0].from;
  return KL_CACHE[Y] = a.map((x, i) => ({ ...x, len: (i + 1 < a.length ? a[i + 1].from : end) - x.from }));
}
function toKoreanLunar(y, m, d) { // 양력 → 한국 음력 {y, m(음수 = 윤달), d}
  const n = dayNo(y, m, d);
  for (const Y of [y, y - 1]) { const x = koreanMonths(Y).find(x => n >= x.from && n < x.from + x.len); if (x) return { y: Y, m: x.m, d: n - x.from + 1 }; }
}
function fromKoreanLunar(y, m, d) { // 한국 음력 → 양력 Date(UTC 자정), 없는 날짜면 null
  const x = koreanMonths(y).find(x => x.m === m);
  return x && d >= 1 && d <= x.len ? new Date((x.from + d - 1) * 864e5) : null;
}
const utcSolar = (t, h, mi) => Solar.fromYmdHms(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), h ?? t.getUTCHours(), mi ?? t.getUTCMinutes(), 0);
// 한국 날짜 하루의 월건·태세 — 그날 안에 절기가 들면 그날부터 새 달(한국 24시 = 중국 23시)
const gzOfDay = (y, m, d) => { const L = Solar.fromYmdHms(y, m, d, 22, 59, 59).getLunar(); return { month: L.getMonthInGanZhiExact(), year: L.getYearInGanZhiExact() }; };

// profile: {name, y, m, d, cal:"solar"|"lunar", leap:boolean, h:""|"0..23", mi:number}
function calcPerson(p) {
  if (!window.Solar || !window.Lunar) throw new Error("사주 계산 라이브러리(lunar.js)를 불러오지 못했습니다.");
  if (!(p.y >= 1900 && p.y <= 2100)) throw new Error("1900년~2100년 사이만 계산할 수 있습니다.");
  const known = p.h !== "";
  if (known && !(+p.h >= 0 && +p.h <= 23 && +p.mi >= 0 && +p.mi <= 59)) throw new Error("시각은 0~23시, 0~59분으로 입력하세요.");
  let solar;
  try {
    solar = p.cal === "lunar"
      ? utcSolar(fromKoreanLunar(p.y, p.leap ? -p.m : p.m, p.d), known ? +p.h : 12, known ? +p.mi : 0)
      : Solar.fromYmdHms(p.y, p.m, p.d, known ? +p.h : +12, known ? +p.mi : 0, 0);
  } catch {
    throw new Error(p.cal === "lunar" && p.leap && !koreanMonths(p.y).some(x => x.m === -p.m) ? `${p.y}년에는 음력 ${p.m}월 윤달이 없습니다.` : "존재하지 않는 날짜입니다.");
  }
  const chk = new Date(solar.getYear(), solar.getMonth() - 1, solar.getDay());
  if (chk.getMonth() !== solar.getMonth() - 1) throw new Error("존재하지 않는 날짜입니다.");
  if (p.cal === "solar" && (solar.getMonth() !== p.m || solar.getDay() !== p.d)) throw new Error("존재하지 않는 날짜입니다.");
  const born = solar; // 보정 전 실제 태어난 양력 날짜·시각 — 행성·별자리·대운·토정비결은 이것을 쓴다(30분 보정은 네 기둥에만)
  const corr = solarCorr(born.getYear(), born.getMonth(), born.getDay(), born.getHour(), born.getMinute());
  const wall = Date.UTC(born.getYear(), born.getMonth() - 1, born.getDay(), born.getHour(), born.getMinute()); // 보는 사람의 시간대(해외·서머타임)가 끼어들지 않게 UTC로만 셈한다
  if (known) { const c = new Date(wall - corr * 60000); solar = Solar.fromYmdHms(c.getUTCFullYear(), c.getUTCMonth() + 1, c.getUTCDate(), c.getUTCHours(), c.getUTCMinutes(), 0); } // 서울 태양시 보정
  const birthAt = new Date(wall - (corr + 510) * 60000), termAt = utcSolar(new Date(+birthAt + 288e5)); // 절기는 실제 순간으로 비교 — lunar.js 절기 시각이 중국 표준시라 맞춰 준다
  const ec = solar.getLunar().getEightChar(), ecTerm = termAt.getLunar().getEightChar(); // 일주·시주는 태양시, 년주·월주는 절기 순간
  const names = ["년주", "월주", "일주", "시주"];
  const raw = [ecTerm.getYear(), ecTerm.getMonth(), ec.getDay(), known ? ec.getTime() : null];
  const pillars = raw.map((s, i) => s && { name: names[i], gan: GAN.indexOf(s[0]), ji: JI.indexOf(s[1]), hanja: s });
  // 오행 분포 (시주 모름이면 6글자)
  const cnt = Object.fromEntries(OHS.map(o => [o, 0]));
  pillars.forEach(x => { if (x) { cnt[GAN_OH[x.gan]]++; cnt[JI_OH[x.ji]]++; } });
  const dm = pillars[2], dmOh = GAN_OH[dm.gan];
  const gongmang = [...String(ec.getDayXunKong() || "")].map(ch => JI.indexOf(ch)).filter(x => x >= 0); // 일주 공망 지지 2개
  // 일간 강약 — 돕는 기운(비겁·인성) vs 누르는 기운(재성·식상·관성)을
  // 천간 1 · 월간 1.5 · 지지 본기 1(월지 본기 2) 가중으로 합산해 판정(전문 만세력 방식의 근사)
  const HELP_SS = ["비견", "겁재", "정인", "편인"], DRAIN_SS = ["정재", "편재", "식신", "상관", "정관", "편관"];
  let help = 0, drain = 0;
  pillars.filter(Boolean).forEach(x => {
    const wGan = x.name === "월주" ? 1.5 : 1, wJi = x.name === "월주" ? 2 : 1;
    const sg2 = x.name === "일주" ? "비견" : shiShen(dm.gan, x.gan);
    const bg2 = shiShen(dm.gan, JI_MAIN[x.ji]);
    if (HELP_SS.includes(sg2)) help += wGan; else if (DRAIN_SS.includes(sg2)) drain += wGan;
    if (HELP_SS.includes(bg2)) help += wJi; else if (DRAIN_SS.includes(bg2)) drain += wJi;
  });
  const ratio = help + drain ? Math.round((help / (help + drain)) * 100) / 100 : 0.5;
  const dueRyeok = HELP_SS.includes(shiShen(dm.gan, JI_MAIN[pillars[1].ji])); // 월지 본기가 비겁·인성 = 득령
  const strength = { kind: ratio >= 0.58 ? "신강" : ratio <= 0.42 ? "신약" : "중화", ratio, help: Math.round(help * 10) / 10, drain: Math.round(drain * 10) / 10, dueRyeok };
  // 용신 정밀화 — 신약이면 돕는 오행(비겁·인성) 중 부족한 것, 신강이면 누르는 오행(재성·식상·관성) 중 부족한 것, 중화면 기존 근사
  const mn = Math.min(...Object.values(cnt));
  const lows = OHS.filter(o => cnt[o] === mn);
  const baseYs = lows.length === 1 ? lows[0] : (lows.includes(ohGenMe(dmOh)) ? ohGenMe(dmOh) : lows[0]);
  const helpersOh = [dmOh, ohGenMe(dmOh)], drainersOh = [OH_KEUK[dmOh], OH_GEN[dmOh], ohKeukMe(dmOh)];
  const yongsin = strength.kind === "신약" ? helpersOh.slice().sort((a, b) => cnt[a] - cnt[b])[0]
    : strength.kind === "신강" ? drainersOh.slice().sort((a, b) => cnt[a] - cnt[b])[0] : baseYs;
  return {
    name: p.name, profile: p, pillars, cnt, yongsin, known, strength, gongmang,
    dmGan: dm.gan, dmJi: dm.ji, dmOh: GAN_OH[dm.gan], dmHanja: dm.hanja,
    ilju: GAN_K[dm.gan] + JI_K[dm.ji] + " (" + dm.hanja + ")",
    jaeOh: OH_KEUK[GAN_OH[dm.gan]],       // 남자 기준 여자=재성
    gwanOh: ohKeukMe(GAN_OH[dm.gan]),     // 여자 기준 남자=관성
    corr, born, birthAt, termAt, // termAt 절기 비교용(대운) · born 태어난 양력(한국 시계) · birthAt 그 순간(행성 계산용)
    solarYmd: born.toYmd(),
    lunarYmd: (() => { const L = toKoreanLunar(born.getYear(), born.getMonth(), born.getDay()); return `${L.y}년 ${L.m < 0 ? "윤" : ""}${Math.abs(L.m)}월 ${L.d}일`; })(),
    zodiac: window.Astronomy ? ZODIAC[Math.floor(Astronomy.SunPosition(birthAt).elon / 30) % 12] : zodiacSign(born.getYear(), born.getMonth(), born.getDay()) // 경계일은 해마다 달라 태양의 실제 위치로 — 날짜표는 라이브러리가 없을 때만
  };
}

// 그날의 일주(일진) — 자정 경계 기준. 일진은 끊김 없는 60일 주기라 산수로 계산(1970-01-01 = 辛巳, 60갑자 17번)
// lunar.js 경유보다 수십 배 빠름(일별·1년 스캔의 병목이었음). 1900~2100 전 구간 lunar.js와 일치 — selftest가 표본 대조
function getDayGZ(date) {
  const n = Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  const i = ((n + 17) % 60 + 60) % 60, gan = i % 10, ji = i % 12;
  return { gan, ji, hanja: GAN[gan] + JI[ji], oh: GAN_OH[gan], jiOh: JI_OH[ji], ilju: GAN_K[gan] + JI_K[ji] };
}

// ---------- 일별 속궁합·합궁 ----------
// 두 사람(person) 사이에서 그 date의 궁합 상태를 계산한다.
function dailySync(p1, p2, date) {
  const d = getDayGZ(date);
  const mOh = p1.dmOh, fOh = p2.dmOh; // 남자(M), 여자(F)
  const D = d.oh;
  const reasons = [];
  let score = 50;
  const flags = { tension: false, love: false, charm: false, herStrong: false, danger: false };

  // 1) 애정 동조일 — 그날의 기가 '남자의 재성(여자 운)'이면서 '여자의 관성(남자 운)'인 날
  if (D === p1.jaeOh && D === p2.gwanOh) { score += 20; flags.love = "mutual"; reasons.push({ t: "애정 동조일", s: +20, x: `그날의 기운(${D})이 남자의 재성이자 여자의 관성 — 두 사람의 애정 기운이 동시에 들어오는 데이트 길일` }); }
  else if (D === p1.jaeOh) { score += 8; flags.love = "me"; reasons.push({ t: "남자의 애정운(재성일)", s: +8, x: "그날의 기운이 남자의 애정(재성)과 같은 오행 — 표현하고 주고 싶은 날" }); }
  else if (D === p2.gwanOh) { score += 8; flags.love = "her"; reasons.push({ t: "여자의 애정운(관성일)", s: +8, x: "그날의 기운이 여자의 관성과 같은 오행 — 여자에게 이끌리는 날" }); }

  // 2) 천간합 — 그날 일간이 각자 일간과 합하는 날
  const h1 = ganHapWith(d.gan), h2 = ganHapWith(p1.dmGan), h3 = ganHapWith(p2.dmGan);
  if (h1 && h1.with === p1.dmGan) { score += 10; reasons.push({ t: `남자와 천간합(${h1.name})`, s: +10, x: "그날의 천간이 남자의 일간과 합(合) — 마음이 닿는 날" }); }
  if (h1 && h1.with === p2.dmGan) { score += 10; reasons.push({ t: `여자와 천간합(${h1.name})`, s: +10, x: "그날의 천간이 여자의 일간과 합(合) — 여자가 마음을 열어 주는 날" }); }

  // 3) 지지 관계 — 그날 일지 vs 각자 일지
  const relOf = (who, myJi) => {
    const r = zaRel(JI_K[d.ji], JI_K[myJi]);
    if (!r) return null;
    const W = { 육합: 12, 삼합: 8, 충: -6, 형: -8, 해: -3, 원진: -6, 파: -3 };
    return { r, w: W[r] };
  };
  const r1 = relOf("남자", p1.dmJi), r2 = relOf("여자", p2.dmJi);
  for (const [rr, who] of [[r1, "남자"], [r2, "여자"]]) {
    if (!rr) continue;
    score += rr.w;
    const good = ["육합", "삼합"].includes(rr.r);
    reasons.push({ t: `${who}의 일지와 ${rr.r}`, s: rr.w, x: good ? `그날 일지가 ${who}의 일지와 ${rr.r} — ${who}의 땅(일지)이 편안해지는 날` : `그날 일지가 ${who}의 일지와 ${rr.r} — ${who}의 마음이 조심스러운 날(무리한 대화 피하기)` });
    if (rr.r === "육합") flags.charm = true;
    if (["충", "형"].includes(rr.r)) flags.tension = true;
  }

  // 4) 오행 유입/극 — 그날의 기가 각자의 일간에게 어떻게 닿는가
  const inflow = (oh) => D === oh ? 0 : (OH_GEN[D] === oh ? 1 : (OH_KEUK[D] === oh ? -1 : (OH_GEN[oh] === D ? 2 : 0)));
  // 1: 生해줌(인성 유입) 2: 남자가 生함(식상 표현) -1: 극함(관살 긴장)
  const i1 = inflow(mOh), i2 = inflow(fOh);
  if (i1 === 1) { score += 5; reasons.push({ t: "남자에게 기운 유입(인성)", s: +5, x: `그날의 ${D} 기운이 남자의 ${mOh} 일간을 生 — 채워지고 보호받는 날` }); }
  if (i1 === -1) { score -= 5; reasons.push({ t: "남자에게 긴장 유입(관살)", s: -5, x: `그날의 ${D} 기운이 남자의 ${mOh} 일간을 극 — 부담과 압박을 느끼기 쉬운 날` }); }
  if (i2 === 1) { score += 5; reasons.push({ t: "여자에게 기운 유입(인성)", s: +5, x: `그날의 ${D} 기운이 여자의 ${fOh} 일간을 生 — 여자가 편안해지는 날` }); }
  if (i2 === -1) { score -= 5; reasons.push({ t: "여자에게 긴장 유입(관살)", s: -5, x: `그날의 ${D} 기운이 여자의 ${fOh} 일간을 극 — 여자가 예민해지기 쉬운 날` }); }

  // 4-1) 합궁(✿) — 그날 오행이 여자 일간을 生(인성)하거나 같은 오행(비견)인 날 +8
  if (i2 === 1 || D === fOh) { flags.herStrong = true; score += 8; reasons.push({ t: "합궁일(✿)", s: +8, x: i2 === 1 ? `그날의 ${D} 기운이 여자의 ${fOh} 일간을 生 — 여자가 채워져 여유 있고 덜 지치는 날` : `그날이 여자와 같은 ${fOh} 기운 — 여자가 스스로 힘이 있는 날` }); }

  // 4-2) 최고 위험일(⚡) — 그날 일지가 누군가의 일지와 충 + 그날 천간이 누군가의 일간을 극. 표시용, 점수는 충·극 항목에 이미 반영
  if ([r1, r2].some(x => x && x.r === "충") && (i1 === -1 || i2 === -1)) { flags.danger = true; reasons.push({ t: "최고 위험일(⚡)", s: 0, x: "일지 충과 일간 극이 겹치는 날 — 만나거나 통화할 때 감정이 가장 부딪히기 쉬운 날. 예민한 이야기는 미루고 말투를 부드럽게" }); }

  // 5) 용신(부족 오행)이 들어오는 날
  if (D === p1.yongsin) { score += 6; reasons.push({ t: "남자의 용신일", s: +6, x: `남자 사주에 필요한 ${p1.yongsin} 오행이 그날에 들어옴 — 균형이 맞아가는 날` }); }
  if (D === p2.yongsin) { score += 6; reasons.push({ t: "여자의 용신일", s: +6, x: `여자 사주에 필요한 ${p2.yongsin} 오행이 그날에 들어옴 — 여자의 컨디션이 좋아지는 날` }); }

  // 7) 신살 — 도화(끌림)·천을귀인
  const ss1 = shinsalOf(p1.dmGan, p1.dmJi, d.ji), ss2 = shinsalOf(p2.dmGan, p2.dmJi, d.ji);
  const allSS = [...ss1.map(x => ({ ...x, who: "남자" })), ...ss2.map(x => ({ ...x, who: "여자" }))];
  if (allSS.some(x => x.name === "도화살")) { score += 6; flags.charm = true; reasons.push({ t: "도화살 발동", s: +6, x: "그날 일지가 도화(桃花) — 매력과 끌림이 살아나는 날" }); }
  if (allSS.some(x => x.name === "천을귀인")) { score += 5; reasons.push({ t: "천을귀인 발동", s: +5, x: "그날 일지가 천을귀인 — 귀인의 도움이 따르는 날" }); }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const grade = score >= 82 ? { k: "peak", label: "속궁합 최고", stars: 3 }
    : score >= 68 ? { k: "good", label: "좋음", stars: 2 }
    : score >= 52 ? { k: "normal", label: "보통", stars: 1 }
    : score >= 38 ? { k: "care", label: "주의", stars: 0 }
    : { k: "bad", label: "긴장", stars: 0 };
  return {
    date: ymdOf(date), dow: date.getDay(), dayGZ: d,
    score, grade, flags, reasons,
    ss: allSS,
    ss1: { 십신: shiShen(p1.dmGan, d.gan), 운성: woonseong(p1.dmGan, d.ji) },
    ss2: { 십신: shiShen(p2.dmGan, d.gan), 운성: woonseong(p2.dmGan, d.ji) }
  };
}

// ---------- 일주×일주 고정 궁합 ----------
const ohLack = p => OHS.filter(o => p.cnt[o] === Math.min(...Object.values(p.cnt))), ohMost = p => OHS.filter(o => p.cnt[o] === Math.max(...Object.values(p.cnt)));
function coupleFixed(p1, p2) {
  const parts = [];
  let score = 50;
  const mOh = p1.dmOh, fOh = p2.dmOh;

  // 천간(마음) 관계
  if (isGanHap(p1.dmGan, p2.dmGan)) {
    const h = ganHapWith(p1.dmGan);
    score += 25; parts.push({ t: "천간 관계 — 천간합", v: `${GAN_K[p1.dmGan]}·${GAN_K[p2.dmGan]} 합`, s: 25, x: `두 사람의 마음(일간)이 ${GAN_K[p1.dmGan]}${GAN_K[p2.dmGan]}합으로 묶여 있는 구조. 만나려는 힘이 강하고 곁에 있고 싶은 인연입니다.` });
  } else if (mOh === fOh) {
    score += 10; parts.push({ t: "천간 관계 — 비화(比和)", v: `같은 ${mOh} 일간`, s: 10, x: "두 사람의 마음이 같은 오행 — 서로를 잘 이해하고 리듬이 비슷합니다. 다만 닮아서 같은 약점을 함께 가질 수 있습니다." });
  } else if (OH_GEN[mOh] === fOh) {
    score += 15; parts.push({ t: "천간 관계 — 남자가 生", v: `${mOh} → ${fOh}`, s: 15, x: `남자의 ${mOh} 일간이 여자의 ${fOh} 일간을 生하는 구조. 남자가 아끼고 챙겨 주는 관계입니다.` });
  } else if (OH_GEN[fOh] === mOh) {
    score += 15; parts.push({ t: "천간 관계 — 여자가 生", v: `${fOh} → ${mOh}`, s: 15, x: `여자의 ${fOh} 일간이 남자의 ${mOh} 일간을 生하는 구조. 여자가 남자를 아끼고 챙겨 주는 관계입니다.` });
  } else if (OH_KEUK[mOh] === fOh) {
    score -= 6; parts.push({ t: "천간 관계 — 남자가 극", v: `${mOh} ⊣ ${fOh}`, s: -6, x: `남자의 ${mOh} 기운이 여자의 ${josa(fOh, "을", "를")} 누르는 구조. 주도권은 남자가 잡지만 강압적으로 흐르지 않게 주의하세요.` });
  } else {
    score -= 10; parts.push({ t: "천간 관계 — 여자가 극", v: `${fOh} ⊣ ${mOh}`, s: -10, x: `여자의 ${fOh} 기운이 남자의 ${josa(mOh, "을", "를")} 누르는 구조. 서로 긴장이 생기기 쉬우니 대화 방식을 부드럽게.` });
  }

  // 일지(몸·삶터) 관계
  const rel = zaRel(JI_K[p1.dmJi], JI_K[p2.dmJi]);
  if (rel === "육합") { score += 20; parts.push({ t: "일지 관계 — 지지 육합", v: `${JI_K[p1.dmJi]}·${JI_K[p2.dmJi]} 육합`, s: 20, x: "일지(몸, 삶터)가 육합 — 함께 있으면 편안해지는 대표적인 부부·연인 인연의 조합입니다." }); }
  else if (rel === "삼합") { score += 12; parts.push({ t: "일지 관계 — 지지 삼합(반합)", v: `${JI_K[p1.dmJi]}·${JI_K[p2.dmJi]} 삼합`, s: 12, x: "일지가 삼합 — 두 사람의 삶이 힘을 합쳐 커지는 구조입니다." }); }
  else if (rel === "충") { score -= 15; parts.push({ t: "일지 관계 — 지지 충", v: `${JI_K[p1.dmJi]}·${JI_K[p2.dmJi]} 충`, s: -15, x: "일지가 충(沖) — 부딪히면서 배우는 인연. 자극과 성장도 있으나 같은 공간의 생활 방식 차이가 부딪히기 쉽습니다." }); }
  else if (rel === "형") { score -= 10; parts.push({ t: "일지 관계 — 지지 형", v: `${JI_K[p1.dmJi]}·${JI_K[p2.dmJi]} 형`, s: -10, x: "일지가 형(刑) — 예민하게 부딪히는 구석이 있습니다. 규칙과 약속을 명확히 하면 부드러워집니다." }); }
  else if (rel === "원진") { score -= 8; parts.push({ t: "일지 관계 — 지지 원진", v: `${JI_K[p1.dmJi]}·${JI_K[p2.dmJi]} 원진`, s: -8, x: "일지가 원진(怨嗔) — 사소한 말에 서로 상처받기 쉬운 조합. 선피로 감싸는 습관이 약입니다." }); }
  else if (rel === "파") { score -= 5; parts.push({ t: "일지 관계 — 지지 파", v: `${JI_K[p1.dmJi]}·${JI_K[p2.dmJi]} 파`, s: -5, x: "일지가 파(破) — 작은 어긋남이 누적되기 쉬우니 불편함을 쌓아두지 않는 것이 좋습니다." }); }
  else if (rel === "해") { score -= 5; parts.push({ t: "일지 관계 — 지지 해", v: `${JI_K[p1.dmJi]}·${JI_K[p2.dmJi]} 해`, s: -5, x: "일지가 해(害) — 서로의 방해 요소가 되기 쉬운 면이 있으나 의식적으로 배려하면 무난합니다." }); }
  else parts.push({ t: "일지 관계", v: "특별한 관계 없음", s: 0, x: "일지 사이에 합·충이 없어 서로의 삶터를 침범하지 않는 편안한 거리입니다." });

  // 오행 균형 — 서로의 부족을 채우는가
  // 가장 적은·많은 오행이 여럿이면 모두 본다(예전엔 목화토금수 순서로 앞의 하나만 봐서 보완을 놓쳤음)
  const p1Lack = ohLack(p1).filter(o => ohMost(p2).includes(o)).join("·"), p2Lack = ohLack(p2).filter(o => ohMost(p1).includes(o)).join("·");
  if (p1Lack) { score += 10; parts.push({ t: "오행 보완 — 여자가 남자를 채움", v: `남자의 부족 ${p1Lack} ← 여자의 다수 ${p1Lack}`, s: 10, x: `남자 사주에 부족한 ${p1Lack} 오행이 여자에게 많습니다. 여자가 곁에 있으면 남자의 균형이 잡히는 구조입니다.` }); }
  if (p2Lack) { score += 10; parts.push({ t: "오행 보완 — 남자가 여자를 채움", v: `여자의 부족 ${p2Lack} ← 남자의 다수 ${p2Lack}`, s: 10, x: `여자 사주에 부족한 ${p2Lack} 오행이 남자에게 많습니다. 남자가 곁에 있으면 여자의 균형이 잡히는 구조입니다.` }); }

  // 도화 — 상대 일지가 남자의 도화지인가 (끌림)
  if (DOWHWA[JI_K[p1.dmJi]] === JI_K[p2.dmJi]) { score += 10; parts.push({ t: "끌림 — 도화 인연", v: "여자의 일지가 남자의 도화지", s: 10, x: "여자의 일지가 남자의 도화(桃花) 자리 — 본능적인 끌림과 매력을 느끼는 인연입니다." }); }
  if (DOWHWA[JI_K[p2.dmJi]] === JI_K[p1.dmJi]) { score += 10; parts.push({ t: "끌림 — 도화 인연", v: "남자의 일지가 여자의 도화지", s: 10, x: "남자의 일지가 여자의 도화(桃花) 자리 — 여자가 남자에게 끌리는 인연입니다." }); }

  // 12운성 — 남자 일간 기준 여자 일지의 운성
  const ws = woonseong(p1.dmGan, p2.dmJi);
  const WS_TXT = { 장생: "여자의 일지가 남자 기준 장생(長生) — 함께 있으면 활력이 나는 인연", 제왕: "여자의 일지가 남자 기준 제왕(帝旺) — 여자 곁에서 남자가 가장 강해지는 인연", 건록: "여자의 일지가 남자 기준 건록 — 안정과 지지를 받는 인연", 태: "여자의 일지가 남자 기준 태(胎) — 서로 돌보며 새로 시작하는 부드러운 인연", 절: "여자의 일지가 남자 기준 절(絕) — 가끔 서로의 템포가 안 맞아 끊기는 느낌이 드는 인연", 사: "여자의 일지가 남자 기준 사(死) — 지나치게 익숙해지면 무기력해질 수 있어 새로움이 필요한 인연" };
  if (WS_TXT[ws]) { const bonus = ["장생", "제왕", "건록"].includes(ws) ? 8 : ["절", "사"].includes(ws) ? -6 : 0; score += bonus; parts.push({ t: "12운성", v: ws, s: bonus, x: WS_TXT[ws] }); }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const grade = score >= 82 ? "최고 인연" : score >= 68 ? "좋은 인연" : score >= 52 ? "무난한 인연" : score >= 38 ? "노력이 필요한 인연" : "서로를 배우는 인연";
  return { score, grade, parts };
}

// 태어난 시간을 모르는 사람이 있을 때 — 12시진을 모두 넣어 본 고정 궁합 점수의 최저·최고와 시진별 값. 둘 다 알면 null
function hourRange(p1, p2) {
  if (p1.known && p2.known) return null;
  const all = p => p.known ? [p] : Array.from({ length: 12 }, (_, i) => calcPerson({ ...p.profile, h: String(Math.floor((i * 120 + 15 + p.corr) / 60)), mi: (15 + p.corr) % 60 })); // 보정 뒤 각 시진에 하나씩
  const A = all(p1), B = all(p2), one = p1.known || p2.known;
  const list = A.flatMap((a, i) => B.map((b, j) => ({ ji: one ? (p1.known ? j : i) : -1, score: coupleFixed(a, b).score })));
  return { lo: Math.min(...list.map(x => x.score)), hi: Math.max(...list.map(x => x.score)), list: one ? list : [] };
}

// ---------- 월별 재물운·애정운 (월운) ----------
// AI로또 fortune.js(SAJOO 방식)의 십신 점수를 월주(月柱)에 적용한다. 월주는 양력 m월 15일이 속한 절기월.
const JI_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]; // 지지 본기 천간(자=계 축=기 인=갑 …)
function getMonthGZ(y, m) {
  const gz = Solar.fromYmd(y, m, 15).getLunar().getMonthInGanZhiExact();
  const gan = GAN.indexOf(gz[0]), ji = JI.indexOf(gz[1]);
  return { gan, ji, hanja: gz, ilju: GAN_K[gan] + JI_K[ji] };
}
const luckStars = raw => raw >= 3 ? 5 : raw >= 2 ? 4 : raw >= 0 ? 3 : raw >= -1 ? 2 : 1; // 원점수 → ★ (특별한 기운 없는 달 = ★3 무난)
// 재물 원점수 — 월주·일진 공용. 재성(정재2·편재1) 천간+지지, 식신생재 +1, 겁재 −1, 일지 육합·삼합 +1, 일지 충 −1, 용신 +1
function wealthRaw(p, gan, ji, unit) {
  const sg = shiShen(p.dmGan, gan), bg = shiShen(p.dmGan, JI_MAIN[ji]), rel = zaRel(JI_K[p.dmJi], JI_K[ji]);
  const pts = x => (x === "정재" ? 2 : x === "편재" ? 1 : 0), tags = [];
  let raw = pts(sg) + pts(bg);
  if (raw) tags.push("재성" + unit);
  if (sg === "식신" || bg === "식신") { raw += 1; tags.push("식신생재"); }
  if (sg === "겁재" || bg === "겁재") { raw -= 1; tags.push("겁재(지출)"); }
  if (rel === "육합" || rel === "삼합") { raw += 1; tags.push(`일지 ${rel}`); }
  if (rel === "충") { raw -= 1; tags.push("일지 충"); }
  if (GAN_OH[gan] === p.yongsin || JI_OH[ji] === p.yongsin) { raw += 1; tags.push("용신" + unit); }
  return { raw, tags, sg, bg };
}
const dayWealth = (p, date) => { const d = getDayGZ(date); return wealthRaw(p, d.gan, d.ji, "일"); }; // 그날 일진의 재물 기운(로또일 판단용)

// isMale: 남자는 재성, 여자는 관성을 애정 오행으로 본다
function monthlyLuck(p, isMale, y, m) {
  const g = getMonthGZ(y, m);
  const sg = shiShen(p.dmGan, g.gan), bg = shiShen(p.dmGan, JI_MAIN[g.ji]);
  const rel = zaRel(JI_K[p.dmJi], JI_K[g.ji]), hap = isGanHap(p.dmGan, g.gan);
  const pts = (x, a, b) => (x === a ? 2 : x === b ? 1 : 0);
  const { raw: w, tags: wTags } = wealthRaw(p, g.gan, g.ji, "월");
  const lTags = [];
  // 애정: 남=재성 / 여=관성(정2·편1), 도화월 +2, 일지 육합·삼합 +1, 천간합 +1, 일지 충 −2
  let l = isMale ? pts(sg, "정재", "편재") + pts(bg, "정재", "편재") : pts(sg, "정관", "편관") + pts(bg, "정관", "편관");
  if (l) lTags.push(isMale ? "재성(이성)월" : "관성(이성)월");
  if (DOWHWA[JI_K[p.dmJi]] === JI_K[g.ji]) { l += 2; lTags.push("도화월"); }
  if (rel === "육합" || rel === "삼합") { l += 1; lTags.push(`일지 ${rel}`); }
  if (hap) { l += 1; lTags.push("천간합"); }
  if (rel === "충") { l -= 2; lTags.push("일지 충"); }
  return { m, gz: g, sg, bg, wealth: luckStars(w), love: luckStars(l), wRaw: w, lRaw: l, wTags, lTags };
}

// ---------- 개인 하루 운 (운세 상담 탭용) ----------
// 그날 간지가 한 사람의 사주와 맺는 관계를 십신·지지 관계·오행 유입·12운성·신살·재물로 요약한다.
// 십신 톤 가중 + 지지 합충 + 용신 + 유입 + 신살 → 개인 하루 점수(0~100).
const SS_TONE = { 정인: 2, 편인: 1, 식신: 2, 상관: 1, 정재: 2, 편재: 1, 정관: 2, 편관: -1, 비견: 0, 겁재: -1 };
const personDay = (p, date) => ({ date: ymdOf(date), ...gzLuck(p, getDayGZ(date), "일") });
// 그 달 월주(절기 기준, 15일의 월건)로 같은 계산 — 운세 상담 월별 보기
function personMonth(p, y, m) { const g = getMonthGZ(y, m); return gzLuck(p, { ...g, oh: GAN_OH[g.gan], jiOh: JI_OH[g.ji] }, "월"); }
function gzLuck(p, d, unit) {
  const sg = shiShen(p.dmGan, d.gan), bg = shiShen(p.dmGan, JI_MAIN[d.ji]); // 천간·지지 본기 십신
  const rel = zaRel(JI_K[p.dmJi], JI_K[d.ji]);
  const inflow = d.oh === p.dmOh ? 0 : OH_GEN[d.oh] === p.dmOh ? 1 : OH_KEUK[d.oh] === p.dmOh ? -1 : OH_GEN[p.dmOh] === d.oh ? 2 : 0;
  const ws = woonseong(p.dmGan, d.ji);
  const ss = shinsalOf(p.dmGan, p.dmJi, d.ji);
  const wealth = wealthRaw(p, d.gan, d.ji, unit);
  let score = 50 + SS_TONE[sg] + SS_TONE[bg] / 2
    + (rel === "육합" ? 8 : rel === "삼합" ? 5 : rel === "충" || rel === "원진" ? -6 : rel === "형" ? -5 : rel === "파" || rel === "해" ? -3 : 0)
    + (d.oh === p.yongsin ? 6 : 0) + (inflow === 1 ? 4 : inflow === -1 ? -4 : 0)
    + (ss.some(x => x.name === "도화살") ? 4 : 0) + (ss.some(x => x.name === "천을귀인") ? 3 : 0);
  // 원점수는 45~64에 몰려 1년의 98%가 무난·조심이었다 — 가운데(53)를 56점으로 두고 2.3배로 펴서 5단계가 모두 나오게 한다(2026-12-22, 40명×365일 분포)
  score = Math.max(0, Math.min(100, Math.round(56 + (score - 53) * 2.3)));
  const grade = score >= 82 ? { k: "peak", label: "아주 좋음" }
    : score >= 68 ? { k: "good", label: "좋음" }
    : score >= 52 ? { k: "normal", label: "무난" }
    : score >= 38 ? { k: "care", label: "조심" }
    : { k: "bad", label: "긴장" };
  return { dayGZ: d, sg, bg, rel, inflow, ws, ss, wealth, score, grade };
}

// ---------- 시간대별 운세 ----------
// 시진 12개 — 그날 일간에서 시간 천간을 세운다(오자둔: 갑기일 갑자시부터). 출생 시주와 같은 30분 태양시 보정이라 자시 = 23:30~1:30.
// 하루 경계는 이 사이트 기준인 자정 — 23:30~자정은 다음 날 자시로 본다.
const HOUR_RANGE = JI_K.split("").map((_, i) => { const f = h => `${(h + 24) % 24}:30`; return i ? `${f(i * 2 - 1)}~${f(i * 2 + 1)}` : "0:00~1:30"; });
const hourIndexNow = d => { const m = d.getHours() * 60 + d.getMinutes(); return m >= 1410 ? -1 : Math.floor((m + 30) / 120); };
function hourLuck(p, isMale, date) {
  const d = getDayGZ(date), LOVE = isMale ? ["정재", "편재"] : ["정관", "편관"];
  return HOUR_RANGE.map((range, ji) => {
    const gan = (d.gan % 5 * 2 + ji) % 10, sg = shiShen(p.dmGan, gan), bg = shiShen(p.dmGan, JI_MAIN[ji]);
    const rel = zaRel(JI_K[p.dmJi], JI_K[ji]), dRel = zaRel(JI_K[d.ji], JI_K[ji]), ss = shinsalOf(p.dmGan, p.dmJi, ji).map(x => x.name), tags = [];
    let r = SS_TONE[sg] + SS_TONE[bg] / 2 + ({ 육합: 6, 삼합: 4, 충: -6, 원진: -4, 형: -4, 해: -2, 파: -2 }[rel] || 0) + ({ 육합: 2, 충: -2 }[dRel] || 0);
    if (rel) tags.push(["육합", "삼합"].includes(rel) ? `일지 ${rel}(편안)` : `일지 ${rel}(말조심)`);
    if (ss.includes("천을귀인")) { r += 4; tags.push("🤝 귀인"); }
    if (LOVE.includes(sg) || LOVE.includes(bg) || ss.includes("도화살")) { r += ss.includes("도화살") ? 3 : 1; tags.push("💗 애정"); }
    if (["정재", "편재"].includes(sg) || ["정재", "편재"].includes(bg)) tags.push("💰 재물");
    if (GAN_OH[gan] === p.yongsin || JI_OH[ji] === p.yongsin) { r += 3; tags.push("용신"); }
    return { ji, name: JI_K[ji], range, hanja: GAN[gan] + JI[ji], sg, bg, rel, tags, awake: ji >= 4, score: Math.max(5, Math.min(100, Math.round(46 + r * 4))) };
  });
}
// 두 사람 시간 점수 평균 — 깨어 있는 시간만, 높은 순
function coupleHours(p1, p2, date) {
  const a = hourLuck(p1, true, date), b = hourLuck(p2, false, date);
  return a.map((h, i) => ({ ji: h.ji, range: h.range, awake: h.awake, score: (h.score + b[i].score) / 2 })).filter(h => h.awake).sort((x, y) => y.score - x.score);
}

// ---------- 행운 요소 (용신 오행 + 내 사주와 그날 간지의 관계) ----------
// 용신만 쓰면 용신이 같은 커플은 전부 같게 나온다(2026-12-23 실제 버그 — 가상 커플의 28%). 바탕색만 용신에서, 나머지는 내 사주 글자와 그날 글자를 함께 본다.
// 숫자는 하도수(수1·6 화2·7 목3·8 금4·9 토5·10), 색은 오방색의 색조, 음식은 오행의 맛(목 신맛·화 쓴맛·토 단맛·금 매운맛·수 짠맛) — 둘 다 그날이 나에게 [비겁, 식상, 재성, 관성, 인성]인 순서
const OH_LUCK = {
  목: { colors: [["초록", "#3f9d5a"], ["연두", "#a5cf5b"], ["청록", "#2a9d8f"], ["올리브", "#7d8a3a"], ["민트", "#9adbc0"]], nums: [3, 8], foods: ["나물 비빔밥", "귤·오렌지", "쌈 채소", "매실차", "샐러드"] }, 화: { colors: [["빨강", "#d8433b"], ["분홍", "#f09ab5"], ["주황", "#ee8434"], ["자주", "#a23b72"], ["산호색", "#f47c6c"]], nums: [2, 7], foods: ["숯불구이", "커피", "토마토 요리", "녹차", "따뜻한 팥죽"] },
  토: { colors: [["노랑", "#f0cb45"], ["베이지", "#dcc7a1"], ["갈색", "#8f6240"], ["황토색", "#c08a3e"], ["겨자색", "#cfa72e"]], nums: [5, 10], foods: ["된장찌개", "꿀차", "고구마", "단호박", "감자 요리"] }, 금: { colors: [["흰색", "#ffffff"], ["은색", "#b9c0c8"], ["연회색", "#d5d8dc"], ["아이보리", "#f6f0dc"], ["진주색", "#e9e4ea"]], nums: [4, 9], foods: ["닭 요리", "매콤한 떡볶이", "무국", "배·도라지차", "두부 요리"] },
  수: { colors: [["검정", "#17181c"], ["남색", "#25356b"], ["진회색", "#4a4e57"], ["짙은 파랑", "#1f4f8f"], ["청회색", "#5f7689"]], nums: [1, 6], foods: ["해물탕", "조개 요리", "생선구이", "미역국", "검은콩 두유"] } };
const DDI = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];
const JI_DIR = ["북쪽", "북동쪽", "북동쪽", "동쪽", "남동쪽", "남동쪽", "남쪽", "남서쪽", "남서쪽", "서쪽", "북서쪽", "북서쪽"]; // 12지 방위
const DDI_REL = { 육합: 3, 삼합: 2, 충: -4, 원진: -2, 형: -2, 해: -1, 파: -1 };
function luckyOf(p, isMale, date) {
  const d = getDayGZ(date), y = p.yongsin, clash = OH_KEUK[d.oh] === y; // 그날 기운이 용신을 극하면 사이를 이어 주는 오행(통관)을 쓴다
  const oh = clash ? OH_GEN[d.oh] : y, no = ohKeukMe(oh), h = hourLuck(p, isMale, date).filter(x => x.awake).reduce((a, b) => b.score > a.score ? b : a);
  // 포인트 색 — 바탕색과 피할 색을 뺀 셋 중 내 사주에 모자란 오행. 그날 땅의 기운이 채워 주는 쪽을 조금 더 친다
  const need = o => -p.cnt[o] + (d.jiOh === o ? 1.5 : OH_GEN[d.jiOh] === o ? 1 : 0), oh2 = OHS.filter(o => o !== oh && o !== no).reduce((a, b) => need(b) > need(a) ? b : a);
  const yy = (p.dmGan + d.gan) % 2, k = (OHS.indexOf(d.oh) - OHS.indexOf(p.dmOh) + 5) % 5; // OHS는 상생 순서라 차이가 곧 십신 갈래
  // 귀인 띠 — 내 일지·년지와 맞고 그날과도 맞는 띠. 내 일지나 그날과 충인 띠는 뺀다
  const rel = (a, i) => zaRel(JI_K[a], JI_K[i]), ddi = DDI.map((n, i) => ({ n, i, s: 1.5 * (DDI_REL[rel(p.dmJi, i)] || 0) + (DDI_REL[rel(d.ji, i)] || 0) + (DDI_REL[rel(p.pillars[0].ji, i)] || 0) / 2 + (CHEONEUL[p.dmGan].includes(JI_K[i]) ? 3 : 0) }))
    .filter(x => rel(p.dmJi, x.i) !== "충" && rel(d.ji, x.i) !== "충").sort((a, b) => b.s - a.s || a.i - b.i).slice(0, 3);
  return { oh, oh2, color: OH_LUCK[oh].colors[k][0], css: OH_LUCK[oh].colors[k][1], color2: OH_LUCK[oh2].colors[k][0], css2: OH_LUCK[oh2].colors[k][1],
    nums: [...new Set([OH_LUCK[oh].nums[yy], OH_LUCK[oh2].nums[yy], ddi[0].i + 1])], // 셋째 숫자는 첫 귀인 띠의 차례(쥐 1 … 돼지 12)
    dir: JI_DIR[ddi[0].i], food: OH_LUCK[oh].foods[k],
    avoid: OH_LUCK[no].colors.slice(0, 2).map(c => c[0]).join("·"), hour: h.range, ddi: ddi.map(x => x.n),
    why: (clash ? `오늘의 ${d.oh} 기운이 용신 ${josa(y, "을", "를")} 눌러 ${josa(oh, "으로", "로")} 이어 줍니다` : d.oh === y ? `오늘은 용신 ${josa(y, "이", "가")} 들어오는 날입니다` : `바탕색은 용신 ${josa(y, "을", "를")} 채웁니다`)
      + `. 포인트 색은 ${["사주에 없는", "하나뿐인"][p.cnt[oh2]] || "더 있으면 좋은"} ${josa(oh2, "을", "를")} 더합니다` };
}

// ---------- 택일 ----------
// 건제십이신: 절기로 정한 월지와 일지가 같은 날이 '건', 이후 순서대로. 손 없는 날: 음력 끝자리 9·0일.
const JIK = ["건", "제", "만", "평", "정", "집", "파", "위", "성", "수", "개", "폐"];
// good·bad: 목적에 맞는·맞지 않는 십이신 / ss: 반가운 십신 / no: 꺼리는 십신 / love: 이성 별 / sal: 반가운 신살 / son: 손 없는 날 [맞으면, 아니면]
const TAEKIL = {
  date: { ic: "💕", name: "데이트·고백", both: true, good: "정성개만", bad: "파폐", ss: ["식신"], no: ["겁재"], love: true, sal: "도화살", son: [0, 0], tip: "두 사람의 이성 기운, 도화, 일지 합을 가장 크게 봅니다." },
  wedding: { ic: "💍", name: "결혼·상견례", both: true, good: "정성개", bad: "파폐집평", ss: ["정인", "정재", "정관"], no: ["상관", "겁재"], love: true, sal: null, son: [4, 0], tip: "두 사람 모두에게 충이 없는 날을 먼저 고르고, 혼인에 쓰는 정·성·개일을 더합니다." },
  move: { ic: "🏠", name: "이사·입주", both: false, good: "성개정만", bad: "파폐집", ss: ["정인"], no: [], love: false, sal: "역마살", son: [14, -4], tip: "손 없는 날을 가장 크게 봅니다. 이삿짐 비용은 손 없는 날과 주말에 비싸집니다." },
  contract: { ic: "📝", name: "계약·개업", both: false, good: "성개만정", bad: "파폐집", ss: ["정재", "편재", "식신", "정관"], no: ["겁재", "상관"], love: false, sal: null, son: [2, 0], tip: "재물·문서의 십신과 성·개·만일을 봅니다. 계약 조건 확인이 날짜보다 먼저입니다." },
  exam: { ic: "🎯", name: "면접·시험", both: false, good: "성정개수", bad: "파폐", ss: ["정관", "정인"], no: ["상관", "겁재"], love: false, sal: null, son: [0, 0], tip: "인정받는 정관, 문서·합격의 정인, 귀인일을 봅니다." },
  trip: { ic: "✈️", name: "여행·출행", both: true, good: "건성개만", bad: "파수폐집", ss: ["식신", "편재"], no: ["편관"], love: false, sal: "역마살", son: [3, 0], tip: "움직임의 역마와 출행에 쓰는 건·성·개일을 보고, 충이 있는 날은 뺍니다." }
};
// who: [[사람, 남자인지], …] — 두 사람이면 개인 점수는 평균, 충은 한 사람만 걸려도 크게 뺀다
function taekilScan(who, key, from, n) {
  const T = TAEKIL[key], out = [];
  for (let i = 0; i < n; i++) {
    const dt = addDays(from, i); if (ymdOf(dt) > 21001231) break;
    const d = getDayGZ(dt), ymd = [dt.getFullYear(), dt.getMonth() + 1, dt.getDate()], G = gzOfDay(...ymd);
    const mJi = JI.indexOf(G.month[1]), yJi = JI.indexOf(G.year[1]), jik = JIK[(d.ji - mJi + 12) % 12], lun = toKoreanLunar(...ymd), ld = lun.d, why = [];
    const add = (t, s) => { if (s) why.push({ t, s: Math.round(s) }); };
    add(`${jik}일`, jik === "파" ? -15 : T.good.includes(jik) ? 9 : T.bad.includes(jik) ? -8 : 0); // 파일 = 월파(그 달과 충)
    if (zaRel(JI_K[yJi], JI_K[d.ji]) === "충") add("세파(그해와 충)", -8);
    const son = ld % 10 === 9 || ld % 10 === 0; add(son ? "손 없는 날" : "손 있는 날", son ? T.son[0] : T.son[1]);
    for (const [p, male] of who) {
      const nm = who.length > 1 ? `${male ? "남자" : "여자"} ` : "", w = 1 / Math.sqrt(who.length), sg = shiShen(p.dmGan, d.gan), rel = zaRel(JI_K[p.dmJi], JI_K[d.ji]), ss = shinsalOf(p.dmGan, p.dmJi, d.ji).map(x => x.name);
      add(`${nm}일지 ${rel}`, rel === "충" ? -16 : ({ 육합: 9, 삼합: 6, 원진: -7, 형: -6, 해: -3, 파: -3 }[rel] || 0) * w);
      if (ss.includes("천을귀인")) add(`${nm}천을귀인`, 7 * w);
      if (T.sal && ss.includes(T.sal)) add(`${nm}${T.sal}`, 7 * w);
      if (T.love && (male ? ["정재", "편재"] : ["정관", "편관"]).includes(sg)) add(`${nm}이성 기운(${sg})`, 7 * w);
      else if (T.ss.includes(sg)) add(`${nm}${sg}`, 6 * w);
      if (T.no.includes(sg)) add(`${nm}${sg}`, -5 * w);
      if (d.oh === p.yongsin) add(`${nm}용신일`, 5 * w);
      if (p.gongmang.includes(d.ji)) add(`${nm}공망`, -5 * w);
    }
    out.push({ d: dt, date: ymdOf(dt), dow: dt.getDay(), hanja: d.hanja, jik, son, clash: jik === "파" || why.some(x => x.t.endsWith("일지 충")), lm: (lun.m < 0 ? "윤" : "") + Math.abs(lun.m), ld, why, score: Math.max(0, Math.min(100, 50 + why.reduce((s, x) => s + x.s, 0))) });
  }
  return out;
}

// 세운(년건) — 그 해의 년주 간지
function getYearGZ(Y) {
  const gz = Lunar.fromYmd(Y, 1, 1).getYearInGanZhi();
  const gan = GAN.indexOf(gz[0]), ji = JI.indexOf(gz[1]);
  return { gan, ji, hanja: gz, ilju: GAN_K[gan] + JI_K[ji] };
}

// ---------- 이별·재회 상담 ----------
// 그날 간지가 두 사람의 재회·연락에 어떻게 작용하는지 계산한다.
// 여자의 관성일(남자 생각이 올라옴)·남자의 재성일(그녀를 그리워함)·두 일지 육합/삼합·천간합이 +,
// 충·형·원진·최고 위험일은 −. 점수는 연락·재회 시도의 유리함(−8~+30 정도).
function reunionScore(p1, p2, date) {
  const d = getDayGZ(date);
  let s = 0; const why = [];
  if (d.oh === p2.gwanOh) { s += 6; why.push({ t: "여자의 관성일", x: "남자 생각이 올라오는 기운 — 그녀 쪽에서 마음이 닿기 쉬운 날" }); }
  if (d.oh === p1.jaeOh) { s += 6; why.push({ t: "남자의 재성일", x: "그녀를 그리워하는 기운 — 남자가 먼저 연락하기 유리한 날" }); }
  const gh = ganHapWith(d.gan);
  if (gh && gh.with === p1.dmGan) { s += 6; why.push({ t: "남자와 천간합", x: "그날의 천간이 남자 일간과 합 — 마음이 닿는 날" }); }
  if (gh && gh.with === p2.dmGan) { s += 6; why.push({ t: "여자와 천간합", x: "그날의 천간이 여자 일간과 합 — 그녀가 마음을 여는 날" }); }
  const r1 = zaRel(JI_K[d.ji], JI_K[p1.dmJi]), r2 = zaRel(JI_K[d.ji], JI_K[p2.dmJi]);
  for (const [rel, who] of [[r1, "남자"], [r2, "여자"]]) {
    if (rel === "육합") { s += 6; why.push({ t: `${who} 일지 육합`, x: "마음과 몸이 다시 닿는 조합 — 재회 신호 중 가장 강함" }); }
    else if (rel === "삼합") { s += 4; why.push({ t: `${who} 일지 삼합`, x: "두 사람의 힘이 합쳐지는 조합" }); }
    else if (rel === "충" || rel === "원진") { s -= 8; why.push({ t: `${who} 일지 ${rel}`, x: "마음이 부딪히기 쉬운 날 — 연락·재회 시도는 피할 것" }); }
    else if (rel === "형") { s -= 5; why.push({ t: `${who} 일지 형`, x: "예민해지기 쉬운 날 — 대화는 짧게" }); }
  }
  const r = dailySync(p1, p2, date);
  if (r.flags.herStrong) { s += 4; why.push({ t: "합궁(✿)", x: "그녀가 편안해지는 날 — 거절당할 가능성이 낮다" }); }
  if (r.flags.danger) { s -= 10; why.push({ t: "최고 위험일(⚡)", x: "만나면 감정이 크게 부딪히는 날 — 절대 피할 것" }); }
  else if (r.flags.tension) s -= 4;
  return { date: ymdOf(date), score: s, why };
}

// 세운 시계열 — 연도별 세운(년간·년지 본기) 십신 톤 점수(−2~+2 합산). 명반 흐름 그래프용
function yearToneSeries(p, startY, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const Y = startY + i, yg = getYearGZ(Y);
    const tone = (SS_TONE[shiShen(p.dmGan, yg.gan)] || 0) + (SS_TONE[shiShen(p.dmGan, JI_MAIN[yg.ji])] || 0) / 2;
    out.push({ y: Y, gz: yg.hanja, tone: Math.round(tone * 10) / 10 });
  }
  return out;
}

// 이별 분석 종합 — 고정 인연 점수 + 헤어진 뒤 기운 추이 + 앞 90일 재회 신호를 합쳐 3단계 판정
function breakupAnalysis(p1, p2, brokeYmd, asOf) { // asOf: 기준일(운세 상담에서 고른 날짜). 없으면 오늘
  const broke = new Date(Math.floor(brokeYmd / 10000), Math.floor(brokeYmd / 100) % 100 - 1, brokeYmd % 100, 12);
  const t = asOf ? new Date(asOf.getFullYear(), asOf.getMonth(), asOf.getDate(), 12) : new Date(); const todayN = ymdOf(t);
  const daysSince = Math.max(0, Math.round((t - broke) / 86400000));
  const c = coupleFixed(p1, p2);
  // 헤어진 날~오늘(최대 60일 창) — 이별 기운(충·원진)과 재결합 기운(육합·삼합) 비율
  let bond = 0, sep = 0;
  const start = new Date(Math.max(broke.getTime(), new Date(t.getFullYear(), t.getMonth(), t.getDate() - 60, 12).getTime()));
  for (let dt = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 12); ymdOf(dt) <= todayN; dt = addDays(dt, 1)) {
    const d = getDayGZ(dt);
    if (["충", "원진"].includes(zaRel(JI_K[d.ji], JI_K[p1.dmJi])) || ["충", "원진"].includes(zaRel(JI_K[d.ji], JI_K[p2.dmJi]))) sep++;
    if (zaRel(JI_K[d.ji], JI_K[p1.dmJi]) === "육합" || zaRel(JI_K[d.ji], JI_K[p2.dmJi]) === "육합") bond++;
    else if (zaRel(JI_K[d.ji], JI_K[p2.dmJi]) === "삼합" || zaRel(JI_K[d.ji], JI_K[p1.dmJi]) === "삼합") bond++;
  }
  // 합(육합·삼합)이 충·원진보다 원래 자주 온다(하루 평균 차이 0.18) — 그 평균을 50점으로 둔다. 예전 식은 날이 쌓이기만 해도 100점이 되어 누구나 '회복 가능'이었음(2026-12-22)
  const spanDays = Math.max(1, Math.round((t - start) / 86400000) + 1);
  const flow = Math.max(0, Math.min(100, Math.round(50 + ((bond - sep) / spanDays - 0.18) * 150))); // 최근 흐름
  // 앞 90일 스캔 — 연락·재회 유리한 날
  const days = [];
  let d2 = t;
  for (let i = 0; i < 90; i++) { days.push(reunionScore(p1, p2, d2)); d2 = addDays(d2, 1); }
  const top = days.filter(x => x.score >= 6).sort((a, b) => b.score - a.score).slice(0, 5);
  const recoveryDays = days.filter(x => x.score >= 6).length;
  const chance = Math.max(0, Math.min(100, 50 + (recoveryDays - 38) * 4)); // 90일 중 평균 38일이 50점
  const final = Math.max(0, Math.min(100, Math.round(c.score * 0.5 + flow * 0.25 + chance * 0.25)));
  const level = final >= 65 ? { k: "recover", short: "회복 가능", label: "인연이 끝나지 않았습니다 — 회복 가능" }
    : final >= 53 ? { k: "time", short: "시간 필요", label: "시간이 필요한 상태입니다" }
    : { k: "end", short: "연결 약함", label: "계산상 연결이 약한 인연입니다" };
  // 월별 — 남자 재성월과 여자 관성월이 동시에 드는 달(재회·연락 기운 겹침)
  const months = [];
  for (let i = 0; i < 12; i++) {
    const dt = new Date(t.getFullYear(), t.getMonth() + i, 15, 12);
    const a = monthlyLuck(p1, true, dt.getFullYear(), dt.getMonth() + 1), b = monthlyLuck(p2, false, dt.getFullYear(), dt.getMonth() + 1);
    if (a.lTags.some(x => x.includes("이성")) && b.lTags.some(x => x.includes("이성"))) months.push(`${dt.getMonth() + 1}월`);
  }
  return { c, daysSince, bond, sep, flow, days, top, recoveryDays, chance, final, level, months, todayN };
}

// ---------- 토정비결 괘 ----------
// 간지수 = 천간 선천수(갑기9 을경8 병신7 정임6 무계5) + 지지수 — 태세수·월건수·일진수가 같은 표를 쓴다.
// 지지수는 공개 조견표(갑자20·경자19 등 30개 값)에서 역산: 29/30 일치.
const TJ_GAN = [9, 8, 7, 6, 5, 9, 8, 7, 6, 5], TJ_JI = [11, 12, 10, 10, 13, 9, 9, 13, 12, 12, 13, 11];
const tjNum = gz => TJ_GAN[GAN.indexOf(gz[0])] + TJ_JI[JI.indexOf(gz[1])];
// p: calcPerson 결과, Y: 보고 싶은 해. 음력 생일(그해) 기준, 나이는 세는나이, 나머지 0 → 8·6·3
function tojeong(p, Y) {
  const [sy, sm, sd] = p.solarYmd.split("-").map(Number);
  const B = toKoreanLunar(sy, sm, sd), bm = Math.abs(B.m), bd = B.d;
  const age = Y - B.y + 1;
  const yearGZ = Lunar.fromYmd(Y, 1, 1).getYearInGanZhi();
  const mlen = koreanMonths(Y).find(x => x.m === bm).len;
  const t = fromKoreanLunar(Y, bm, Math.min(bd, mlen)), ymd = [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()];
  const mGZ = gzOfDay(...ymd).month, dGZ = getDayGZ(new Date(ymd[0], ymd[1] - 1, ymd[2], 12)).hanja;
  const up = (age + tjNum(yearGZ)) % 8 || 8, mid = (mlen + tjNum(mGZ)) % 6 || 6, low = (bd + tjNum(dGZ)) % 3 || 3;
  return { gwae: up * 100 + mid * 10 + low, up, mid, low, age, bm, bd, mlen, yearGZ, mGZ, dGZ, tY: tjNum(yearGZ), tM: tjNum(mGZ), tD: tjNum(dGZ) };
}

// ---------- 별자리 (서양 점성술 태양 별자리) ----------
const ZODIAC = [
  { name: "양자리", el: "불", from: [3, 21], to: [4, 19] },
  { name: "황소자리", el: "흙", from: [4, 20], to: [5, 20] },
  { name: "쌍둥이자리", el: "바람", from: [5, 21], to: [6, 21] },
  { name: "게자리", el: "물", from: [6, 22], to: [7, 22] },
  { name: "사자자리", el: "불", from: [7, 23], to: [8, 22] },
  { name: "처녀자리", el: "흙", from: [8, 23], to: [9, 22] },
  { name: "천칭자리", el: "바람", from: [9, 23], to: [10, 22] },
  { name: "전갈자리", el: "물", from: [10, 23], to: [11, 22] },
  { name: "사수자리", el: "불", from: [11, 23], to: [12, 21] },
  { name: "염소자리", el: "흙", from: [12, 22], to: [1, 19] },
  { name: "물병자리", el: "바람", from: [1, 20], to: [2, 18] },
  { name: "물고기자리", el: "물", from: [2, 19], to: [3, 20] }
];
// 대운 9개 [{gz, a(시작 나이, 세는나이)}] — gen 1 남자·0 여자
function daYunOf(p, gen) {
  const late = p.born.getYear() - p.termAt.getYear(); // 1월 1일 0시대 출생은 절기 비교용 시각이 전해라 나이가 한 살 많아진다
  return p.termAt.getLunar().getEightChar().getYun(gen).getDaYun(9).map(x => ({ gz: x.getGanZhi(), a: x.getStartAge() - late })).filter(x => x.gz);
}
function zodiacSign(y, m, d) {
  const md = m * 100 + d;
  for (const z of ZODIAC) {
    const a = z.from[0] * 100 + z.from[1], b = z.to[0] * 100 + z.to[1];
    const inRange = a <= b ? (md >= a && md <= b) : (md >= a || md <= b); // 염소자리 연 넘김
    if (inRange) return z;
  }
  return ZODIAC[9];
}
function zodiacCouple(z1, z2) {
  const same = z1.name === z2.name;
  const el = z1.el === z2.el ? (same ? "같은 별자리 — 자기 이해의 거울 같은 관계" : `같은 ${z1.el} 원소 — 감정의 온도가 비슷한 관계`)
    : ((z1.el === "불" && z2.el === "바람") || (z1.el === "바람" && z2.el === "불")) ? "불·바람 — 바람이 불을 살리는 시너지 관계"
    : ((z1.el === "흙" && z2.el === "물") || (z1.el === "물" && z2.el === "흙")) ? "흙·물 — 물이 흙을 비옥하게 만드는 보완 관계"
    : `${z1.el}·${z2.el} — 온도 차가 있으나 서로에게 배우는 관계`;
  const score = same ? 88 : z1.el === z2.el ? 80 : el.includes("시너지") || el.includes("보완") ? 74 : 58;
  return { score, text: el };
}

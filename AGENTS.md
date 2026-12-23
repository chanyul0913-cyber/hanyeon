# 합연(合緣) — 커플 사주·궁합 웹사이트

두 사람(남자=본인, 여자=상대)의 사주(四柱八字)를 계산해 **일주 기준 일별 속궁합·피크·합궁**을 보여 주는 비공개 정적 사이트.
`D:\AI로또` 사이트(luckylab)와 같은 구조·방식: 정적 HTML+CSS+JS, 로컬 라이브러리, PWA.

- 공개 주소: https://chanyul0913-cyber.github.io/hanyeon/
- 저장소: https://github.com/chanyul0913-cyber/hanyeon (main 브랜치, push하면 Pages 바로 배포)

## 파일 구조

| 파일 | 역할 | 수정 금지 |
|---|---|---|
| `js/vendor/lunar.js` | lunar-javascript 1.7.7(6tail, MIT) — 사주·만세력·대운 계산 라이브러리 | 예 |
| `js/vendor/astronomy.js` | astronomy-engine(MIT) — 서양 점성술 행성 위치 | 예 |
| `js/engine.js` | 사주 계산·십신·지지 관계·12운성·신살·궁합 스코어·합궁 엔진 + 개인 일운(`personDay`)·**일간 강약·공망**(`strength`·`gongmang` — calcPerson에 포함)·**시간대별 운세**(`hourLuck`·`coupleHours`)·**행운 요소**(`luckyOf`)·**택일**(`taekilScan` — 목적별 기준은 `TAEKIL` 표, 건제십이신·손 없는 날)·세운(`getYearGZ`·`yearToneSeries`)·공용 유틸(`josa`·`randN`) (UI 없음) | |
| `js/app.js` | 입력 폼·탭·localStorage·공유 링크 + **다중 프로필**(설정 창 상단 목록 — `hanyeon_saved`에 커플 최대 8쌍 저장·불러오기·삭제, 저장할 때 자동 등록·"➕ 지금 커플 저장") | |
| `js/chart.js` | 명반 탭 렌더링 (사주 8자·오행·십신·대운). 카드 빌더 `myeongbanCardHTML(p, gen)`은 이별·재회 상담에서도 재사용. 아래에 **두 사람 세운 비교 그래프**(`coupleSeriesHTML` — yearToneSeries 13년 겹쳐 보기 + 올해부터 함께 좋은 해) | |
| `js/couple.js` | 궁합 분석 탭 (일주×일주 고정 궁합 + 오행 비교 + **저장한 커플 비교표** `coupleCompareHTML` + 태어난 시간 모를 때 점수 범위 `hourRangeHTML` — 계산은 engine.js `hourRange`) | |
| `js/daily.js` | 일별 궁합 탭 (월 캘린더·피크·합궁·일 상세 모달) | |
| `js/western.js` | 서양 점성술: synastry + 트랜짓 일별 궁합(`dailyWestSync`) + 합궁·로또 판정(`lottoOf`·`westMoney`) + **투자 트랜짓**(`investSync` — 금성·목성·토성·명왕성, 정확한 각일수록 강하게 가중 + 달 `moon.mood` 시장 심리), planetPositions 공용화·캐시. 명왕성은 16일 격자 보간(`plutoElon` — 정밀 계산 40ms→캐시, 오차 0.05° 이내를 selftest가 대조). astronomy-engine 있을 때만 | |
| `js/luck.js` | 재물·애정운 탭 (두 사람 12개월 월운 ★, 계산은 engine.js `monthlyLuck`) + 오늘 탭의 **새해 운세 카드**(`newYearHTML` — 12월엔 다음 해, 1·2월엔 올해, 나머지 달엔 안 나옴) | |
| `js/tojeong.js` | 토정비결 탭 (144괘 원문·풀이 데이터, 괘 계산은 engine.js `tojeong`) | |
| `js/tarot.js` | 타로 탭 (78장 덱 — 메이저 22 + 마이너 56(`TAROT_SUITS`를 `TAROT`에 이어 붙임, 이름 표시는 `tarotName`), 그녀·그의 마음 3장 + 예/아니오(`renderTarotYN`) + 양자택일 5장·켈틱 크로스 10장(`TAROT_SPREADS`) + 오늘의 카드(자정까지 고정, `hanyeon_tarot_day`) + 기록·통계(`hanyeon_tarot_log`, 최근 60개) + 카드 조합 해석(`tarotInsight`)) | |
| `js/shinjeom.js` | 신점 탭 (오방기 뽑기 — 전체운 2깃발 + 월별 12깃발, 월운에 따라 가중 / 엽전점으로 전환 `setShinjeomMode`) | |
| `js/iching.js` | 신점 탭의 엽전점 — 척전법으로 주역 64괘(본괘·변효·지괘). 데이터 `GWAE64`는 [아래괘+위괘, 이름, 톤, 전체, 연애] 순서 | |
| `js/pickday.js` | 시간대별 운세·택일·**만남 준비**(`meetHTML` — 상대의 그날 천간 십신별 기분·대화·장소·피할 말 `MEET`)(상담 메뉴)·오늘의 행운(홈) 화면. 계산은 engine.js | |
| `js/consult.js` | 운세 상담 탭 (사람·날짜 선택 → 종합·심리·애정·연애·타로·재물·**주식**·건강·직업·주간·년간 11메뉴 아코디언 — engine.js `personDay` 등으로 계산, 날짜 clamp 1900~2100). 타로(타로운세 3장·이별 5장)는 tarot.js `drawTarotCards`(randN 난수)로 메뉴 열기·다시 뽑기·조건 변경 때마다 새로 섞고, 같은 조건의 다시 그리기에는 패 유지(`tarotSpread`). 종합에는 **십신 조합 해석**(천간·지지 십신 범주 15쌍 `COMBO` — 키는 ORDER 정렬 순서와 같아야 맞음), 주식운세는 `stockDay`(사주 재물×3+금성+느린 행성 배경(목성·토성·명왕성 합계를 ±4로 제한 — 한 각에 몇 달~몇 년 머물러 매일 같은 쪽으로 쏠리는 것 방지)+달 심리×1.5+판단 컨디션×1.5, 현물·파생 점수도 느린 행성은 ±2 이내, 임계 `STOCK_TH`·`SPOT_TH`·`DERIV_TH` 5,840일 분포 보정) + 7일 매매 타이밍 표, 이별·재회는 고른 날짜 기준(`breakupAnalysis` 4번째 인자 asOf), 년 운세는 **연간 리포트**(강약×세운·내년 비교·일지 충 달·12개월 표). 연애운세는 공통 속궁합(dailySync) + 고른 사람(나)·상대 각자의 personDay(이성 기운일·일지 합충·도화)를 함께 보여 남녀 결과가 달라야 한다 | |
| `js/month.js` | 운세 상담 **월별 보기** — `buildMonth`(종합·심리·애정·연애·재물·주식·건강·직업: 월주 풀이 `personMonth` + 하루하루 점수 달력 + 좋은 날·조심할 날)·시간대별 한 달 평균(`monthHours`)·주별 흐름(`monthWeeksHTML`)·고른 달부터 6개월 비교(`monthCompare`)·좋은 날을 휴대폰 달력에 넣기(`ST.monthTop` → transfer.js `icsConsult`)·오늘 탭의 '다가오는 좋은 날' 표(`homeBestHTML` — 2주 중 메뉴별 최고점, `openConsultFrom`으로 상담 열기). 하루 점수는 consult.js `consultRows`·`stockDay` 등 일별과 같은 계산. 메뉴별 좋음·조심 기준은 `MONTH_TOPIC`(8명×5달 분포로 보정), 하루용 문장은 `asMonth`가 달용으로 바꿈 | |
| `js/nature.js` | 운세 상담의 **타고난 성격·대운** 메뉴(`natureHTML`) — 일간·일지 십신(사랑)·월지 십신(일)·십신 분포·타고난 신살 풀이, 마음을 여는 법, 10년 대운 풀이(`daeunRead` — 흐름 3단계는 600명 분포 34·50·16%). 날짜와 무관. 명반 탭 위 단추(`#myeongbanNav`)로도 연다 | |
| `js/diary.js` | 하루 기록(오늘 탭·날짜 상세 창) — `hanyeon_diary`에 커플 이름별로 저장, 속궁합 점수와의 관계 판정 `diaryJudge`(좋았음·안 좋았음 각 8일 이상 + 차이가 오차 2배 초과일 때만 단정) | |
| `js/transfer.js` | 자료 옮기기(내보내기·가져오기 파일 — 가져온 값은 `cleanProfile`·`mergeData`로 다시 만들어 받음, id는 새로 부여)와 휴대폰 달력 파일(`icsText` — 택일 추천·이달 피크/위험, 이름은 넣지 않음) | |
| `js/selftest.js` | 자가 점검 (`await selfTest()` 콘솔) | |
| `tests/property-check.js` | 계산 불변식 전수 검증(Node 전용) — 지장간 본기·신살 표 완전성·60갑자 3년 연속·12운성 유니크·생극 일관·결정론·스캔 일치. `node tests/property-check.js` | |
| `tests/global-names.js` | 전역 이름 충돌 검사(Node 전용) — 두 js 파일이 같은 최상위 function/const 이름을 정의하면 실패. `node tests/global-names.js` | |

## 규칙

- 배포 후 JS/CSS를 수정하면 **index.html의 `?v=N` 버전을 올려야** 브라우저·서비스워커 캐시가 갱신된다 (Pages 캐시 10분).
- 개발 확인: 폴더에서 `python -m http.server 8890` → http://localhost:8890 (8790은 AI로또가 사용)
- 콘솔에서 `await selfTest()` → `ok: true`여야 함. 페이지 열 때 자동 실행은 주소에 `?selftest`를 붙였을 때만.
- 렌더링은 보이는 탭만(`renderAll()` = 현재 탭, `switchTab`이 열 때 그림). 새 탭을 추가하면 `renderAll`의 표(R)와 `switchTab` 해시 정규식에 등록. 렌더 중 오류는 `renderAll`이 탭 상단에 ⚠ 오류 카드로 표시하고(성공 렌더마다 정리) 콘솔에 기록한다.
- 달·연도 이동은 lunar.js 안전 범위로 clamp: 일별 캘린더 1900~2100, 월운·토정·신점 연도 1901~2099 (`moveMonth`·`moveYear` — 밖으로 나가면 이동 자체를 막음).
- 서비스 워커: 페이지(HTML)는 네트워크 우선, js·css는 `?v=N` 정확 일치 캐시. **설치 시 index.html에서 `?v=N` URL을 파싱해 워밍**하므로 sw.js에 자산 목록을 따로 관리하지 않는다. js·css 내용을 바꿨으면 `?v=N`을 올리고 `sw.js`의 `CACHE` 이름도 올린다.
- **저장 공간 오리진 공유 주의 (2026-11-20 실제 버그 수정)**: github.io에서 luckylab(/luckylab/)과 같은 오리진을 공유한다 — localStorage·Cache Storage가 사이트 경로가 아니라 오리진 단위로 저장된다. 따라서 ① sw.js activate는 **`hanyeon-` 접두사 캐시만** 삭제해야 하고(luckylab의 `robunso-*` 캐시를 지우면 다른 사이트의 오프라인 기능이 깨짐) ② localStorage 키는 `hanyeon_` 접두사를 유지하고 ③ `caches.keys()`·localStorage 전체 순회/삭제 코드를 추가하지 않는다.
- **전역 이름 충돌 주의 (2026-11-22 실제 버그)**: 모든 js가 한 전역에 올라가 같은 최상위 이름을 두 파일에서 정의하면 뒤 파일이 조용히 덮어쓴다(consult.js `drawTarot`이 타로 탭 것을 덮어써 카드가 안 나왔음). 새 전역 함수를 만들면 `node tests/global-names.js`로 확인.
- 사주 계산은 오직 `js/engine.js`를 통해서만 — 개별 파일에서 직접 lunar.js 호출 금지. 계산 파일(engine·western·selftest)은 UI 파일(app.js)의 함수를 쓰지 않는다(공용 유틸 `josa`·`randN`은 engine.js, `esc`만 app.js). Node에서도 돌아야 하므로 window 의존은 라이브러리 노출(Solar·Lunar·LunarYear·Astronomy)만.
- 일진(`getDayGZ`)은 lunar.js가 아니라 60일 주기 산수로 계산한다(속도 — 1년 스캔의 병목이었음). selftest가 1900~2100 표본을 lunar.js와 대조하므로 바꾸면 selftest로 확인.
- 궁합 분석 탭의 향후 1년 계산은 화면을 먼저 그린 뒤 `setTimeout`으로 채운다(`YEAR_CACHE`로 같은 날 재사용).
- 서울 태양시 보정은 `solarCorr`(engine.js) — 보통 30분, 서머타임(1948~51·1987~88) 90분, 표준시가 127.5°였던 1954~61년 0분(여름 60분). 값은 브라우저 표준시 자료(Asia/Seoul)에서 얻는다.
- 시간을 모르면 시주를 계산하지 않는다(12:00 가정 표시 없이 `시주: 모름`).
- 비밀번호 잠금 없음(사용자 요청으로 제거). 생년월일은 각 브라우저 localStorage에만 저장.
- **그림문자**: 유니코드 13 이후 것(예: 동전·요술봉)은 윈도우 10 등에서 깨져 보이므로 쓰지 않는다(2026-12-22).
- **개인 하루 점수**(`personDay`)는 원점수를 2.3배로 펴서 5단계가 모두 나오게 보정했다. 가중치를 바꾸면 1년 분포를 다시 확인(selftest가 4단계 이상인지 검사).
- **출생 시각**: `p.born`(양력으로 바꾼 한국 시계 시각 — 대운·나이)과 `p.birthAt`(그 순간의 Date — 행성 계산)만 쓴다. `p.profile`의 연월일은 음력일 수 있으니 계산에 쓰지 않는다. 시각 셈은 UTC로만 하고 `new Date(년,월,일,시)`를 쓰지 않는다 — 해외에서 열면 결과가 달라진다(2026-12-22 실제 버그).
- **상담 제목·조언의 판정은 하나로**: 심리·애정·재물·건강·직업은 그 메뉴 점수를 `MONTH_TOPIC` 기준으로 나눠(`lvOf`·`headOf`) 제목·조언·월별 달력이 같은 판정을 쓴다. 제목에 종합 점수(`pd`)를 넣지 않는다.
- **상담 조언의 반복 방지**: 조언 뒤에 그날 천간 십신별 한마디(`SS_TIP`, 7메뉴 × 10개)를 붙여 이틀 연속 같은 조언이 나오지 않는다. 월별 보기와 재물·애정운 탭(luck.js)에도 쓰이므로 '오늘·하루·날'을 넣지 않는다.
- **운세 상담 월별 보기**: 달을 따로 기억하지 않고 `ST.consult.date`의 달을 쓴다(`mode: "month"`) — 날짜가 바뀔 때 `checkDay`가 그대로 맞는다. 상담 문장(`SS_DAY`·`WS_DAY` 등)이나 풀이 줄의 점수를 바꾸면 월별에도 그대로 나오므로 '날·하루' 표현이 `asMonth`를 거쳐도 자연스러운지 확인한다.
- **년 운세 문장**: 하루용 문장(`SS_DAY`·`REL_DAY`)을 한 해 풀이에 쓸 때는 `asYear`(consult.js)를 거친다. 이 표의 문장을 바꾸면 selftest가 하루용 표현이 남는지 검사한다.
- **두 사람 결과가 똑같이 나오지 않게**: 용신·그날 일진 하나로만 정하는 값은 용신이 같은 커플에게 전부 같게 나온다(2026-12-23 실제 버그 — 오늘의 행운, 가상 커플의 28%). 사람별 화면을 새로 만들면 용신이 같은 두 사람으로도 비교한다. 행운 요소는 바탕색 계열·피할 색만 용신, 색조·음식은 그날의 십신 갈래, 포인트 색은 모자란 오행, 띠·방향은 내 일지·년지·천을귀인과 그날의 합으로 정한다(selftest가 검사).
- **근거 줄**은 `scoreRow`(consult.js)로만 그린다. 점수가 0이면 설명 줄로 보고 숫자를 숨긴다.
- **파일을 못 받았을 때**: js 파일을 하나라도 못 받으면 index.html의 `#loadErr` 막대가 '다시 열기'를 안내한다. app.js가 없어도 떠야 하므로 이 코드는 index.html에 직접 두고, 다른 `<script src>`보다 앞에 둔다.
- **이별 상담 판정**(`breakupAnalysis`)은 가상 커플 300쌍 분포로 보정(회복 35%·시간 40%·약함 25%). 점수 식을 바꾸면 분포를 다시 확인.
- **화면 폭 점검**: 화면을 바꾸면 폭 320·375에서 넘침뿐 아니라 '…'로 잘린 글자와 한 자씩 세로로 선 글자도 본다(2026-12-22 — 달력 칸과 년 운세 표가 375에서도 읽히지 않았는데 넘침만 재서 놓쳤음). 열이 많은 표 대신 `.reason` 칸을 쓴다.
- **뒤로 가기**: app.js `syncBack`·`onBack`이 방문 기록 깊이(`history.state.d`)를 화면 깊이(다른 탭 +1, 창 +1)에 맞춘다 — 뒤로 가기는 창 닫기 → 오늘 탭 → 앱 나가기 순서. 새 창은 `.modal`로 만들고 `hidden`으로 여닫으면 저절로 적용된다. `history.replaceState`를 쓸 때 `history.state`를 지우지 않는다(공유 링크 처리 제외).
- **흐린 글자 금지**: 글자가 있는 칸을 `opacity`로 흐리게 하지 않는다. 덜 중요한 글은 `--sub` 색까지만(배경과 밝기 차이 4.5배 이상), 달력에서 표시할 것이 없는 날은 `off`(읽히고 눌림), `dim`은 날짜 없는 빈칸에만 쓴다.
- **누르는 줄·칸**(div·span)에는 `role="button" tabindex="0"`을 붙인다 — app.js가 엔터·스페이스를 눌림으로 바꿔 준다.
- **밖에서 온 자료**(공유 링크·가져오기 파일)는 `cleanProfile`·`mergeData`를 거친 뒤에만 저장한다. 저장 목록은 8쌍이 차면 새 저장을 막고 알린다(오래된 것을 지우지 않음).
- **개인정보 금지**: 이 저장소는 공개이고 문서(.md)·시험 파일까지 사이트 주소로 열린다. 사용자와 상대의 실제 이름·생년월일·사주 여덟 글자·사연을 코드·시험·문서·커밋 글에 쓰지 않는다. 시험에는 지어낸 날짜를 쓴다(2026-12-22 실제 노출).
- **공유 버튼**은 먼저 무엇을 보낼지 묻는다 — `shareSite`(주소만)가 기본, `shareLink`(이름·생년월일 포함)는 경고와 함께. 묻지 않고 개인정보 링크를 복사하게 되돌리지 않는다.
- **저장 자료를 자동으로 지우지 않는다**: 계산·불러오기가 실패해도 localStorage 값은 그대로 두고 안내만 한다(2026-12-22 실제 버그 — engine.js를 못 받으면 생년월일이 지워졌음). 저장 실패는 조용히 넘기지 말고 알린다.
- **음력·절기는 한국 기준**: lunar.js의 음력과 절기 시각은 중국 표준시 기준이라 그대로 쓰지 않는다. 음력은 `toKoreanLunar`·`fromKoreanLunar`·`koreanMonths`(차이 나는 달 표 `KL_LATE`·`KL_NAME`), 하루의 월건·태세는 `gzOfDay`, 사람의 년주·월주와 대운은 `termAt`(실제 순간)로 구한다. `getLunar().getMonth()/getDay()`를 새로 쓰지 않는다(2026-12-22 실제 버그 — 1988·1997년 설날, 2012·2017년 윤달이 틀렸음).
- **대운**은 `daYunOf`(engine.js)로만 구한다(1월 1일 0시대 출생의 나이 보정 포함). **별자리**는 태양의 실제 위치로 정하고, 날짜표 `zodiacSign`은 astronomy.js가 없을 때만 쓴다.
- **날짜가 바뀔 때**: 앱을 켜 둔 채 다음 날이 되면 app.js `checkDay`가 '오늘'을 보던 화면(상담 날짜·달력 달·연도)을 새 날짜로 옮긴다. 오늘 날짜를 `ST`에 기억하는 화면을 새로 만들면 여기에도 추가한다.
- **새 버전 알림**: `watchUpdate`(app.js)가 앱을 다시 볼 때(10분에 한 번까지) sw.js를 확인하고, 새 버전이 받아지면 `#newVer` 막대를 띄운다. sw.js의 `CACHE` 이름을 올려야 알림이 뜬다.
- **오프라인 시험**: 로컬 주소에서는 서비스 워커를 자동 등록하지 않으니 콘솔에서 `navigator.serviceWorker.register("sw.js")` → 서버 끄기 → 새로 열기로 확인하고, 끝나면 등록과 `hanyeon-` 캐시를 지운다.
- 커밋: 작업 단위마다 한국어 한 줄 요약 커밋.
- **세션 종료 인수인계 (2026-11-18 사용자 지시 — 말하지 않아도 항상 적용)**: 작업을 끝낼 때마다 사용자가 묻지 않아도 ① 모든 변경 커밋·push(작업 트리 비움) ② 이 파일의 파일 구조·규칙이 최신인지 확인·갱신 ③ `작업기록.md`에 날짜별 기록(한 일·검증 결과·남은 과제) ④ `STATE.md`(현재 위치·다음 할 일 절차) 갱신. 다음 세션(Claude Code 포함)은 `CLAUDE.md`→이 문서→`STATE.md`만 읽고 바로 이어서 작업할 수 있어야 한다.

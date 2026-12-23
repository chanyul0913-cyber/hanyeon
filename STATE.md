# STATE — 합연(合緣) 현재 상태

> 이 문서는 "지금 프로젝트가 어디에 있는지"를 담는 살아있는 문서다. **세션을 마칠 때마다 최신으로 갱신**한다.
> 규칙·파일 구조는 `AGENTS.md`, 세션별 작업 이력은 `작업기록.md`를 본다.

최종 갱신: 2026-12-23 (Claude Code)

- 배포: https://chanyul0913-cyber.github.io/hanyeon/ (main push → GitHub Pages 자동 배포, 캐시 최대 10분)
- 로컬: `python -m http.server 8890` → http://localhost:8890
- 최신 커밋: `git log -1` 참고 — 오늘의 행운을 사람별로 계산, 만남 준비 메뉴
- 캐시 버전: sw CACHE `hanyeon-v92` / index `?v` — engine 50 · app 54 · chart 29 · couple 26 · daily 39 · western 43 · luck 25 · tojeong 38 · tarot 38 · shinjeom 36 · iching 1 · pickday 4 · diary 1 · transfer 3 · month 5 · nature 1 · consult 40 · selftest 54 · style 22

## 현재 위치

- 탭 10개 모두 안정: 오늘 / 운세 상담(아코디언 UX, 17메뉴 — 타고난 성격·대운·만남 준비·시간대별·택일·이별·재회·새 인연 시기·주식 포함, 일별·월별 전환) / 일별 궁합(사주+서양합궁+로또 통합 캘린더) / 재물·애정운 / 토정비결 / 신점(오방기·엽전점) / 타로 / 명반 / 궁합 분석 / 서양 점성술
- 검증 상태: Node `selfTest()` ok:true · 브라우저 10탭 오류 0 · 로컬 휴대폰 폭(375) 10탭·상담 15메뉴·타로 7종 넘침 0(2026-12-22)
- 사용자 실제 프로필은 각 브라우저 localStorage에 있음(저장소에 없음 — 개인정보 미포함)

## 다음 할 일 절차 (이어받는 세션용)

1. `git pull --ff-only` → `python -m http.server 8890` → http://localhost:8890 로컬 확인
2. 콘솔 `await selfTest()` → `ok: true` 확인 (자동 실행은 `?selftest` 붙였을 때만) + `node tests/property-check.js` · `node tests/global-names.js`
3. js/css 내용 수정 시 → index.html `?v=N` +1 → `sw.js` CACHE 이름 +1 → 커밋·push(자동 배포)
4. 새 탭 추가 시 → index.html(버튼·section) + `renderAll`의 R 표 + `switchTab` 해시 정규식
5. 남은 과제: 없음 — 사용자의 새 요청을 받으면 AGENTS.md 규칙대로 진행

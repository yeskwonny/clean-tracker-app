# 청소/교체 트래킹 서비스: 기술 및 구조 계획

## Context
물 필터, 베개커버처럼 잊기 쉬운 청소·교체 주기를 챙겨주는 새 서비스 (routine-tracker와 별개, 새 폴더).
흐름: AI가 라이프스타일 파악 → 맞춤 리스트 + 기본 주기 생성 → 체크 안 하면 알림.
여러 사람이 쓰는 서비스로 결정 (로그인, 유저별 데이터 필요).

## 추천: 앱으로 간다 (Expo / React Native)
- 이 서비스의 핵심 가치는 "알림". 웹(PWA)은 iOS에서 홈 화면 추가를 해야만 푸시가 와서, 일반 사용자는 대부분 놓침.
- Expo는 React/TypeScript 그대로 사용, iOS/Android 동시, 웹도 덤으로 가능.
- 로컬 알림(expo-notifications)으로 기기에서 직접 예약 가능 → 초기엔 푸시 서버 없이도 동작.

## 스택
| 영역 | 선택 | 이유 |
| --- | --- | --- |
| 앱 | Expo (React Native, TS, expo-router, NativeWind, Reanimated) | 알림, 크로스플랫폼 |
| 백엔드/DB/로그인 | Supabase (Postgres + Auth + Edge Functions) | 서버 직접 안 만들어도 됨, 애플/구글 로그인 |
| AI | Claude API (claude-haiku-5-5, structured output) | Edge Function에서 호출해 API 키를 앱에 노출 안 함 |
| 알림 | 1단계 로컬 알림, 2단계 Expo Push + 매일 cron(Supabase) | 미완료 리마인드/재알림 |

## AI 온보딩 설계
- 짧은 설문 5~8개 (방/욕실 수, 반려동물, 정수기·공기청정기·에어컨 유무, 침구 수, 알레르기, 가구원 수) 를 탭으로 받고, AI는 그 답을 바탕으로 리스트 생성.
- AI가 아이템을 지어내지 않게: 미리 만든 "항목 카탈로그"(이름, 카테고리, 기본 주기, 조건)를 주고, AI는 그중 고르고 주기를 조정 + 이유 한 줄 + 필요하면 커스텀 항목 추가.
- 출력은 JSON 스키마로 고정: `[{catalogId|name, cycleDays, reason, roomId}]`.
- 사용자가 확인 화면에서 수정/삭제 후 저장.

## 데이터 모델 (Supabase)
- `profiles` (user_id, 설문 답변 jsonb, timezone, 알림 시간, 먼지 말투 on/off)
- `rooms` (id, user_id, type, label, 배치 순서)
- `catalog_items` (id, name, category, room_type, default_cycle_days, conditions)
- `user_items` (id, user_id, room_id, name, cycle_days, last_done_at, next_due_at, snoozed_until)
- `completions` (item_id, done_at) → 기록/되돌리기
- Row Level Security로 유저별 데이터 분리.

## 디자인 (확정)
- 무드: 차분한 미니멀. 흰 배경, 넓은 여백, 포인트 색은 완료 초록 하나.
- 컨셉: "우리 집 지도". 홈은 할 일 목록이 아니라 방 배치도.
- 캐릭터: "먼지 뭉치" (솜털 가닥 스타일: 회색 동그라미 몸통 + 삐죽한 가닥 + 점 눈 두 개). "몰래 눌러앉으려는 귀여운 불청객". 1차부터 포함. 1차는 정지 SVG(Figma 제작) + Reanimated, 이후 Rive로 교체 가능.
- 단순화 규칙: ① 방 타일은 전부 흰색, 상태는 먼지로만 ② 방마다 먼지 한 마리 + 숫자 배지 ③ 먼지 말투는 온보딩과 알림에만, 화면당 한 줄.
- 화면 5개 (로그인은 온보딩 앞):
  1. 온보딩: 먼지 한 줄 안내 + 방 개수 스테퍼 + "집에 있는 것" 칩 선택
  2. AI 배치 검토: "23개를 챙길게요", 방별 개수 목록, 항목 탭해 주기 수정/빼기
  3. 홈 지도: 방 타일 배치, 밀린 방에 먼지 + 숫자
  4. 방 상세: 밀린 항목 앞에 먼지, 먼지 탭 = 완료, 길게 누르면 미루기. 완료는 별도 페이지 없이 그 줄에서 먼지가 작아지며 반짝(약 0.3초) → 체크, 하단 토스트 "베개커버 완료, 다음은 12월 21일 · 되돌리기"
  5. 알림 설정: 하루 1회 방 단위 요약 (먼지 말투, 알림에서 바로 했어요/내일), 요약 시간, 밀린 방 재알림, 먼지 말투 토글

## 단계
1. 새 폴더 생성 + Expo 프로젝트 초기화, Supabase 프로젝트 연결, 로그인.
2. 항목 카탈로그 시드 (약 40~60개, 방 타입별).
3. 온보딩 화면 + Edge Function(Claude 호출) + AI 배치 검토 화면.
4. 홈 지도 + 방 상세 + 인라인 완료/되돌리기, 다음 날짜 계산.
5. 먼지 캐릭터 SVG 에셋 + 완료 애니메이션.
6. 로컬 알림 예약 → 이후 서버 푸시 + 밀린 방 재알림.

## Verification
- Expo Go로 실기기 실행: 온보딩 → AI 배치 → 홈에 먼지 표시 → 먼지 탭 완료 → 되돌리기 → 주기 1일 항목으로 알림 수신 확인.
- Edge Function에 샘플 설문 넣고 JSON 스키마대로 나오는지 테스트.
- 두 계정으로 로그인해 데이터 분리(RLS) 확인.

## 진행 상황 (2026-12-19)
- 폴더: `~/Desktop/side-projects/clean-tracker-app` (예전 웹 버전 `clean-tracker`와 별개).
- 완료: Expo SDK 58 초기화, Supabase 연결(.env), 이메일 6자리 코드 로그인 화면 + 로그인 안 하면 홈 접근 차단. 앱 UI는 영어로 결정.
- 애플/구글 로그인은 출시 전에 추가.

## 로그인 방식 결정 (2026-12-19)
- 문제: 무료 플랜 + 2026-06-03 이후 생성 프로젝트라 기본 메일로는 이메일 템플릿 수정 불가 → 6자리 코드 메일을 못 보냄. 기본 메일은 시간당 2통, 팀 멤버 이메일로만 발송.
- 결정: 개발 중에는 이메일 + 비밀번호 로그인 (2026-12-19 완료: 가입/로그인/로그아웃 시뮬레이터 확인, Confirm email 꺼짐. 대시보드에서 Sign In / Providers 페이지 맨 위 User Signups 영역에 있음), Supabase에서 Confirm email 끔. 코드 로그인 코드(`sendEmailCode`, `verifyEmailCode`)는 지우지 않고 남겨둠.
- 출시 전 필수: 도메인 구매 → Resend 등 SMTP 연결 → 템플릿에 `{{ .Token }}` → 코드 로그인으로 복귀 → **Confirm email 다시 켜기** (꺼져 있으면 아무 주소로나 가입 가능) → 애플/구글 로그인 추가.

## 다음 시작점
1. AI 설문 질문 5~8개 + 항목 카탈로그 40~60개 초안.

## 확인 필요
- 새 프로젝트 폴더 위치/이름 (예: ~/Desktop/side-projects/clean-tracker).
- 파일 생성 전 사용자 OK 받기 (메모리 규칙).

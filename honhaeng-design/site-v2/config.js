// 실제 DB 접속 값. 화면에 넣어도 되는 공개 키만 넣는다(service_role, secret 키 금지).
// 읽을 수 있는 범위는 DB의 읽기 규칙이 정한다.
window.HH_DB={"url": "https://mgbohpmevohvjyyfegeg.supabase.co", "key": "sb_publishable_waq_Js_MkR-LmM_IPGDllA_yVkPl9sa"};
// 변경금지(3유형) 사진은 자르거나 글, 도형을 얹지 않고 사진 그대로 보여 준다. true로 바꾸면 다른 표지처럼 꾸민다.
window.HH_DECORATE_TYPE3=false;
// 코스에 "예시 후기"를 보여 준다. 공개 전에 false로 바꾼다.
window.HH_SAMPLE_REVIEWS=true;
// 방문 분석 번호(혼행 전용). 비워 두면 묻지도, 불러오지도 않는다. 동의를 묻고 불러오는 일은 consent.js가 한다.
window.HH_GA4_ID="G-LFPG4V57DS";
window.HH_CLARITY_ID="1017hx1j4zm";
/* "여행 중"의 "여행 날 화면 미리 보기" 단추. 지인 테스트 동안만 켜고, 정식으로 열 때 false로 바꾼다 */
window.HH_TRY_LIVE=true;
/* 로그인. false 끔, "test" 주소 뒤에 ?login=1을 붙여 연 기기에서만 켬(?login=0이면 다시 끔), true 모두에게 켬.
   약관의 운영자 이름과 연락처를 채우고 법률 검토를 마치기 전에는 true로 바꾸지 않는다 */
window.HH_LOGIN="test";
/* 카카오맵 JavaScript 키. 화면에 넣어도 되는 공개 키이고, 카카오에 등록한 사이트 주소에서만 쓸 수 있다.
   REST API 키와 어드민 키는 넣지 않는다. 비우면 오픈스트리트맵으로 그린다 */
window.HH_KAKAO_KEY="b21d1908861f3071fbb7f10f52692d4a";

# session-label-band

상태줄 바로 위에 현재 세션 이름을 색 배지로 보여줍니다 (상태줄 스크립트가 session-labels/<세션 id>.json 을 읽어 그립니다). 여러 터미널에서 Claude를 동시에 쓸 때 어느 세션인지 한눈에 구분하기 위한 mod입니다.

- 기본 이름: 세션에서 처음 보낸 프롬프트 (40자까지)
- 이름 지정: `/session-label <이름>` (빈 값이면 이름과 색을 지움)
- 세션별 색: 이름 끝에 색을 붙입니다. `/session-label 서버작업 레드`는 이름 "서버작업"에 빨강, `/session-label 레드`는 이름 "레드"에 빨강입니다.
- 쓸 수 있는 색: red, blue, green, yellow, purple, orange, pink, cyan, `#RRGGBB`. 한글 이름(레드/빨강, 블루/파랑, 그린/초록, 옐로/노랑, 퍼플/보라, 오렌지/주황, 핑크/분홍, 시안/청록/하늘)도 인식합니다.
- 색을 붙이지 않으면 이 세션에 정한 색을 유지하고, 한 번도 정하지 않았으면 설정의 프리셋을 씁니다.
- 프리셋: 설정의 `preset`에서 6개 중 선택, 또는 `Custom`으로 `bg`/`fg`에 #RRGGBB 값 입력
- `/session-label`은 기본 `/rename`과 `/color`도 함께 실행해 프롬프트 바와 탭 제목을 맞춥니다.
- `/clear`를 해도 이름과 색을 유지합니다. 새 세션 id로 라벨 파일을 다시 쓰고 `/rename`과 `/color`도 다시 겁니다. Claude Code를 종료하면 유지되지 않습니다.

배지를 그리려면 상태줄 스크립트에 `session_badge`가 있어야 합니다. 상위 폴더의 `statusline/statusline.py`와 README를 참고하세요.

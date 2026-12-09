# 다른 PC 설치 안내 (AI 에이전트용)

이 문서는 이 폴더(`terminal-label`)를 복사해 온 PC에서, AI 에이전트(Claude Code 등)가 처음부터 설치를 진행하기 위한 안내입니다. 이 문서 하나만 읽고 진행할 수 있게 썼습니다. 동작 원리가 더 필요하면 `README.md`를 읽으세요.

## 목표

여러 터미널에서 Claude Code를 동시에 쓸 때 세션을 구분할 수 있도록, 세션 이름을 상태줄 위에 색 배지로 표시합니다.

완료된 상태는 다음과 같습니다.

- Claude Code 화면 하단 상태줄 영역에 세션 이름이 색 배경 배지로 보인다.
- `/session-label 서버작업 레드`를 실행하면 2초 안에 배지가 "서버작업", 빨간색으로 바뀐다.

## 구성 요소

배지는 두 부분이 함께 만듭니다. 둘은 독립적이어서 1번만 설치해도 기본 동작은 합니다.

| # | 구성 요소 | 파일 | 역할 |
|---|---|---|---|
| 1 | 상태줄 스크립트 | `statusline/session_badge.py` | 배지를 그립니다. 이름은 라벨 파일에서 읽고, 없으면 Claude Code 자체 세션 이름(`/rename`, `claude -n`, 자동 제목)을 씁니다. |
| 2 | mod | `session-label-band/` | `/session-label` 명령, 첫 프롬프트로 자동 이름, 세션별 색. 이름과 색을 라벨 파일(`<설정 폴더>/session-labels/<세션 id>.json`)에 씁니다. |

`statusline/statusline.py`는 원래 PC에서 쓰는 token-guard용 상태줄의 사본입니다. token-guard가 설치된 PC에서만 씁니다(아래 1단계의 경우 B).

## 지켜야 할 것

- `settings.json`을 통째로 덮어쓰지 않습니다. 먼저 읽고, 필요한 키만 고칩니다.
- 이미 상태줄(`statusLine`)이 설정되어 있으면 사용자에게 묻지 않고 교체하지 않습니다.
- 파일을 덮어쓰기 전에는 백업을 만듭니다.
- 조직 보안 플러그인(`cc-plugin-sec-default`)이나 관리 설정을 우회하려 하지 않습니다. 아래 "알려진 제약"을 참고하세요.
- 사용자가 요청하지 않으면 이 폴더에서 git 커밋이나 푸시를 하지 않습니다. 이 폴더 전체가 하나의 git 저장소이고, origin은 GitHub 저장소(`https://github.com/dagachy/terminal-label.git`)입니다.
- 상태줄은 터미널 화면에만 그려지므로 에이전트가 직접 볼 수 없습니다. 화면 확인은 사용자에게 요청합니다.

## 0단계: 사전 확인

진행 전에 다음을 확인하고, 결과를 기억해 둡니다.

1. **이 폴더의 절대 경로.** 이하 `<폴더>`로 표기합니다.
2. **Python 3 실행 명령.** `python --version`, 안 되면 `python3 --version`이나 `py --version`을 시도합니다. 이하 `<python>`으로 표기합니다. Python이 없으면 사용자에게 설치를 요청하고 멈춥니다.
3. **Claude Code 버전.** `claude --version`. 원래 PC는 2.1.322입니다. mod는 hooks module(`hooks/register.tsx`) 방식이라 오래된 버전에서는 로드되지 않을 수 있습니다. 3단계의 `claude plugin validate`가 실패하면 버전을 의심합니다.
4. **설정 폴더.** 환경 변수 `CLAUDE_CONFIG_DIR`가 있으면 그 경로, 없으면 홈 폴더의 `.claude`입니다. 이하 `<설정 폴더>`로 표기합니다.
5. **현재 상태줄 설정.** `<설정 폴더>/settings.json`을 읽어 `statusLine` 키가 있는지, 있으면 `command`가 무엇인지 봅니다.

## 1단계: 상태줄 스크립트 연결

5번 확인 결과에 따라 한 가지를 고릅니다.

### 경우 A: `statusLine`이 없다

`settings.json`에 다음을 추가합니다. `<python>`과 `<폴더>`를 실제 값으로 바꾸고, 경로 구분자는 `/`를 씁니다.

```json
"statusLine": {
  "type": "command",
  "command": "<python> -X utf8 \"<폴더>/statusline/session_badge.py\"",
  "refreshInterval": 2
}
```

### 경우 B: token-guard 상태줄을 쓰고 있다

`command`가 `token-guard/scripts/statusline.py`를 가리키는 경우입니다.

1. 그 파일을 백업합니다.
2. 그 파일에 이미 `session_badge` 함수가 있는지 확인합니다. 있으면 `<폴더>/statusline/statusline.py`와 비교해 다른 부분만 맞춥니다.
3. 없으면 통째로 덮어쓰지 말고, `<폴더>/statusline/statusline.py`에서 `DEFAULT_BADGE`, `_rgb`, `session_badge`와 `main` 안의 배지 출력 부분을 옮겨 넣습니다. 그 PC의 token-guard 버전이 원래 PC와 다를 수 있기 때문입니다.
4. `settings.json`의 `statusLine`에 `"refreshInterval": 2`를 추가합니다.

### 경우 C: 다른 상태줄을 쓰고 있다

`statusLine`은 하나만 둘 수 있습니다. 사용자에게 다음 중 어느 쪽으로 할지 묻습니다.

- 기존 상태줄을 유지하고 배지를 그 위 줄에 추가한다 (권장). 기존 스크립트가 Python이면 `session_badge.py`의 `session_badge` 함수를 옮겨 넣고, 기존 출력 앞에 배지 한 줄과 줄바꿈을 붙입니다. Python이 아니면 그 언어로 같은 일을 하도록 옮깁니다: 표준 입력 JSON의 `transcript_path`, `session_id`, `session_name`을 읽어 배지 한 줄을 출력합니다.
- 기존 상태줄을 `session_badge.py`로 교체한다. 이 경우 경우 A와 같습니다.

### 1단계 검증

스크립트를 직접 실행해 배지가 나오는지 봅니다. bash 기준입니다.

```bash
echo '{"transcript_path":"C:/x/projects/p/a.jsonl","session_id":"none","session_name":"test"}' | <python> -X utf8 "<폴더>/statusline/session_badge.py"
```

기대 결과: ` test `가 색 배경으로 출력됩니다(이스케이프 문자 `ESC[48;2;51;65;85m`로 시작). `session_name`을 빼고 실행하면 아무것도 출력되지 않아야 합니다. 두 경우 모두 종료 코드는 0입니다.

경우 B나 C라면 실제로 연결한 스크립트에 같은 입력을 넣어 확인합니다.

그다음 사용자에게 요청합니다: 새 Claude Code 세션을 열어 프롬프트를 하나 보낸 뒤 `/rename 테스트`를 실행하고, 상태줄 영역에 "테스트" 배지가 보이는지 확인해 달라고 합니다. 여기까지 되면 1번 구성 요소는 끝입니다.

## 2단계: mod 설치

색과 `/session-label` 명령이 필요할 때 진행합니다. 사용자가 1단계로 충분하다고 하면 건너뜁니다.

1. 먼저 검증합니다.

   ```
   claude plugin validate "<폴더>/session-label-band"
   ```

   `hooks/hooks.json` 항목에 `./register.tsx hooks: session.end, session.start, prompt.submit, classic.UserPromptSubmit, command.run{command=session-label}, turn.complete`가 나오면 정상입니다. 작성자 정보, LICENSE, 아이콘에 대한 경고는 무시해도 됩니다.

2. 폴더를 마켓플레이스로 등록하고 user 범위로 설치합니다.

   ```
   claude plugin marketplace add "<폴더>/session-label-band"
   claude plugin install session-label-band@session-label-local --scope user
   ```

3. `claude plugin list`에 `session-label-band@session-label-local`이 enabled로, `Read from:`이 `<폴더>/session-label-band`로 나오는지 확인합니다.

이 방식은 폴더에서 직접 읽습니다. 설치 후 폴더를 옮기거나 지우면 mod가 로드되지 않습니다. `settings.json`의 `env.CLAUDE_CODE_PLUGIN_DIRS`에 같은 폴더를 넣지 않습니다. 설치와 함께 쓰면 이중으로 로드됩니다.

### 2단계 검증

사용자에게 요청합니다. 새 세션을 열거나 `/reload-plugins`를 실행한 뒤 다음을 해 달라고 합니다.

1. `/session-label 서버작업 레드`를 실행한다. 응답이 `세션 이름: 서버작업 (색: red)`인지 본다.
2. 2초 안에 배지가 "서버작업", 빨간 배경으로 바뀌는지 본다.
3. `/clear`를 실행하고, 몇 초 안에 배지가 다시 "서버작업", 빨간 배경으로 나오는지 본다.

에이전트가 직접 확인할 수 있는 것: `<설정 폴더>/session-labels/` 아래에 그 세션 id 이름의 json이 생기고 내용이 `{"name":"서버작업","bg":"#DC2626","fg":"#FFFFFF"}`인지 봅니다. `/clear` 뒤에는 같은 내용의 json이 새 세션 id 이름으로 하나 더 생깁니다.

## 사용법 (사용자에게 알려 줄 내용)

| 입력 | 이름 | 배지 색 |
|---|---|---|
| (첫 프롬프트) | 프롬프트 앞 40자 | 프리셋 |
| `/session-label 서버작업` | 서버작업 | 이 세션에 정한 색 유지 (없으면 프리셋) |
| `/session-label 서버작업 레드` | 서버작업 | 빨강 |
| `/session-label 레드` | 레드 | 빨강 |
| `/session-label 서버작업 #FF8800` | 서버작업 | 지정한 hex |
| `/session-label` | 지움 | 지움 |

쓸 수 있는 색은 red, blue, green, yellow, purple, orange, pink, cyan과 `#RRGGBB`입니다. 한글 이름(레드/빨강, 블루/파랑, 그린/초록, 옐로/노랑, 퍼플/보라, 오렌지/주황, 핑크/분홍, 시안/청록/하늘)도 인식합니다. mod 없이 1단계만 설치했다면 `/rename <이름>`으로 기본 색 배지만 씁니다.

`/clear`를 해도 이름과 색은 그대로 남습니다. 새 이름을 쓰려면 `/clear` 뒤에 `/session-label`을 다시 실행합니다. Claude Code를 종료하면 유지되지 않습니다.

## 알려진 제약

- **`classic.UserPromptSubmit hook was skipped` 알림.** `cc-plugin-sec-default`가 mod보다 먼저 실행되면서 이 훅을 건너뛰는 환경이 있습니다. 정상 동작이며 고칠 필요가 없습니다. 이름과 라벨 파일은 `prompt.submit` 훅에서 처리하므로 배지에는 영향이 없고, 탭 제목 갱신만 빠집니다. 이 플러그인을 끄거나 우회하지 않습니다.
- **탭 제목과 프롬프트 바.** mod는 `/session-label` 실행 시 기본 `/rename`과 `/color`도 호출합니다. 이 호출이 받아들여지는지는 원래 PC에서도 따로 확인하지 않았습니다. 거절되어도 배지는 동작합니다.
- **갱신 주기.** `refreshInterval` 2초는 세션마다 2초에 한 번 상태줄 스크립트를 실행합니다. 부담되면 값을 키웁니다. 이 키를 빼면 배지는 다음 응답이 올 때에야 바뀝니다.
- **`/clear` 뒤 유지.** `/clear`는 세션 id를 바꾸므로 mod가 이름과 색을 메모리에 들어 두었다가 새 세션에 되돌립니다. 되돌리는 데 0.3초에서 몇 초가 걸릴 수 있고, 30초 안에 새 세션 id가 잡히지 않으면 다음 프롬프트를 보낼 때 되돌립니다. Claude Code를 종료했다가 다시 열면 유지되지 않습니다.
- **라벨 파일 정리.** `<설정 폴더>/session-labels/`의 json은 자동으로 지워지지 않습니다. `/clear`마다 새 파일이 하나씩 생깁니다.
- **Windows 이외.** mod는 설정 폴더를 `CLAUDE_CONFIG_DIR`, `USERPROFILE`, `HOME` 순으로 찾으므로 macOS와 Linux에서도 동작하도록 되어 있지만, 원래 PC(Windows 11)에서만 확인했습니다.

## 문제 해결

| 증상 | 확인할 것 |
|---|---|
| 배지가 전혀 안 보인다 | 1단계 검증 명령을 다시 실행합니다. 출력이 없으면 Python 경로나 스크립트 경로가 틀린 것입니다. 출력이 있으면 `settings.json`의 `statusLine.command`를 봅니다. |
| 스크립트는 되는데 화면에 없다 | 세션에 아직 이름이 없는 경우입니다. 프롬프트를 하나 보내거나 `/rename <이름>`을 실행합니다. |
| 한글 이름이 깨진다 | `command`에 `-X utf8`이 있는지 봅니다. |
| `/session-label`이 없는 명령이라고 나온다 | `claude plugin list`로 설치와 enabled 여부를 보고, `/reload-plugins`나 새 세션을 시도합니다. |
| 명령은 되는데 배지가 안 바뀐다 | `<설정 폴더>/session-labels/<세션 id>.json`이 생겼는지 봅니다. 없으면 `claude --debug`로 세션을 열어 로그에서 `session-label-band`가 들어간 줄을 찾습니다. 있으면 상태줄 쪽(1단계) 문제입니다. |
| `/clear` 뒤에 배지가 사라지거나 첫 프롬프트가 이름이 된다 | `claude plugin validate` 출력의 훅 목록에 `session.end`가 있는지 봅니다. 없으면 폴더가 옛 사본입니다. 있으면 `claude --debug` 로그에서 `session-label-band` 줄을 찾습니다. |
| 배지가 늦게 바뀐다 | `statusLine.refreshInterval`이 들어갔는지 봅니다. |
| `claude plugin validate`가 실패한다 | Claude Code 버전을 올린 뒤 다시 시도합니다. |

## 제거

```
claude plugin uninstall session-label-band@session-label-local
claude plugin marketplace remove session-label-local
```

그다음 `settings.json`의 `statusLine`을 설치 전 상태로 되돌리고(경우 B, C는 백업에서 복원), 원하면 `<설정 폴더>/session-labels/`를 지웁니다.

## 끝나면 사용자에게 보고할 것

- 1단계에서 고른 경우(A, B, C)와 바꾼 파일, 만든 백업의 경로
- 2단계를 진행했는지와 `claude plugin list` 결과
- 직접 확인한 것(스크립트 출력, 라벨 파일)과 사용자가 화면에서 확인해 준 것의 구분
- 확인하지 못하고 남은 것

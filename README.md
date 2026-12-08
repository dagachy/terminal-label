# terminal-label

여러 터미널에서 Claude Code를 동시에 쓸 때 세션을 구분하기 위한 작업 폴더입니다. 세션 이름을 상태줄 바로 위에 색 배지로 표시하고, 탭 제목과 턴 완료 알림에도 같은 이름을 씁니다.

폴더 전체가 하나의 git 저장소입니다. origin은 이 PC의 로컬 bare 저장소(`C:\git_repos\terminal-label.git`)입니다.

## 구성

| 경로 | 내용 |
|---|---|
| `session-label-band/` | mod 본체. Claude Code가 이 폴더에서 직접 읽습니다. |
| `statusline/session_badge.py` | 배지만 그리는 독립 상태줄 스크립트. token-guard가 없는 PC에서 씁니다. |
| `statusline/statusline.py` | 배지를 그리는 상태줄 스크립트의 사본. 실제로 실행되는 파일은 `~/.claude/token-guard/scripts/statusline.py`입니다. |
| `SETUP.md` | 다른 PC에서 AI 에이전트가 읽고 설치를 진행하기 위한 안내 |
| `HANDOFF.md` | 세션 간 인수인계 메모 |

## 사용법

| 입력 | 이름 | 배지 색 |
|---|---|---|
| (첫 프롬프트) | 프롬프트 앞 40자 | 프리셋 |
| `/session-label 서버작업` | 서버작업 | 이 세션에 정한 색 유지 (없으면 프리셋) |
| `/session-label 서버작업 레드` | 서버작업 | 빨강 |
| `/session-label 레드` | 레드 | 빨강 |
| `/session-label 서버작업 #FF8800` | 서버작업 | 지정한 hex |
| `/session-label` | 지움 | 지움 |

쓸 수 있는 색은 red, blue, green, yellow, purple, orange, pink, cyan과 `#RRGGBB`입니다. 한글 이름(레드/빨강, 블루/파랑, 그린/초록, 옐로/노랑, 퍼플/보라, 오렌지/주황, 핑크/분홍, 시안/청록/하늘)도 인식합니다. 맨 끝 낱말만 색으로 봅니다.

`/clear`를 해도 이름과 색은 그대로 남습니다. 새 이름을 쓰려면 `/clear` 뒤에 `/session-label`을 다시 실행합니다.

## 동작 방식

1. mod(`session-label-band/hooks/register.tsx`)가 `prompt.submit` 훅에서 세션 이름을 정합니다. 기본값은 첫 프롬프트(40자)이고 `/session-label`로 바꿉니다.
2. mod가 이름과 색을 `~/.claude/session-labels/<세션 id>.json`에 `{name, bg, fg}`로 씁니다. 설정 폴더는 환경 변수(`CLAUDE_CONFIG_DIR`, 없으면 `USERPROFILE`/`HOME` 아래 `.claude`)로 찾습니다.
3. 상태줄 스크립트가 그 파일을 읽어 token-guard 줄 위에 배지 한 줄을 출력합니다. 배경색은 이름 길이만큼만 칠합니다.
4. 라벨 파일이 없으면(mod가 없거나 이름을 지운 경우) 상태줄 스크립트는 Claude Code의 세션 이름(`/rename`, `claude -n`, 자동 생성 제목)을 기본 색 배지로 그립니다.
5. `~/.claude/settings.json`의 `statusLine.refreshInterval`을 2초로 두어, 이름이나 색을 바꾸면 2초 안에 배지가 다시 그려집니다.
6. `/session-label`은 기본 `/rename`과 `/color`(여덟 가지 이름 색일 때)도 함께 실행해 프롬프트 바와 탭 제목을 맞춥니다.
7. 턴이 끝나면 세션 이름을 제목으로 알림을 보냅니다.
8. `/clear`는 세션 id를 바꾸고 세션 상태를 비웁니다. mod는 `session.end` 훅(reason `clear`)에서 이름과 색을 들어 두었다가, 새 세션 id가 잡히면 새 라벨 파일을 쓰고 `/rename`과 `/color`도 다시 겁니다. 0.3초마다 최대 30초 동안 확인하고, 그 전에 프롬프트가 오면 `prompt.submit` 훅에서 되돌립니다. 들어 둔 값은 메모리에만 있어서 Claude Code를 종료하면 사라집니다. `/clear` 뒤에 `/session-label`로 이름을 새로 정하면 그 이름을 씁니다.

프롬프트 아래에는 mod가 색을 넣어 그릴 자리가 없어서 배지를 상태줄 스크립트가 그립니다.

`classic.UserPromptSubmit` 훅은 탭 제목(`sessionTitle`)에만 씁니다. 보안 플러그인(`cc-plugin-sec-default`)이 이 훅을 건너뛰는 환경이 있어서, 이름과 파일 쓰기는 이 훅에 두지 않습니다.

## 설치 상태

mod는 이 폴더를 마켓플레이스(`session-label-local`)로 등록해 user 범위로 설치했습니다. 모든 세션에 로드됩니다.

```
claude plugin marketplace add C:\works\junh\terminal-label\session-label-band
claude plugin install session-label-band@session-label-local --scope user
```

- mod를 고치면 `/reload-plugins` 또는 새 세션에서 반영됩니다.
- 상태줄 스크립트를 고치면 `statusline/statusline.py`와 `~/.claude/token-guard/scripts/statusline.py`를 함께 맞춥니다.
- 제거: `claude plugin uninstall session-label-band@session-label-local`, `claude plugin marketplace remove session-label-local`

## 다른 PC에 옮기기

AI 에이전트에게 맡길 때는 `SETUP.md`를 읽고 진행하라고 하면 됩니다. 아래는 사람이 직접 할 때의 요약입니다.

이 폴더(`terminal-label`)를 통째로 복사해 가면 됩니다. Python 3과 Claude Code가 필요합니다. 이 저장소의 git origin은 이 PC의 로컬 경로(`C:\git_repos\terminal-label.git`)라서 다른 PC에서는 clone할 수 없습니다. 폴더 복사로 옮깁니다.

1. **상태줄 스크립트**
   - token-guard가 없는 PC: `statusline/session_badge.py`(배지만 그리는 독립 스크립트)를 씁니다.
   - token-guard가 있는 PC: `statusline/statusline.py`를 `~/.claude/token-guard/scripts/statusline.py`에 덮어씁니다.
2. **설정**: `~/.claude/settings.json`에 넣습니다. 경로는 복사한 위치에 맞춥니다.

   ```json
   "statusLine": {
     "type": "command",
     "command": "python -X utf8 \"C:/works/junh/terminal-label/statusline/session_badge.py\"",
     "refreshInterval": 2
   }
   ```

   이미 다른 상태줄을 쓰고 있다면 `statusLine`은 하나만 둘 수 있으므로, 그 스크립트에 `session_badge.py`의 `session_badge` 함수를 옮겨 넣습니다.
3. 여기까지만 해도 `/rename <이름>`으로 기본 색 배지가 나옵니다.
4. **mod** (색과 자동 이름이 필요할 때): 복사한 경로로 설치 명령을 실행합니다.

   ```
   claude plugin marketplace add <복사한 경로>\session-label-band
   claude plugin install session-label-band@session-label-local --scope user
   ```

# terminal-label

여러 터미널에서 **Claude Code**를 동시에 쓸 때 세션을 한눈에 구분하기 위한 도구입니다. 세션 이름을 상태줄 바로 위에 색 배지로 표시하고, 탭 제목과 턴 완료 알림에도 같은 이름을 씁니다.

> 이 프로젝트는 **Claude Code 전용**입니다. Cursor 등 다른 에디터나 도구를 위한 설정과 처리는 포함하지 않습니다.

## 예시 화면

아래 화면은 Windows Terminal에서 Claude Code를 실행한 모습을 재현한 예시입니다. 배지는 실제 상태줄 스크립트(`statusline/session_badge.py`)가 출력한 그대로이고, 프롬프트 상하단 선은 `/color`로 정해지는 세션 색을 따릅니다.

### 1. `/session-label`로 이름과 색 정하기

`/session-label 서버작업 레드`를 실행하면 이름이 "서버작업", 색이 빨강인 배지가 프롬프트 아래에 나타납니다.

![/session-label 명령 실행 후 빨간 배지가 나타난 화면](docs/images/01-session-label.png)

### 2. 여러 터미널을 동시에 쓸 때

세션마다 이름과 색을 다르게 정해 두면, 창이 여러 개여도 배지 색과 이름으로 어느 세션인지 바로 찾을 수 있습니다.

![세 개의 터미널 창에 각각 빨강, 파랑, 초록 배지가 표시된 화면](docs/images/02-multiple-sessions.png)

### 3. `/clear` 후에도 이름 유지

`/clear`로 대화를 비워도 이름과 색은 그대로 남습니다. 새 이름이 필요하면 `/clear` 뒤에 `/session-label`을 다시 실행합니다.

![/clear 전후 모두 같은 빨간 배지가 유지된 화면](docs/images/03-clear-keeps-label.png)

## 주요 기능

- **세션 이름 배지**: 상태줄 바로 위에 이름을 표시합니다. 배경색은 이름 길이만큼만 칠합니다.
- **자동 이름**: 이름을 정하지 않으면 세션에서 처음 보낸 프롬프트 앞 40자를 씁니다.
- **세션별 색**: 이름 끝에 색을 붙이면 그 세션의 배지 색이 바뀝니다.
- **탭 제목과 알림 동기화**: 같은 이름이 탭 제목(`/rename`)과 프롬프트 바 색(`/color`)에도 반영되고, 턴이 끝나면 이름과 함께 알림을 보냅니다.
- **`/clear` 유지**: `/clear` 뒤에도 이름과 색을 이어 씁니다.

## 요구 사항

- Claude Code
- Python 3 (`python` 또는 `python3` 명령으로 실행 가능해야 합니다)
- 이 저장소를 내려받은 로컬 폴더 (배지 스크립트와 플러그인을 이 폴더에서 직접 읽습니다)

## 설치

설치 방법은 두 가지입니다. 1번만 해도 배지는 나오고, 색과 `/session-label` 명령이 필요하면 2번을 함께 설치합니다.

### 1. 배지만 쓰기 (token-guard 없이)

`~/.claude/settings.json`(Windows는 `%USERPROFILE%\.claude\settings.json`)에 `statusLine`을 추가합니다. `<폴더>`는 이 저장소를 내려받은 경로로 바꿉니다.

```json
"statusLine": {
  "type": "command",
  "command": "python -X utf8 \"<폴더>/statusline/session_badge.py\"",
  "refreshInterval": 2
}
```

- `refreshInterval`을 넣으면 이름이나 색을 바꿨을 때 2초 안에 배지가 다시 그려집니다.
- 이미 다른 상태줄을 쓰고 있다면 `statusLine`은 하나만 둘 수 있으므로, 기존 스크립트에 `session_badge` 함수를 옮겨 넣어야 합니다. 자세한 방법은 [SETUP.md](SETUP.md)를 참고하세요.
- `/rename <이름>`을 실행하면 기본 색(회색 계열) 배지가 나옵니다.

### 2. mod 설치 (색 지정과 `/session-label` 명령)

```
claude plugin marketplace add <폴더>/session-label-band
claude plugin install session-label-band@session-label-local --scope user
```

설치 후 `/reload-plugins`를 실행하거나 새 세션을 열면 적용됩니다. 제거는 다음 명령입니다.

```
claude plugin uninstall session-label-band@session-label-local
claude plugin marketplace remove session-label-local
```

mod의 배지 색 프리셋은 `session-label-band/.claude-plugin/plugin.json`의 `userConfig`에서 바꿀 수 있습니다 (Slate, Deep Teal, Muted Moss, Dusty Plum, Warm Umber, Original Green, Custom).

> AI 에이전트(Claude Code 등)에게 설치를 맡기려면 [SETUP.md](SETUP.md)를 읽고 진행하도록 하면 됩니다. 다른 PC에 옮길 때도 이 문서를 쓰면 됩니다.

## 사용법

| 입력 | 이름 | 배지 색 |
|---|---|---|
| (첫 프롬프트) | 프롬프트 앞 40자 | 프리셋 |
| `/session-label 서버작업` | 서버작업 | 이 세션에 정한 색 유지 (없으면 프리셋) |
| `/session-label 서버작업 레드` | 서버작업 | 빨강 |
| `/session-label 레드` | 레드 | 빨강 |
| `/session-label 서버작업 #FF8800` | 서버작업 | 지정한 hex 색 |
| `/session-label` | 지움 | 지움 |

- 이름 끝 낱말이 색 이름이면 색으로 봅니다. 그 밖의 낱말은 모두 이름에 들어갑니다. 색 낱말 하나만 쓰면 그 낱말이 이름이 됩니다(예: `/session-label 레드`는 이름 "레드", 빨강). 이름은 40자까지입니다.
- 쓸 수 있는 색: `red`, `blue`, `green`, `yellow`, `purple`, `orange`, `pink`, `cyan`, `#RRGGBB`
- 한글 색 이름도 인식합니다. 레드/빨강, 블루/파랑, 그린/초록, 옐로/노랑, 퍼플/보라, 오렌지/주황, 핑크/분홍, 시안/청록/하늘
- 색을 생략하면 그 세션에 정한 색을 유지합니다.

## 동작 방식

1. mod(`session-label-band/hooks/register.tsx`)가 프롬프트를 받을 때 세션 이름을 정합니다. 기본값은 첫 프롬프트 앞 40자입니다.
2. mod가 이름과 색을 `<설정 폴더>/session-labels/<세션 id>.json`(`{name, bg, fg}`)에 씁니다. 설정 폴더는 `CLAUDE_CONFIG_DIR`, 없으면 `USERPROFILE`/`HOME` 아래의 `.claude`입니다.
3. 상태줄 스크립트(`statusline/session_badge.py`)가 그 파일을 읽어 배지를 그립니다. 라벨 파일이 없으면 Claude Code의 세션 이름(`/rename`, `claude -n`, 자동 제목)을 기본 색으로 씁니다.
4. `/session-label`은 기본 `/rename`과 `/color`도 실행해 탭 제목과 프롬프트 바 색을 맞춥니다.
5. `/clear`는 세션 id를 바꾸므로, mod가 지우기 전의 이름과 색을 기억했다가 새 세션에 되돌립니다.

## 저장소 구성

| 경로 | 내용 |
|---|---|
| `session-label-band/` | mod 본체 (Claude Code 플러그인, 훅과 설정) |
| `statusline/session_badge.py` | 배지만 그리는 독립 상태줄 스크립트 |
| `statusline/statusline.py` | token-guard가 있으면 token-guard 정보와 배지를 함께, 없으면 배지만 그리는 상태줄 스크립트 |
| `docs/images/` | 이 README의 예시 화면 |
| `SETUP.md` | AI 에이전트가 다른 PC에 설치할 때 읽는 안내 |

## 알려진 제약

- **검증 환경**: 원래 Windows 11에서 확인했습니다. macOS와 Linux는 코드상 지원하지만 아직 확인하지 않았습니다.
- **갱신 주기**: `refreshInterval` 2초는 세션마다 2초에 한 번 상태줄 스크립트를 실행합니다. 부담되면 값을 키웁니다.
- **`/clear` 유지 범위**: `/clear` 전의 이름과 색을 새 세션에 되돌리는 기능은 메모리에만 있어서, Claude Code를 종료하면 사라집니다. 종료 후 다시 열면 새 세션으로 시작합니다.
- **라벨 파일 정리**: `<설정 폴더>/session-labels/`의 json 파일은 자동으로 지워지지 않습니다. `/clear`를 할 때마다 파일이 하나씩 생깁니다.
- **보안 플러그인**: 일부 환경의 보안 플러그인이 `classic.UserPromptSubmit` 훅을 건너뛰면 "hook was skipped" 알림이 뜹니다. 정상 동작이며, 배지와 이름 저장에는 영향이 없습니다. 탭 제목만 빠질 수 있습니다.

## 문제 해결

| 증상 | 확인할 것 |
|---|---|
| 배지가 전혀 안 보인다 | 상태줄 스크립트를 터미널에서 직접 실행해 봅니다. `echo '{"transcript_path":"C:/x/projects/p/a.jsonl","session_id":"none","session_name":"test"}' \| python -X utf8 "<폴더>/statusline/session_badge.py"` 명령에서 배지가 나와야 합니다. 나오지 않으면 Python이나 스크립트 경로가 틀린 것입니다. |
| 한글 이름이 깨진다 | `command`에 `-X utf8`이 있는지 확인합니다. |
| `/session-label` 명령이 없다고 나온다 | `claude plugin list`로 설치와 활성화 여부를 확인하고, `/reload-plugins`나 새 세션을 시도합니다. |
| 명령은 되는데 배지가 안 바뀐다 | `<설정 폴더>/session-labels/` 아래에 세션 id 이름의 json이 생겼는지 확인합니다. 없으면 mod 쪽 문제이고, 있으면 상태줄 설정(`refreshInterval` 포함)을 확인합니다. |
| 배지가 늦게 바뀐다 | `statusLine.refreshInterval`이 설정되어 있는지 확인합니다. |
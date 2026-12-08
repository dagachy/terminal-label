import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Palette } from '../types'

const label = atom({ plugin: 'session-label-band', key: 'label' } as const, '')
// 이 세션만의 색: '' (설정의 프리셋), COLORS의 키, 또는 '#RRGGBB'.
const color = atom({ plugin: 'session-label-band', key: 'color' } as const, '')

// 채도를 낮춘 배경 + 대비가 충분한 글자색 조합. 초록 한 가지만 쓰지 않는다.
const DEFAULT: Palette = { bg: '#334155', fg: '#E2E8F0' }

const PRESETS: Record<string, Palette> = {
  Slate: DEFAULT,
  'Deep Teal': { bg: '#0F4C5C', fg: '#E6F4F1' },
  'Muted Moss': { bg: '#3D5A4A', fg: '#EEF3EA' },
  'Dusty Plum': { bg: '#4A3552', fg: '#F3EAF7' },
  'Warm Umber': { bg: '#5C4033', fg: '#F5ECE2' },
  'Original Green': { bg: '#16A34A', fg: '#FFFFFF' },
}

const HEX = /^#[0-9a-fA-F]{6}$/

// 이름에 색 이름을 쓰면 배지에 그 색을 입힌다. 키는 기본 /color 명령의 색 이름과 같다.
const COLORS: Record<string, Palette> = {
  red: { bg: '#DC2626', fg: '#FFFFFF' },
  blue: { bg: '#2563EB', fg: '#FFFFFF' },
  green: { bg: '#16A34A', fg: '#FFFFFF' },
  yellow: { bg: '#FACC15', fg: '#1F2937' },
  purple: { bg: '#9333EA', fg: '#FFFFFF' },
  orange: { bg: '#EA580C', fg: '#FFFFFF' },
  pink: { bg: '#DB2777', fg: '#FFFFFF' },
  cyan: { bg: '#0891B2', fg: '#FFFFFF' },
}

const COLOR_WORDS: Record<string, string> = {
  레드: 'red', 빨강: 'red', 빨간: 'red', 빨간색: 'red',
  블루: 'blue', 파랑: 'blue', 파란: 'blue', 파란색: 'blue',
  그린: 'green', 초록: 'green', 초록색: 'green', 녹색: 'green',
  옐로: 'yellow', 옐로우: 'yellow', 노랑: 'yellow', 노란: 'yellow', 노란색: 'yellow',
  퍼플: 'purple', 보라: 'purple', 보라색: 'purple',
  오렌지: 'orange', 주황: 'orange', 주황색: 'orange',
  핑크: 'pink', 분홍: 'pink', 분홍색: 'pink',
  시안: 'cyan', 청록: 'cyan', 청록색: 'cyan', 하늘: 'cyan', 하늘색: 'cyan',
}

// 낱말 하나가 가리키는 색: COLORS의 키, '#RRGGBB', 아니면 ''.
function colorOf(word: string): string {
  if (HEX.test(word)) {
    return word.toUpperCase()
  }
  const key = word.toLowerCase()
  return key in COLORS ? key : (COLOR_WORDS[key] ?? '')
}

// "/session-label 서버작업 레드" → 이름 "서버작업", 색 red.
// "/session-label 레드" → 이름 "레드", 색 red. 색 낱말이 없으면 색은 ''.
function parseLabel(args: string): { name: string; picked: string } {
  const words = args.trim().split(/\s+/).filter(Boolean)
  const last = words[words.length - 1] ?? ''
  const picked = colorOf(last)
  if (picked && words.length > 1) {
    words.pop()
  }
  return { name: words.join(' ').slice(0, NAME_MAX), picked }
}

// 배경이 밝으면 어두운 글자, 어두우면 밝은 글자.
function paletteFor(picked: string, fallback: Palette): Palette {
  if (!picked) {
    return fallback
  }
  const named = COLORS[picked]
  if (named) {
    return named
  }
  const [r, g, b] = [1, 3, 5].map(i => parseInt(picked.slice(i, i + 2), 16))
  const luma = 0.299 * (r ?? 0) + 0.587 * (g ?? 0) + 0.114 * (b ?? 0)
  return { bg: picked, fg: luma > 150 ? '#1F2937' : '#FFFFFF' }
}
const NAME_MAX = 40

type Options = { preset?: string; bg?: string; fg?: string }

function paletteOf(options: Options): Palette {
  const preset = options.preset ?? 'Slate'
  if (preset === 'Custom') {
    const bg = options.bg ?? ''
    const fg = options.fg ?? ''
    return HEX.test(bg) && HEX.test(fg) ? { bg, fg } : DEFAULT
  }
  return PRESETS[preset] ?? DEFAULT
}

// 배지는 상태줄 스크립트가 그린다 (상태줄 바로 위 줄, 이름 길이만큼만 색칠).
// mod는 이름과 색을 <설정 폴더>/session-labels/<세션 id>.json 에 써서 넘긴다.
// 설정 폴더는 환경 변수로 찾는다. classic 훅의 transcript_path에 기대지 않는다
// (조직 보안 플러그인이 classic.UserPromptSubmit을 건너뛰게 하는 환경이 있다).
async function publish(
  $: {
    env: { get: (name: string) => Promise<string | undefined> }
    fs: { write: (path: string, text: string) => Promise<void> }
    session: { id: () => Promise<string> }
  },
  palette: Palette,
  name: string,
) {
  const config = await $.env.get('CLAUDE_CONFIG_DIR')
  const home = (await $.env.get('USERPROFILE')) || (await $.env.get('HOME'))
  const base = config || (home ? `${home}/.claude` : '')
  const sessionId = await $.session.id()
  if (!base || !sessionId) {
    return
  }
  await $.fs.write(
    `${base.replace(/\\/g, '/')}/session-labels/${sessionId}.json`,
    JSON.stringify({ name, bg: palette.bg, fg: palette.fg }),
  )
}

// 탭 제목과 프롬프트 바 색을 기본 /rename, /color로 맞춘다.
// $.command.run은 턴이 기다리는 훅(command.run, prompt.submit) 안에서 부르면 거절되므로
// 타이머로 훅 밖에서 부른다. 거절되면 몇 번 더 시도하고, 끝내 안 되면 배지만 바뀐다.
function applyBuiltin($: EngineInterface, name: string, picked: string, tries = 0): void {
  $.clock.after(tries ? 500 : 50, () => {
    const jobs: Promise<unknown>[] = []
    if (name) {
      jobs.push($.command.run({ command: 'rename', args: name }))
    }
    if (picked in COLORS) {
      jobs.push($.command.run({ command: 'color', args: picked }))
    }
    Promise.all(jobs).catch(() => {
      if (tries < 5) {
        applyBuiltin($, name, picked, tries + 1)
      }
    })
  })
}

// /clear는 세션 id를 바꾸고 세션 상태를 비운다. 지우기 직전의 이름과 색을 여기 들고 있다가
// 새 세션 id가 잡히면 되돌려 쓴다. 프로세스가 끝나면 함께 사라지므로 세션 종료까지만 유지된다.
let carried: { from: string; name: string; picked: string } | undefined

// 들고 있던 이름과 색을 새 세션에 되돌린다. 아직 세션 id가 바뀌지 않았으면 false.
async function restore($: EngineInterface, palette: Palette): Promise<boolean> {
  const kept = carried
  if (!kept) {
    return true
  }
  if ((await $.session.id()) === kept.from) {
    return false
  }
  carried = undefined
  // /clear 뒤에 사용자가 이미 새 이름을 정했으면 그쪽을 따른다.
  // (상태가 /clear를 넘어 남아 있는 경우에도 라벨 파일은 새 세션 id로 다시 써야 한다.)
  const current = (await read($, label)) || ''
  if (current && current !== kept.name) {
    return true
  }
  await update($, label, () => kept.name)
  await update($, color, () => kept.picked)
  await publish($, paletteFor(kept.picked, palette), kept.name)
  // 탭 제목과 프롬프트 바 색도 /clear로 지워지므로 다시 건다.
  applyBuiltin($, kept.name, kept.picked)
  return true
}

export const register: Register = (on, options) => {
  const opts = options as Options
  const palette = paletteOf(opts)

  // /clear: 이름과 색을 들어 두고, 새 세션 id가 잡히는 대로 되돌린다.
  // /clear 뒤에는 session.start가 다시 오지 않으므로 타이머로 확인한다.
  on('session.end', async ($, e, next) => {
    try {
      const name = e.reason === 'clear' ? (await read($, label)) || '' : ''
      if (name) {
        carried = { from: e.sessionId, name, picked: (await read($, color)) || '' }
        let tries = 0
        const timer = $.clock.every(300, () => {
          tries += 1
          restore($, palette).then(
            done => {
              if (done || tries >= 100) {
                timer.cancel()
              }
            },
            () => {},
          )
        })
      }
    } catch {
      // 이름을 못 들어 두어도 /clear는 그대로 진행한다.
    }

    return next(e)
  })

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'session-label',
      description: '세션 이름 지정. 끝에 색(레드, blue, #RRGGBB …)을 붙이면 배지 색도 바뀜 (빈 값이면 지움)',
    })

    return next(e)
  })

  // 처음 보낸 프롬프트를 기본 이름으로 쓴다 (이미 이름이 있으면 유지).
  // 슬래시 명령과 사용자가 직접 치지 않은 프롬프트(알림 등)는 이름으로 쓰지 않는다.
  on('prompt.submit', async ($, e, next) => {
    try {
      // 타이머보다 프롬프트가 먼저 오면 여기서 되돌린다 (첫 프롬프트가 이름이 되지 않도록).
      await restore($, palette)
      if (!e.command && !e.isMeta) {
        await update($, label, cur => cur || e.text.trim().slice(0, NAME_MAX))
      }
      const name = (await read($, label)) || ''
      if (name) {
        await publish($, paletteFor((await read($, color)) || '', palette), name)
      }
    } catch {
      // 이름 갱신 실패가 프롬프트를 막지 않도록 한다.
    }

    return next(e)
  })

  // 탭 제목은 classic UserPromptSubmit 결과의 sessionTitle로만 넘길 수 있다.
  // 이 훅이 건너뛰어지는 환경에서는 탭 제목만 빠지고 배지는 그대로 나온다.
  on('classic.UserPromptSubmit', async ($, e, next) => {
    const result = await next(e)
    try {
      const name = (await read($, label)) || e.prompt.trim().slice(0, NAME_MAX)
      return name ? { ...result, sessionTitle: name } : result
    } catch {
      return result
    }
  })

  on('command.run', { command: 'session-label' }, async ($, e) => {
    const { name, picked } = parseLabel(e.args)
    // 사용자가 직접 바꾸면 /clear 전 이름은 버린다.
    carried = undefined
    await update($, label, () => name)
    // 색 낱말이 없으면 이 세션에 이미 정한 색을 그대로 둔다. 이름을 지우면 색도 지운다.
    await update($, color, cur => (name ? picked || cur : ''))
    const current = (await read($, color)) || ''
    try {
      await publish($, paletteFor(current, palette), name)
    } catch {
      // 파일을 못 써도 이름은 바뀐다. 다음 프롬프트에서 다시 쓴다.
    }

    // 탭 제목과 프롬프트 바도 바로 바뀌도록 기본 /rename, /color를 함께 실행한다.
    applyBuiltin($, name, picked)

    return {
      text: name
        ? `세션 이름: ${name}${picked ? ` (색: ${picked})` : ''}`
        : '세션 이름을 지웠습니다.',
    }
  })

  // 턴이 끝나면 세션 이름과 함께 알린다 (여러 창 중 어느 세션인지 구분).
  on('turn.complete', async ($, e, next) => {
    const name = (await read($, label)) || '세션'
    void $.ui.notify('작업이 끝났습니다.', { title: name, key: 'turn-done' })

    return next(e)
  })
}

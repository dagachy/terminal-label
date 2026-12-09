"""Status line: show current context size and when the prompt cache expires.

Claude Code re-renders the status line after each message, so it shows an absolute expiry
time instead of a countdown that would go stale between renders.
Output is empty when disabled with `tgctl.py statusline off`.
"""

import json
import sys
import time

try:
    from tg_lib import fmt_k, last_turn, load_config, log_error, read_hook_input
except ImportError:
    # token-guard가 없는 PC에서도 실행되도록 배지만 그린다.
    fmt_k = last_turn = load_config = log_error = read_hook_input = None


def render(cfg, transcript_path, now=None):
    if not cfg.get("statusline", True):
        return ""
    turn = last_turn(transcript_path or "")
    if not turn or turn["ts"] is None:
        return "token-guard · ctx - · 캐시 -"

    now = time.time() if now is None else now
    expires = turn["ts"] + cfg["cache_ttl_seconds"]
    if now < expires:
        cache = "캐시 " + time.strftime("%H:%M", time.localtime(expires)) + "까지"
    else:
        cache = "캐시 만료"

    warn = " ⚠" if turn["context"] >= cfg["context_warn_tokens"] else ""
    return f"token-guard · ctx {fmt_k(turn['context'])}{warn} · {cache}"


def _rgb(value):
    value = value.lstrip("#")
    return ";".join(str(int(value[i:i + 2], 16)) for i in (0, 2, 4))


DEFAULT_BADGE = {"bg": "#334155", "fg": "#E2E8F0"}


def session_badge(transcript_path, session_id, session_name=None):
    """Session name badge drawn above the status line; '' when there is no name.

    The session-label-band mod writes <config dir>/session-labels/<session id>.json
    as {name, bg, fg}. Without that file (mod not loaded, or its hooks skipped) the
    badge falls back to Claude Code's own session name (/rename, --name, or the
    generated title) in the default colours. Only the name gets the background.
    """
    info = {}
    try:
        path = (transcript_path or "").replace("\\", "/")
        at = path.rfind("/projects/")
        if at >= 0 and session_id:
            with open(f"{path[:at]}/session-labels/{session_id}.json", encoding="utf-8") as f:
                info = json.load(f)
    except (OSError, ValueError, TypeError):
        info = {}
    try:
        name = str(info.get("name") or session_name or "").strip()
        if not name:
            return ""
        try:
            colours = _rgb(info["bg"]), _rgb(info["fg"])
        except (KeyError, ValueError, TypeError):
            colours = _rgb(DEFAULT_BADGE["bg"]), _rgb(DEFAULT_BADGE["fg"])
        return f"[48;2;{colours[0]}m[38;2;{colours[1]}m[1m {name} [0m"
    except (AttributeError, ValueError, TypeError):
        return ""


def main():
    if read_hook_input is None:
        data = json.loads(sys.stdin.buffer.read().decode("utf-8") or "{}")
        text = ""
    else:
        data = read_hook_input()
        text = render(load_config(), data.get("transcript_path"))
    badge = session_badge(data.get("transcript_path"), data.get("session_id"), data.get("session_name"))
    out = "\n".join(part for part in (badge, text) if part)
    if out:
        sys.stdout.buffer.write(out.encode("utf-8"))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        if log_error is not None:
            log_error("statusline", exc)
    sys.exit(0)

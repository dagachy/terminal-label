"""Standalone status line: the session name badge only (no token-guard needed).

Use this on a machine without token-guard. In ~/.claude/settings.json:

    "statusLine": {
      "type": "command",
      "command": "python -X utf8 \"<this folder>/session_badge.py\"",
      "refreshInterval": 2
    }

The badge name comes from the session-label-band mod's label file
(<config dir>/session-labels/<session id>.json, {name, bg, fg}); without that
file it falls back to Claude Code's own session name (/rename, --name, or the
generated title) in the default colours.

Keep the badge logic in step with session_badge() in statusline.py.
"""

import json
import sys

DEFAULT_BADGE = {"bg": "#334155", "fg": "#E2E8F0"}


def _rgb(value):
    value = value.lstrip("#")
    return ";".join(str(int(value[i:i + 2], 16)) for i in (0, 2, 4))


def session_badge(transcript_path, session_id, session_name=None):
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
        return f"\x1b[48;2;{colours[0]}m\x1b[38;2;{colours[1]}m\x1b[1m {name} \x1b[0m"
    except (AttributeError, ValueError, TypeError):
        return ""


def main():
    data = json.loads(sys.stdin.buffer.read().decode("utf-8") or "{}")
    badge = session_badge(data.get("transcript_path"), data.get("session_id"), data.get("session_name"))
    if badge:
        sys.stdout.buffer.write(badge.encode("utf-8"))


if __name__ == "__main__":
    try:
        main()
    except Exception:
        pass
    sys.exit(0)

#!/usr/bin/env bash
set -u
mode=$1
file=/tmp/opencode/qa-native-${mode}.md
APP=/home/kurai021/Projects/MDWriter/src-tauri/target/release/mdwriter
export WEBKIT_DISABLE_DMABUF_RENDERER=1
export XDG_DATA_HOME=/tmp/opencode/qa-native-data-${mode}-final
export XDG_CONFIG_HOME=/tmp/opencode/qa-native-config-${mode}-final
export XDG_CACHE_HOME=/tmp/opencode/qa-native-cache-${mode}-final
rm -rf "$XDG_DATA_HOME" "$XDG_CONFIG_HOME" "$XDG_CACHE_HOME"
printf 'alpha beta alpha\n' > "$file"
"$APP" >/tmp/opencode/native-${mode}-final.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true' EXIT
sleep 5
hyprctl dispatch focuswindow "pid:$pid" >/dev/null 2>&1 || true
sleep 1
/usr/bin/python3 /tmp/opencode/native-regression-check.py "$mode" "$file"

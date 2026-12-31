#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  echo '需要安装 Node.js 22 或更高版本。也可直接打开 index.html。'
  exit 1
fi
exec node server.mjs --open

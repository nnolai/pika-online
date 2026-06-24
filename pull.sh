#!/bin/sh
cd /git

# 如果資料夾還沒初始化，就進行 clone
if [ ! -d ".git" ]; then
  git clone https://nnolai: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@github.com/nnolai/pika-online.git .
else
  # 如果已經有了，就直接 pull
  git pull origin main
fi
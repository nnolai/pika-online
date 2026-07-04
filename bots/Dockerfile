FROM node:20-alpine

WORKDIR /app/bots

COPY bots/package.json ./
RUN npm install --omit=dev

COPY bots/ ./
COPY maps /app/maps

ENV NODE_TLS_REJECT_UNAUTHORIZED=0
ENV SERVER_URL=https://molai.mycloudnas.com:3001
ENV BOT_COUNT=50
ENV BOT_PASSWORD=123123

WORKDIR /app/bots
CMD ["sh", "-c", "node run.js --count ${BOT_COUNT}"]

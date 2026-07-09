#!/usr/bin/env node
/**
 * Probe map004 floor-1 multiplayer sync via socket.io (writes debug-e9fbab.log).
 * Usage: NODE_TLS_REJECT_UNAUTHORIZED=0 node scripts/debug-map004-visibility.js
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { io } from '../bots/node_modules/socket.io-client/build/esm/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOG_PATH = path.join(__dirname, '..', 'debug-e9fbab.log');
const SERVER_URL = process.env.SERVER_URL || 'https://molai.mycloudnas.com:3001';
const BOT_PASSWORD = process.env.BOT_PASSWORD || '123123';

function dbgLog(payload) {
  const line = JSON.stringify({ sessionId: 'e9fbab', timestamp: Date.now(), runId: 'probe', ...payload }) + '\n';
  fs.appendFileSync(LOG_PATH, line);
}

async function login(username) {
  const res = await fetch(`${SERVER_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user: username, pass: BOT_PASSWORD }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`login ${username}: ${data.message || res.status}`);
  return data.userData;
}

function connectSocket(label, state) {
  return new Promise((resolve, reject) => {
    const socket = io(SERVER_URL, { transports: ['websocket'], rejectUnauthorized: false });
    const allPlayers = {};
    const updates = [];

    socket.on('connect', () => {
      dbgLog({ location: 'probe:connect', message: `${label} connected`, data: { socketId: socket.id } });
      socket.emit('player_state', { state: { ...state, id: socket.id } });
    });

    socket.on('welcome', (data) => {
      Object.assign(allPlayers, data.allPlayers || {});
      dbgLog({
        location: 'probe:welcome',
        message: `${label} welcome`,
        hypothesisId: 'B',
        data: {
          myId: data.clientId,
          others: Object.entries(allPlayers).map(([id, p]) => ({
            id, name: p.name, currentMapId: p.currentMapId, map004Level: p.map004Level,
          })),
        },
      });
      resolve({ socket, allPlayers, updates, label, myId: data.clientId });
    });

    socket.on('player_update', (data) => {
      const p = data.player;
      if (!p?.id) return;
      allPlayers[p.id] = p;
      updates.push({
        id: p.id,
        name: p.name,
        currentMapId: p.currentMapId,
        map004Level: p.map004Level,
        gridX: p.gridX,
        gridY: p.gridY,
      });
    });

    socket.on('connect_error', reject);
    setTimeout(() => reject(new Error(`${label} connect timeout`)), 15000);
  });
}

function summarize(label, ctx, peerLabel) {
  const others = Object.entries(ctx.allPlayers).filter(([id]) => id !== ctx.myId);
  const onMap004SameFloor = others.filter(([, p]) => p.currentMapId === 'map004' && Number(p.map004Level ?? 1) === 1);
  dbgLog({
    location: 'probe:summary',
    message: `${label} sees peers on map004 1F`,
    hypothesisId: 'A,B,E',
    data: {
      label,
      peerLabel,
      totalOthers: others.length,
      map004Floor1Count: onMap004SameFloor.length,
      others: others.map(([id, p]) => ({
        id, name: p.name, currentMapId: p.currentMapId, map004Level: p.map004Level,
      })),
      recentUpdates: ctx.updates.slice(-10),
    },
  });
}

async function main() {
  if (fs.existsSync(LOG_PATH)) fs.unlinkSync(LOG_PATH);
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

  const u1 = await login('bot001');
  const u2 = await login('bot002');

  const state1 = {
    char_id: u1.char_id,
    name: u1.char_name || 'bot001',
    skin_id: 0,
    gridX: 5,
    gridY: 5,
    currentMapId: 'map004',
    map004Level: 1,
  };
  const state2 = {
    char_id: u2.char_id,
    name: u2.char_name || 'bot002',
    skin_id: 1,
    gridX: 6,
    gridY: 5,
    currentMapId: 'map004',
    map004Level: 1,
  };

  const ctx1 = await connectSocket('bot001', state1);
  await new Promise((r) => setTimeout(r, 500));
  const ctx2 = await connectSocket('bot002', state2);
  await new Promise((r) => setTimeout(r, 1500));

  summarize('bot001', ctx1, 'bot002');
  summarize('bot002', ctx2, 'bot001');

  ctx1.socket.disconnect();
  ctx2.socket.disconnect();
  console.log('Probe complete. Log:', LOG_PATH);
}

main().catch((err) => {
  dbgLog({ location: 'probe:error', message: err.message, data: { stack: err.stack } });
  console.error(err);
  process.exitCode = 1;
});


// chat.js — 聊天視窗 + 頭頂對話泡泡 + 語音訊息

import { myId, allPlayers, sendChat, uploadVoiceChat } from './network.js';
import { player } from './player.js';
import { startBattle } from './battle_launcher.js';
import { dispatchViewportChange } from './viewport.js';

export const VOICE_CHAT_REV = 6;

const chatBox = document.getElementById('chat-area');
const chatInput = document.getElementById('chat-msg');
const sendButton = document.getElementById('chat-btn');
const shortcutBookBtn = document.getElementById('shortcut-book-btn');
const shortcutActionBtn = document.getElementById('shortcut-action-btn');

const BUBBLE_MS = 4000;
const MAX_MSG_LEN = 30;
const VOICE_MAX_MS = 5000;
const VOICE_MIN_MS = 400;
const VOICE_COOLDOWN_MS = 5000;
const VOICE_MIN_BYTES = 100;
const VOICE_PLAY_RETRY_MS = 300;
const VOICE_PLAY_MAX_ATTEMPTS = 3;
const VOICE_CANCEL_SLIDE_PX = 80;
const VOICE_API_ORIGIN = 'https://molai.mycloudnas.com:3001';

let chatInitialized = false;
let chatSending = false;
let voiceCooldownUntil = 0;
let mediaRecorder = null;
let recordChunks = [];
let recordStream = null;
let recordStopTimer = null;
let recordStartTime = 0;
let recordStartClientX = 0;
let recordCancelArmed = false;
let recordDiscarded = false;
let isRecording = false;
let recordPointerDown = false;
let recordPending = false;
let voiceRecordOverlay = null;
let recordTimerInterval = null;
let recordPointerHandlersBound = false;
const activeVoiceAudios = new Set();

function trackVoiceAudio(audio) {
    if (audio) activeVoiceAudios.add(audio);
}

function untrackVoiceAudio(audio) {
    if (audio) activeVoiceAudios.delete(audio);
}

function resetPageScroll() {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
}

function readApiBase() {
    const meta = document.querySelector('meta[name="pika-api-base"]');
    const fromMeta = meta?.content?.trim();
    if (fromMeta && /^https?:\/\//i.test(fromMeta)) {
        return fromMeta.replace(/\/$/, '');
    }
    if (typeof location !== 'undefined' && location.origin && location.origin !== 'null') {
        return location.origin;
    }
    return VOICE_API_ORIGIN;
}

function initIosViewportFix() {
    const vv = window.visualViewport;
    if (!vv) return;

    let lastHeight = vv.height;
    const onViewportChange = () => {
        const offsetY = vv.offsetTop || 0;
        if (offsetY > 0) {
            document.body.style.transform = `translateY(-${offsetY}px)`;
        } else {
            document.body.style.transform = '';
            resetPageScroll();
        }
        if (vv.height > lastHeight) {
            resetPageScroll();
        }
        lastHeight = vv.height;
        dispatchViewportChange();
    };

    vv.addEventListener('resize', onViewportChange);
    vv.addEventListener('scroll', onViewportChange);
}

function injectVoiceChatStyles() {
    if (document.getElementById('pika-voice-chat-style')) return;
    const style = document.createElement('style');
    style.id = 'pika-voice-chat-style';
    style.textContent = `
#chat-btn.record-mode { font-size: 20px; line-height: 1.2; }
#chat-btn.recording-pending {
    font-size: 28px !important;
    min-width: 60px;
    padding: 8px 16px;
    background: #e74c3c !important;
    color: #fff !important;
    transform: scale(1.35);
    z-index: 300;
    box-shadow: 0 0 10px rgba(231, 76, 60, 0.7);
}
#chat-btn.recording {
    font-size: 32px !important;
    min-width: 64px;
    padding: 8px 18px;
    z-index: 300;
    animation: pika-voice-record-flash 0.45s ease-in-out infinite;
    box-shadow: 0 0 12px rgba(192, 57, 43, 0.6);
}
@keyframes pika-voice-record-flash {
    0%, 100% { background: #c0392b; color: #fff; transform: scale(1.35); }
    50% { background: #fff; color: #c0392b; transform: scale(1.55); }
}
.chat-voice-replay {
    border: none;
    background: transparent;
    cursor: pointer;
    font-size: 14px;
    line-height: 1.2;
    padding: 0 2px;
    vertical-align: middle;
    transition: transform 0.15s ease;
    color: inherit;
    font-weight: bold;
}
.chat-voice-replay.playing {
    transform: scale(1.35);
    filter: drop-shadow(0 0 4px rgba(0, 160, 232, 0.8));
    color: #c0392b;
}
.chat-voice-duration {
    font-size: 11px;
    color: #5d2e0a;
    margin-left: 2px;
    vertical-align: middle;
    opacity: 0.85;
}
.chat-voice-duration.playing {
    font-weight: bold;
    color: #c0392b;
}
.chat-message.voice-message audio { display: none; }
#chat-input-wrap { position: relative; }
#voice-record-overlay {
    display: none;
    position: absolute;
    left: 0;
    right: 0;
    bottom: calc(100% + 4px);
    height: 44px;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 10px;
    background: rgba(44, 24, 8, 0.92);
    border: 2px solid #8b5a2b;
    border-radius: 8px;
    color: #f4e4bc;
    font-size: 12px;
    font-weight: bold;
    z-index: 320;
    pointer-events: none;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
}
#voice-record-overlay.visible { display: flex; }
.voice-record-cancel-zone {
    display: flex;
    align-items: center;
    gap: 4px;
    opacity: 0.55;
    transition: opacity 0.15s ease, transform 0.15s ease;
    min-width: 72px;
}
.voice-record-cancel-zone.armed {
    opacity: 1;
    transform: scale(1.12);
    color: #ff6b6b;
}
.voice-record-cancel-icon { font-size: 18px; line-height: 1; }
.voice-record-timer {
    font-size: 15px;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.5px;
}
.voice-record-hint {
    font-size: 11px;
    opacity: 0.8;
    white-space: nowrap;
}
#chat-btn.recording-cancel-pending {
    background: #7f8c8d !important;
    color: #fff !important;
    animation: none !important;
}
`;
    document.head.appendChild(style);
}

function unlockGameAudio() {
    window.__pikaAudioUnlocked = true;
    const bgm = document.getElementById('bgm');
    if (bgm?.paused) {
        bgm.play().catch(() => {});
    }
}

export function resolveVoiceUrl(audioUrl) {
    if (!audioUrl) return '';
    if (/^(https?|blob):/i.test(audioUrl)) return audioUrl;
    const base = readApiBase();
    return `${base}${audioUrl.startsWith('/') ? audioUrl : `/${audioUrl}`}`;
}

function setAudioSrc(audio, audioUrl) {
    if (!audio || !audioUrl) return;
    audio.src = String(audioUrl).startsWith('blob:') ? audioUrl : resolveVoiceUrl(audioUrl);
}

function revokeBlobUrl(url) {
    if (url && String(url).startsWith('blob:')) {
        try { URL.revokeObjectURL(url); } catch (_e) { /* ignore */ }
    }
}

function attachServerUrlToAudio(audio, serverUrl, blobUrl) {
    if (!audio || !serverUrl) return;
    audio.dataset.serverUrl = serverUrl;
    const swap = () => {
        const activeBlob = blobUrl || audio.dataset.blobUrl;
        if (activeBlob && audio.src === activeBlob) {
            audio.src = serverUrl;
        }
        if (activeBlob) revokeBlobUrl(activeBlob);
        delete audio.dataset.blobUrl;
    };
    if (audio.paused || audio.ended) {
        swap();
    } else {
        audio.addEventListener('ended', swap, { once: true });
    }
}

function formatVoiceDuration(seconds) {
    if (!seconds || !Number.isFinite(seconds)) return '';
    return `${seconds.toFixed(1)} Sec`;
}

function formatReplayLabel(durationSec, playing = false) {
    const sec = durationSec && Number.isFinite(durationSec) ? durationSec.toFixed(1) : null;
    if (!sec) return playing ? '🔊 ▶' : '🔊';
    return playing ? `🔊 ${sec}s ▶` : `🔊 ${sec}s`;
}

function updateReplayButtonLabel(replayBtn, durationSec, playing = false) {
    if (!replayBtn) return;
    replayBtn.textContent = formatReplayLabel(durationSec, playing);
    replayBtn.dataset.durationSec = durationSec != null ? String(durationSec) : '';
}

function getRecorderMimeType() {
    if (typeof MediaRecorder === 'undefined') return '';
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac', 'audio/ogg;codecs=opus'];
    for (const type of types) {
        if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return '';
}

function toggleChatActionButton() {
    if (!sendButton || !chatInput) return;
    const hasText = chatInput.value.trim().length > 0;
    if (hasText) {
        sendButton.textContent = '發送';
        sendButton.dataset.mode = 'send';
        sendButton.classList.remove('record-mode');
        sendButton.setAttribute('aria-label', '發送訊息');
    } else {
        sendButton.textContent = '🎤';
        sendButton.dataset.mode = 'record';
        sendButton.classList.add('record-mode');
        sendButton.setAttribute('aria-label', '按住錄音，左滑取消');
    }
}

function clearRecordingButtonState() {
    sendButton?.classList.remove('recording');
    sendButton?.classList.remove('recording-pending');
    recordPending = false;
}

function setRecordPendingState() {
    recordPending = true;
    sendButton?.classList.add('recording-pending');
}

function cleanupRecordStream() {
    if (recordStream) {
        recordStream.getTracks().forEach((track) => track.stop());
        recordStream = null;
    }
}

function ensureVoiceRecordOverlay() {
    if (voiceRecordOverlay) return voiceRecordOverlay;
    const wrap = document.getElementById('chat-input-wrap');
    if (!wrap) return null;
    voiceRecordOverlay = document.createElement('div');
    voiceRecordOverlay.id = 'voice-record-overlay';
    voiceRecordOverlay.innerHTML = `
        <div class="voice-record-cancel-zone" id="voice-record-cancel-zone">
            <span class="voice-record-cancel-icon">🗑️</span>
            <span class="voice-record-cancel-label">鬆手取消</span>
        </div>
        <div class="voice-record-timer" id="voice-record-timer">0:00</div>
        <div class="voice-record-hint">← 滑動取消</div>
    `;
    wrap.appendChild(voiceRecordOverlay);
    return voiceRecordOverlay;
}

function formatRecordTimer(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${String(sec).padStart(2, '0')}`;
}

function updateVoiceRecordOverlay() {
    const overlay = ensureVoiceRecordOverlay();
    if (!overlay) return;
    const cancelZone = overlay.querySelector('#voice-record-cancel-zone');
    const timerEl = overlay.querySelector('#voice-record-timer');
    cancelZone?.classList.toggle('armed', recordCancelArmed);
    sendButton?.classList.toggle('recording-cancel-pending', recordCancelArmed && (isRecording || recordPending));
    if (timerEl && (isRecording || recordPending)) {
        const elapsed = isRecording ? Date.now() - recordStartTime : 0;
        timerEl.textContent = formatRecordTimer(elapsed);
    }
}

function showVoiceRecordOverlay() {
    const overlay = ensureVoiceRecordOverlay();
    if (!overlay) return;
    overlay.classList.add('visible');
    updateVoiceRecordOverlay();
}

function hideVoiceRecordOverlay() {
    voiceRecordOverlay?.classList.remove('visible');
    sendButton?.classList.remove('recording-cancel-pending');
    voiceRecordOverlay?.querySelector('#voice-record-cancel-zone')?.classList.remove('armed');
}

function startRecordTimer() {
    stopRecordTimer();
    recordTimerInterval = setInterval(() => updateVoiceRecordOverlay(), 100);
}

function stopRecordTimer() {
    if (recordTimerInterval) {
        clearInterval(recordTimerInterval);
        recordTimerInterval = null;
    }
}

function onRecordPointerMove(event) {
    if (!recordPointerDown && !isRecording && !recordPending) return;
    const dx = event.clientX - recordStartClientX;
    const armed = dx < -VOICE_CANCEL_SLIDE_PX;
    if (armed !== recordCancelArmed) {
        recordCancelArmed = armed;
        updateVoiceRecordOverlay();
    }
    if (isRecording || recordPending) {
        event.preventDefault();
    }
}

function onRecordPointerUp(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (!recordPointerDown) return;
    recordPointerDown = false;
    removeRecordPointerListeners();
    if (recordCancelArmed) {
        cancelVoiceRecording();
        return;
    }
    if (isRecording) {
        stopVoiceRecording();
        return;
    }
    abortPendingVoiceRecording();
}

function bindRecordPointerListeners() {
    if (recordPointerHandlersBound) return;
    recordPointerHandlersBound = true;
    document.addEventListener('pointermove', onRecordPointerMove, { passive: false });
    document.addEventListener('pointerup', onRecordPointerUp);
    document.addEventListener('pointercancel', onRecordPointerUp);
}

function removeRecordPointerListeners() {
    if (!recordPointerHandlersBound) return;
    recordPointerHandlersBound = false;
    document.removeEventListener('pointermove', onRecordPointerMove);
    document.removeEventListener('pointerup', onRecordPointerUp);
    document.removeEventListener('pointercancel', onRecordPointerUp);
}

function finalizeRecordSessionUI() {
    hideVoiceRecordOverlay();
    stopRecordTimer();
    removeRecordPointerListeners();
    recordCancelArmed = false;
}

function abortPendingVoiceRecording() {
    finalizeRecordSessionUI();
    clearRecordingButtonState();
    cleanupRecordStream();
    mediaRecorder = null;
    recordChunks = [];
}

function cancelVoiceRecording() {
    recordDiscarded = true;
    clearTimeout(recordStopTimer);
    recordStopTimer = null;
    isRecording = false;
    clearRecordingButtonState();
    finalizeRecordSessionUI();
    if (mediaRecorder?.state === 'recording') {
        mediaRecorder.onstop = () => {
            mediaRecorder = null;
            recordChunks = [];
            recordDiscarded = false;
            cleanupRecordStream();
        };
        try { mediaRecorder.requestData(); } catch (_e) { /* ignore */ }
        mediaRecorder.stop();
    } else {
        mediaRecorder = null;
        recordChunks = [];
        recordDiscarded = false;
        cleanupRecordStream();
    }
}

function waitForAudioReady(audio, timeoutMs = 8000) {
    return new Promise((resolve, reject) => {
        if (audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
            resolve();
            return;
        }
        let done = false;
        const finish = (ok) => {
            if (done) return;
            done = true;
            audio.removeEventListener('canplay', onReady);
            audio.removeEventListener('canplaythrough', onReady);
            audio.removeEventListener('loadeddata', onReady);
            audio.removeEventListener('error', onError);
            clearTimeout(timer);
            ok ? resolve() : reject(new Error('audio load failed'));
        };
        const onReady = () => finish(true);
        const onError = () => finish(false);
        const timer = setTimeout(() => finish(false), timeoutMs);
        audio.addEventListener('canplay', onReady);
        audio.addEventListener('canplaythrough', onReady);
        audio.addEventListener('loadeddata', onReady);
        audio.addEventListener('error', onError);
        if (audio.networkState === HTMLMediaElement.NETWORK_EMPTY || audio.error) {
            try { audio.load(); } catch (_e) { finish(false); }
        }
    });
}

async function playVoiceWithRetry(audio, maxAttempts = VOICE_PLAY_MAX_ATTEMPTS) {
    let lastErr = null;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            await waitForAudioReady(audio);
            await audio.play();
            return;
        } catch (err) {
            lastErr = err;
            if (attempt < maxAttempts - 1) {
                await new Promise((resolve) => setTimeout(resolve, VOICE_PLAY_RETRY_MS));
                if (audio.error || audio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
                    try { audio.load(); } catch (_e) { /* ignore */ }
                }
            }
        }
    }
    throw lastErr || new Error('audio play failed');
}

function setReplayPlayingState(replayBtn, durationEl, durationSec, playing) {
    if (replayBtn) {
        replayBtn.classList.toggle('playing', playing);
        updateReplayButtonLabel(replayBtn, durationSec, playing);
    }
    if (durationEl) durationEl.classList.toggle('playing', playing);
}

async function playVoiceElement(audio, replayBtn, durationEl, options = {}) {
    const { isUserClick = false } = options;
    if (!audio) return;
    unlockGameAudio();
    const durationSec = parseFloat(replayBtn?.dataset.durationSec || '') || null;

    audio.volume = 1;
    audio.playsInline = true;
    audio.muted = false;
    audio.currentTime = 0;
    trackVoiceAudio(audio);

    try {
        setReplayPlayingState(replayBtn, durationEl, durationSec, true);
        await playVoiceWithRetry(audio);
    } catch (_err) {
        setReplayPlayingState(replayBtn, durationEl, durationSec, false);
        untrackVoiceAudio(audio);
        if (isUserClick) {
            addSystemChatMessage('語音播放失敗，請再點 🔊');
        } else {
            console.warn('[VoiceChat] autoplay failed', _err);
        }
        return;
    }

    audio.onended = () => {
        setReplayPlayingState(replayBtn, durationEl, durationSec, false);
        untrackVoiceAudio(audio);
    };
}

function beginVoiceRecordingAttempt() {
    if (Date.now() < voiceCooldownUntil) {
        addSystemChatMessage('語音冷卻中，請稍後再錄');
        return;
    }
    if (isRecording || recordPending || chatSending) return;
    if (!navigator.mediaDevices?.getUserMedia) {
        addSystemChatMessage('此裝置不支援錄音');
        return;
    }
    unlockGameAudio();
    setRecordPendingState();
    showVoiceRecordOverlay();
    startRecordTimer();
    startVoiceRecording();
}

async function startVoiceRecording() {
    try {
        recordStream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true },
        });
        if (!recordPending && !recordPointerDown) {
            cleanupRecordStream();
            finalizeRecordSessionUI();
            return;
        }

        sendButton?.classList.remove('recording-pending');
        const mimeType = getRecorderMimeType();
        mediaRecorder = mimeType
            ? new MediaRecorder(recordStream, { mimeType })
            : new MediaRecorder(recordStream);
        recordChunks = [];
        mediaRecorder.ondataavailable = (event) => {
            if (event.data?.size > 0) recordChunks.push(event.data);
        };
        mediaRecorder.onstop = () => {
            finishVoiceRecording().catch(() => {
                if (!recordDiscarded) {
                    addSystemChatMessage('語音上傳失敗');
                }
            });
        };
        mediaRecorder.start(200);
        recordStartTime = Date.now();
        isRecording = true;
        sendButton?.classList.add('recording');
        updateVoiceRecordOverlay();
        recordStopTimer = setTimeout(() => stopVoiceRecording(), VOICE_MAX_MS);
    } catch (_err) {
        clearRecordingButtonState();
        cleanupRecordStream();
        finalizeRecordSessionUI();
        addSystemChatMessage('無法使用麥克風，請檢查權限');
    }
}

function stopVoiceRecording() {
    finalizeRecordSessionUI();
    clearRecordingButtonState();
    if (!isRecording) {
        cleanupRecordStream();
        return;
    }
    clearTimeout(recordStopTimer);
    recordStopTimer = null;
    isRecording = false;
    if (mediaRecorder && mediaRecorder.state === 'recording') {
        try { mediaRecorder.requestData(); } catch (_e) { /* ignore */ }
        mediaRecorder.stop();
    } else {
        cleanupRecordStream();
    }
}

async function finishVoiceRecording() {
    stopRecordTimer();
    if (recordDiscarded) {
        recordDiscarded = false;
        mediaRecorder = null;
        recordChunks = [];
        cleanupRecordStream();
        return;
    }
    const mimeType = mediaRecorder?.mimeType || 'audio/webm';
    const blob = new Blob(recordChunks, { type: mimeType });
    mediaRecorder = null;
    recordChunks = [];
    cleanupRecordStream();

    const durationMs = Math.min(VOICE_MAX_MS, Math.max(0, Date.now() - recordStartTime));
    const durationSec = durationMs / 1000;

    if (durationMs < VOICE_MIN_MS) {
        addSystemChatMessage('錄音太短');
        return;
    }

    if (blob.size < VOICE_MIN_BYTES) return;

    const charId = player?.char_id;
    if (!charId) {
        addSystemChatMessage('尚未登入，無法傳送語音');
        return;
    }

    unlockGameAudio();

    const blobUrl = URL.createObjectURL(blob);
    applyVoiceChatBubble({ id: myId }, durationSec);
    if (window.isBattling && typeof window.__battleChatBubble === 'function') {
        window.__battleChatBubble(
            { id: myId, name: player?.name || player?.char_name },
            `🔊 ${formatVoiceDuration(durationSec)}`
        );
    }

    const row = addVoiceChatMessage(player, blobUrl, durationSec, true);
    if (row?.audio) {
        row.audio.dataset.blobUrl = blobUrl;
        playVoiceElement(row.audio, row.replayBtn, row.durationEl, { isUserClick: false });
    }

    chatSending = true;
    try {
        const result = await uploadVoiceChat(blob, charId, durationMs);
        if (!result?.success || !result.audioUrl) {
            addSystemChatMessage(result?.message || '語音上傳失敗');
            return;
        }
        voiceCooldownUntil = Date.now() + VOICE_COOLDOWN_MS;
        if (row?.audio) {
            attachServerUrlToAudio(row.audio, resolveVoiceUrl(result.audioUrl), blobUrl);
        }
    } finally {
        chatSending = false;
    }
}

export async function preloadVoiceAudioBlob(audio, remoteUrl) {
    if (!audio || !remoteUrl) return false;
    const url = resolveVoiceUrl(remoteUrl);
    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`fetch ${res.status}`);
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        audio.dataset.serverUrl = url;
        audio.dataset.blobUrl = blobUrl;
        audio.src = blobUrl;
        return true;
    } catch (err) {
        console.warn('[VoiceChat] preload failed, fallback to direct URL', err);
        audio.dataset.serverUrl = url;
        audio.src = url;
        return false;
    }
}

export function autoPlayVoiceRow(row) {
    if (!row?.audio) return;
    playVoiceElement(row.audio, row.replayBtn, row.durationEl, { isUserClick: false });
}

export async function playVoiceUrl(audioUrl, durationSec = null, isUserClick = false) {
    if (!audioUrl) return null;
    unlockGameAudio();
    const url = resolveVoiceUrl(audioUrl);
    const audio = new Audio(url);
    audio.volume = 1;
    audio.playsInline = true;
    audio.muted = false;
    trackVoiceAudio(audio);
    try {
        await playVoiceWithRetry(audio);
    } catch (_err) {
        if (isUserClick) {
            addSystemChatMessage('語音播放失敗，請再點 🔊');
        } else {
            console.warn('[VoiceChat] playVoiceUrl failed', _err);
        }
        untrackVoiceAudio(audio);
    }
    audio.onended = () => {
        untrackVoiceAudio(audio);
    };
    return { audio, durationSec };
}

export function applyChatBubble(playerData, text) {
    if (!text) return;
    const bubble = {
        msg: text.slice(0, MAX_MSG_LEN),
        msgTime: Date.now()
    };

    if (!playerData || !playerData.id || playerData.id === myId) {
        Object.assign(player, bubble);
        return;
    }

    if (allPlayers[playerData.id]) {
        Object.assign(allPlayers[playerData.id], bubble);
    }
}

export function applyVoiceChatBubble(playerData, durationSec) {
    const label = durationSec ? `🔊${durationSec.toFixed(1)}s` : '🔊';
    applyChatBubble(playerData, label);
}

export function initChat() {
    if (chatInitialized) return;
    chatInitialized = true;

    console.log('[VoiceChat] rev', VOICE_CHAT_REV);
    injectVoiceChatStyles();
    initIosViewportFix();
    toggleChatActionButton();

    if (sendButton) {
        sendButton.addEventListener('click', (event) => {
            if (sendButton.dataset.mode === 'send') {
                sendMessage();
            } else {
                event.preventDefault();
            }
        });
        sendButton.addEventListener('pointerdown', (event) => {
            if (sendButton.dataset.mode !== 'record') return;
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            event.preventDefault();
            recordPointerDown = true;
            recordStartClientX = event.clientX;
            recordCancelArmed = false;
            recordDiscarded = false;
            bindRecordPointerListeners();
            beginVoiceRecordingAttempt();
        });
    }
    if (chatInput) {
        chatInput.addEventListener('input', toggleChatActionButton);
        chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                sendMessage();
            }
        });
        chatInput.addEventListener('focus', () => {
            setTimeout(resetPageScroll, 100);
        });
        chatInput.addEventListener('blur', () => {
            document.body.style.transform = '';
            setTimeout(resetPageScroll, 100);
            setTimeout(resetPageScroll, 300);
        });
    }
    if (shortcutBookBtn) {
        shortcutBookBtn.addEventListener('click', openBookFromChat);
    }
    if (shortcutActionBtn) {
        shortcutActionBtn.addEventListener('click', openActionFromChat);
    }
}

function openBookFromChat() {
    if (window.isInTrade) {
        alert('交易中無法開啟手冊');
        return;
    }
    if (window.isBattling && window.TutorialSystem?.getStep?.() === 'battle_win') {
        setTimeout(openBookFromChat, 300);
        return;
    }
    if (window.TutorialSystem?.isActive?.() && !window.TutorialSystem.allowGameAction('open_book')) {
        return;
    }
    if (window.BookSystem && typeof window.BookSystem.open === 'function') {
        window.BookSystem.open();
    }
}

function openActionFromChat() {
    if (window.TutorialSystem?.isActive?.() && !window.TutorialSystem.allowGameAction('open_action')) {
        return;
    }
    if (window.ActionSystem && typeof window.ActionSystem.open === 'function') {
        window.ActionSystem.open();
    }
}

function sendMessage() {
    if (chatSending) return;
    if (!chatInput?.value) return;

    const messageText = chatInput.value.trim();
    if (!messageText) return;

    chatSending = true;
    try {
        if (messageText.toLowerCase() === 'book') {
            openBookFromChat();
            chatInput.value = '';
            toggleChatActionButton();
            return;
        }

        if (messageText.toLowerCase() === 'action') {
            openActionFromChat();
            chatInput.value = '';
            toggleChatActionButton();
            return;
        }

        if (messageText.toLowerCase() === 'fight') {
            const debugTierInfo = {
                rate: 1.0,
                monsters: ['monster_002', 'monster_019'],
                quantity: [1, 3],
                level: 1
            };
            startBattle(debugTierInfo);
            chatInput.value = '';
            toggleChatActionButton();
            return;
        }

        if (messageText.toLowerCase().startsWith('/jumpto')) {
            import('./jumpto.js').then(({ tryJumptoFromChat }) => {
                tryJumptoFromChat(messageText).then((result) => {
                    if (!result.handled) {
                        addSystemChatMessage('指令格式：/jumpto map004 [層數F] [x,y]（例：/jumpto map004 4F 10,10）');
                    }
                });
            });
            chatInput.value = '';
            toggleChatActionButton();
            return;
        }

        sendChat(messageText);
        applyChatBubble({ id: myId }, messageText);
        if (window.isBattling && typeof window.__battleChatBubble === 'function') {
            window.__battleChatBubble({ id: myId, name: player?.name || player?.char_name }, messageText);
        }
        addChatMessage(player, messageText, true);

        chatInput.value = '';
        toggleChatActionButton();
        chatInput.blur();
        resetPageScroll();
    } finally {
        chatSending = false;
    }
}

export function addChatMessage(playerData, message, isMe = false) {
    if (!chatBox) return;

    const messageElement = document.createElement('div');
    messageElement.classList.add('chat-message');
    if (isMe) {
        messageElement.classList.add('my-message');
    }

    const playerName = document.createElement('span');
    playerName.className = 'chat-player-name';
    const displayName = playerData?.name || playerData?.char_name || 'System';
    playerName.textContent = displayName + ':';
    playerName.style.color = isMe ? '#00A0E8' : '#E8A000';

    const messageContent = document.createElement('span');
    messageContent.className = 'chat-message-content';
    messageContent.textContent = message;

    messageElement.appendChild(playerName);
    messageElement.appendChild(messageContent);

    chatBox.appendChild(messageElement);
    chatBox.scrollTop = chatBox.scrollHeight;
}

export function addVoiceChatMessage(playerData, audioUrl, durationSec = null, isMe = false) {
    if (!chatBox || !audioUrl) return null;

    const messageElement = document.createElement('div');
    messageElement.classList.add('chat-message', 'voice-message');
    if (isMe) {
        messageElement.classList.add('my-message');
    }

    const playerName = document.createElement('span');
    playerName.className = 'chat-player-name';
    const displayName = playerData?.name || playerData?.char_name || 'System';
    playerName.textContent = displayName + ':';
    playerName.style.color = isMe ? '#00A0E8' : '#E8A000';

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'chat-voice-replay';
    replayBtn.setAttribute('aria-label', '播放語音');
    updateReplayButtonLabel(replayBtn, durationSec, false);

    const durationEl = document.createElement('span');
    durationEl.className = 'chat-voice-duration';
    durationEl.textContent = durationSec ? formatVoiceDuration(durationSec) : '';

    const audio = document.createElement('audio');
    setAudioSrc(audio, audioUrl);
    audio.preload = 'auto';
    audio.playsInline = true;

    audio.addEventListener('loadedmetadata', () => {
        if (audio.duration && Number.isFinite(audio.duration)) {
            const metaSec = audio.duration;
            durationEl.textContent = formatVoiceDuration(metaSec);
            updateReplayButtonLabel(replayBtn, metaSec, replayBtn.classList.contains('playing'));
        }
    });

    replayBtn.addEventListener('click', () => {
        const serverUrl = audio.dataset.serverUrl;
        if (serverUrl && audio.src.startsWith('blob:')) {
            setAudioSrc(audio, serverUrl);
        }
        playVoiceElement(audio, replayBtn, durationEl, { isUserClick: true });
    });

    messageElement.appendChild(playerName);
    messageElement.appendChild(replayBtn);
    if (!durationSec) {
        messageElement.appendChild(durationEl);
    }
    messageElement.appendChild(audio);

    chatBox.appendChild(messageElement);
    chatBox.scrollTop = chatBox.scrollHeight;

    return { audio, replayBtn, durationEl, messageElement };
}

export function addSystemChatMessage(message) {
    if (!chatBox) return;
    const prefix = (window.PIKA_LANG === 'en') ? 'System: ' : '系統：';
    const text = (window.PIKA_LANG === 'en' && typeof window.LZH === 'function') ? window.LZH(message) : message;
    const messageElement = document.createElement('div');
    messageElement.classList.add('chat-message', 'system');
    messageElement.textContent = prefix + text;
    chatBox.appendChild(messageElement);
    chatBox.scrollTop = chatBox.scrollHeight;
}

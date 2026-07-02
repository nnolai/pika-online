
// chat.js — 聊天視窗 + 頭頂對話泡泡

import { myId, allPlayers, sendChat } from './network.js';
import { player } from './player.js';
import { startBattle } from './battle_launcher.js';

const chatBox = document.getElementById('chat-area');
const chatInput = document.getElementById('chat-msg');
const sendButton = document.getElementById('chat-btn');
const shortcutBookBtn = document.getElementById('shortcut-book-btn');
const shortcutActionBtn = document.getElementById('shortcut-action-btn');

const BUBBLE_MS = 4000;
const MAX_MSG_LEN = 30;
let chatInitialized = false;
let chatSending = false;

function resetPageScroll() {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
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
    };

    vv.addEventListener('resize', onViewportChange);
    vv.addEventListener('scroll', onViewportChange);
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

export function initChat() {
    if (chatInitialized) return;
    chatInitialized = true;

    initIosViewportFix();

    if (sendButton) {
        sendButton.addEventListener('click', sendMessage);
    }
    if (chatInput) {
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
    if (window.BookSystem && typeof window.BookSystem.open === 'function') {
        window.BookSystem.open();
    }
}

function openActionFromChat() {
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
            return;
        }

        if (messageText.toLowerCase() === 'action') {
            openActionFromChat();
            chatInput.value = '';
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
            return;
        }

        sendChat(messageText);
        applyChatBubble({ id: myId }, messageText);
        if (window.isBattling && typeof window.__battleChatBubble === 'function') {
            window.__battleChatBubble({ id: myId, name: player?.name || player?.char_name }, messageText);
        }
        addChatMessage(player, messageText, true);

        chatInput.value = '';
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


// chat.js v13: 功能恢復！將被意外移除的 `book` 指令加回來

import { myId, allPlayers, sendChat } from './network.js';
import { startBattle } from './game.js';

const chatBox = document.getElementById('chat-area');
const chatInput = document.getElementById('chat-msg');
const sendButton = document.getElementById('chat-btn');

export function initChat() {
    if (sendButton) {
        sendButton.addEventListener('click', sendMessage);
    }
    if (chatInput) {
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                sendMessage();
            }
        });
    }
}

function sendMessage() {
    if (chatInput && chatInput.value) {
        const messageText = chatInput.value.trim();
        
        // 🚀【v13 核心修正】恢復 `book` GM 指令
        if (messageText.toLowerCase() === 'book') {
            if (window.BookSystem && typeof window.BookSystem.open === 'function') {
                console.log("GM 指令：打開冒險手冊！");
                window.BookSystem.open();
            } else {
                console.error("BookSystem尚未準備好，無法開啟。");
            }
            chatInput.value = '';
            return; // 指令執行完畢
        }

        // 保留 `fight` GM 指令
        if (messageText.toLowerCase() === 'fight') {
            console.log("GM 指令：強制進入戰鬥！");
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

        // 正常發送聊天訊息
        sendChat(messageText);

        const playerData = allPlayers[myId] || { name: window.myId || 'You', skin: 0 };
        addChatMessage(playerData, messageText, true);

        chatInput.value = '';
    }
}

export function addChatMessage(player, message, isMe = false) {
    if (!chatBox) return;

    const messageElement = document.createElement('div');
    messageElement.classList.add('chat-message');
    if (isMe) {
        messageElement.classList.add('my-message');
    }

    const playerName = document.createElement('span');
    playerName.className = 'chat-player-name';
    playerName.textContent = (player ? player.name : 'System') + ':'; 
    playerName.style.color = isMe ? '#00A0E8' : '#E8A000'; 

    const messageContent = document.createElement('span');
    messageContent.className = 'chat-message-content';
    messageContent.textContent = message;

    messageElement.appendChild(playerName);
    messageElement.appendChild(messageContent);
    
    chatBox.appendChild(messageElement);
    chatBox.scrollTop = chatBox.scrollHeight; 
}

// squad.js - 【高級 AI 隊伍重組與安全鎖機制】
/** @typedef {import('./GameBot.js').GameBot} GameBot */

/**
 * Split bots into variable-size parties (1–5).
 */
export function formSquads(bots) {
  const shuffled = [...bots].sort(() => Math.random() - 0.5);
  const squads = [];
  let i = 0;
  while (i < shuffled.length) {
    const remaining = shuffled.length - i;
    let size = Math.min(remaining, 1 + Math.floor(Math.random() * 5));
    if (size === 1 && remaining > 1) size = Math.min(2, remaining);
    if (size === 1 && squads.length > 0) {
      squads[squads.length - 1].members.push(shuffled[i]);
      i += 1;
      continue;
    }
    const members = shuffled.slice(i, i + size);
    i += size;
    if (members.length === 0) continue;
    const leader = members[0];
    leader.isPartyLeader = true;
    leader.partyRole = 'leader';
    for (let j = 1; j < members.length; j++) {
      members[j].isPartyLeader = false;
      members[j].partyRole = 'member';
      members[j].partyLeaderBot = leader;
    }
    leader.squadMembers = members;
    squads.push({ leader, members });
  }
  return squads;
}

/** Assign squad refs without party_join (deferred until dungeon). */
export function assignSquads(bots, squads) {
  for (const squad of squads) {
    for (const m of squad.members) {
      m.squad = squad;
      m.squadJoined = false;
    }
  }
}

export async function joinSquads(squads) {
  for (const squad of squads) {
    const leaderId = squad.leader.socketId;
    if (!leaderId) continue;
    
    // 隊長自己先標記狀態
    squad.leader.isPartyLeader = true;
    squad.leader.partyRole = 'leader';
    squad.leader.squadMembers = squad.members;
    squad.leader.squadJoined = true;

    for (let j = 1; j < squad.members.length; j++) {
      const m = squad.members[j];
      
      // 🛡️ 核心修復安全鎖：入隊前徹底洗底，防止殘留舊隊伍數據引致伺服器拒絕
      m.isPartyLeader = false;
      m.partyRole = 'member';
      m.partyLeaderBot = squad.leader;
      m.partySlotIndex = j;

      if (m.socket?.connected) {
        // 先退出可能殘留嘅任何隱形幽靈隊伍
        m.socket.emit('party_leave'); 
        await sleep(150);
        
        // 精準向當前有效隊長發出入隊申請
        await m.joinParty(leaderId);
        await sleep(350); // 稍微拉長間隔，緩解 NAS 網絡並發壓力
      }
      m.squadJoined = true;
    }
  }
}

/**
 * 單隊重組安全接口
 */
export async function joinSquad(squad) {
  if (!squad) return;
  // 🛡️ 如果隊長本身數據異常，先重置整隊狀態
  if (squad.leader) {
    squad.leader.squadJoined = false;
  }
  await joinSquads([squad]);
}

export function leaveSquads(squads) {
  for (const squad of squads) {
    for (const m of squad.members) {
      if (m.socket?.connected) {
        m.socket.emit('party_leave');
      }
      // 徹底還原乾淨嘅村莊 Solo 狀態數據
      m.squadJoined = false;
      m.humanPartyJoined = false;
      m.humanPartyLeaderId = null;
      m.partyLeaderId = null;
      m.isPartyLeader = false;
      m.partyRole = 'solo';
      m.partyLeaderBot = null;
      m.partySlotIndex = 0;
      m.squadMembers = null;
      m._dungeonPathCache = []; // 清空迷宮路徑
      m.currentPath = [];       // 清空村莊路徑
      m.mode = 'village';
      m.currentMapId = 'map003';
    }
  }
}

export async function leaveSquad(squad) {
  if (!squad) return;
  leaveSquads([squad]);
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
/** @typedef {import('./GameBot.js').GameBot} GameBot */

/**
 * Split bots into variable-size parties (1–5).
 * @param {GameBot[]} bots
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
    for (let j = 1; j < squad.members.length; j++) {
      const m = squad.members[j];
      m.partyLeaderBot = squad.leader;
      await m.joinParty(leaderId);
      await sleep(300);
    }
    squad.leader.squadMembers = squad.members;
    for (const m of squad.members) m.squadJoined = true;
  }
}

export async function joinSquad(squad) {
  if (!squad || squad.leader.squadJoined) return;
  await joinSquads([squad]);
}

export function leaveSquads(squads) {
  for (const squad of squads) {
    for (const m of squad.members) {
      if (m.socket?.connected) m.socket.emit('party_leave');
      m.squadJoined = false;
      m.partyLeaderBot = m.isPartyLeader ? null : squad.leader;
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

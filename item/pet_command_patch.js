// item/pet_command_patch.js — 寵物指令書 patch 匹配（瀏覽器）
(function (root) {
    function matchesPetCommandPatch(cmd, patch) {
        if (!patch) return false;
        const raw = String(cmd || '').trim();
        if (patch.from && raw === patch.from) return true;
        const kinds = patch.fromKinds || [];
        for (const kind of kinds) {
            if (kind === 'attack' && (raw === 'attack' || raw === 'force_attack')) return true;
            if (kind === 'defense' && (raw === 'defense' || raw === 'force_defense')) return true;
            if (kind === 'standby' && (raw === 'standby' || raw === 'force_standby')) return true;
            if (kind === 'skill' && /^skill_.+_lv\d+$/i.test(raw)) return true;
            if (raw === kind) return true;
        }
        return false;
    }

    function petCommandPatchFromLabel(patch) {
        if (!patch) return '';
        if (patch.fromKinds?.length) {
            const parts = [];
            if (patch.fromKinds.includes('attack')) parts.push('攻擊');
            if (patch.fromKinds.includes('skill')) {
                parts.push('鬥技');
                parts.push('魔法');
            }
            if (patch.fromKinds.includes('defense')) parts.push('防禦');
            if (patch.fromKinds.includes('standby')) parts.push('待戰');
            return parts.join('／');
        }
        const map = { attack: '攻擊', defense: '防禦', standby: '待戰' };
        return map[patch.from] || patch.from || '';
    }

    function isValidPetCommandPatch(patch) {
        return !!(patch && patch.to && (patch.from || (patch.fromKinds && patch.fromKinds.length)));
    }

    root.PetCommandPatch = {
        matchesPetCommandPatch,
        petCommandPatchFromLabel,
        isValidPetCommandPatch,
    };
})(typeof window !== 'undefined' ? window : globalThis);

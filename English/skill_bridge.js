// English/skill_bridge.js — overlay English skill names (import map redirect from battle/)
export * from '../skill/skill_database.js';
import { getSkillMeta as _orig } from '../skill/skill_database.js';

export function getSkillMeta(skillKey) {
    const meta = _orig(skillKey);
    if (!meta || window.PIKA_LANG !== 'en' || !window.PIKA_EN?.skills) return meta;
    const en = window.PIKA_EN.skills[skillKey];
    if (!en) return meta;
    return {
        ...meta,
        name: en.name || meta.name,
        description: en.description || meta.description,
    };
}

-- 技能系統種子資料（molai_game）
-- 在 phpMyAdmin 選 molai_game 後執行

INSERT INTO `Skill_Definitions`
  (`skill_key`, `name`, `category`, `sub_category`, `max_level`, `base_mp_cost`, `effect_id`, `description`)
VALUES
  ('ml_combo',        '連擊',   'battle', 'physical', 10,  5, 'ml_combo',        '物理連擊'),
  ('ml_power_slash',  '強力斬', 'battle', 'physical', 10, 10, 'ml_power_slash',  '單體高傷物理'),
  ('ml_arrow_volley', '亂射',   'battle', 'physical', 10, 15, 'ml_arrow_volley', '多箭散射'),
  ('ml_qi_bullet',    '氣功彈', 'battle', 'magic',    10, 12, 'ml_qi_bullet',    '遠程魔法'),
  ('ml_fire_bolt',    '火焰箭', 'battle', 'magic',    10, 18, 'ml_fire_bolt',    '火屬性魔法'),
  ('ml_ice_bolt',     '冰凍箭', 'battle', 'magic',    10, 18, 'ml_ice_bolt',     '冰屬性魔法'),
  ('ml_thunder_bolt', '雷電',   'battle', 'magic',    10, 20, 'ml_thunder_bolt', '雷屬性魔法'),
  ('ml_recover',      '單體治療','battle', 'magic',    10, 15, 'ml_heal_all',   '回復任意目標 HP'),
  ('life_appraise',   '鑑定',   'life',   'craft',    10,  5, NULL,              '鑑定物品等級'),
  ('life_meditate',   '冥想',   'life',   'support',  10,  0, NULL,              '非戰鬥回復 MP'),
  ('ml_v2_combo',        '連擊',       'battle', 'physical', 10, 5, 'ml_v2_combo',        'V2 連擊：每段 70% 傷害，隨機多段'),
  ('ml_v2_power_slash',  '強力斬',     'battle', 'physical', 10, 5, 'ml_v2_power_slash',  'V2 強力斬：高傷低命中'),
  ('ml_v2_magic_earth',  '落石魔法',   'battle', 'magic',    10, 10, 'ml_v2_magic_earth',  'V2 地屬性固定傷害'),
  ('ml_v2_magic_water',  '水螺旋魔法', 'battle', 'magic',    10, 10, 'ml_v2_magic_water',  'V2 水屬性固定傷害'),
  ('ml_v2_magic_fire',   '火焰魔法',   'battle', 'magic',    10, 10, 'ml_v2_magic_fire',   'V2 火屬性固定傷害'),
  ('ml_v2_magic_wind',   '閃電魔法',   'battle', 'magic',    10, 10, 'ml_v2_magic_wind',   'V2 風/雷屬性固定傷害'),
  ('life_sword_mastery', '劍術精通',   'life',   'mastery',  10,  0, NULL, '被動：攻擊 +20/LV；裝備劍類武器戰鬥練功'),
  ('life_axe_mastery',   '斧術精通',   'life',   'mastery',  10,  0, NULL, '被動：攻擊 +20/LV；裝備斧類武器戰鬥練功'),
  ('life_spear_mastery', '槍術精通',   'life',   'mastery',  10,  0, NULL, '被動：攻擊 +20/LV；裝備槍類武器戰鬥練功'),
  ('life_bow_mastery',   '弓術精通',   'life',   'mastery',  10,  0, NULL, '被動：攻擊 +20/LV；裝備弓類武器戰鬥練功'),
  ('life_magic_mastery', '魔力精通',   'life',   'mastery',  10,  0, NULL, '被動：MP上限 +150/LV'),
  ('life_mp_recovery', '魔力恢復',   'life',   'support',  10,  0, NULL, '每10分鐘回復自身10%上限MP，每升Lv +4%'),
  ('life_stamina_mastery', '體力精通', 'life',   'mastery',  10,  0, NULL, '被動：HP上限 +70/LV'),
  ('life_dark_ritual',     '黑暗儀式', 'life',   'support',  10, 10, NULL, '原地遇敵（map004）'),
  ('life_logging',         '伐木',     'life',   'gather',   10,  5, NULL, 'map004 伐木採集（每次 -5 MP）'),
  ('life_mining',          '挖礦',     'life',   'mining',   10,  5, NULL, 'map004 挖礦採集（每次 -5 MP）'),
  ('ml_v2_counter_stance', '反擊',     'battle', 'physical', 10, 10, 'ml_v2_counter_stance', 'V2 反擊：反擊率+40%起，持續回合=技能Lv'),
  ('life_hit_refinement',  '命中精修', 'life',   'refinement', 10, 0, NULL, '被動：命中 +10% 起（每升 Lv +5%）'),
  ('life_evade_refinement', '閃避精修', 'life',   'refinement', 10, 0, NULL, '被動：閃避 +10% 起（每升 Lv +5%）'),
  ('life_crit_refinement', '暴擊精修', 'life',   'refinement', 10, 0, NULL, '被動：暴擊 +10% 起（每升 Lv +5%）'),
  ('life_vit_refinement',  '體力精修', 'life',   'refinement', 10, 0, NULL, '被動：體力 +5/Lv'),
  ('life_str_refinement',  '力量精修', 'life',   'refinement', 10, 0, NULL, '被動：力量 +5/Lv'),
  ('life_tgh_refinement',  '強度精修', 'life',   'refinement', 10, 0, NULL, '被動：強度 +5/Lv'),
  ('life_agi_refinement',  '速度精修', 'life',   'refinement', 10, 0, NULL, '被動：速度 +5/Lv'),
  ('life_mag_refinement',  '魔法精修', 'life',   'refinement', 10, 0, NULL, '被動：魔法 +5/Lv'),
  ('life_ctr_refinement',  '反擊精修', 'life',   'refinement', 10, 0, NULL, '被動：反擊 +10% 起（每升 Lv +5%）'),
  ('ml_v2_mercy_strike',   '手下留情', 'battle', 'physical', 10, 10, 'ml_v2_counter_stance', '鬥技：儲氣後普攻，致命一擊留 1 HP')
ON DUPLICATE KEY UPDATE
  `name` = VALUES(`name`),
  `category` = VALUES(`category`),
  `base_mp_cost` = VALUES(`base_mp_cost`),
  `effect_id` = VALUES(`effect_id`);

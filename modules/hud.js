// 左上角地點與座標 HUD

export function updateLocationHud() {
    const locEl = document.getElementById('map-location');
    const posEl = document.getElementById('pos');
    const mapId = window.currentMapConfig?.mapId || window.player?.currentMapId;

    if (locEl) {
        if (mapId === 'map003') {
            locEl.textContent = (window.PIKA_LANG === 'en') ? 'Molai Village' : '摩拉村';
        } else if (mapId === 'map004') {
            const floor = window.currentMapConfig?.currentLevel ?? 1;
            locEl.textContent = (window.PIKA_LANG === 'en')
                ? `Dungeon ${floor}F`
                : `地下迷宮 ${floor}F`;
        } else if (mapId === 'map011') {
            const floor = window.currentMapConfig?.currentLevel ?? 1;
            locEl.textContent = (window.PIKA_LANG === 'en')
                ? `Witch Maze ${floor}F`
                : `神秘的女巫 ${floor}F`;
        } else {
            locEl.textContent = '';
        }
    }

    if (posEl && window.player) {
        posEl.textContent = `${Math.floor(window.player.gridX)}, ${Math.floor(window.player.gridY)}`;
    }
}

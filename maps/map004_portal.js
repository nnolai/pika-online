// map004 迷你版 map003 藍色魔法傳送陣（1 格）

const MINI_PORTAL_BASE_RADIUS = 52;
const PORTAL_3D_PARTICLE_CAP = 45;

export function createMap004MiniPortalState() {
    return { particles: [] };
}

export function createMap004Portal3DParticleState() {
    return { particles: [], lastTime: 0 };
}

export function updateMap004Portal3DParticles(state, originX, originZ, spawnRadius, timestamp) {
    if (!state) return;
    const dt = state.lastTime ? Math.min(50, timestamp - state.lastTime) : 16;
    state.lastTime = timestamp;
    const dtSec = dt / 1000;

    while (state.particles.length < PORTAL_3D_PARTICLE_CAP) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * spawnRadius * 0.88;
        state.particles.push({
            x: originX + Math.cos(angle) * dist,
            y: 0.06 + Math.random() * 0.12,
            z: originZ + Math.sin(angle) * dist,
            vy: 1.1 + Math.random() * 1.6,
            vx: (Math.random() - 0.5) * 0.25,
            vz: (Math.random() - 0.5) * 0.25,
            life: 1,
            maxLife: 0.7 + Math.random() * 0.55,
            size: 0.07 + Math.random() * 0.1,
        });
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.z += p.vz * dtSec;
        p.vy += 0.35 * dtSec;
        p.life -= dtSec / p.maxLife;
        if (p.life <= 0 || p.y > 4.5) state.particles.splice(i, 1);
    }
}

export function syncMap004Portal3DPoints(pointsMesh, state) {
    if (!pointsMesh || !state) return;
    const attr = pointsMesh.geometry.attributes.position;
    const particles = state.particles;
    for (let i = 0; i < PORTAL_3D_PARTICLE_CAP; i++) {
        const p = particles[i];
        const idx = i * 3;
        if (p) {
            attr.array[idx] = p.x;
            attr.array[idx + 1] = p.y;
            attr.array[idx + 2] = p.z;
        } else {
            attr.array[idx] = 0;
            attr.array[idx + 1] = -99;
            attr.array[idx + 2] = 0;
        }
    }
    attr.needsUpdate = true;
}

function updateMiniPortalParticles(state) {
    // 保留給舊介面；地面 magic ring 不再畫 2D 粒子
    if (state?.particles?.length) state.particles.length = 0;
}

export function drawMap004MiniPortal(ctx, width, height, timestamp, state) {
    if (!state) return;
    updateMiniPortalParticles(state);

    const cx = width / 2;
    const cy = height / 2;
    const t = timestamp / 1000;
    const pulse = Math.sin(timestamp / 380) * 1.2;
    const r = MINI_PORTAL_BASE_RADIUS + pulse;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = 'lighter';

    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.15);
    glow.addColorStop(0, 'rgba(100, 200, 255, 0.45)');
    glow.addColorStop(0.45, 'rgba(30, 120, 255, 0.25)');
    glow.addColorStop(1, 'rgba(0, 60, 180, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.05, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    const ringColors = ['#88ddff', '#4488ff', '#cceeff'];
    for (let ring = 0; ring < 3; ring++) {
        const ringR = r * (0.52 + ring * 0.17);
        const rot = t * (0.65 + ring * 0.25) * (ring % 2 === 0 ? 1 : -1);
        ctx.save();
        ctx.rotate(rot);
        ctx.scale(1, 0.38);
        ctx.strokeStyle = ringColors[ring];
        ctx.globalAlpha = 0.85 - ring * 0.18;
        ctx.lineWidth = ring === 0 ? 2.4 : 1.5;
        ctx.shadowColor = '#44bbff';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
        if (ring === 0) {
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * ringR * 0.58, Math.sin(a) * ringR * 0.58);
                ctx.lineTo(Math.cos(a) * ringR, Math.sin(a) * ringR);
                ctx.stroke();
            }
            for (let i = 0; i < 12; i++) {
                const a = (i / 12) * Math.PI * 2 + rot * 0.5;
                ctx.fillStyle = 'rgba(170, 220, 255, 0.9)';
                ctx.beginPath();
                ctx.arc(Math.cos(a) * ringR * 0.78, Math.sin(a) * ringR * 0.78, 1.8, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    ctx.restore();
}

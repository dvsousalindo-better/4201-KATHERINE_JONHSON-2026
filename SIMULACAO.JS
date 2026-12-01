        /* =========================================================================
            FUNDO 
           ========================================================================= */
        (function initGlobalStarfield() {
            const starCanvas = document.getElementById('starfield-canvas');
            const starCtx = starCanvas.getContext('2d');
            let stars = [];

            function resize() {
                starCanvas.width = window.innerWidth;
                starCanvas.height = window.innerHeight;
                const count = Math.min(140, Math.floor((starCanvas.width * starCanvas.height) / 11000));
                stars = [];
                for (let i = 0; i < count; i++) {
                    stars.push({
                        x: Math.random() * starCanvas.width,
                        y: Math.random() * starCanvas.height,
                        r: Math.random() * 1.6 + 0.3,
                        alpha: Math.random() * 0.8 + 0.2,
                        speed: Math.random() * 0.25 + 0.05,
                        twinkle: Math.random() * 0.02 + 0.005
                    });
                }
            }

            function draw() {
                starCtx.clearRect(0, 0, starCanvas.width, starCanvas.height);
                for (const s of stars) {
                    s.y -= s.speed;
                    if (s.y < 0) {
                        s.y = starCanvas.height;
                        s.x = Math.random() * starCanvas.width;
                    }
                    s.alpha += s.twinkle;
                    if (s.alpha > 1 || s.alpha < 0.2) s.twinkle *= -1;

                    starCtx.beginPath();
                    starCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                    starCtx.fillStyle = `rgba(248, 250, 252, ${s.alpha})`;
                    starCtx.fill();
                }
                requestAnimationFrame(draw);
            }

            window.addEventListener('resize', resize);
            resize();
            draw();
        })();


        /* =========================================================================
            JAVA SCRIPT - MOVIMENTAÇÕES 3D (360°) E OUTRAS FUNÇÕES
           =========================================================================
        */
        class Engine3D {
            constructor(canvasId, initialRotX = 0.35, initialRotY = 0.0, fov = 320) {
                this.canvas = document.getElementById(canvasId);
                this.ctx = this.canvas.getContext('2d');
                this.fov = fov;
                this.initialRot = { x: initialRotX, y: initialRotY };

                // Registra a instância globalmente para redimensionamento instantâneo
                window.orbitalEngines = window.orbitalEngines || [];
                window.orbitalEngines.push(this);

                this.cam = {
                    rotX: initialRotX,
                    rotY: initialRotY,
                    targetX: initialRotX,
                    targetY: initialRotY,
                    dragging: false,
                    lastX: 0,
                    lastY: 0
                };

                this.resize();
                window.addEventListener('resize', () => this.resize());
                this.bindCameraControls();
            }

            // Restaura a orientação inicial da câmera 3D
            resetCamera() {
                this.cam.targetX = this.initialRot.x;
                this.cam.targetY = this.initialRot.y;
            }

            // Ajusta as dimensões 
            resize() {
                if (!this.canvas || !this.canvas.parentElement) return;
                const parent = this.canvas.parentElement;
                const dpr = Math.min(window.devicePixelRatio || 1, 2);
                this.w = Math.max(10, parent.clientWidth);
                this.h = Math.max(10, parent.clientHeight);
                this.canvas.width = this.w * dpr;
                this.canvas.height = this.h * dpr;
                this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            }

            // Permite girar a câmera 3D em 360° com mouse ou toque
            bindCameraControls() {
                const el = this.canvas.parentElement;
                el.addEventListener('pointerdown', (e) => {
                    if (e.target.closest('button')) return;
                    this.cam.dragging = true;
                    this.cam.lastX = e.clientX;
                    this.cam.lastY = e.clientY;
                    el.setPointerCapture(e.pointerId);
                });

                el.addEventListener('pointermove', (e) => {
                    if (!this.cam.dragging) return;
                    const dx = e.clientX - this.cam.lastX;
                    const dy = e.clientY - this.cam.lastY;
                    this.cam.targetY += dx * 0.008;
                    this.cam.targetX = Math.max(-1.4, Math.min(1.4, this.cam.targetX + dy * 0.008));
                    this.cam.lastX = e.clientX;
                    this.cam.lastY = e.clientY;
                });

                el.addEventListener('pointerup', (e) => {
                    if (!this.cam.dragging) return;
                    this.cam.dragging = false;
                    if (el.hasPointerCapture(e.pointerId)) {
                        el.releasePointerCapture(e.pointerId);
                    }
                });

                el.addEventListener('pointercancel', () => {
                    this.cam.dragging = false;
                });
            }

            // Suaviza o movimento da câmera 
            updateCamera() {
                this.cam.rotX += (this.cam.targetX - this.cam.rotX) * 0.12;
                this.cam.rotY += (this.cam.targetY - this.cam.rotY) * 0.12;
            }

            // Rotação local de um ponto 3D nos eixos Z, X e Y
            rotateLocal(p, rx = 0, ry = 0, rz = 0) {
                let { x, y, z } = p;
                if (rz !== 0) {
                    const cz = Math.cos(rz);
                    const sz = Math.sin(rz);
                    const nx = x * cz - y * sz;
                    const ny = x * sz + y * cz;
                    x = nx;
                    y = ny;
                }
                if (rx !== 0) {
                    const cx = Math.cos(rx);
                    const sx = Math.sin(rx);
                    const ny = y * cx - z * sx;
                    const nz = y * sx + z * cx;
                    y = ny;
                    z = nz;
                }
                if (ry !== 0) {
                    const cy = Math.cos(ry);
                    const sy = Math.sin(ry);
                    const nx = x * cy - z * sy;
                    const nz = x * sy + z * cy;
                    x = nx;
                    z = nz;
                }
                return { x, y, z };
            }

            // Projeta coordenadas 3D (x, y, z) em pixels 2D na tela com perspectiva
            project(p, offsetY = 0) {
                const cosY = Math.cos(this.cam.rotY);
                const sinY = Math.sin(this.cam.rotY);
                const x1 = p.x * cosY - p.z * sinY;
                const z1 = p.z * cosY + p.x * sinY;

                const cosX = Math.cos(this.cam.rotX);
                const sinX = Math.sin(this.cam.rotX);
                const y2 = p.y * cosX - z1 * sinX;
                const z2 = z1 * cosX + p.y * sinX;

                const safeZ = Math.max(-this.fov + 30, z2);
                const scale = this.fov / (this.fov + safeZ);

                return {
                    x: this.w / 2 + x1 * scale,
                    y: (this.h / 2 + offsetY) + y2 * scale,
                    scale: scale,
                    z: z2
                };
            }

            // Limpa o canvas e desenha a grade 
            clearWithGrid() {
                const { ctx, w, h } = this;
                ctx.clearRect(0, 0, w, h);
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
                ctx.lineWidth = 1;
                for (let x = 0; x < w; x += 34) {
                    ctx.beginPath();
                    ctx.moveTo(x, 0);
                    ctx.lineTo(x, h);
                    ctx.stroke();
                }
                for (let y = 0; y < h; y += 34) {
                    ctx.beginPath();
                    ctx.moveTo(0, y);
                    ctx.lineTo(w, y);
                    ctx.stroke();
                }
            }

            // Desenha uma trajetória poligonal 3D a partir de um array de pontos
            drawPath3D(points, color, lineWidth = 1.2, dashed = false, offsetY = 0) {
                const { ctx } = this;
                ctx.save();
                ctx.strokeStyle = color;
                ctx.lineWidth = lineWidth;
                if (dashed) ctx.setLineDash([4, 4]);
                ctx.beginPath();
                points.forEach((pt, idx) => {
                    const pr = this.project(pt, offsetY);
                    if (idx === 0) ctx.moveTo(pr.x, pr.y);
                    else ctx.lineTo(pr.x, pr.y);
                });
                ctx.stroke();
                ctx.restore();
            }
        }


        /* =========================================================================
           1. SIMULAÇÃO 01: SAÍDA PELAS 5 CAMADAS DA ATMOSFERA & INSERÇÃO ORBITAL
           ========================================================================= */
        (function sim01AtmosphericExit() {
            const eng = new Engine3D('canv1', 0.16, -0.08, 350);
            const phaseEl = document.getElementById('tele1-phase');
            const dataEl = document.getElementById('tele1-data');
            const resetCamBtn = document.getElementById('resetCam1');
            const replayBtn = document.getElementById('replaySim1');

            const R_EARTH = 114;
            // Todas as 5 camadas atmosféricas terrestres com limites exatos em km e raios visuais
            const layers = [
                { maxKm: 12,    r: 134, short: 'TROPOSFERA',   range: '0–12 km',       color: 'rgba(56, 189, 248, 0.48)',  labelColor: '#38bdf8', dashed: false },
                { maxKm: 50,    r: 155, short: 'ESTRATOSFERA', range: '12–50 km',      color: 'rgba(167, 139, 250, 0.50)', labelColor: '#a78bfa', dashed: false },
                { maxKm: 85,    r: 176, short: 'MESOSFERA',    range: '50–85 km',      color: 'rgba(251, 146, 60, 0.52)',  labelColor: '#fb923c', dashed: false },
                { maxKm: 600,   r: 201, short: 'TERMOSFERA',   range: '85–600 km',     color: 'rgba(251, 191, 36, 0.72)',  labelColor: '#fbbf24', dashed: true  },
                { maxKm: 10000, r: 228, short: 'EXOSFERA',     range: '600–10.000 km', color: 'rgba(52, 211, 153, 0.68)',  labelColor: '#34d399', dashed: true  }
            ];

            let progress = 0;
            let lastTime = performance.now();
            let shockwaves = [];
            let particles = [];
            let booster = null;
            let stageSeparated = false;
            let lastLayerIdx = 0;

            function resetLaunch() {
                progress = 0;
                lastTime = performance.now();
                shockwaves = [];
                particles = [];
                booster = null;
                stageSeparated = false;
                lastLayerIdx = 0;
            }

            if (resetCamBtn) resetCamBtn.addEventListener('click', () => eng.resetCamera());
            if (replayBtn) replayBtn.addEventListener('click', resetLaunch);

            // Mapeia altitude real (km) diretamente no raio visual para cruzar cada anel no km exato
            function altitudeToRadius(km) {
                if (km <= 12) return R_EARTH + (km / 12) * 20;
                if (km <= 50) return 134 + ((km - 12) / 38) * 21;
                if (km <= 85) return 155 + ((km - 50) / 35) * 21;
                if (km <= 600) return 176 + ((km - 85) / 515) * 25;
                return 201 + Math.min(27, ((km - 600) / 450) * 27);
            }

            // Calcula estado contínuo do foguete com aceleração realista e passagem camada por camada
            function getRocketState(u) {
                const clamped = Math.max(0, Math.min(1, u));
                let altitudeKm = 0;
                let velocityKms = 0;

                if (clamped <= 0.26) {
                    // 1. Troposfera (0 -> 12 km): saída gradual da plataforma acelerando até 1,40 km/s
                    const s = clamped / 0.26;
                    const accelCurve = 0.35 * s + 0.65 * s * s;
                    altitudeKm = accelCurve * 12;
                    velocityKms = 0.45 * s + 0.95 * s * s;
                } else if (clamped <= 0.52) {
                    // 2. Estratosfera (13 -> 50 km): ganho contínuo de altitude e velocidade
                    const s = (clamped - 0.26) / 0.26;
                    altitudeKm = 12 + s * 38;
                    velocityKms = 1.40 + s * 1.45;
                } else if (clamped <= 0.70) {
                    // 3. Mesosfera (51 -> 85 km): após desacoplamento do 1º estágio, foguete mais leve acelera forte
                    const s = (clamped - 0.52) / 0.18;
                    altitudeKm = 50 + s * 35;
                    velocityKms = 2.85 + (0.65 * s + 0.35 * s * s) * 1.75;
                } else if (clamped <= 0.87) {
                    // 4. Termosfera (86 -> 600 km): aceleração orbital intensa
                    const s = (clamped - 0.70) / 0.17;
                    altitudeKm = 85 + (0.55 * s + 0.45 * s * s) * 515;
                    velocityKms = 4.60 + s * 2.25;
                } else {
                    // 5. Exosfera (601 -> 1.050 km): atinge velocidade orbital plena de 7,82 km/s
                    const s = (clamped - 0.87) / 0.13;
                    altitudeKm = 600 + s * 450;
                    velocityKms = 6.85 + s * 0.97;
                }

                const r = altitudeToRadius(altitudeKm);
                // Curva de gravidade (Gravity Turn): sobe vertical na base e inclina suavemente para órbita
                const launchAngle = -Math.PI / 2 - 0.38;
                const angularTravel = Math.pow(clamped, 1.32) * 0.84;
                const theta = launchAngle + angularTravel;
                const z = Math.sin(clamped * Math.PI) * 18;

                return {
                    x: Math.cos(theta) * r,
                    y: Math.sin(theta) * r,
                    z: z,
                    theta: theta,
                    altitudeKm: altitudeKm,
                    velocityKms: velocityKms
                };
            }

            function drawRocket3D(pos, tangentAngle, isUpperStageOnly, offsetY) {
                const { ctx } = eng;
                const scale = isUpperStageOnly ? 0.72 : 1.0;
                const nose = eng.rotateLocal({ x: 0, y: -17 * scale, z: 0 }, 0, 0, tangentAngle);
                const base = eng.rotateLocal({ x: 0, y: 13 * scale, z: 0 }, 0, 0, tangentAngle);

                const pNose = eng.project({ x: pos.x + nose.x, y: pos.y + nose.y, z: pos.z + nose.z }, offsetY);
                const pBase = eng.project({ x: pos.x + base.x, y: pos.y + base.y, z: pos.z + base.z }, offsetY);

                ctx.strokeStyle = '#f8fafc';
                ctx.lineWidth = isUpperStageOnly ? 2.8 : 4.2;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(pBase.x, pBase.y);
                ctx.lineTo(pNose.x, pNose.y);
                ctx.stroke();

                ctx.fillStyle = '#fbbf24';
                ctx.beginPath();
                ctx.arc(pNose.x, pNose.y, 3.0 * pNose.scale, 0, Math.PI * 2);
                ctx.fill();

                [-1, 1].forEach((side) => {
                    const fin = eng.rotateLocal({ x: side * 6.5 * scale, y: 14 * scale, z: 0 }, 0, 0, tangentAngle);
                    const pFin = eng.project({ x: pos.x + fin.x, y: pos.y + fin.y, z: pos.z + fin.z }, offsetY);
                    ctx.strokeStyle = '#38bdf8';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.moveTo(pBase.x, pBase.y);
                    ctx.lineTo(pFin.x, pFin.y);
                    ctx.stroke();
                });
            }

            function animate(now) {
                const dt = Math.min(0.05, ((now || performance.now()) - lastTime) / 1000);
                lastTime = now || performance.now();

                eng.updateCamera();
                eng.clearWithGrid();
                const { ctx } = eng;
                const offsetY = 142;

                // Superfície da Terra em 3D
                for (let zOff = -40; zOff <= 40; zOff += 20) {
                    const arcPts = [];
                    for (let a = -Math.PI * 0.84; a <= -Math.PI * 0.16; a += 0.06) {
                        const rSlice = Math.sqrt(Math.max(0, R_EARTH * R_EARTH - zOff * zOff));
                        arcPts.push({ x: Math.cos(a) * rSlice, y: Math.sin(a) * rSlice, z: zOff });
                    }
                    eng.drawPath3D(arcPts, zOff === 0 ? '#38bdf8' : 'rgba(29, 78, 216, 0.45)', zOff === 0 ? 2.2 : 1, false, offsetY);
                }

                // Desenha as 5 camadas atmosféricas concêntricas com etiquetas na borda direita
                const startArc = -Math.PI * 0.80;
                const endArc = -Math.PI * 0.22;
                ctx.font = '600 9.5px "Space Grotesk", sans-serif';

                layers.forEach((layer) => {
                    const shellPts = [];
                    for (let a = startArc; a <= endArc; a += 0.05) {
                        shellPts.push({ x: Math.cos(a) * layer.r, y: Math.sin(a) * layer.r, z: 0 });
                    }
                    eng.drawPath3D(shellPts, layer.color, layer.dashed ? 1.5 : 1.2, layer.dashed, offsetY);

                    const labelPt = eng.project({
                        x: Math.cos(endArc) * layer.r + 6,
                        y: Math.sin(endArc) * layer.r,
                        z: 0
                    }, offsetY);
                    ctx.fillStyle = layer.labelColor;
                    ctx.fillText(layer.short, labelPt.x, labelPt.y + 3);
                });

                // Trajetória calculada por Katherine Johnson
                const plannedPath = [];
                for (let p = 0; p <= 1; p += 0.025) {
                    plannedPath.push(getRocketState(p));
                }
                eng.drawPath3D(plannedPath, 'rgba(251, 191, 36, 0.28)', 1.2, true, offsetY);

                const curr = getRocketState(progress);
                const next = getRocketState(Math.min(1, progress + 0.008));
                const tangentAngle = Math.atan2(next.y - curr.y, next.x - curr.x) + Math.PI / 2;

                // Determina a camada exata com base na altitude inteira em km (12 -> 13 entra na Estratosfera, etc.)
                const altInt = Math.floor(curr.altitudeKm);
                let activeLayerIdx = 0;
                if (altInt <= 12) activeLayerIdx = 0;
                else if (altInt <= 50) activeLayerIdx = 1;
                else if (altInt <= 85) activeLayerIdx = 2;
                else if (altInt <= 600) activeLayerIdx = 3;
                else activeLayerIdx = 4;

                // Onda de choque ao cruzar cada limite de camada atmosférica
                if (activeLayerIdx > lastLayerIdx) {
                    shockwaves.push({ pos: { x: curr.x, y: curr.y, z: curr.z }, radius: 4, alpha: 1.0 });
                }
                lastLayerIdx = activeLayerIdx;

                // Desacoplamento limpo do 1º estágio aos 50 km (entrada na Mesosfera)
                if (altInt >= 50 && !stageSeparated) {
                    stageSeparated = true;
                    // Vetor radial para trás: o 1º estágio cai suavemente em direção à Terra sem girar para o lado errado
                    const radialOutX = Math.cos(curr.theta);
                    const radialOutY = Math.sin(curr.theta);
                    booster = {
                        x: curr.x - radialOutX * 8,
                        y: curr.y - radialOutY * 8,
                        z: curr.z,
                        vx: -radialOutX * 14,
                        vy: -radialOutY * 14 + 6,
                        rot: tangentAngle,
                        life: 1.0
                    };
                }

                // Ondas de transição de camada
                for (let i = shockwaves.length - 1; i >= 0; i--) {
                    const sw = shockwaves[i];
                    sw.radius += 28 * dt;
                    sw.alpha -= 0.75 * dt;
                    if (sw.alpha <= 0) {
                        shockwaves.splice(i, 1);
                        continue;
                    }
                    const proj = eng.project(sw.pos, offsetY);
                    ctx.strokeStyle = `rgba(251, 191, 36, ${sw.alpha})`;
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.ellipse(proj.x, proj.y, sw.radius * proj.scale, sw.radius * 0.45 * proj.scale, tangentAngle, 0, Math.PI * 2);
                    ctx.stroke();
                }

                // Partículas de propulsão na base do foguete
                const exhaustDirX = -Math.sin(tangentAngle);
                const exhaustDirY = Math.cos(tangentAngle);
                for (let i = 0; i < 2; i++) {
                    particles.push({
                        x: curr.x + exhaustDirX * 11 + (Math.random() - 0.5) * 2.5,
                        y: curr.y + exhaustDirY * 11 + (Math.random() - 0.5) * 2.5,
                        z: curr.z + (Math.random() - 0.5) * 2.5,
                        vx: exhaustDirX * (16 + curr.velocityKms * 2),
                        vy: exhaustDirY * (16 + curr.velocityKms * 2),
                        life: 1.0
                    });
                }
                for (let i = particles.length - 1; i >= 0; i--) {
                    const pt = particles[i];
                    pt.x += pt.vx * dt;
                    pt.y += pt.vy * dt;
                    pt.life -= 2.1 * dt;
                    if (pt.life <= 0) {
                        particles.splice(i, 1);
                        continue;
                    }
                    const proj = eng.project(pt, offsetY);
                    ctx.fillStyle = stageSeparated
                        ? `rgba(56, 189, 248, ${pt.life})`
                        : `rgba(249, 115, 22, ${pt.life})`;
                    ctx.beginPath();
                    ctx.arc(proj.x, proj.y, 3.0 * pt.life * proj.scale, 0, Math.PI * 2);
                    ctx.fill();
                }

                // 1º estágio descartado descendo suavemente em direção à Terra
                if (booster && booster.life > 0) {
                    booster.x += booster.vx * dt;
                    booster.y += booster.vy * dt;
                    booster.vy += 12 * dt; // Gravidade puxando o estágio vazio de volta
                    booster.rot += 0.35 * dt;
                    booster.life -= 0.42 * dt;
                    ctx.save();
                    ctx.globalAlpha = Math.max(0, booster.life);
                    drawRocket3D(booster, booster.rot, true, offsetY);
                    ctx.restore();
                }

                // Foguete principal
                drawRocket3D(curr, tangentAngle, stageSeparated, offsetY);

                // Telemetria sincronizada em tempo real
                const currentLayer = layers[activeLayerIdx];
                const stageBadge = stageSeparated ? ' · 2º ESTÁGIO' : ' · 1º ESTÁGIO';
                phaseEl.textContent = `CAMADA: ${currentLayer.short} (${currentLayer.range})`;
                dataEl.textContent = `ALT: ${altInt.toLocaleString('pt-BR')} km | VEL: ${curr.velocityKms.toFixed(2)} km/s${stageBadge}`;

                // Ciclo total de ~16,5 segundos para leitura nítida da subida km a km
                progress += dt * 0.060;
                if (progress > 1.06) {
                    resetLaunch();
                }
                requestAnimationFrame(animate);
            }
            requestAnimationFrame(animate);
        })();

        /* =========================================================================
           3. SIMULAÇÃO 03: IDA E VOLTA DA LUA — TRAJETÓRIA DE RETORNO LIVRE (APOLLO 11)
           ========================================================================= */
        (function sim03Translunar3D() {
            const eng = new Engine3D('canv3', 0.52, -0.18, 345);
            const phaseEl = document.getElementById('tele3-phase');
            const dataEl = document.getElementById('tele3-data');
            const resetCamBtn = document.getElementById('resetCam3');
            const replayBtn = document.getElementById('replaySim3');

            const R_LEO = 25;
            const R_MOON_ORBIT = 114;
            const R_FLYBY = 16;
            const TILT_X = 0.18;
            const TILT_Z = 0.10;

            let progress = 0;
            let lastTime = performance.now();
            let trail = [];

            function resetMission() {
                progress = 0;
                lastTime = performance.now();
                trail = [];
            }

            if (resetCamBtn) resetCamBtn.addEventListener('click', () => eng.resetCamera());
            if (replayBtn) replayBtn.addEventListener('click', resetMission);

            function toOrbital3D(x, y, z) {
                return eng.rotateLocal({ x, y, z }, TILT_X, 0, TILT_Z);
            }

            // Posição contínua da Lua ao longo de todo o ciclo (chega em ângulo 0 exatamente em progress = 0.54)
            function getMoonState(u) {
                const moonAngle = (u - 0.54) * 0.62;
                const raw = {
                    x: Math.cos(moonAngle) * R_MOON_ORBIT,
                    y: 0,
                    z: Math.sin(moonAngle) * R_MOON_ORBIT
                };
                return {
                    angle: moonAngle,
                    raw: raw,
                    pos3D: toOrbital3D(raw.x, raw.y, raw.z)
                };
            }

            // Interpolação cúbica de Bezier suave (C¹ contínua)
            function evalBezier(p0, p1, p2, p3, s) {
                const inv = 1 - s;
                const b0 = inv * inv * inv;
                const b1 = 3 * inv * inv * s;
                const b2 = 3 * inv * s * s;
                const b3 = s * s * s;
                return {
                    x: b0 * p0.x + b1 * p1.x + b2 * p2.x + b3 * p3.x,
                    y: b0 * p0.y + b1 * p1.y + b2 * p2.y + b3 * p3.y,
                    z: b0 * p0.z + b1 * p1.z + b2 * p2.z + b3 * p3.z
                };
            }

            // Pontos de controle exatos que garantem continuidade perfeita entre Órbita -> Ida -> Contorno Lunar -> Volta
            const moonAtEntry = getMoonState(0.48).raw;
            const moonAtExit = getMoonState(0.60).raw;

            const OUT_P0 = { x: 0, y: 0, z: -R_LEO };
            const OUT_P1 = { x: 52, y: 4, z: -R_LEO - 2 };
            const OUT_P2 = { x: moonAtEntry.x - 24, y: 3, z: moonAtEntry.z - R_FLYBY - 3 };
            const OUT_P3 = { x: moonAtEntry.x, y: 0, z: moonAtEntry.z - R_FLYBY };

            const RET_P0 = { x: moonAtExit.x, y: 0, z: moonAtExit.z + R_FLYBY };
            const RET_P1 = { x: moonAtExit.x - 24, y: -3, z: moonAtExit.z + R_FLYBY + 3 };
            const RET_P2 = { x: 48, y: -4, z: 24 };
            const RET_P3 = { x: 0, y: 0, z: 20 };

            function getSpacecraftState(u) {
                const clamped = Math.max(0, Math.min(1, u));

                if (clamped < 0.16) {
                    // 1. Órbita terrestre de estacionamento 
                    const s = clamped / 0.16;
                    const ang = -Math.PI * 2.5 + s * Math.PI * 2;
                    return {
                        pos3D: toOrbital3D(Math.cos(ang) * R_LEO, 0, Math.sin(ang) * R_LEO),
                        phase: '1. ÓRBITA DE ESTACIONAMENTO',
                        detail: 'AGUARDANDO JANELA DE IDA (TLI)...',
                        isReturn: false,
                        burning: false
                    };
                }

                if (clamped < 0.48) {
                    // 2. Ida Translunar (TLI): curva suave da Terra até o ponto de entrada da Lua
                    const s = (clamped - 0.16) / 0.32;
                    const smoothS = s * s * (3 - 2 * s); // aceleração e aproximação suaves
                    const raw = evalBezier(OUT_P0, OUT_P1, OUT_P2, OUT_P3, smoothS);
                    const distKm = Math.round(185 + smoothS * 384215);
                    return {
                        pos3D: toOrbital3D(raw.x, raw.y, raw.z),
                        phase: s < 0.14 ? '2. IGNIÇÃO DE IDA (TLI · 10,8 km/s)' : '2. IDA TRANSLUNAR (TERRA → LUA)',
                        detail: `DIST. TERRA: ${distKm.toLocaleString('pt-BR')} km`,
                        isReturn: false,
                        burning: s < 0.14
                    };
                }

                if (clamped < 0.60) {
                    // 3. Contorno gravitacional pelo lado oculto da Lua 
                    const s = (clamped - 0.48) / 0.12;
                    const liveMoon = getMoonState(clamped).raw;
                    const alpha = -Math.PI / 2 + s * Math.PI;
                    const raw = {
                        x: liveMoon.x + Math.cos(alpha) * R_FLYBY,
                        y: 0,
                        z: liveMoon.z + Math.sin(alpha) * R_FLYBY
                    };
                    return {
                        pos3D: toOrbital3D(raw.x, raw.y, raw.z),
                        phase: '3. CONTORNO GRAVITACIONAL DA LUA',
                        detail: 'ESTILINGUE LUNAR · RETORNO TRAVADO',
                        isReturn: s > 0.5,
                        burning: false
                    };
                }

                if (clamped < 0.93) {
                    // 4. Volta à Terra (Retorno Livre): curva suave da saída da Lua até a atmosfera terrestre
                    const s = (clamped - 0.60) / 0.33;
                    const smoothS = s * s * (3 - 2 * s);
                    const raw = evalBezier(RET_P0, RET_P1, RET_P2, RET_P3, smoothS);
                    const distKm = Math.max(120, Math.round((1 - smoothS) * 384400));
                    return {
                        pos3D: toOrbital3D(raw.x, raw.y, raw.z),
                        phase: s < 0.12 ? '4. IGNIÇÃO DE VOLTA (TEI)' : '4. VOLTA À TERRA (RETORNO LIVRE)',
                        detail: `DIST. TERRA: ${distKm.toLocaleString('pt-BR')} km`,
                        isReturn: true,
                        burning: s < 0.12
                    };
                }

                // 5. Chegada e reentrada segura na Terra
                return {
                    pos3D: toOrbital3D(RET_P3.x, RET_P3.y, RET_P3.z),
                    phase: '5. RETORNO SEGURO À TERRA CONCLUÍDO!',
                    detail: 'IDA & VOLTA (FIGURE-8): PRECISÃO 100%',
                    isReturn: true,
                    burning: false
                };
            }

            // Pré-calcula as guias da trajetória completa de ida e volta 
            const outboundGuide = [];
            const returnGuide = [];
            for (let s = 0; s <= 1; s += 0.04) {
                const pOut = evalBezier(OUT_P0, OUT_P1, OUT_P2, OUT_P3, s);
                outboundGuide.push(toOrbital3D(pOut.x, pOut.y, pOut.z));

                const pRet = evalBezier(RET_P0, RET_P1, RET_P2, RET_P3, s);
                returnGuide.push(toOrbital3D(pRet.x, pRet.y, pRet.z));
            }

            function animate(now) {
                const dt = Math.min(0.05, ((now || performance.now()) - lastTime) / 1000);
                lastTime = now || performance.now();

                eng.updateCamera();
                eng.clearWithGrid();
                const { ctx } = eng;

                // Órbita circular da Lua
                const moonOrbitPts = [];
                for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.08) {
                    moonOrbitPts.push(toOrbital3D(Math.cos(a) * R_MOON_ORBIT, 0, Math.sin(a) * R_MOON_ORBIT));
                }
                eng.drawPath3D(moonOrbitPts, 'rgba(203, 213, 225, 0.20)', 1.1, true);

                // Guias completas de Ida e Volta
                eng.drawPath3D(outboundGuide, 'rgba(251, 191, 36, 0.34)', 1.3, true);
                eng.drawPath3D(returnGuide, 'rgba(56, 189, 248, 0.34)', 1.3, true);

                const moon = getMoonState(progress);
                const encounterMoon = getMoonState(0.54);
                const ship = getSpacecraftState(progress);

                // Atualiza o rastro luminoso contínuo atrás da nave
                trail.push({ pos: ship.pos3D, isReturn: ship.isReturn });
                if (trail.length > 70) trail.shift();

                for (let i = 1; i < trail.length; i++) {
                    const ratio = i / trail.length;
                    const pA = eng.project(trail[i - 1].pos);
                    const pB = eng.project(trail[i].pos);
                    ctx.strokeStyle = trail[i].isReturn
                        ? `rgba(56, 189, 248, ${ratio * 0.85})`
                        : `rgba(251, 191, 36, ${ratio * 0.85})`;
                    ctx.lineWidth = 1.2 + ratio * 1.8;
                    ctx.beginPath();
                    ctx.moveTo(pA.x, pA.y);
                    ctx.lineTo(pB.x, pB.y);
                    ctx.stroke();
                }

                // Ordenação de profundidade  entre Terra, Ponto de Encontro, Lua e Nave
                const queue = [];

                const pEarth = eng.project({ x: 0, y: 0, z: 0 });
                queue.push({
                    z: pEarth.z,
                    draw: () => {
                        ctx.fillStyle = '#1d4ed8';
                        ctx.beginPath();
                        ctx.arc(pEarth.x, pEarth.y, 15.5 * pEarth.scale, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.strokeStyle = '#38bdf8';
                        ctx.lineWidth = 1.5;
                        ctx.stroke();
                        ctx.font = '600 9.5px "Space Grotesk", sans-serif';
                        ctx.fillStyle = '#93c5fd';
                        ctx.fillText('TERRA', pEarth.x - 15, pEarth.y + 25 * pEarth.scale);
                    }
                });

                const pEncounter = eng.project(encounterMoon.pos3D);
                queue.push({
                    z: pEncounter.z,
                    draw: () => {
                        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
                        ctx.setLineDash([3, 3]);
                        ctx.lineWidth = 1.1;
                        ctx.beginPath();
                        ctx.arc(pEncounter.x, pEncounter.y, 12 * pEncounter.scale, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                });

                const pMoon = eng.project(moon.pos3D);
                queue.push({
                    z: pMoon.z,
                    draw: () => {
                        ctx.fillStyle = '#cbd5e1';
                        ctx.beginPath();
                        ctx.arc(pMoon.x, pMoon.y, 9.5 * pMoon.scale, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.font = '600 9.5px "Space Grotesk", sans-serif';
                        ctx.fillStyle = '#e2e8f0';
                        ctx.fillText('LUA', pMoon.x - 9, pMoon.y - 13 * pMoon.scale);
                    }
                });

                const pShip = eng.project(ship.pos3D);
                queue.push({
                    z: pShip.z,
                    draw: () => {
                        if (ship.burning) {
                            ctx.fillStyle = 'rgba(249, 115, 22, 0.70)';
                            ctx.beginPath();
                            ctx.arc(pShip.x, pShip.y, 9.5 * pShip.scale, 0, Math.PI * 2);
                            ctx.fill();
                        }
                        if (progress >= 0.93) {
                            const pulse = (Date.now() % 900) / 900;
                            ctx.strokeStyle = `rgba(52, 211, 153, ${1 - pulse})`;
                            ctx.lineWidth = 2;
                            ctx.beginPath();
                            ctx.arc(pShip.x, pShip.y, (5 + pulse * 11) * pShip.scale, 0, Math.PI * 2);
                            ctx.stroke();
                        }
                        ctx.fillStyle = ship.isReturn ? '#38bdf8' : '#fbbf24';
                        ctx.beginPath();
                        ctx.arc(pShip.x, pShip.y, 4.6 * pShip.scale, 0, Math.PI * 2);
                        ctx.fill();
                    }
                });

                queue.sort((a, b) => b.z - a.z);
                queue.forEach((item) => item.draw());

                phaseEl.textContent = ship.phase;
                dataEl.textContent = ship.detail;

                // Ciclo contínuo e fluido de ~17 segundos sem saltos ou engasgos
                progress += dt * 0.058;
                if (progress > 1.0) {
                    resetMission();
                }
                requestAnimationFrame(animate);
            }
            requestAnimationFrame(animate);
        })();


        /* =========================================================================
           2. SIMULAÇÃO 02: PONTO DE RETROFOGO & REENTRADA (FRIENDSHIP 7)
           ========================================================================= */
        (function sim02Reentry3D() {
            const eng = new Engine3D('canv2', 0.38, 0.2, 310);
            const phaseEl = document.getElementById('tele2-phase');
            const dataEl = document.getElementById('tele2-data');
            const resetCamBtn = document.getElementById('resetCam2');
            const replayBtn = document.getElementById('replaySim2');

            const R_EARTH = 56;
            const R_ATMO = 68;
            const R_ORBIT = 96;
            let cycle = 0;

            if (resetCamBtn) resetCamBtn.addEventListener('click', () => eng.resetCamera());
            if (replayBtn) replayBtn.addEventListener('click', () => { cycle = 0; });

            function drawEarth3D() {
                const { ctx } = eng;
                const center = eng.project({ x: 0, y: 0, z: 0 });

                const atmoGrad = ctx.createRadialGradient(center.x, center.y, R_EARTH * center.scale, center.x, center.y, R_ATMO * 1.25 * center.scale);
                atmoGrad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
                atmoGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
                ctx.fillStyle = atmoGrad;
                ctx.beginPath();
                ctx.arc(center.x, center.y, R_ATMO * 1.25 * center.scale, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#0c2461';
                ctx.beginPath();
                ctx.arc(center.x, center.y, R_EARTH * center.scale, 0, Math.PI * 2);
                ctx.fill();

                for (let lon = 0; lon < Math.PI; lon += Math.PI / 4) {
                    const pts = [];
                    for (let lat = 0; lat <= Math.PI * 2 + 0.1; lat += 0.2) {
                        pts.push({
                            x: R_EARTH * Math.sin(lat) * Math.cos(lon),
                            y: R_EARTH * Math.cos(lat),
                            z: R_EARTH * Math.sin(lat) * Math.sin(lon)
                        });
                    }
                    eng.drawPath3D(pts, 'rgba(56, 189, 248, 0.25)', 0.9);
                }

                ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.arc(center.x, center.y, R_ATMO * center.scale, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            function animate() {
                eng.updateCamera();
                eng.clearWithGrid();
                const { ctx } = eng;

                const orbitPts = [];
                for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.1) {
                    orbitPts.push(eng.rotateLocal({ x: Math.cos(a) * R_ORBIT, y: 0, z: Math.sin(a) * R_ORBIT }, 0.35, 0, -0.25));
                }
                eng.drawPath3D(orbitPts, 'rgba(56, 189, 248, 0.28)', 1.1, true);

                const retroPos = eng.rotateLocal({ x: Math.cos(Math.PI * 0.95) * R_ORBIT, y: 0, z: Math.sin(Math.PI * 0.95) * R_ORBIT }, 0.35, 0, -0.25);
                const splashPos = eng.rotateLocal({ x: Math.cos(Math.PI * 1.68) * R_EARTH, y: 0, z: Math.sin(Math.PI * 1.68) * R_EARTH }, 0.35, 0, -0.25);

                const reentryPts = [];
                for (let s = 0; s <= 1; s += 0.05) {
                    const ang = Math.PI * 0.95 + s * (Math.PI * 0.73);
                    const rad = R_ORBIT - Math.pow(s, 1.35) * (R_ORBIT - R_EARTH);
                    reentryPts.push(eng.rotateLocal({ x: Math.cos(ang) * rad, y: 0, z: Math.sin(ang) * rad }, 0.35, 0, -0.25));
                }
                eng.drawPath3D(reentryPts, 'rgba(249, 115, 22, 0.55)', 1.6, false);

                let cap3D;
                let heat = 0;
                let retroFiring = false;

                if (cycle < 0.52) {
                    const p = cycle / 0.52;
                    const ang = -Math.PI * 0.2 + p * (Math.PI * 1.15);
                    cap3D = eng.rotateLocal({ x: Math.cos(ang) * R_ORBIT, y: 0, z: Math.sin(ang) * R_ORBIT }, 0.35, 0, -0.25);
                    phaseEl.textContent = 'FASE: ÓRBITA TERRESTRE (17.500 MPH)';
                    dataEl.textContent = 'ESCUDO TÉRMICO: 110°C';
                } else if (cycle < 0.90) {
                    const s = (cycle - 0.52) / 0.38;
                    retroFiring = s < 0.16;
                    const ang = Math.PI * 0.95 + s * (Math.PI * 0.73);
                    const rad = R_ORBIT - Math.pow(s, 1.35) * (R_ORBIT - R_EARTH);
                    cap3D = eng.rotateLocal({ x: Math.cos(ang) * rad, y: 0, z: Math.sin(ang) * rad }, 0.35, 0, -0.25);

                    if (rad <= R_ATMO + 3 && rad >= R_EARTH + 2) {
                        heat = Math.sin(((R_ATMO + 3 - rad) / (R_ATMO - R_EARTH + 1)) * Math.PI);
                    }

                    if (retroFiring) {
                        phaseEl.textContent = 'RETROFOGO ATIVO (-135 m/s)';
                        dataEl.textContent = 'ÂNGULO DE SAÍDA: -5.4°';
                    } else if (heat > 0.2) {
                        phaseEl.textContent = 'ATRITO ATMOSFÉRICO (PLASMA)';
                        dataEl.textContent = `ESCUDO TÉRMICO: ${Math.round(110 + heat * 1540)}°C`;
                    } else {
                        phaseEl.textContent = 'DESCIDA DE PARAQUEDAS';
                        dataEl.textContent = 'ALVO ATLÂNTICO TRAVADO';
                    }
                } else {
                    cap3D = splashPos;
                    phaseEl.textContent = 'AMARAGEM SEGURA CONFIRMADA!';
                    dataEl.textContent = 'DESVIO DO ALVO: 0.0 km';
                }

                const pCap = eng.project(cap3D);
                const pRetro = eng.project(retroPos);
                const pSplash = eng.project(splashPos);

                drawEarth3D();

                if (pRetro.z < 15) {
                    ctx.strokeStyle = '#38bdf8';
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.arc(pRetro.x, pRetro.y, 5 * pRetro.scale, 0, Math.PI * 2);
                    ctx.stroke();
                }

                if (pSplash.z < 15) {
                    const pulse = (Date.now() % 1200) / 1200;
                    ctx.strokeStyle = `rgba(251, 191, 36, ${1 - pulse})`;
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(pSplash.x, pSplash.y, (4 + pulse * 10) * pSplash.scale, 0, Math.PI * 2);
                    ctx.stroke();
                }

                if (pCap.z < R_EARTH * 0.65) {
                    if (heat > 0.1) {
                        ctx.fillStyle = `rgba(249, 115, 22, ${heat * 0.85})`;
                        ctx.beginPath();
                        ctx.arc(pCap.x, pCap.y, (7 + heat * 7) * pCap.scale, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    if (retroFiring) {
                        ctx.fillStyle = '#38bdf8';
                        ctx.beginPath();
                        ctx.arc(pCap.x, pCap.y, 9 * pCap.scale, 0, Math.PI * 2);
                        ctx.fill();
                    }

                    ctx.fillStyle = '#fbbf24';
                    ctx.beginPath();
                    ctx.arc(pCap.x, pCap.y, 4.5 * pCap.scale, 0, Math.PI * 2);
                    ctx.fill();
                }

                cycle += 0.0028;
                if (cycle > 1) cycle = 0;
                requestAnimationFrame(animate);
            }
            animate();
        })();


        /* =========================================================================
           3. SIMULAÇÃO 03: IDA E VOLTA DA LUA — TRAJETÓRIA DE RETORNO LIVRE (APOLLO 11)
           ========================================================================= */
        (function sim03Translunar3D() {
            const eng = new Engine3D('canv3', 0.52, -0.20, 345);
            const phaseEl = document.getElementById('tele3-phase');
            const dataEl = document.getElementById('tele3-data');
            const resetCamBtn = document.getElementById('resetCam3');
            const replayBtn = document.getElementById('replaySim3');

            const R_MOON_ORBIT = 114;
            let t = 0;

            if (resetCamBtn) resetCamBtn.addEventListener('click', () => eng.resetCamera());
            if (replayBtn) replayBtn.addEventListener('click', () => { t = 0; });

            // Calcula o ponto da Lua em órbita inclinada
            function getMoonPos(angle) {
                return eng.rotateLocal({
                    x: Math.cos(angle) * R_MOON_ORBIT,
                    y: 0,
                    z: Math.sin(angle) * R_MOON_ORBIT
                }, 0.22, 0, 0.14);
            }

            // Calcula um ponto na trajetória de IDA (Terra -> Lua)
            function getOutboundPos(s, targetAngle) {
                const startAng = Math.PI * 0.72;
                const totalSweep = (targetAngle - startAng) + Math.PI * 2;
                const ang = startAng + s * totalSweep;
                const rad = 26 + Math.pow(s, 0.88) * (R_MOON_ORBIT - 14 - 26);
                return eng.rotateLocal({
                    x: Math.cos(ang) * rad,
                    y: Math.sin(s * Math.PI) * 8,
                    z: Math.sin(ang) * rad
                }, 0.22, 0, 0.14);
            }

            // Calcula um ponto na trajetória de VOLTA 
            function getReturnPos(s, targetAngle) {
                const exitAng = targetAngle + 0.14;
                const returnEndAng = Math.PI * 1.28;
                const sweep = (returnEndAng - exitAng + Math.PI * 2) % (Math.PI * 2);
                const ang = exitAng + s * sweep;
                const rad = (R_MOON_ORBIT - 14) * (1 - Math.pow(s, 1.15)) + 20 * Math.pow(s, 1.15);
                return eng.rotateLocal({
                    x: Math.cos(ang) * rad,
                    y: -Math.sin(s * Math.PI) * 8,
                    z: Math.sin(ang) * rad
                }, 0.22, 0, 0.14);
            }

            function animate() {
                eng.updateCamera();
                eng.clearWithGrid();
                const { ctx } = eng;

                // Órbita da Lua em 3D
                const moonOrbitPts = [];
                for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.08) {
                    moonOrbitPts.push(getMoonPos(a));
                }
                eng.drawPath3D(moonOrbitPts, 'rgba(203, 213, 225, 0.22)', 1.1, true);

                const interceptAngle = -0.25;
                // A Lua avança continuamente em sua órbita durante a ida e a volta
                const moonProgress = Math.min(1, t / 0.56);
                const moonCurrentAngle = interceptAngle - (1 - moonProgress) * 0.68 + Math.max(0, (t - 0.56) * 0.45);
                const moonPos = getMoonPos(moonCurrentAngle);
                const futureMoonPos = getMoonPos(interceptAngle);

                // Desenha rota completa de IDA e VOLTA 
                const outboundPts = [];
                const returnPts = [];
                for (let s = 0; s <= 1; s += 0.04) {
                    outboundPts.push(getOutboundPos(s, interceptAngle));
                    returnPts.push(getReturnPos(s, interceptAngle));
                }
                eng.drawPath3D(outboundPts, 'rgba(251, 191, 36, 0.62)', 1.6, false);
                eng.drawPath3D(returnPts, 'rgba(56, 189, 248, 0.55)', 1.5, true);

                let shipPos;
                let engineBurn = false;

                if (t < 0.16) {
                    // 1. Órbita terrestre de estacionamento
                    const p = t / 0.16;
                    const ang = -Math.PI * 1.28 + p * Math.PI * 2;
                    shipPos = eng.rotateLocal({ x: Math.cos(ang) * 26, y: 0, z: Math.sin(ang) * 26 }, 0.22, 0, 0.14);
                    phaseEl.textContent = '1. ÓRBITA DE ESTACIONAMENTO';
                    dataEl.textContent = 'AGUARDANDO JANELA DE IDA (TLI)...';
                } else if (t < 0.52) {
                    // 2. IDA (Injeção Translunar)
                    const s = (t - 0.16) / 0.36;
                    engineBurn = s < 0.12;
                    shipPos = getOutboundPos(s, interceptAngle);
                    phaseEl.textContent = engineBurn ? '2. IGNIÇÃO DE IDA (TLI · 10,8 km/s)' : '2. IDA TRANSLUNAR (TERRA → LUA)';
                    dataEl.textContent = `DIST. TERRA: ${Math.round(185 + s * 384200).toLocaleString('pt-BR')} km`;
                } else if (t < 0.64) {
                    // 3. Contorno gravitacional pelo lado oculto da Lua (Estilingue / Órbita Lunar)
                    const loop = (t - 0.52) / 0.12;
                    const loopAng = Math.PI + loop * Math.PI * 1.35;
                    const offset = eng.rotateLocal({
                        x: Math.cos(loopAng) * 16,
                        y: 0,
                        z: Math.sin(loopAng) * 16
                    }, 0.22, 0, 0.14);
                    shipPos = {
                        x: moonPos.x + offset.x,
                        y: moonPos.y + offset.y,
                        z: moonPos.z + offset.z
                    };
                    phaseEl.textContent = '3. CONTORNO GRAVITACIONAL DA LUA';
                    dataEl.textContent = 'MANOBRA DE RETORNO TRAVADA';
                } else if (t < 0.94) {
                    // 4. VOLTA 
                    const s = (t - 0.64) / 0.30;
                    engineBurn = s < 0.10;
                    shipPos = getReturnPos(s, interceptAngle);
                    const distReturn = Math.round((1 - s) * 384200);
                    phaseEl.textContent = engineBurn ? '4. IGNIÇÃO DE VOLTA (TEI)' : '4. VOLTA À TERRA (RETORNO LIVRE)';
                    dataEl.textContent = `DIST. TERRA: ${distReturn.toLocaleString('pt-BR')} km`;
                } else {
                    // 5. Chegada e reentrada segura na Terra
                    const ang = Math.PI * 1.28;
                    shipPos = eng.rotateLocal({ x: Math.cos(ang) * 20, y: 0, z: Math.sin(ang) * 20 }, 0.22, 0, 0.14);
                    phaseEl.textContent = '5. RETORNO SEGURO À TERRA CONCLUÍDO!';
                    dataEl.textContent = 'IDA & VOLTA: PRECISÃO 100%';
                }

                const queue = [];

                // Terra
                const pEarth = eng.project({ x: 0, y: 0, z: 0 });
                queue.push({
                    z: pEarth.z,
                    draw: () => {
                        ctx.fillStyle = '#1d4ed8';
                        ctx.beginPath();
                        ctx.arc(pEarth.x, pEarth.y, 16 * pEarth.scale, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.strokeStyle = '#38bdf8';
                        ctx.lineWidth = 1.5;
                        ctx.stroke();
                    }
                });

                // Ponto futuro de encontro calculado
                const pFuture = eng.project(futureMoonPos);
                queue.push({
                    z: pFuture.z,
                    draw: () => {
                        ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
                        ctx.setLineDash([3, 3]);
                        ctx.lineWidth = 1.2;
                        ctx.beginPath();
                        ctx.arc(pFuture.x, pFuture.y, 12 * pFuture.scale, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                });

                // Lua em movimento
                const pMoon = eng.project(moonPos);
                queue.push({
                    z: pMoon.z,
                    draw: () => {
                        ctx.fillStyle = '#cbd5e1';
                        ctx.beginPath();
                        ctx.arc(pMoon.x, pMoon.y, 9.5 * pMoon.scale, 0, Math.PI * 2);
                        ctx.fill();
                    }
                });

                // Nave Apollo
                const pShip = eng.project(shipPos);
                queue.push({
                    z: pShip.z,
                    draw: () => {
                        if (engineBurn) {
                            ctx.fillStyle = 'rgba(249, 115, 22, 0.65)';
                            ctx.beginPath();
                            ctx.arc(pShip.x, pShip.y, 9 * pShip.scale, 0, Math.PI * 2);
                            ctx.fill();
                        }
                        ctx.fillStyle = t >= 0.64 ? '#38bdf8' : '#fbbf24';
                        ctx.beginPath();
                        ctx.arc(pShip.x, pShip.y, 4.3 * pShip.scale, 0, Math.PI * 2);
                        ctx.fill();
                    }
                });

                queue.sort((a, b) => b.z - a.z);
                queue.forEach((item) => item.draw());

                t += 0.0020;
                if (t > 1) t = 0;
                requestAnimationFrame(animate);
            }
            animate();
        })();


        /* =========================================================================
           4. SIMULAÇÃO 04: ENCONTRO ORBITAL LUNAR (EAGLE & COLUMBIA)
           ========================================================================= */
        (function sim04LunarRendezvous3D() {
            const eng = new Engine3D('canv4', 0.42, 0.15, 320);
            const phaseEl = document.getElementById('tele4-phase');
            const dataEl = document.getElementById('tele4-data');
            const resetCamBtn = document.getElementById('resetCam4');
            const replayBtn = document.getElementById('replaySim4');

            const R_MOON = 42;
            const R_ORBIT = 88;
            let t = 0;

            if (resetCamBtn) resetCamBtn.addEventListener('click', () => eng.resetCamera());
            if (replayBtn) replayBtn.addEventListener('click', () => { t = 0; });

            function animate() {
                eng.updateCamera();
                eng.clearWithGrid();
                const { ctx } = eng;

                const columbiaOrbitPts = [];
                for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.1) {
                    columbiaOrbitPts.push({ x: Math.cos(a) * R_ORBIT, y: 0, z: Math.sin(a) * R_ORBIT });
                }
                eng.drawPath3D(columbiaOrbitPts, 'rgba(56, 189, 248, 0.35)', 1.2, false);

                const colAngle = t * Math.PI * 2.2;
                const colPos = { x: Math.cos(colAngle) * R_ORBIT, y: 0, z: Math.sin(colAngle) * R_ORBIT };

                let eaglePos;
                let docked = false;

                if (t < 0.2) {
                    const surfAng = colAngle - 0.85;
                    eaglePos = eng.rotateLocal({ x: Math.cos(surfAng) * R_MOON, y: 0, z: Math.sin(surfAng) * R_MOON }, 0.45, 0, 0);
                    phaseEl.textContent = 'EAGLE: BASE TRANQUILITY (LUA)';
                    dataEl.textContent = 'CALCULANDO JANELA DE SUBIDA...';
                } else if (t < 0.78) {
                    const s = (t - 0.2) / 0.58;
                    const ease = 1 - Math.pow(1 - s, 2.2);
                    const rad = R_MOON + ease * (R_ORBIT - R_MOON);
                    const tilt = 0.45 * (1 - ease);
                    const ang = colAngle - 0.85 * (1 - ease);

                    eaglePos = eng.rotateLocal({ x: Math.cos(ang) * rad, y: 0, z: Math.sin(ang) * rad }, tilt, 0, 0);
                    const distKm = Math.round((1 - ease) * 110);
                    phaseEl.textContent = 'CORREÇÃO DE PLANO ORBITAL (Δi)';
                    dataEl.textContent = `DISTÂNCIA RELATIVA: ${distKm} km`;
                } else {
                    eaglePos = { ...colPos };
                    docked = true;
                    phaseEl.textContent = 'ACOPLAMENTO CONCLUÍDO (RENDEZVOUS)!';
                    dataEl.textContent = 'Δv RELATIVO: 0.0 m/s • PRONTO P/ TERRA';
                }

                const queue = [];

                const pMoon = eng.project({ x: 0, y: 0, z: 0 });
                queue.push({
                    z: pMoon.z,
                    draw: () => {
                        ctx.fillStyle = '#475569';
                        ctx.beginPath();
                        ctx.arc(pMoon.x, pMoon.y, R_MOON * pMoon.scale, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
                        ctx.lineWidth = 1.4;
                        ctx.stroke();
                    }
                });

                const pCol = eng.project(colPos);
                queue.push({
                    z: pCol.z,
                    draw: () => {
                        ctx.fillStyle = '#38bdf8';
                        ctx.beginPath();
                        ctx.arc(pCol.x, pCol.y, 5.2 * pCol.scale, 0, Math.PI * 2);
                        ctx.fill();
                    }
                });

                const pEagle = eng.project(eaglePos);
                queue.push({
                    z: pEagle.z,
                    draw: () => {
                        if (docked) {
                            const pulse = (Date.now() % 900) / 900;
                            ctx.strokeStyle = `rgba(74, 222, 128, ${1 - pulse})`;
                            ctx.lineWidth = 2;
                            ctx.beginPath();
                            ctx.arc(pEagle.x, pEagle.y, (6 + pulse * 12) * pEagle.scale, 0, Math.PI * 2);
                            ctx.stroke();
                        }
                        ctx.fillStyle = docked ? '#4ade80' : '#fbbf24';
                        ctx.beginPath();
                        ctx.arc(pEagle.x, pEagle.y, 4.5 * pEagle.scale, 0, Math.PI * 2);
                        ctx.fill();
                    }
                });

                queue.sort((a, b) => b.z - a.z);
                queue.forEach((item) => item.draw());

                t += 0.0025;
                if (t > 1) t = 0;
                requestAnimationFrame(animate);
            }
            animate();
        })();


        /* =========================================================================
           5. SIMULAÇÃO 05: NAVEGAÇÃO ASTRONÔMICA & TELEMETRIA LANGLEY (APOLLO 13)
           ========================================================================= */
        (function sim05CelestialNav3D() {
            const eng = new Engine3D('canv5', 0.32, 0.0, 350);
            const dataEl = document.getElementById('tele5-data');
            const resetCamBtn = document.getElementById('resetCam5');

            const R_EARTH = 66;
            let globeRot = 0;
            let shipAngle = 0;
            const starPos = { x: 175, y: -85, z: -40 };

            if (resetCamBtn) resetCamBtn.addEventListener('click', () => eng.resetCamera());

            function animate() {
                eng.updateCamera();
                eng.clearWithGrid();
                const { ctx } = eng;

                // Meridianos da esfera 
                for (let lon = 0; lon < Math.PI; lon += Math.PI / 6) {
                    const pts = [];
                    for (let lat = 0; lat <= Math.PI * 2 + 0.1; lat += 0.15) {
                        const raw = {
                            x: R_EARTH * Math.sin(lat) * Math.cos(lon),
                            y: R_EARTH * Math.cos(lat),
                            z: R_EARTH * Math.sin(lat) * Math.sin(lon)
                        };
                        pts.push(eng.rotateLocal(raw, 0.25, globeRot, 0));
                    }
                    eng.drawPath3D(pts, 'rgba(56, 189, 248, 0.28)', 1);
                }

                // Paralelos de latitude 3D
                for (let lat = -Math.PI / 3; lat <= Math.PI / 3; lat += Math.PI / 6) {
                    const rCircle = R_EARTH * Math.cos(lat);
                    const yPos = R_EARTH * Math.sin(lat);
                    const pts = [];
                    for (let lon = 0; lon <= Math.PI * 2 + 0.1; lon += 0.15) {
                        const raw = { x: rCircle * Math.cos(lon), y: yPos, z: rCircle * Math.sin(lon) };
                        pts.push(eng.rotateLocal(raw, 0.25, globeRot, 0));
                    }
                    eng.drawPath3D(pts, 'rgba(139, 92, 246, 0.28)', 1);
                }

                // Estação NASA 
                const langleyRaw = {
                    x: R_EARTH * Math.cos(-0.62) * Math.cos(1.1),
                    y: R_EARTH * Math.sin(-0.62),
                    z: R_EARTH * Math.cos(-0.62) * Math.sin(1.1)
                };
                const langleyPos = eng.rotateLocal(langleyRaw, 0.25, globeRot, 0);
                const pLangley = eng.project(langleyPos);

                // Trajetória orbital de retorno da Apollo 13
                const shipPos = eng.rotateLocal({
                    x: Math.cos(shipAngle) * 115,
                    y: Math.sin(shipAngle * 0.5) * 28,
                    z: Math.sin(shipAngle) * 115
                }, 0.2, 0, -0.18);

                const pShip = eng.project(shipPos);
                const pStar = eng.project(starPos);

                // Estrela-guia Canopus
                ctx.fillStyle = '#fef08a';
                ctx.shadowColor = '#fbbf24';
                ctx.shadowBlur = 14;
                ctx.beginPath();
                ctx.arc(pStar.x, pStar.y, 5 * pStar.scale, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
                ctx.font = '600 11px "Space Grotesk", sans-serif';
                ctx.fillStyle = '#fbbf24';
                ctx.fillText('ESTRELA CANOPUS', pStar.x - 42, pStar.y - 12);

                // Linha de visada do sextante
                ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
                ctx.setLineDash([4, 4]);
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(pShip.x, pShip.y);
                ctx.lineTo(pStar.x, pStar.y);
                ctx.stroke();
                ctx.setLineDash([]);

                // Feixe de radar de Langley 
                if (pLangley.z < 20) {
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(pLangley.x, pLangley.y);
                    ctx.lineTo(pShip.x, pShip.y);
                    ctx.stroke();

                    ctx.fillStyle = '#fbbf24';
                    ctx.beginPath();
                    ctx.arc(pLangley.x, pLangley.y, 4 * pLangley.scale, 0, Math.PI * 2);
                    ctx.fill();
                }

                // Cápsula Apollo 13
                ctx.fillStyle = '#f8fafc';
                ctx.beginPath();
                ctx.arc(pShip.x, pShip.y, 5 * pShip.scale, 0, Math.PI * 2);
                ctx.fill();

                const sextantAngle = (32 + Math.sin(shipAngle) * 4.6).toFixed(1);
                dataEl.textContent = `SEXTANTE: ${sextantAngle}° | LANGLEY: ${pLangley.z < 20 ? 'CONECTADO' : 'RETRANSMISSÃO'}`;

                globeRot += 0.012;
                shipAngle += 0.018;
                requestAnimationFrame(animate);
            }
            animate();
        })();


        /* =========================================================================
           6. SIMULAÇÃO 06: DESIGN DO FOGUETE SATURNO V 3D
           ========================================================================= */
        (function sim06SaturnV3D() {
            const eng = new Engine3D('canv6', 0.22, 0.0, 310);
            const phaseEl = document.getElementById('tele6-phase');
            const dataEl = document.getElementById('tele6-data');
            const resetCamBtn = document.getElementById('resetCam6');
            const toggleStageBtn = document.getElementById('toggleStage6');

            let spinY = 0;
            let exploded = false;
            let explodeFactor = 0;
            let exhaustParticles = [];

            if (resetCamBtn) resetCamBtn.addEventListener('click', () => eng.resetCamera());
            if (toggleStageBtn) {
                toggleStageBtn.addEventListener('click', () => {
                    exploded = !exploded;
                    toggleStageBtn.textContent = exploded ? 'Integrar Estágios' : 'Explodir Estágios';
                    phaseEl.textContent = exploded
                        ? 'MODO: VISTA EXPLODIDA DOS 3 ESTÁGIOS'
                        : 'MODO: FOGUETE INTEGRADO (110,6 m)';
                });
            }

            // Desenha um cilindro cônico (tronco de cone) 3D octogonal
            function drawFrustum3D(yTop, yBot, rTop, rBot, sides, strokeColor, fillColor) {
                const { ctx } = eng;
                const topRing = [];
                const botRing = [];

                for (let i = 0; i < sides; i++) {
                    const theta = (i / sides) * Math.PI * 2 + spinY;
                    topRing.push(eng.project({
                        x: Math.cos(theta) * rTop,
                        y: yTop,
                        z: Math.sin(theta) * rTop
                    }));
                    botRing.push(eng.project({
                        x: Math.cos(theta) * rBot,
                        y: yBot,
                        z: Math.sin(theta) * rBot
                    }));
                }

                ctx.strokeStyle = strokeColor;
                ctx.fillStyle = fillColor;
                ctx.lineWidth = 1.3;

                for (let i = 0; i < sides; i++) {
                    const next = (i + 1) % sides;
                    ctx.beginPath();
                    ctx.moveTo(topRing[i].x, topRing[i].y);
                    ctx.lineTo(botRing[i].x, botRing[i].y);
                    ctx.lineTo(botRing[next].x, botRing[next].y);
                    ctx.lineTo(topRing[next].x, topRing[next].y);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                }
                return { topRing, botRing };
            }

            function animate() {
                eng.updateCamera();
                eng.clearWithGrid();
                const { ctx } = eng;

                const targetExplode = exploded ? 1 : 0;
                explodeFactor += (targetExplode - explodeFactor) * 0.1;

                const s1Offset = explodeFactor * 24;
                const s2Offset = explodeFactor * 4;
                const s3Offset = -explodeFactor * 14;
                const capOffset = -explodeFactor * 30;

                // Pluma de propulsão dos 5 motores F-1 na base do 1º Estágio
                const baseEngineY = 86 + s1Offset;
                for (let i = 0; i < 3; i++) {
                    exhaustParticles.push({
                        x: (Math.random() - 0.5) * 20,
                        y: baseEngineY + 4,
                        z: (Math.random() - 0.5) * 20,
                        vy: Math.random() * 2.2 + 1.5,
                        life: 1.0
                    });
                }
                for (let i = exhaustParticles.length - 1; i >= 0; i--) {
                    const p = exhaustParticles[i];
                    p.y += p.vy;
                    p.life -= 0.045;
                    if (p.life <= 0) {
                        exhaustParticles.splice(i, 1);
                        continue;
                    }
                    const proj = eng.project(p);
                    ctx.fillStyle = p.life > 0.5
                        ? `rgba(251, 191, 36, ${p.life * 0.85})`
                        : `rgba(249, 115, 22, ${p.life * 0.85})`;
                    ctx.beginPath();
                    ctx.arc(proj.x, proj.y, 3.6 * p.life * proj.scale, 0, Math.PI * 2);
                    ctx.fill();
                }

                // 1º Estágio + 4 Aletas Estabilizadoras
                const s1 = drawFrustum3D(28 + s1Offset, 86 + s1Offset, 19, 20, 8, '#38bdf8', 'rgba(56, 189, 248, 0.10)');
                for (let i = 0; i < 8; i += 2) {
                    const theta = (i / 8) * Math.PI * 2 + spinY;
                    const pOuter = eng.project({
                        x: Math.cos(theta) * 32,
                        y: 92 + s1Offset,
                        z: Math.sin(theta) * 32
                    });
                    const pTopFin = eng.project({
                        x: Math.cos(theta) * 19.5,
                        y: 58 + s1Offset,
                        z: Math.sin(theta) * 19.5
                    });
                    ctx.strokeStyle = '#fbbf24';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.moveTo(s1.botRing[i].x, s1.botRing[i].y);
                    ctx.lineTo(pOuter.x, pOuter.y);
                    ctx.lineTo(pTopFin.x, pTopFin.y);
                    ctx.stroke();
                }

                // 2º Estágio (S-II)
                drawFrustum3D(-18 + s2Offset, 24 + s2Offset, 16, 18.5, 8, '#a78bfa', 'rgba(139, 92, 246, 0.12)');

                // 3º Estágio 
                drawFrustum3D(-52 + s3Offset, -22 + s3Offset, 11, 15.5, 8, '#38bdf8', 'rgba(56, 189, 248, 0.14)');

                // Cápsula Apollo 
                const cap = drawFrustum3D(-72 + capOffset, -56 + capOffset, 3, 10.5, 8, '#f8fafc', 'rgba(248, 250, 252, 0.16)');
                const tip = eng.project({ x: 0, y: -96 + capOffset, z: 0 });
                ctx.strokeStyle = '#fbbf24';
                ctx.lineWidth = 1.5;
                for (let i = 0; i < 8; i += 2) {
                    ctx.beginPath();
                    ctx.moveTo(cap.topRing[i].x, cap.topRing[i].y);
                    ctx.lineTo(tip.x, tip.y);
                    ctx.stroke();
                }

                dataEl.textContent = exploded
                    ? 'S-IC (2.290 t) • S-II (496 t) • S-IVB (123 t)'
                    : 'EMPUXO: 34,5 MN | Δv TOTAL: 11,2 km/s';

                spinY += 0.018;
                requestAnimationFrame(animate);
            }
            animate();
        })();


        /* =========================================================================
           7. SIMULAÇÃO 07: ALINHAMENTO DOS PLANETAS & JANELA INTERPLANETÁRIA
           ========================================================================= */
        (function sim07PlanetaryAlignment3D() {
            const eng = new Engine3D('canv7', 0.58, 0.0, 350);
            const phaseEl = document.getElementById('tele7-phase');
            const dataEl = document.getElementById('tele7-data');
            const resetCamBtn = document.getElementById('resetCam7');
            const replayBtn = document.getElementById('replaySim7');

            // Ângulos iniciais ajustados para demonstrar o alinhamento Terra-Marte rapidamente
            let earthAngle = 0.2;
            let marsAngle = 0.98;
            let mercuryAngle = 1.4;
            let venusAngle = 2.6;

            let probe = { active: false, progress: 0, launchEarthAngle: 0, targetMarsAngle: 0 };

            if (resetCamBtn) resetCamBtn.addEventListener('click', () => eng.resetCamera());
            if (replayBtn) {
                replayBtn.addEventListener('click', () => {
                    earthAngle = 0.2;
                    marsAngle = 0.98;
                    probe = { active: false, progress: 0, launchEarthAngle: 0, targetMarsAngle: 0 };
                });
            }

            const R_MERC = 32;
            const R_VENUS = 52;
            const R_EARTH = 76;
            const R_MARS = 116;

            function orbitPoint(r, angle, tiltX = 0.12) {
                return eng.rotateLocal({
                    x: Math.cos(angle) * r,
                    y: 0,
                    z: Math.sin(angle) * r
                }, tiltX, 0, 0.08);
            }

            function animate() {
                eng.updateCamera();
                eng.clearWithGrid();
                const { ctx } = eng;

                // Desenha órbitas planetárias em 3D
                [
                    { r: R_MERC,  color: 'rgba(148, 163, 184, 0.22)' },
                    { r: R_VENUS, color: 'rgba(251, 191, 36, 0.22)' },
                    { r: R_EARTH, color: 'rgba(56, 189, 248, 0.34)' },
                    { r: R_MARS,  color: 'rgba(248, 113, 113, 0.34)' }
                ].forEach((orb) => {
                    const pts = [];
                    for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.1) {
                        pts.push(orbitPoint(orb.r, a));
                    }
                    eng.drawPath3D(pts, orb.color, 1.1, true);
                });

                // Calcula diferença angular atual entre Terra e Marte
                let phaseDiff = (marsAngle - earthAngle) % (Math.PI * 2);
                if (phaseDiff < 0) phaseDiff += Math.PI * 2;
                const phaseDeg = (phaseDiff * 180) / Math.PI;

                // Janela ideal de Hohmann entre Terra e Marte ocorre próximo de 44.3°
                const isWindowOpen = Math.abs(phaseDeg - 44.3) < 4.5;

                if (isWindowOpen && !probe.active) {
                    probe.active = true;
                    probe.progress = 0;
                    probe.launchEarthAngle = earthAngle;
                    probe.targetMarsAngle = earthAngle + Math.PI;
                }

                const pSun = eng.project({ x: 0, y: 0, z: 0 });
                const pEarth = eng.project(orbitPoint(R_EARTH, earthAngle));
                const pMars = eng.project(orbitPoint(R_MARS, marsAngle));

                // Linha geométrica de alinhamento angular 
                ctx.save();
                ctx.strokeStyle = (isWindowOpen || probe.active)
                    ? 'rgba(251, 191, 36, 0.65)'
                    : 'rgba(148, 163, 184, 0.25)';
                ctx.setLineDash([3, 3]);
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.moveTo(pSun.x, pSun.y);
                ctx.lineTo(pEarth.x, pEarth.y);
                ctx.moveTo(pSun.x, pSun.y);
                ctx.lineTo(pMars.x, pMars.y);
                ctx.stroke();
                ctx.restore();

                // Se a sonda foi lançada na janela de alinhamento, desenha elipse de Hohmann
                let probePos = null;
                if (probe.active) {
                    const hohmannPts = [];
                    for (let s = 0; s <= 1; s += 0.05) {
                        const ang = probe.launchEarthAngle + s * Math.PI;
                        const rad = R_EARTH + (R_MARS - R_EARTH) * (0.5 - 0.5 * Math.cos(s * Math.PI));
                        hohmannPts.push(orbitPoint(rad, ang));
                    }
                    eng.drawPath3D(hohmannPts, 'rgba(251, 191, 36, 0.72)', 1.7, false);

                    const currAng = probe.launchEarthAngle + probe.progress * Math.PI;
                    const currRad = R_EARTH + (R_MARS - R_EARTH) * (0.5 - 0.5 * Math.cos(probe.progress * Math.PI));
                    probePos = orbitPoint(currRad, currAng);

                    probe.progress += 0.0045;
                    if (probe.progress >= 1) {
                        probe.active = false;
                    }
                }

                // Ordenação Z-Buffer dos corpos celestes
                const queue = [];

                queue.push({
                    z: pSun.z,
                    draw: () => {
                        const sunGrad = ctx.createRadialGradient(pSun.x, pSun.y, 2, pSun.x, pSun.y, 18 * pSun.scale);
                        sunGrad.addColorStop(0, '#fef08a');
                        sunGrad.addColorStop(0.55, '#f59e0b');
                        sunGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
                        ctx.fillStyle = sunGrad;
                        ctx.beginPath();
                        ctx.arc(pSun.x, pSun.y, 18 * pSun.scale, 0, Math.PI * 2);
                        ctx.fill();
                    }
                });

                const pMerc = eng.project(orbitPoint(R_MERC, mercuryAngle));
                queue.push({
                    z: pMerc.z,
                    draw: () => {
                        ctx.fillStyle = '#94a3b8';
                        ctx.beginPath();
                        ctx.arc(pMerc.x, pMerc.y, 3.0 * pMerc.scale, 0, Math.PI * 2);
                        ctx.fill();
                    }
                });

                const pVenus = eng.project(orbitPoint(R_VENUS, venusAngle));
                queue.push({
                    z: pVenus.z,
                    draw: () => {
                        ctx.fillStyle = '#fcd34d';
                        ctx.beginPath();
                        ctx.arc(pVenus.x, pVenus.y, 4.2 * pVenus.scale, 0, Math.PI * 2);
                        ctx.fill();
                    }
                });

                queue.push({
                    z: pEarth.z,
                    draw: () => {
                        ctx.fillStyle = '#38bdf8';
                        ctx.beginPath();
                        ctx.arc(pEarth.x, pEarth.y, 5.2 * pEarth.scale, 0, Math.PI * 2);
                        ctx.fill();
                    }
                });

                queue.push({
                    z: pMars.z,
                    draw: () => {
                        ctx.fillStyle = '#f87171';
                        ctx.beginPath();
                        ctx.arc(pMars.x, pMars.y, 4.6 * pMars.scale, 0, Math.PI * 2);
                        ctx.fill();
                    }
                });

                if (probePos) {
                    const pProbe = eng.project(probePos);
                    queue.push({
                        z: pProbe.z,
                        draw: () => {
                            ctx.fillStyle = '#fbbf24';
                            ctx.shadowColor = '#fbbf24';
                            ctx.shadowBlur = 10;
                            ctx.beginPath();
                            ctx.arc(pProbe.x, pProbe.y, 4.0 * pProbe.scale, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.shadowBlur = 0;
                        }
                    });
                }

                queue.sort((a, b) => b.z - a.z);
                queue.forEach((item) => item.draw());

                if (probe.active) {
                    phaseEl.textContent = 'JANELA ABERTA: SONDA EM ROTA PARA MARTE!';
                    dataEl.textContent = `TRANSFERÊNCIA HOHMANN: ${Math.round(probe.progress * 100)}%`;
                } else {
                    phaseEl.textContent = isWindowOpen
                        ? 'ALINHAMENTO IDEAL ATINGIDO (44,3°)!'
                        : 'CALCULANDO ALINHAMENTO PLANETÁRIO...';
                    dataEl.textContent = `ÂNGULO TERRA-MARTE: ${phaseDeg.toFixed(1)}° (ALVO: 44,3°)`;
                }

                // Velocidades angulares proporcionais às leis de Kepler
                mercuryAngle += 0.032;
                venusAngle += 0.020;
                earthAngle += 0.014;
                marsAngle += 0.0074;

                requestAnimationFrame(animate);
            }
            animate();
        })();


        /* =========================================================================
           8. SIMULAÇÃO 08: ÔNIBUS ESPACIAL & SATÉLITE HELIOSSÍNCRONO
           ========================================================================= */
        (function sim08ShuttleLandsat3D() {
            const eng = new Engine3D('canv8', 0.30, 0.15, 320);
            const phaseEl = document.getElementById('tele8-phase');
            const dataEl = document.getElementById('tele8-data');
            const resetCamBtn = document.getElementById('resetCam8');

            const R_EARTH = 58;
            const R_ORBIT = 92;
            let globeRot = 0;
            let orbitAngle = 0;

            if (resetCamBtn) resetCamBtn.addEventListener('click', () => eng.resetCamera());

            function animate() {
                eng.updateCamera();
                eng.clearWithGrid();
                const { ctx } = eng;

                // Meridianos do globo terrestre
                for (let lon = 0; lon < Math.PI; lon += Math.PI / 6) {
                    const pts = [];
                    for (let lat = 0; lat <= Math.PI * 2 + 0.1; lat += 0.18) {
                        pts.push(eng.rotateLocal({
                            x: R_EARTH * Math.sin(lat) * Math.cos(lon),
                            y: R_EARTH * Math.cos(lat),
                            z: R_EARTH * Math.sin(lat) * Math.sin(lon)
                        }, 0.15, globeRot, 0));
                    }
                    eng.drawPath3D(pts, 'rgba(56, 189, 248, 0.25)', 1.0);
                }

                // Equador destacado
                const eqPts = [];
                for (let lon = 0; lon <= Math.PI * 2 + 0.1; lon += 0.15) {
                    eqPts.push(eng.rotateLocal({
                        x: R_EARTH * Math.cos(lon),
                        y: 0,
                        z: R_EARTH * Math.sin(lon)
                    }, 0.15, globeRot, 0));
                }
                eng.drawPath3D(eqPts, 'rgba(251, 191, 36, 0.42)', 1.2);

                // Órbita polar inclinada 
                const orbitPts = [];
                for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.1) {
                    orbitPts.push(eng.rotateLocal({
                        x: Math.cos(a) * R_ORBIT,
                        y: Math.sin(a) * R_ORBIT,
                        z: 0
                    }, 0.25, 0.4, 0.14));
                }
                eng.drawPath3D(orbitPts, 'rgba(167, 139, 250, 0.48)', 1.3, true);

                // Posição atual do Ônibus Espacial OU Satélite Landsat
                const satPos = eng.rotateLocal({
                    x: Math.cos(orbitAngle) * R_ORBIT,
                    y: Math.sin(orbitAngle) * R_ORBIT,
                    z: 0
                }, 0.25, 0.4, 0.14);

                // Ponto sub-satélite na superfície da Terra 
                const subSatPos = eng.rotateLocal({
                    x: Math.cos(orbitAngle) * R_EARTH,
                    y: Math.sin(orbitAngle) * R_EARTH,
                    z: 0
                }, 0.25, 0.4, 0.14);

                const pSat = eng.project(satPos);
                const pSub = eng.project(subSatPos);

                // Cone de varredura de telemetria quando o satélite está na face frontal
                if (pSat.z < 35) {
                    ctx.save();
                    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
                    ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.moveTo(pSat.x, pSat.y);
                    ctx.lineTo(pSub.x - 9 * pSub.scale, pSub.y + 5 * pSub.scale);
                    ctx.lineTo(pSub.x + 9 * pSub.scale, pSub.y - 5 * pSub.scale);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();

                    // Alvo mapeado na superfície terrestre
                    ctx.fillStyle = '#34d399';
                    ctx.beginPath();
                    ctx.arc(pSub.x, pSub.y, 3.2 * pSub.scale, 0, Math.PI * 2);
                    ctx.fill();

                    // Veículo orbital (Shuttle / Landsat)
                    ctx.fillStyle = '#fbbf24';
                    ctx.beginPath();
                    ctx.arc(pSat.x, pSat.y, 4.8 * pSat.scale, 0, Math.PI * 2);
                    ctx.fill();
                }

                const latDeg = Math.round(Math.sin(orbitAngle) * 81.8);
                phaseEl.textContent = 'ÓRBITA HELIOSSÍNCRONA (98,2°)';
                dataEl.textContent = `LATITUDE VARREDURA: ${latDeg >= 0 ? latDeg + '°N' : Math.abs(latDeg) + '°S'} | ALT: 705 km`;

                globeRot += 0.008;
                orbitAngle += 0.022;
                requestAnimationFrame(animate);
            }
            animate();
        })();


        /* =========================================================================
           9. CONTROLADOR DE TAMANHO GLOBAL & MODO TELA CHEIA DOS EVENTOS
           ========================================================================= */
        (function initLayoutResizeController() {
            const eventCols = document.querySelectorAll('.event-col');
            const eventsGrid = document.getElementById('eventsGrid');
            const btnSizeStandard = document.getElementById('btnSizeStandard');
            const btnSizeLarge = document.getElementById('btnSizeLarge');
            const expandButtons = document.querySelectorAll('.btn-expand-event');
            const backdrop = document.getElementById('fullscreenBackdrop');

            let isLargeMode = false;
            let activeFullscreenCard = null;

            // Recalcula o tamanho de todas as instâncias Engine3D sem travar ou reiniciar
            function resizeAllEngines() {
                if (!window.orbitalEngines) return;
                window.orbitalEngines.forEach((eng) => eng.resize());
                requestAnimationFrame(() => {
                    window.orbitalEngines.forEach((eng) => eng.resize());
                });
                setTimeout(() => {
                    window.orbitalEngines.forEach((eng) => eng.resize());
                }, 320);
            }

            // Alternador Global
            function setGlobalSizeMode(large) {
                isLargeMode = large;
                btnSizeStandard.classList.toggle('active', !large);
                btnSizeLarge.classList.toggle('active', large);
                eventsGrid.classList.toggle('large-events-mode', large);

                eventCols.forEach((col) => {
                    const defaultCol = col.getAttribute('data-default-col') || 'col-lg-6';
                    if (large) {
                        col.classList.remove('col-lg-6');
                        col.classList.add('col-12');
                    } else {
                        col.classList.remove('col-12');
                        col.classList.add(defaultCol);
                    }
                });

                resizeAllEngines();
            }

            btnSizeStandard.addEventListener('click', () => setGlobalSizeMode(false));
            btnSizeLarge.addEventListener('click', () => setGlobalSizeMode(true));

            // Modo Teatro / Tela Cheia Individual para cada evento
            function closeFullscreenEvent() {
                if (!activeFullscreenCard) return;

                const btn = activeFullscreenCard.querySelector('.btn-expand-event');
                if (btn) {
                    btn.innerHTML = '<i class="bi bi-arrows-fullscreen"></i><span>Ampliar Evento</span>';
                }

                activeFullscreenCard.classList.remove('event-fullscreen');
                activeFullscreenCard = null;
                backdrop.classList.remove('active');
                document.body.style.overflow = '';

                resizeAllEngines();
            }

            function openFullscreenEvent(card) {
                if (activeFullscreenCard && activeFullscreenCard !== card) {
                    closeFullscreenEvent();
                }

                activeFullscreenCard = card;
                card.classList.add('event-fullscreen');
                backdrop.classList.add('active');
                document.body.style.overflow = 'hidden';

                const btn = card.querySelector('.btn-expand-event');
                if (btn) {
                    btn.innerHTML = '<i class="bi bi-fullscreen-exit"></i><span>Reduzir Evento (ESC)</span>';
                }

                resizeAllEngines();
            }

            expandButtons.forEach((btn) => {
                btn.addEventListener('click', () => {
                    const card = btn.closest('.event-card');
                    if (!card) return;
                    if (card.classList.contains('event-fullscreen')) {
                        closeFullscreenEvent();
                    } else {
                        openFullscreenEvent(card);
                    }
                });
            });

            // Fecha Modo Tela Cheia com tecla ESC ou clique no fundo escuro
            backdrop.addEventListener('click', closeFullscreenEvent);
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && activeFullscreenCard) {
                    closeFullscreenEvent();
                }
            });
        })();

document.addEventListener('DOMContentLoaded', () => {
    // Lista com os IDs principais ou seções do seu simulacao.html 
    // (Se os IDs forem diferentes, basta trocar aqui pelos IDs reais dos containers dos blocos 3D)
    const sections = [
        { id: 'simulacoes', label: '01 · INÍCIO' },
        { id: 'sim-01', label: '02 · MERCURY' },
        { id: 'sim-03', label: '03 · APOLLO 11' },
        { id: 'sim-05', label: '04 · APOLLO 13' },
        { id: 'sim-07', label: '05 · PLANETAS' }
    ];

    const rail = document.getElementById('telemetryRail');
    const trackWrapper = document.getElementById('telemetryTrackWrapper');
    const fill = document.getElementById('telemetryFill');
    const thumb = document.getElementById('telemetryThumb');
    const nodesContainer = document.getElementById('telemetryNodes');
    const pctLabel = document.getElementById('telemetryPct');
    const sectionTag = document.getElementById('telemetrySectionName');
    const btnPrev = document.getElementById('btnPrevSection');
    const btnNext = document.getElementById('btnNextSection');

    if (!rail || !trackWrapper) return;

    nodesContainer.innerHTML = '';
    sections.forEach(() => {
        const dot = document.createElement('span');
        dot.className = 'telemetry-dot';
        nodesContainer.appendChild(dot);
    });
    const dots = nodesContainer.querySelectorAll('.telemetry-dot');

    let isDragging = false;
    let currentSectionIndex = 0;

    function updateTelemetryUI() {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
        const pct = Math.round(progress * 100);

        pctLabel.textContent = `${pct}%`;
        fill.style.height = `${pct}%`;
        thumb.style.top = `${pct}%`;

        const triggerPoint = scrollTop + window.innerHeight * 0.35;
        sections.forEach((sec, idx) => {
            const el = document.getElementById(sec.id);
            if (el && triggerPoint >= el.offsetTop) {
                currentSectionIndex = idx;
            }
        });

        if (sections[currentSectionIndex]) {
            sectionTag.textContent = sections[currentSectionIndex].label;
        }

        dots.forEach((dot, idx) => {
            dot.classList.toggle('passed', idx <= currentSectionIndex);
        });
    }

    function scrubToPointer(clientY) {
        const rect = trackWrapper.getBoundingClientRect();
        let ratio = (clientY - rect.top) / rect.height;
        ratio = Math.min(1, Math.max(0, ratio));
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        window.scrollTo({ top: ratio * docHeight, behavior: 'auto' });
    }

    trackWrapper.addEventListener('pointerdown', (e) => {
        isDragging = true;
        rail.classList.add('dragging');
        trackWrapper.setPointerCapture(e.pointerId);
        scrubToPointer(e.clientY);
    });

    trackWrapper.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        scrubToPointer(e.clientY);
    });

    trackWrapper.addEventListener('pointerup', (e) => {
        if (!isDragging) return;
        isDragging = false;
        rail.classList.remove('dragging');
        trackWrapper.releasePointerCapture(e.pointerId);
    });

    if (btnPrev) {
        btnPrev.addEventListener('click', () => {
            const targetIdx = Math.max(0, currentSectionIndex - 1);
            const targetEl = document.getElementById(sections[targetIdx].id);
            if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth' });
        });
    }

    if (btnNext) {
        btnNext.addEventListener('click', () => {
            const targetIdx = Math.min(sections.length - 1, currentSectionIndex + 1);
            const targetEl = document.getElementById(sections[targetIdx].id);
            if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth' });
        });
    }

    window.addEventListener('scroll', updateTelemetryUI, { passive: true });
    window.addEventListener('resize', updateTelemetryUI);
    updateTelemetryUI();
});


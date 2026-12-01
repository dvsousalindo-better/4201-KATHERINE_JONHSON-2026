        document.addEventListener('DOMContentLoaded', () => {
            /* ------------------------------------------------------------------
               1. FUNDO ESTELAR ANIMADO (CANVAS)
               ------------------------------------------------------------------ */
            const starCanvas = document.getElementById('starfield-canvas');
            const starCtx = starCanvas.getContext('2d');
            let stars = [];

            function resizeStarCanvas() {
                starCanvas.width = window.innerWidth;
                starCanvas.height = window.innerHeight;
                initStars();
            }

            function initStars() {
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

            function animateStars() {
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
                requestAnimationFrame(animateStars);
            }

            window.addEventListener('resize', resizeStarCanvas);
            resizeStarCanvas();
            animateStars();

            /* ------------------------------------------------------------------
               2. RÉGUA DE TELEMETRIA ORBITAL (NAVEGAÇÃO BIDIRECIONAL SEM SETA )
               ------------------------------------------------------------------ */
            const sections = [
                { id: 'inicio', label: '01 · INÍCIO' },
                { id: 'contexto', label: '02 · HISTÓRIA' },
                { id: 'matematica', label: '03 · CÁLCULOS' },
                { id: 'missoes', label: '04 · MISSÕES' },
                { id: 'xequemate', label: '05 · XEQUE-MATE' },
                { id: 'linhadotempo', label: '06 · CRONOLOGIA' },
                { id: 'legado', label: '07 · LEGADO' },
                { id: 'equipe', label: '08 · EQUIPE SNCT' }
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
            const navLinks = document.querySelectorAll('.navbar-nav .nav-link');

            // Cria os marcadores orbitais na barra
            sections.forEach(() => {
                const dot = document.createElement('span');
                dot.className = 'telemetry-dot';
                nodesContainer.appendChild(dot);
            });
            const dots = nodesContainer.querySelectorAll('.telemetry-dot');

            let isDragging = false;
            let currentSectionIndex = 0;

            function isMobileRail() {
                return window.innerWidth < 992;
            }

            function updateTelemetryUI() {
                const scrollTop = window.scrollY || document.documentElement.scrollTop;
                const docHeight = document.documentElement.scrollHeight - window.innerHeight;
                const progress = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
                const pct = Math.round(progress * 100);

                pctLabel.textContent = `${pct}%`;

                if (isMobileRail()) {
                    fill.style.width = `${pct}%`;
                    fill.style.height = '100%';
                    thumb.style.left = `${pct}%`;
                    thumb.style.top = '50%';
                } else {
                    fill.style.height = `${pct}%`;
                    fill.style.width = '100%';
                    thumb.style.top = `${pct}%`;
                    thumb.style.left = '50%';
                }

                // Detecta seção ativa
                const triggerPoint = scrollTop + window.innerHeight * 0.35;
                sections.forEach((sec, idx) => {
                    const el = document.getElementById(sec.id);
                    if (el && triggerPoint >= el.offsetTop) {
                        currentSectionIndex = idx;
                    }
                });

                sectionTag.textContent = sections[currentSectionIndex].label;

                dots.forEach((dot, idx) => {
                    dot.classList.toggle('passed', idx <= currentSectionIndex);
                });

                navLinks.forEach(link => {
                    const href = link.getAttribute('href').replace('#', '');
                    link.classList.toggle('active', href === sections[currentSectionIndex].id);
                });
            }

            function scrubToPointer(clientX, clientY) {
                const rect = trackWrapper.getBoundingClientRect();
                let ratio = 0;
                if (isMobileRail()) {
                    ratio = (clientX - rect.left) / rect.width;
                } else {
                    ratio = (clientY - rect.top) / rect.height;
                }
                ratio = Math.min(1, Math.max(0, ratio));
                const docHeight = document.documentElement.scrollHeight - window.innerHeight;
                window.scrollTo({ top: ratio * docHeight, behavior: 'auto' });
            }

            trackWrapper.addEventListener('pointerdown', (e) => {
                isDragging = true;
                rail.classList.add('dragging');
                trackWrapper.setPointerCapture(e.pointerId);
                scrubToPointer(e.clientX, e.clientY);
            });

            trackWrapper.addEventListener('pointermove', (e) => {
                if (!isDragging) return;
                scrubToPointer(e.clientX, e.clientY);
            });

            trackWrapper.addEventListener('pointerup', (e) => {
                if (!isDragging) return;
                isDragging = false;
                rail.classList.remove('dragging');
                trackWrapper.releasePointerCapture(e.pointerId);
            });

            // Botões rápidos de subir / descer entre seções
            btnPrev.addEventListener('click', () => {
                const targetIdx = Math.max(0, currentSectionIndex - 1);
                const targetEl = document.getElementById(sections[targetIdx].id);
                if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth' });
            });

            btnNext.addEventListener('click', () => {
                const targetIdx = Math.min(sections.length - 1, currentSectionIndex + 1);
                const targetEl = document.getElementById(sections[targetIdx].id);
                if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth' });
            });

            window.addEventListener('scroll', updateTelemetryUI, { passive: true });
            window.addEventListener('resize', updateTelemetryUI);
            updateTelemetryUI();

            /* ------------------------------------------------------------------
               3. SCROLL REVEAL & CONTADORES NUMÉRICOS ANIMADOS
               ------------------------------------------------------------------ */
            const revealElements = document.querySelectorAll('.reveal');
            const revealObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        revealObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.12 });

            revealElements.forEach(el => revealObserver.observe(el));

            const counters = document.querySelectorAll('.stat-number');
            const counterObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    const el = entry.target;
                    const target = parseInt(el.getAttribute('data-target'), 10);
                    const duration = 1400;
                    const startTime = performance.now();

                    function updateCounter(now) {
                        const elapsed = now - startTime;
                        const progress = Math.min(elapsed / duration, 1);
                        const easeOut = 1 - Math.pow(1 - progress, 3);
                        el.textContent = Math.floor(easeOut * target);
                        if (progress < 1) {
                            requestAnimationFrame(updateCounter);
                        } else {
                            el.textContent = target;
                        }
                    }
                    requestAnimationFrame(updateCounter);
                    counterObserver.unobserve(el);
                });
            }, { threshold: 0.5 });

            counters.forEach(c => counterObserver.observe(c));

            /* ------------------------------------------------------------------
               4. SIMULADOR INTERATIVO DE TRAJETÓRIA ORBITAL 
               ------------------------------------------------------------------ */
            const orbitCanvas = document.getElementById('orbit-canvas');
            const oCtx = orbitCanvas.getContext('2d');
            const angleSlider = document.getElementById('launchAngle');
            const velSlider = document.getElementById('orbitalVel');
            const angleVal = document.getElementById('angleVal');
            const velVal = document.getElementById('velVal');
            const simReadout = document.getElementById('simReadout');
            const simStatusBadge = document.getElementById('simStatusBadge');
            const btnCalibrate = document.getElementById('btnCalibrateOrbit');
            const btnReset = document.getElementById('btnResetOrbit');

            let capsuleProgress = 0;
            let isCalibrated = false;

            function resizeOrbitCanvas() {
                const container = document.getElementById('orbit-canvas-container');
                orbitCanvas.width = container.clientWidth;
                orbitCanvas.height = container.clientHeight;
            }
            window.addEventListener('resize', resizeOrbitCanvas);
            resizeOrbitCanvas();

            function updateSimulationReadout() {
                const angle = parseInt(angleSlider.value, 10);
                const vel = parseInt(velSlider.value, 10);
                angleVal.textContent = `${angle.toFixed(1)}°`;
                velVal.textContent = `${vel}%`;

                const angleDiff = Math.abs(angle - 33);
                const velDiff = Math.abs(vel - 78);

                if (angleDiff <= 1 && velDiff <= 2) {
                    isCalibrated = true;
                    simStatusBadge.textContent = 'DECISIVA • RESGATE GARANTIDO';
                    simStatusBadge.className = 'small text-success fw-bold font-display';
                    simReadout.innerHTML = `<span class="text-success fw-bold">PRECISÃO MATEMÁTICA:</span> <span class="text-light">Ângulo 33.0° e sincronia de 78% travados! A cápsula sai da órbita com segurança e pousa exatamente na zona de resgate!</span>`;
                } else {
                    isCalibrated = false;
                    simStatusBadge.textContent = 'RISCO CRÍTICO DE DESVIO';
                    simStatusBadge.className = 'small text-warning fw-bold font-display';
                    const errorKm = Math.round(angleDiff * 48 + velDiff * 24);
                    simReadout.innerHTML = `<span class="text-warning fw-bold">ALERTA DE REENTRADA:</span> <span class="text-secondary">Erro de <strong>${errorKm} km</strong> fora da janela de resgate! Sem o cálculo de Katherine Johnson, a tripulação ficaria sem resgate.</span>`;
                }
            }

            angleSlider.addEventListener('input', updateSimulationReadout);
            velSlider.addEventListener('input', updateSimulationReadout);

            btnCalibrate.addEventListener('click', () => {
                angleSlider.value = 33;
                velSlider.value = 78;
                capsuleProgress = 0;
                updateSimulationReadout();
            });

            btnReset.addEventListener('click', () => {
                angleSlider.value = Math.floor(Math.random() * 35) + 15;
                velSlider.value = Math.floor(Math.random() * 35) + 55;
                capsuleProgress = 0;
                updateSimulationReadout();
            });

            /* ------------------------------------------------------------------
               5. MODAL DE AMPLIAÇÃO FOTOGRÁFICA PARA APRESENTAÇÃO NA FEIRA
               ------------------------------------------------------------------ */
            const zoomModalEl = document.getElementById('photoZoomModal');
            const zoomModalImg = document.getElementById('zoomModalImg');
            const zoomModalCaption = document.getElementById('zoomModalCaption');
            const photoModal = new bootstrap.Modal(zoomModalEl);

            document.querySelectorAll('.zoomable-photo').forEach(img => {
                img.style.cursor = 'zoom-in';
                img.addEventListener('click', () => {
                    zoomModalImg.src = img.src;
                    zoomModalCaption.textContent = img.getAttribute('data-caption') || img.alt;
                    photoModal.show();
                });
            });

            function drawOrbitSimulation() {
                const w = orbitCanvas.width;
                const h = orbitCanvas.height;
                oCtx.clearRect(0, 0, w, h);

                // Grade de Telemetria Sutil
                oCtx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
                oCtx.lineWidth = 1;
                for (let x = 0; x < w; x += 36) {
                    oCtx.beginPath(); oCtx.moveTo(x, 0); oCtx.lineTo(x, h); oCtx.stroke();
                }
                for (let y = 0; y < h; y += 36) {
                    oCtx.beginPath(); oCtx.moveTo(0, y); oCtx.lineTo(w, y); oCtx.stroke();
                }

                const cx = w * 0.42;
                const cy = h * 0.52;
                const earthRadius = Math.min(w, h) * 0.19;

                // Atmosfera e Planeta Terra
                const atmoGrad = oCtx.createRadialGradient(cx, cy, earthRadius * 0.8, cx, cy, earthRadius * 1.45);
                atmoGrad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
                atmoGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
                oCtx.fillStyle = atmoGrad;
                oCtx.beginPath();
                oCtx.arc(cx, cy, earthRadius * 1.45, 0, Math.PI * 2);
                oCtx.fill();

                const earthGrad = oCtx.createLinearGradient(cx - earthRadius, cy - earthRadius, cx + earthRadius, cy + earthRadius);
                earthGrad.addColorStop(0, '#1d4ed8');
                earthGrad.addColorStop(1, '#0f172a');
                oCtx.fillStyle = earthGrad;
                oCtx.beginPath();
                oCtx.arc(cx, cy, earthRadius, 0, Math.PI * 2);
                oCtx.fill();
                oCtx.strokeStyle = '#38bdf8';
                oCtx.lineWidth = 1.5;
                oCtx.stroke();

                // Alvo de Recuperação 
                const targetX = cx + earthRadius * 0.88;
                const targetY = cy + earthRadius * 0.46;
                oCtx.beginPath();
                oCtx.arc(targetX, targetY, 8, 0, Math.PI * 2);
                oCtx.strokeStyle = '#fbbf24';
                oCtx.lineWidth = 2;
                oCtx.stroke();

                oCtx.fillStyle = '#fbbf24';
                oCtx.font = '600 11px "Space Grotesk", sans-serif';
                oCtx.fillText('ALVO DE RESGATE', targetX + 12, targetY + 4);

                // Órbita Ideal Tracejada
                const idealRx = earthRadius * 2.15;
                const idealRy = earthRadius * 1.42;
                oCtx.save();
                oCtx.setLineDash([6, 6]);
                oCtx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
                oCtx.lineWidth = 1.5;
                oCtx.beginPath();
                oCtx.ellipse(cx + 18, cy, idealRx, idealRy, -0.25, 0, Math.PI * 2);
                oCtx.stroke();
                oCtx.restore();

                // Órbita Atual 
                const angle = parseInt(angleSlider.value, 10);
                const vel = parseInt(velSlider.value, 10) / 10;
                const scaleFactor = vel / 7.8;
                const tiltFactor = (angle - 33) * 0.028;

                const curRx = idealRx * scaleFactor;
                const curRy = idealRy * scaleFactor;
                const curTilt = -0.25 + tiltFactor;

                oCtx.strokeStyle = isCalibrated ? '#22c55e' : '#f97316';
                oCtx.lineWidth = 2.5;
                oCtx.beginPath();
                oCtx.ellipse(cx + 18, cy, curRx, curRy, curTilt, 0, Math.PI * 2);
                oCtx.stroke();

                // Posição da Cápsula em Movimento
                capsuleProgress += 0.018;
                const px = (cx + 18) + curRx * Math.cos(capsuleProgress) * Math.cos(curTilt) - curRy * Math.sin(capsuleProgress) * Math.sin(curTilt);
                const py = cy + curRx * Math.cos(capsuleProgress) * Math.sin(curTilt) + curRy * Math.sin(capsuleProgress) * Math.cos(curTilt);

                oCtx.beginPath();
                oCtx.arc(px, py, 6, 0, Math.PI * 2);
                oCtx.fillStyle = isCalibrated ? '#4ade80' : '#fbbf24';
                oCtx.fill();
                oCtx.shadowBlur = 12;
                oCtx.shadowColor = isCalibrated ? '#4ade80' : '#f97316';
                oCtx.stroke();
                oCtx.shadowBlur = 0;

                requestAnimationFrame(drawOrbitSimulation);
            }

            updateSimulationReadout();
            drawOrbitSimulation();
        });
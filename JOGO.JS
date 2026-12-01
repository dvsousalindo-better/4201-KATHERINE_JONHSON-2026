    /* =========================================================================
       1. BACKGROUND ANIMATED STARFIELD
       ========================================================================= */
    (() => {
      const bgCanvas = document.getElementById('bg-stars');
      if (!bgCanvas) return;
      const bctx = bgCanvas.getContext('2d');
      let bw = 0, bh = 0, bgStars = [];

      function resizeBg() {
        bw = bgCanvas.width = window.innerWidth;
        bh = bgCanvas.height = window.innerHeight;
        bgStars = Array.from({ length: 90 }, () => ({
          x: Math.random() * bw,
          y: Math.random() * bh,
          r: 0.6 + Math.random() * 1.5,
          sp: 6 + Math.random() * 18,
          a: 0.25 + Math.random() * 0.65
        }));
      }

      function tickBg() {
        bctx.clearRect(0, 0, bw, bh);
        for (const s of bgStars) {
          s.y += s.sp * 0.016;
          if (s.y > bh) { s.y = -2; s.x = Math.random() * bw; }
          bctx.fillStyle = `rgba(226, 232, 240, ${s.a})`;
          bctx.beginPath();
          bctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          bctx.fill();
        }
        requestAnimationFrame(tickBg);
      }

      window.addEventListener('resize', resizeBg);
      resizeBg();
      requestAnimationFrame(tickBg);
    })();

    /* =========================================================================
       2. SYNTHESIZED SOUND ENGINE (WEB AUDIO API)
       ========================================================================= */
    const SoundFX = (() => {
      let ctx = null;
      let muted = false;

      function getCtx() {
        if (muted) return null;
        try {
          if (!ctx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) ctx = new Ctx();
          }
          if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
          return ctx;
        } catch (_) {
          return null;
        }
      }

      function tone(freq, type, dur, vol = 0.12, endFreq = null, delay = 0) {
        const c = getCtx();
        if (!c) return;
        try {
          const now = c.currentTime + delay;
          const osc = c.createOscillator();
          const gain = c.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, now);
          if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
          gain.gain.setValueAtTime(vol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
          osc.connect(gain);
          gain.connect(c.destination);
          osc.start(now);
          osc.stop(now + dur + 0.01);
        } catch (_) {}
      }

      return {
        toggleMute() { muted = !muted; return muted; },
        click() { tone(540, 'sine', 0.05, 0.07, 680); },
        correct() {
          tone(523.25, 'triangle', 0.11, 0.13);
          tone(659.25, 'triangle', 0.14, 0.13, null, 0.08);
        },
        wrong() {
          tone(220, 'sawtooth', 0.14, 0.12, 130);
        },
        lock() {
          tone(660, 'sine', 0.08, 0.12, 920);
        },
        collect() {
          tone(783.99, 'sine', 0.09, 0.11);
          tone(1046.5, 'sine', 0.12, 0.11, null, 0.06);
        },
        launch() {
          tone(120, 'sawtooth', 0.65, 0.16, 420);
          tone(240, 'triangle', 0.55, 0.12, 680, 0.1);
        },
        thrustTick() {
          tone(95 + Math.random() * 35, 'sawtooth', 0.06, 0.05, 70);
        },
        alert() {
          tone(520, 'triangle', 0.08, 0.09);
          tone(680, 'triangle', 0.1, 0.09, null, 0.09);
        },
        laserDodge() {
          tone(880, 'sine', 0.14, 0.13, 340);
          tone(587.33, 'triangle', 0.12, 0.13, null, 0.07);
          tone(880, 'triangle', 0.16, 0.13, null, 0.14);
        },
        explosion() {
          tone(130, 'sawtooth', 0.42, 0.18, 36);
          tone(85, 'square', 0.32, 0.12, 28, 0.05);
        },
        victory() {
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            tone(f, 'triangle', 0.22, 0.14, null, i * 0.1);
          });
        }
      };
    })();

    /* =========================================================================
       3. MISSIONS DATA & PERSISTENT GAME STATE
       ========================================================================= */
    const STORAGE_KEY = 'missao_katherine_johnson_save_v2';

    const MISSIONS = [
      {
        id: 1,
        icon: '🖥️',
        tag: 'Fase 1 • Cálculo Rápido',
        title: 'Confere o IBM!',
        desc: 'Verifique se os cálculos do computador IBM estão certos antes do lançamento.',
        curiosity: 'Em 1962, antes de entrar em órbita na cápsula Friendship 7, o astronauta John Glenn disse: "Se ela disser que os números estão bons, estou pronto para ir!"'
      },
      {
        id: 2,
        icon: '🛰️',
        tag: 'Fase 2 • Lógica Espacial',
        title: 'Trajetória Orbital',
        desc: 'Monte o caminho da Terra até a Lua desviando de asteroides com peças luminosas.',
        curiosity: 'Katherine Johnson dominava a geometria analítica e calculava trajetórias exatas para conectar naves em movimento no espaço.'
      },
      {
        id: 3,
        icon: '🔥',
        tag: 'Fase 3 • Precisão',
        title: 'Lançamento Perfeito',
        desc: 'Trave o cursor na zona verde em sequência acelerada até a ignição total do foguete!',
        curiosity: 'As janelas de lançamento da NASA exigem precisão de segundos para que o foguete alcance a órbita correta ao redor da Terra.'
      },
      {
        id: 4,
        icon: '☄️',
        tag: 'Fase 4 • Ação',
        title: 'Desvio de Asteroides',
        desc: 'Pilote a nave pelo cinturão espacial desviando de rochas e coletando estrelas de dados.',
        curiosity: 'Cada missão espacial precisa de cálculos contínuos de correção de curso para proteger a nave e a tripulação.'
      },
      {
        id: 5,
        icon: '🌕',
        tag: 'Fase 5 • Simulação Lunar',
        title: 'Pouso Seguro',
        desc: 'Controle os propulsores do Módulo Lunar Eagle e pouse suavemente na plataforma verde.',
        curiosity: 'Os cálculos de encontro em órbita lunar de Katherine foram vitais para a missão Apollo 11 pousar e retornar da Lua em 1969.'
      },
      {
        id: 6,
        icon: '🧠',
        tag: 'Fase 6 • Memória',
        title: 'Memória Espacial',
        desc: 'Encontre os pares de ícones espaciais e desbloqueie curiosidades reais da NASA.',
        curiosity: 'Katherine Johnson trabalhou na NACA e na NASA por 33 anos, participando dos programas Mercury, Apollo e Ônibus Espacial.'
      },
      {
        id: 7,
        icon: '🔐',
        tag: 'Fase 7 • Vocabulário',
        title: 'Código Oculto',
        desc: 'Descubra a palavra secreta sobre Katherine Johnson e a NASA em até 6 tentativas.',
        curiosity: 'Como "computadora humana", Katherine revisou relatórios técnicos históricos e abriu portas para mulheres na ciência espacial.'
      },
      {
        id: 8,
        icon: '🔍',
        tag: 'Fase 8 • Observação',
        title: 'Caça-Palavras NASA',
        desc: 'Encontre termos da corrida espacial escondidos na grade arrastando sobre as letras.',
        curiosity: 'Em 2017, a NASA inaugurou o Katherine G. Johnson Computational Research Facility em homenagem ao seu legado matemático.'
      },
      {
        id: 9,
        icon: '🧩',
        tag: 'Fase 9 • Quebra-Cabeça',
        title: 'Quebra-Cabeça Deslizante',
        desc: 'Escolha entre 4 fotos espaciais reais e deslize as peças numeradas para montar a imagem.',
        curiosity: 'A precisão visual e espacial de Katherine ajudou a transformar grandes desafios matemáticos em conquistas reais na Lua.'
      },
      {
        id: 10,
        icon: '📜',
        tag: 'Fase 10 • História',
        title: 'Linha do Tempo',
        desc: 'Organize os marcos históricos da vida de Katherine Johnson do mais antigo ao mais recente.',
        curiosity: 'Em 2015, aos 97 anos, Katherine Johnson recebeu a Medalha Presidencial da Liberdade por sua contribuição histórica à humanidade.'
      },
      {
        id: 11,
        icon: '🛸',
        tag: 'Fase 11 • Desafio Final',
        title: 'Órbita de Katherine: Desvio Matemático',
        desc: 'Resolva contas rápidas contra o tempo para desviar o Módulo Lunar Eagle dos asteroides.',
        curiosity: 'Na emergência da Apollo 13, os procedimentos de navegação de backup criados por Katherine ajudaram a trazer os astronautas para casa.'
      }
    ];

    const GameState = {
      difficulty: 'medium',
      currentPhase: 0,
      campaignMode: false,
      stars:  { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0 },
      scores: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0 },
      highScore: 0
    };

    function loadProgress() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (data.stars) Object.assign(GameState.stars, data.stars);
        if (data.scores) Object.assign(GameState.scores, data.scores);
        if (typeof data.highScore === 'number') GameState.highScore = data.highScore;
      } catch (_) {}
    }

    function saveProgress() {
      try {
        const total = Object.values(GameState.scores).reduce((a, b) => a + (b || 0), 0);
        if (total > GameState.highScore) GameState.highScore = total;
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          stars: GameState.stars,
          scores: GameState.scores,
          highScore: GameState.highScore
        }));
      } catch (_) {}
    }

    /* =========================================================================
       4. PHASE LIFECYCLE MANAGER (SAFE CLEANUP OF TIMERS, RAFS & LISTENERS)
       ========================================================================= */
    const Lifecycle = {
      rafs: new Set(),
      timeouts: new Set(),
      intervals: new Set(),
      cleanups: [],

      raf(fn) {
        const id = requestAnimationFrame((now) => {
          this.rafs.delete(id);
          fn(now);
        });
        this.rafs.add(id);
        return id;
      },

      timeout(fn, ms) {
        const id = setTimeout(() => {
          this.timeouts.delete(id);
          fn();
        }, ms);
        this.timeouts.add(id);
        return id;
      },

      interval(fn, ms) {
        const id = setInterval(fn, ms);
        this.intervals.add(id);
        return id;
      },

      onCleanup(fn) {
        this.cleanups.push(fn);
      },

      clear() {
        this.rafs.forEach((id) => cancelAnimationFrame(id));
        this.rafs.clear();
        this.timeouts.forEach((id) => clearTimeout(id));
        this.timeouts.clear();
        this.intervals.forEach((id) => clearInterval(id));
        this.intervals.clear();
        while (this.cleanups.length) {
          try { this.cleanups.pop()(); } catch (_) {}
        }
      }
    };

    /* =========================================================================
       5. HUB RENDERING, NAVIGATION & SHARED MODALS
       ========================================================================= */
    const btnBackHub = document.getElementById('btn-back-hub');
    const modalBackdrop = document.getElementById('modal-backdrop');
    const DIFF_LABELS = { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' };

    function renderHub() {
      const totalScore = Object.values(GameState.scores).reduce((a, b) => a + (b || 0), 0);
      const totalStars = Object.values(GameState.stars).reduce((a, b) => a + (b || 0), 0);
      const missionsDone = Object.values(GameState.stars).filter((s) => s > 0).length;

      document.getElementById('hub-total-score').textContent = totalScore;
      document.getElementById('hub-high-score').textContent = Math.max(GameState.highScore, totalScore);
      document.getElementById('hub-total-stars').textContent = `${totalStars} / ${MISSIONS.length * 3}`;
      document.getElementById('hub-missions-done').textContent = `${missionsDone} / ${MISSIONS.length}`;
      document.getElementById('hub-diff-label').textContent = DIFF_LABELS[GameState.difficulty] || 'Médio';

      const grid = document.getElementById('mission-grid');
      grid.innerHTML = '';

      MISSIONS.forEach((m) => {
        const st = GameState.stars[m.id] || 0;
        const sc = GameState.scores[m.id] || 0;
        const starsHtml = [1, 2, 3]
          .map((i) => `<span class="${i <= st ? 'star-on' : 'star-off'}">★</span>`)
          .join('');

        const card = document.createElement('article');
        card.className = 'mission-card';
        card.innerHTML = `
          <div>
            <div class="mission-card-top">
              <div>
                <div class="mission-phase-tag">${m.tag}</div>
                <h3 class="mission-title">${m.title}</h3>
              </div>
              <div class="mission-icon">${m.icon}</div>
            </div>
            <p class="mission-desc">${m.desc}</p>
          </div>
          <div class="mission-footer">
            <div class="stars-display" aria-label="${st} de 3 estrelas">${starsHtml}</div>
            <span style="color:var(--accent-blue); font-weight:700;">${sc > 0 ? sc + ' pts' : 'Jogar →'}</span>
          </div>
        `;
        card.addEventListener('click', () => {
          SoundFX.click();
          GameState.campaignMode = false;
          startPhase(m.id);
        });
        grid.appendChild(card);
      });
    }

    function hideAllScreens() {
      document.getElementById('screen-hub').classList.add('hidden');
      for (let i = 1; i <= MISSIONS.length; i++) {
        const el = document.getElementById(`screen-phase-${i}`);
        if (el) el.classList.add('hidden');
      }
      modalBackdrop.classList.add('hidden');
    }

    function goToHub() {
      Lifecycle.clear();
      hideAllScreens();
      GameState.currentPhase = 0;
      document.getElementById('screen-hub').classList.remove('hidden');
      btnBackHub.classList.add('hidden');
      renderHub();
    }

    function getPhaseController(id) {
      const map = {
        1: Phase1, 2: Phase2, 3: Phase3, 4: Phase4, 5: Phase5,
        6: Phase6, 7: Phase7, 8: Phase8, 9: Phase9, 10: Phase10, 11: Phase11
      };
      return map[id];
    }

    function startPhase(id) {
      Lifecycle.clear();
      hideAllScreens();
      GameState.currentPhase = id;
      const screen = document.getElementById(`screen-phase-${id}`);
      if (screen) screen.classList.remove('hidden');
      btnBackHub.classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      const ctrl = getPhaseController(id);
      if (ctrl && typeof ctrl.start === 'function') ctrl.start();
    }

    function showPhaseVictory(phaseId, score, stars, customCuriosity = null, extraBtn = null) {
      Lifecycle.clear();
      SoundFX.victory();

      if (stars > (GameState.stars[phaseId] || 0)) GameState.stars[phaseId] = stars;
      if (score > (GameState.scores[phaseId] || 0)) GameState.scores[phaseId] = score;
      saveProgress();

      const mission = MISSIONS.find((m) => m.id === phaseId);
      const starsHtml = [1, 2, 3]
        .map((i) => `<span class="${i <= stars ? 'star-on' : 'star-off'}">★</span>`)
        .join('');

      document.getElementById('modal-stars').innerHTML = starsHtml;
      document.getElementById('modal-title').textContent = 'Missão Concluída!';
      document.getElementById('modal-score').textContent = `+${score} pontos`;
      document.getElementById('modal-curiosity-box').classList.remove('hidden');
      document.getElementById('modal-curiosity-text').textContent =
        customCuriosity || (mission ? mission.curiosity : '');

      const actions = document.getElementById('modal-actions');
      actions.innerHTML = '';

      if (extraBtn && typeof extraBtn.onClick === 'function') {
        const bExtra = document.createElement('button');
        bExtra.className = 'btn btn-primary';
        bExtra.type = 'button';
        bExtra.textContent = extraBtn.label;
        bExtra.addEventListener('click', () => {
          SoundFX.click();
          modalBackdrop.classList.add('hidden');
          extraBtn.onClick();
        });
        actions.appendChild(bExtra);
      }

      if (phaseId < MISSIONS.length) {
        const bNext = document.createElement('button');
        bNext.className = 'btn btn-gold';
        bNext.type = 'button';
        bNext.textContent = `Próxima Fase (${phaseId + 1}) →`;
        bNext.addEventListener('click', () => {
          SoundFX.click();
          startPhase(phaseId + 1);
        });
        actions.appendChild(bNext);
      }

      const bReplay = document.createElement('button');
      bReplay.className = 'btn btn-ghost';
      bReplay.type = 'button';
      bReplay.textContent = '↺ Jogar Novamente';
      bReplay.addEventListener('click', () => {
        SoundFX.click();
        startPhase(phaseId);
      });
      actions.appendChild(bReplay);

      const bHub = document.createElement('button');
      bHub.className = 'btn btn-ghost';
      bHub.type = 'button';
      bHub.textContent = '📡 Central';
      bHub.addEventListener('click', () => {
        SoundFX.click();
        goToHub();
      });
      actions.appendChild(bHub);

      modalBackdrop.classList.remove('hidden');
    }

    function showPhaseDefeat(phaseId, title, reason) {
      Lifecycle.clear();
      document.getElementById('modal-stars').innerHTML = '💥';
      document.getElementById('modal-title').textContent = title || 'Missão Falhou!';
      document.getElementById('modal-score').textContent = reason || 'Tente novamente!';
      document.getElementById('modal-curiosity-box').classList.add('hidden');

      const actions = document.getElementById('modal-actions');
      actions.innerHTML = '';

      const bRetry = document.createElement('button');
      bRetry.className = 'btn btn-gold';
      bRetry.type = 'button';
      bRetry.textContent = '↺ Tentar Novamente';
      bRetry.addEventListener('click', () => {
        SoundFX.click();
        startPhase(phaseId);
      });
      actions.appendChild(bRetry);

      const bHub = document.createElement('button');
      bHub.className = 'btn btn-ghost';
      bHub.type = 'button';
      bHub.textContent = '📡 Central';
      bHub.addEventListener('click', () => {
        SoundFX.click();
        goToHub();
      });
      actions.appendChild(bHub);

      modalBackdrop.classList.remove('hidden');
    }

    /* =========================================================================
       6. PHASE 1 — CONFERE O IBM!
       ========================================================================= */
    const Phase1 = (() => {
      const cfgMap = {
        easy:   { goal: 6,  time: 15, lives: 3 },
        medium: { goal: 8,  time: 10, lives: 3 },
        hard:   { goal: 10, time: 6,  lives: 3 }
      };

      let state = {};

      function rand(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
      }

      function makeEquation(diff) {
        let expr = '', real = 0, isDecimal = false;
        if (diff === 'easy') {
          const a = rand(1, 10), b = rand(1, 10);
          if (Math.random() < 0.6) { expr = `${a} + ${b}`; real = a + b; }
          else { const hi = Math.max(a, b), lo = Math.min(a, b); expr = `${hi} − ${lo}`; real = hi - lo; }
        } else if (diff === 'medium') {
          const r = Math.random();
          if (r < 0.45) { const a = rand(3, 12), b = rand(2, 9); expr = `${a} × ${b}`; real = a * b; }
          else if (r < 0.75) { const a = rand(14, 48), b = rand(11, 38); expr = `${a} + ${b}`; real = a + b; }
          else { const a = rand(30, 75), b = rand(12, 29); expr = `${a} − ${b}`; real = a - b; }
        } else {
          if (Math.random() < 0.5) {
            isDecimal = true;
            const a = rand(11, 65) / 10, b = rand(11, 45) / 10;
            expr = `${a.toFixed(1)} + ${b.toFixed(1)}`;
            real = Number((a + b).toFixed(1));
          } else {
            const a = rand(3, 9), b = rand(2, 8), c = rand(2, 12);
            expr = `${a} × ${b} + ${c}`;
            real = a * b + c;
          }
        }

        const isCorrect = Math.random() < 0.5;
        let shown = real;
        if (!isCorrect) {
          const delta = isDecimal
            ? (Math.random() < 0.5 ? 0.5 : 1.0) * (Math.random() < 0.5 ? 1 : -1)
            : (rand(1, 4) * (Math.random() < 0.5 ? 1 : -1));
          shown = isDecimal ? Number((real + delta).toFixed(1)) : Math.max(0, real + delta);
          if (shown === real) shown = isDecimal ? Number((real + 0.5).toFixed(1)) : real + 2;
        }
        const shownStr = isDecimal ? shown.toFixed(1) : String(shown);
        return { text: `${expr} = ${shownStr}`, isCorrect, real: isDecimal ? real.toFixed(1) : String(real) };
      }

      function updateHUD() {
        document.getElementById('p1-progress').textContent = `${state.done}/${state.cfg.goal}`;
        document.getElementById('p1-combo').textContent = `${state.combo}x`;
        document.getElementById('p1-lives').textContent = '❤️'.repeat(Math.max(0, state.lives)) || '💔';
        document.getElementById('p1-score').textContent = state.score;
      }

      function nextRound() {
        state.q = makeEquation(GameState.difficulty);
        state.timeLeft = state.cfg.time;
        state.locked = false;
        document.getElementById('p1-equation').textContent = state.q.text;
        const fb = document.getElementById('p1-feedback');
        fb.style.color = 'var(--text-muted)';
        fb.textContent = 'Analise o resultado acima!';
        updateHUD();
      }

      function answer(choice) {
        if (state.locked) return;
        state.locked = true;
        const term = document.getElementById('p1-terminal');
        const fb = document.getElementById('p1-feedback');
        term.classList.remove('flash-green', 'flash-red');
        void term.offsetWidth;

        if (choice === state.q.isCorrect) {
          SoundFX.correct();
          state.combo++;
          state.done++;
          const bonus = Math.round((state.timeLeft / state.cfg.time) * 80);
          const pts = 100 + bonus + (state.combo - 1) * 20;
          state.score += pts;
          term.classList.add('flash-green');
          fb.style.color = 'var(--accent-green)';
          fb.textContent = `✓ Perfeito! +${pts} pts`;
          updateHUD();

          if (state.done >= state.cfg.goal) {
            const stars = state.lives === state.cfg.lives ? 3 : state.lives === 2 ? 2 : 1;
            Lifecycle.timeout(() => showPhaseVictory(1, state.score, stars), 550);
          } else {
            Lifecycle.timeout(nextRound, 520);
          }
        } else {
          SoundFX.wrong();
          state.combo = 0;
          state.lives--;
          term.classList.add('flash-red');
          fb.style.color = 'var(--accent-red)';
          fb.textContent = choice === null
            ? `⏰ Tempo esgotado! Resposta correta: ${state.q.real}`
            : `✕ Ops! O resultado real era ${state.q.real}`;
          updateHUD();

          if (state.lives <= 0) {
            Lifecycle.timeout(() => showPhaseDefeat(1, 'Erro de Verificação!', `Você completou ${state.done} de ${state.cfg.goal} cálculos e marcou ${state.score} pontos.`), 700);
          } else {
            Lifecycle.timeout(nextRound, 780);
          }
        }
      }

      function loop(now) {
        const dt = Math.min(0.05, (now - state.lastTime) / 1000);
        state.lastTime = now;
        if (!state.locked) {
          state.timeLeft = Math.max(0, state.timeLeft - dt);
          const pct = (state.timeLeft / state.cfg.time) * 100;
          const bar = document.getElementById('p1-timer-bar');
          bar.style.width = `${pct}%`;
          bar.style.background = pct < 30
            ? 'var(--accent-red)'
            : pct < 60
              ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
              : 'linear-gradient(90deg, var(--accent-green), var(--accent-blue))';
          if (state.timeLeft <= 0) answer(null);
        }
        Lifecycle.raf(loop);
      }

      return {
        start() {
          const cfg = cfgMap[GameState.difficulty];
          state = { cfg, done: 0, combo: 0, lives: cfg.lives, score: 0, locked: false, lastTime: performance.now() };
          nextRound();

          const bTrue = document.getElementById('p1-btn-true');
          const bFalse = document.getElementById('p1-btn-false');
          const onTrue = () => answer(true);
          const onFalse = () => answer(false);
          const onKey = (e) => {
            if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'c') { e.preventDefault(); answer(true); }
            if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'e') { e.preventDefault(); answer(false); }
          };

          bTrue.addEventListener('click', onTrue);
          bFalse.addEventListener('click', onFalse);
          window.addEventListener('keydown', onKey);
          Lifecycle.raf(loop);
          Lifecycle.onCleanup(() => {
            bTrue.removeEventListener('click', onTrue);
            bFalse.removeEventListener('click', onFalse);
            window.removeEventListener('keydown', onKey);
          });
        }
      };
    })();

    /* =========================================================================
       7. PHASE 2 — TRAJETÓRIA ORBITAL (TERRA -> LUA COM SVG NEON)
       ========================================================================= */
    const Phase2 = (() => {
      // Piece types: 0=empty, 1=H(L-R), 2=V(T-B), 3=T-R, 4=R-B, 5=B-L, 6=L-T
      const PORTS = {
        0: [],
        1: ['L', 'R'],
        2: ['T', 'B'],
        3: ['T', 'R'],
        4: ['R', 'B'],
        5: ['B', 'L'],
        6: ['L', 'T']
      };
      const OPP = { T: 'B', B: 'T', L: 'R', R: 'L' };
      const DIRS = { T: [-1, 0], B: [1, 0], L: [0, -1], R: [0, 1] };

      const cfgMap = {
        easy:   { size: 4, asteroids: 0, limit: Infinity },
        medium: { size: 5, asteroids: 2, limit: Infinity },
        hard:   { size: 6, asteroids: 4, limit: 30 }
      };

      let state = {};

      function pieceSVG(type, powered) {
        if (!type) return '';
        const stroke = powered ? '#38bdf8' : '#64748b';
        const glow = powered ? 'filter:drop-shadow(0 0 6px #38bdf8);' : '';
        const paths = {
          1: 'M 0 50 L 100 50',
          2: 'M 50 0 L 50 100',
          3: 'M 50 0 Q 50 50 100 50',
          4: 'M 100 50 Q 50 50 50 100',
          5: 'M 50 100 Q 50 50 0 50',
          6: 'M 0 50 Q 50 50 50 0'
        };
        return `<svg viewBox="0 0 100 100" style="${glow}">
          <path d="${paths[type]}" fill="none" stroke="${stroke}" stroke-width="14" stroke-linecap="round"/>
          ${powered ? `<path d="${paths[type]}" fill="none" stroke="#e0f2fe" stroke-width="4" stroke-linecap="round"/>` : ''}
        </svg>`;
      }

      function generateMap() {
        const cfg = cfgMap[GameState.difficulty];
        const N = cfg.size;
        const grid = Array.from({ length: N }, () => Array(N).fill(0));
        const asteroids = new Set();

        // Carve a guaranteed random monotonic path from (0,0) to (N-1,N-1) so asteroids never block all routes
        const safe = new Set(['0,0', `${N - 1},${N - 1}`]);
        let r = 0, c = 0;
        while (r < N - 1 || c < N - 1) {
          if (r === N - 1) c++;
          else if (c === N - 1) r++;
          else if (Math.random() < 0.5) r++;
          else c++;
          safe.add(`${r},${c}`);
        }

        const candidates = [];
        for (let i = 0; i < N; i++) {
          for (let j = 0; j < N; j++) {
            if (!safe.has(`${i},${j}`)) candidates.push(`${i},${j}`);
          }
        }
        candidates.sort(() => Math.random() - 0.5);
        for (let k = 0; k < Math.min(cfg.asteroids, candidates.length); k++) {
          asteroids.add(candidates[k]);
        }

        state = { cfg, N, grid, asteroids, moves: 0, launching: false, powered: new Set() };
        document.getElementById('p2-rocket').classList.add('hidden');
        document.getElementById('p2-limit').textContent = cfg.limit === Infinity ? '∞' : cfg.limit;
        renderBoard();
      }

      function traceFromEarth() {
        const N = state.N;
        const visited = new Set(['0,0']);
        const path = [{ r: 0, c: 0 }];
        let reachedMoon = false;

        // Check both Right and Down exits from Earth (0,0)
        for (const startDir of ['R', 'B']) {
          const [dr, dc] = DIRS[startDir];
          const nr = dr, nc = dc;
          if (nr >= N || nc >= N) continue;
          if (state.asteroids.has(`${nr},${nc}`)) continue;
          const p = state.grid[nr][nc];
          if (!PORTS[p].includes(OPP[startDir])) continue;

          // Follow chain
          const chain = [{ r: 0, c: 0 }];
          const seen = new Set(['0,0']);
          let cr = nr, cc = nc, enteredFrom = OPP[startDir];

          while (true) {
            const key = `${cr},${cc}`;
            if (seen.has(key)) break;
            seen.add(key);
            visited.add(key);
            chain.push({ r: cr, c: cc });

            if (cr === N - 1 && cc === N - 1) {
              reachedMoon = true;
              return { visited: seen, path: chain, reachedMoon: true };
            }

            const ports = PORTS[state.grid[cr][cc]];
            const exitDir = ports.find((d) => d !== enteredFrom);
            if (!exitDir) break;

            const [er, ec] = DIRS[exitDir];
            const tr = cr + er, tc = cc + ec;
            if (tr < 0 || tr >= N || tc < 0 || tc >= N) break;
            if (state.asteroids.has(`${tr},${tc}`)) {
              chain.push({ r: tr, c: tc, crash: true });
              break;
            }
            if (tr === N - 1 && tc === N - 1) {
              seen.add(`${tr},${tc}`);
              chain.push({ r: tr, c: tc });
              return { visited: seen, path: chain, reachedMoon: true };
            }
            const nextPorts = PORTS[state.grid[tr][tc]];
            if (!nextPorts.includes(OPP[exitDir])) break;

            cr = tr;
            cc = tc;
            enteredFrom = OPP[exitDir];
          }

          if (chain.length > path.length) {
            path.length = 0;
            chain.forEach((pt) => path.push(pt));
          }
        }

        return { visited, path, reachedMoon };
      }

      function renderBoard(errorCellKey = null) {
        const N = state.N;
        const trace = traceFromEarth();
        state.powered = trace.visited;

        document.getElementById('p2-moves').textContent = state.moves;
        const statusEl = document.getElementById('p2-status');
        if (trace.reachedMoon) {
          statusEl.textContent = 'Pronta! 🚀';
          statusEl.style.color = 'var(--accent-green)';
        } else {
          statusEl.textContent = 'Em obra';
          statusEl.style.color = 'var(--accent-gold)';
        }

        const gridEl = document.getElementById('p2-grid');
        gridEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
        gridEl.style.gridTemplateRows = `repeat(${N}, 1fr)`;
        gridEl.innerHTML = '';

        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const key = `${r},${c}`;
            const cell = document.createElement('div');
            cell.className = 'orbital-cell';

            if (r === 0 && c === 0) {
              cell.classList.add('cell-earth', 'cell-fixed');
              cell.innerHTML = '<span class="cell-emoji">🌍</span>';
            } else if (r === N - 1 && c === N - 1) {
              cell.classList.add('cell-moon', 'cell-fixed');
              if (trace.reachedMoon) cell.classList.add('cell-powered');
              cell.innerHTML = '<span class="cell-emoji">🌕</span>';
            } else if (state.asteroids.has(key)) {
              cell.classList.add('cell-asteroid', 'cell-fixed');
              cell.innerHTML = '<span class="cell-emoji">☄️</span>';
            } else {
              const isPow = state.powered.has(key);
              if (isPow) cell.classList.add('cell-powered');
              cell.innerHTML = pieceSVG(state.grid[r][c], isPow);
              cell.addEventListener('click', () => {
                if (state.launching) return;
                if (state.moves >= state.cfg.limit) {
                  SoundFX.wrong();
                  document.getElementById('p2-tip').textContent = 'Limite de movimentos atingido! Clique em "Lançar Foguete" ou "Limpar".';
                  return;
                }
                SoundFX.click();
                state.grid[r][c] = (state.grid[r][c] + 1) % 7;
                state.moves++;
                renderBoard();
              });
            }

            if (errorCellKey === key) cell.classList.add('cell-error');
            gridEl.appendChild(cell);
          }
        }
      }

      function launchRocket() {
        if (state.launching) return;
        const trace = traceFromEarth();
        const rocket = document.getElementById('p2-rocket');
        const N = state.N;

        if (trace.path.length <= 1) {
          SoundFX.wrong();
          document.getElementById('p2-tip').textContent = 'Conecte uma peça de caminho logo ao lado ou abaixo da Terra (🌍) antes de lançar!';
          return;
        }

        state.launching = true;
        SoundFX.launch();
        rocket.classList.remove('hidden');

        let idx = 0;
        const stepRocket = () => {
          const pt = trace.path[idx];
          rocket.style.left = `${((pt.c + 0.5) / N) * 100}%`;
          rocket.style.top = `${((pt.r + 0.5) / N) * 100}%`;

          if (idx < trace.path.length - 1) {
            idx++;
            Lifecycle.timeout(stepRocket, 240);
          } else {
            Lifecycle.timeout(() => {
              state.launching = false;
              if (trace.reachedMoon) {
                const ideal = N * 3;
                const stars = state.moves <= ideal ? 3 : state.moves <= ideal * 1.7 ? 2 : 1;
                const score = Math.max(350, 900 - state.moves * 12 + N * 60);
                showPhaseVictory(2, score, stars);
              } else {
                SoundFX.wrong();
                rocket.classList.add('hidden');
                const last = trace.path[trace.path.length - 1];
                renderBoard(`${last.r},${last.c}`);
                document.getElementById('p2-tip').textContent = last.crash
                  ? '💥 O foguete bateu em um asteroide! Ajuste a rota para desviar.'
                  : '⚠️ O caminho terminou antes da Lua! Continue conectando as peças até a 🌕.';
              }
            }, 320);
          }
        };
        stepRocket();
      }

      return {
        start() {
          generateMap();
          const bClear = document.getElementById('p2-btn-clear');
          const bNew = document.getElementById('p2-btn-new');
          const bLaunch = document.getElementById('p2-btn-launch');

          const onClear = () => {
            if (state.launching) return;
            SoundFX.click();
            state.grid = Array.from({ length: state.N }, () => Array(state.N).fill(0));
            state.moves = 0;
            renderBoard();
          };
          const onNew = () => { SoundFX.click(); generateMap(); };

          bClear.addEventListener('click', onClear);
          bNew.addEventListener('click', onNew);
          bLaunch.addEventListener('click', launchRocket);
          Lifecycle.onCleanup(() => {
            bClear.removeEventListener('click', onClear);
            bNew.removeEventListener('click', onNew);
            bLaunch.removeEventListener('click', launchRocket);
          });
        }
      };
    })();

    /* =========================================================================
       8. PHASE 3 — LANÇAMENTO PERFEITO (5 / 8 / 14 ETAPAS COM ACELERAÇÃO)
       ========================================================================= */
    const Phase3 = (() => {
      const CHECKLIST = [
        'Pressurização', 'Combustível LOX', 'Giroscópio', 'Telemetria',
        'Cálculos IBM', 'Painéis Solares', 'Escudo Térmico', 'Ângulo de Órbita',
        'Propulsores Aux.', 'Trava da Torre', 'Empuxo Principal', 'Sincronia Lunar',
        'Contagem Final', 'Ignição Total!'
      ];

      const cfgMap = {
        easy:   { totalStages: 5,  baseSpeed: 38, maxSpeed: 118, greenWidth: 34, goldWidth: 10,  lives: 4 },
        medium: { totalStages: 14, baseSpeed: 62, maxSpeed: 215, greenWidth: 16, goldWidth: 5,   lives: 3 },
        hard:   { totalStages: 20, baseSpeed: 85, maxSpeed: 310, greenWidth: 11, goldWidth: 3.5, lives: 2 }
      };

      let state = {};

      function getCurrentSpeed() {
        const total = state.cfg.totalStages;
        const progress = total > 1 ? state.stage / (total - 1) : 1;
        // Curva suave: começa devagarzinho, vai mais rápido, rápido, bem rapidão e bem mais rápido!
        const eased = Math.pow(progress, 1.32);
        return state.cfg.baseSpeed + (state.cfg.maxSpeed - state.cfg.baseSpeed) * eased;
      }

      function getPaceLabel(progress) {
        if (progress < 0.2) return 'Devagarzinho';
        if (progress < 0.42) return 'Mais rápido';
        if (progress < 0.65) return 'Rápido!';
        if (progress < 0.85) return 'Bem rapidão!';
        return 'TURBO MÁXIMO!';
      }

      function renderStepsUI() {
        const stepsEl = document.getElementById('p3-steps');
        stepsEl.innerHTML = '';
        for (let i = 0; i < state.cfg.totalStages; i++) {
          const el = document.createElement('div');
          el.className = 'calib-step';
          if (i < state.stage) {
            el.classList.add('done');
            el.textContent = '✓';
          } else if (i === state.stage) {
            el.classList.add('active');
            el.textContent = `${i + 1}`;
          } else {
            el.textContent = `${i + 1}`;
          }
          stepsEl.appendChild(el);
        }
      }

      function setupStageZone() {
        const total = state.cfg.totalStages;
        const progress = total > 1 ? state.stage / (total - 1) : 1;
        // A zona verde também encolhe levemente nas últimas etapas para dar emoção
        const gw = Math.max(6.5, state.cfg.greenWidth - progress * 4.5);
        const goldW = Math.max(2.5, state.cfg.goldWidth - progress * 1.2);
        const start = 16 + Math.random() * (68 - gw);

        state.greenStart = start;
        state.greenEnd = start + gw;
        state.goldStart = start + (gw - goldW) / 2;
        state.goldEnd = state.goldStart + goldW;

        const zGreen = document.getElementById('p3-zone-green');
        const zGold = document.getElementById('p3-zone-gold');
        zGreen.style.left = `${state.greenStart}%`;
        zGreen.style.width = `${gw}%`;
        zGold.style.left = `${state.goldStart}%`;
        zGold.style.width = `${goldW}%`;

        const speedMult = (getCurrentSpeed() / state.cfg.baseSpeed).toFixed(1);
        const stepTitle = CHECKLIST[state.stage % CHECKLIST.length];

        document.getElementById('p3-stage-name').textContent = `${state.stage + 1}. ${stepTitle}`;
        document.getElementById('p3-speed-label').textContent = `${getPaceLabel(progress)} • ${speedMult}x`;
        document.getElementById('p3-stage').textContent = `${state.stage + 1}/${total}`;
        document.getElementById('p3-speed').textContent = `${speedMult}x`;
        document.getElementById('p3-lives').textContent = '❤️'.repeat(Math.max(0, state.lives)) || '💔';
        document.getElementById('p3-score').textContent = state.score;

        renderStepsUI();
      }

      function loop(now) {
        const dt = Math.min(0.05, (now - state.lastTime) / 1000);
        state.lastTime = now;
        if (!state.launched && !state.paused) {
          const speed = getCurrentSpeed();
          state.pos += state.dir * speed * dt;
          if (state.pos >= 98) { state.pos = 98; state.dir = -1; }
          if (state.pos <= 2)  { state.pos = 2;  state.dir = 1; }
          document.getElementById('p3-cursor').style.left = `${state.pos}%`;
        }
        Lifecycle.raf(loop);
      }

      function lockCursor() {
        if (state.launched || state.paused) return;
        const fb = document.getElementById('p3-feedback');

        if (state.pos >= state.greenStart && state.pos <= state.greenEnd) {
          const isGold = state.pos >= state.goldStart && state.pos <= state.goldEnd;
          SoundFX.lock();
          const gained = isGold ? 160 : 100;
          state.score += gained;
          if (isGold) state.perfects++;
          fb.style.color = isGold ? 'var(--accent-gold)' : 'var(--accent-green)';
          fb.textContent = isGold ? `★ PRECISÃO DOURADA! (+${gained} pts)` : `✓ Travado! Acelerando... (+${gained} pts)`;
          state.stage++;

          // Pequeno acendimento pré-ignição no foguete nas etapas finais
          const rocket = document.getElementById('p3-rocket');
          if (state.stage >= state.cfg.totalStages - 2) {
            rocket.classList.add('ignited');
          }

          if (state.stage >= state.cfg.totalStages) {
            state.launched = true;
            SoundFX.launch();
            rocket.classList.add('ignited');
            rocket.style.transition = 'transform 1.35s cubic-bezier(0.32, 0, 0.67, 0)';
            rocket.style.transform = 'translateY(-380px)';
            document.getElementById('p3-score').textContent = state.score;
            renderStepsUI();
            const stars = state.lives === state.cfg.lives ? 3 : state.lives >= 2 ? 2 : 1;
            Lifecycle.timeout(() => showPhaseVictory(3, state.score, stars), 1250);
          } else {
            state.paused = true;
            Lifecycle.timeout(() => {
              state.paused = false;
              setupStageZone();
            }, 260);
          }
        } else {
          SoundFX.wrong();
          state.lives--;
          fb.style.color = 'var(--accent-red)';
          fb.textContent = '✕ Fora da zona verde! Concentre-se no ritmo!';
          document.getElementById('p3-lives').textContent = '❤️'.repeat(Math.max(0, state.lives)) || '💔';
          if (state.lives <= 0) {
            state.paused = true;
            Lifecycle.timeout(() => showPhaseDefeat(3, 'Lançamento Abortado!', `Você chegou até a etapa ${state.stage + 1} de ${state.cfg.totalStages}. Tente novamente!`), 550);
          }
        }
      }

      return {
        start() {
          const cfg = cfgMap[GameState.difficulty];
          state = {
            cfg,
            stage: 0, lives: cfg.lives, score: 0, perfects: 0,
            pos: 10, dir: 1, launched: false, paused: false,
            lastTime: performance.now()
          };
          const rocket = document.getElementById('p3-rocket');
          rocket.classList.remove('ignited');
          rocket.style.transition = 'none';
          rocket.style.transform = 'translateY(0)';
          document.getElementById('p3-feedback').style.color = 'var(--text-main)';
          document.getElementById('p3-feedback').textContent = `Complete ${cfg.totalStages} toques no ESPAÇO dentro da zona verde!`;
          setupStageZone();

          const btn = document.getElementById('p3-btn-action');
          const onKey = (e) => {
            if (e.code === 'Space') { e.preventDefault(); lockCursor(); }
          };
          btn.addEventListener('click', lockCursor);
          window.addEventListener('keydown', onKey);
          Lifecycle.raf(loop);
          Lifecycle.onCleanup(() => {
            btn.removeEventListener('click', lockCursor);
            window.removeEventListener('keydown', onKey);
          });
        }
      };
    })();

    /* =========================================================================
       9. PHASE 4 — DESVIO DE ASTEROIDES (NAVE DETALHADA, FOGO E ROCHAS 3D)
       ========================================================================= */
    const Phase4 = (() => {
      const W = 800, H = 450;
      const cfgMap = {
        easy:   { goal: 8,  lives: 3, speed: 220, spawnRate: 1.05, starChance: 0.38 },
        medium: { goal: 15, lives: 2, speed: 390, spawnRate: 0.48, starChance: 0.30 },
        hard:   { goal: 20, lives: 1, speed: 510, spawnRate: 0.30, starChance: 0.24 }
      };

      let ctx, state;

      function createRockGeometry(r) {
        const verts = 9 + Math.floor(Math.random() * 4);
        const pts = [];
        for (let i = 0; i < verts; i++) {
          const ang = (i / verts) * Math.PI * 2;
          const rad = r * (0.68 + Math.random() * 0.42);
          pts.push({ x: Math.cos(ang) * rad, y: Math.sin(ang) * rad });
        }
        const craters = Array.from({ length: 3 }, () => ({
          x: (Math.random() - 0.5) * r * 0.7,
          y: (Math.random() - 0.5) * r * 0.7,
          r: r * (0.14 + Math.random() * 0.14)
        }));
        return { pts, craters };
      }

      function spawnParticles(x, y, colors, count, speed = 150) {
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const sp = 30 + Math.random() * speed;
          state.particles.push({
            x, y,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp,
            life: 0.28 + Math.random() * 0.35,
            maxLife: 0.63,
            r: 2 + Math.random() * 3.5,
            color: colors[Math.floor(Math.random() * colors.length)]
          });
        }
      }

      function updateHUD() {
        document.getElementById('p4-stars').textContent = `${state.collected}/${state.cfg.goal}`;
        document.getElementById('p4-lives').textContent = '❤️'.repeat(Math.max(0, state.lives)) || '💔';
        document.getElementById('p4-score').textContent = state.score;
      }

      function drawDetailedShip(x, y, tilt) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);

        // 1. Chama principal volumosa e multi-camada
        const flick = Math.random();
        const flameLen = 30 + flick * 22;

        // Halo de calor
        const glow = ctx.createRadialGradient(-24, 0, 2, -32, 0, flameLen * 0.9);
        glow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
        glow.addColorStop(0.55, 'rgba(239, 68, 68, 0.25)');
        glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(-28, 0, flameLen * 0.9, 0, Math.PI * 2);
        ctx.fill();

        // Chama externa (vermelho/laranja)
        const outerGrad = ctx.createLinearGradient(-20, 0, -20 - flameLen, 0);
        outerGrad.addColorStop(0, '#fbbf24');
        outerGrad.addColorStop(0.55, '#f97316');
        outerGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = outerGrad;
        ctx.beginPath();
        ctx.moveTo(-18, -9);
        ctx.quadraticCurveTo(-24 - flameLen * 0.5, -11, -20 - flameLen, 0);
        ctx.quadraticCurveTo(-24 - flameLen * 0.5, 11, -18, 9);
        ctx.closePath();
        ctx.fill();

        // Chama interna (branco-azul plasma)
        const innerLen = flameLen * 0.58;
        const innerGrad = ctx.createLinearGradient(-19, 0, -19 - innerLen, 0);
        innerGrad.addColorStop(0, '#ffffff');
        innerGrad.addColorStop(0.5, '#7dd3fc');
        innerGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = innerGrad;
        ctx.beginPath();
        ctx.moveTo(-19, -4.5);
        ctx.lineTo(-19 - innerLen, 0);
        ctx.lineTo(-19, 4.5);
        ctx.closePath();
        ctx.fill();

        // 2. Asas aerodinâmicas traseiras
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(4, -8);
        ctx.lineTo(-18, -24);
        ctx.lineTo(-24, -20);
        ctx.lineTo(-15, -7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(4, 8);
        ctx.lineTo(-18, 24);
        ctx.lineTo(-24, 20);
        ctx.lineTo(-15, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Pontas douradas das asas
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-20, -23, 5, 3);
        ctx.fillRect(-20, 20, 5, 3);

        // 3. Propulsores metálicos traseiros
        ctx.fillStyle = '#475569';
        ctx.fillRect(-22, -9, 7, 18);

        // 4. Fuselagem principal metálica com gradiente
        const hullGrad = ctx.createLinearGradient(0, -13, 0, 13);
        hullGrad.addColorStop(0, '#ffffff');
        hullGrad.addColorStop(0.5, '#e2e8f0');
        hullGrad.addColorStop(1, '#94a3b8');
        ctx.fillStyle = hullGrad;
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(32, 0);
        ctx.quadraticCurveTo(16, -12, -16, -10);
        ctx.lineTo(-19, -6);
        ctx.lineTo(-19, 6);
        ctx.lineTo(-16, 10);
        ctx.quadraticCurveTo(16, 12, 32, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Faixa vermelha NASA na fuselagem
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-10, -8.5, 5, 17);

        // 5. Cabine de vidro azul neon com reflexo
        const glassGrad = ctx.createLinearGradient(0, -6, 16, 6);
        glassGrad.addColorStop(0, '#7dd3fc');
        glassGrad.addColorStop(0.55, '#0284c7');
        glassGrad.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = glassGrad;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.ellipse(8, 0, 11, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Brilho no vidro
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.ellipse(10, -2, 5, 1.6, -0.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      function drawDetailedRock(o) {
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(o.rot);

        const grad = ctx.createRadialGradient(-o.r * 0.3, -o.r * 0.3, o.r * 0.12, 0, 0, o.r * 1.15);
        grad.addColorStop(0, '#94a3b8');
        grad.addColorStop(0.5, '#475569');
        grad.addColorStop(1, '#1e293b');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.8;

        ctx.beginPath();
        o.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crateras internas
        ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = 1;
        for (const c of o.craters) {
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      function loop(now) {
        const dt = Math.min(0.05, (now - state.lastTime) / 1000);
        state.lastTime = now;

        // Fundo espacial com leve nebulosa
        ctx.fillStyle = '#070b14';
        ctx.fillRect(0, 0, W, H);
        const neb = ctx.createRadialGradient(W * 0.72, H * 0.32, 20, W * 0.72, H * 0.32, 280);
        neb.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
        neb.addColorStop(0.5, 'rgba(99, 102, 241, 0.06)');
        neb.addColorStop(1, 'rgba(7, 11, 20, 0)');
        ctx.fillStyle = neb;
        ctx.fillRect(0, 0, W, H);

        for (const s of state.bgStars) {
          s.x -= s.sp * dt;
          if (s.x < 0) { s.x = W; s.y = Math.random() * H; }
          ctx.fillStyle = `rgba(226,232,240,${s.a})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }

        if (state.running) {
          const prevY = state.ship.y;
          const shipSp = 320;
          if (state.keys.up) state.ship.y -= shipSp * dt;
          if (state.keys.down) state.ship.y += shipSp * dt;
          if (state.pointerY !== null) {
            state.ship.y += (state.pointerY - state.ship.y) * Math.min(1, dt * 12);
          }
          state.ship.y = Math.max(30, Math.min(H - 30, state.ship.y));
          const vy = (state.ship.y - prevY) / Math.max(dt, 0.001);
          const targetTilt = Math.max(-0.28, Math.min(0.28, vy * 0.00075));
          state.ship.tilt += (targetTilt - state.ship.tilt) * Math.min(1, dt * 12);

          if (state.invuln > 0) state.invuln -= dt;

          // Partículas contínuas de fogo saindo dos propulsores
          state.flameEmit += dt;
          if (state.flameEmit >= 0.025) {
            state.flameEmit = 0;
            state.particles.push({
              x: state.ship.x - 24,
              y: state.ship.y + (Math.random() - 0.5) * 9,
              vx: -180 - Math.random() * 110,
              vy: (Math.random() - 0.5) * 32,
              life: 0.22 + Math.random() * 0.16,
              maxLife: 0.38,
              r: 2 + Math.random() * 3,
              color: Math.random() < 0.35 ? '#7dd3fc' : Math.random() < 0.7 ? '#fbbf24' : '#f97316'
            });
          }

          state.spawnTimer -= dt;
          if (state.spawnTimer <= 0) {
            state.spawnTimer = state.cfg.spawnRate * (0.75 + Math.random() * 0.5);
            const isStar = Math.random() < state.cfg.starChance;
            const r = isStar ? 16 : 20 + Math.random() * 16;
            const geom = isStar ? null : createRockGeometry(r);
            state.objs.push({
              type: isStar ? 'star' : 'rock',
              x: W + 36,
              y: 36 + Math.random() * (H - 72),
              r,
              vx: state.cfg.speed * (isStar ? 0.92 : 0.88 + Math.random() * 0.35),
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 1.6),
              pts: geom ? geom.pts : null,
              craters: geom ? geom.craters : null
            });
          }

          for (let i = state.objs.length - 1; i >= 0; i--) {
            const o = state.objs[i];
            o.x -= o.vx * dt;
            o.rot += o.vrot * dt;

            const dist = Math.hypot(o.x - state.ship.x, o.y - state.ship.y);
            if (dist < o.r * 0.86 + 21) {
              state.objs.splice(i, 1);
              if (o.type === 'star') {
                SoundFX.collect();
                spawnParticles(o.x, o.y, ['#fbbf24', '#ffffff', '#38bdf8'], 14, 160);
                state.collected++;
                state.score += 100;
                updateHUD();
                if (state.collected >= state.cfg.goal) {
                  state.running = false;
                  const stars = state.lives === state.cfg.lives ? 3 : state.lives >= 2 ? 2 : 1;
                  Lifecycle.timeout(() => showPhaseVictory(4, state.score, stars), 300);
                }
              } else if (state.invuln <= 0) {
                SoundFX.explosion();
                spawnParticles(state.ship.x + 8, state.ship.y, ['#ef4444', '#fbbf24', '#ffffff'], 24, 210);
                state.lives--;
                state.invuln = 1.2;
                updateHUD();
                if (state.lives <= 0) {
                  state.running = false;
                  Lifecycle.timeout(() => showPhaseDefeat(4, 'Nave Atingida!', `Você coletou ${state.collected} estrelas e fez ${state.score} pontos.`), 350);
                }
              }
              continue;
            }
            if (o.x < -50) state.objs.splice(i, 1);
          }
        }

        // Atualizar e desenhar partículas
        for (let i = state.particles.length - 1; i >= 0; i--) {
          const p = state.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) { state.particles.splice(i, 1); continue; }
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Desenhar objetos (estrelas e rochas 3D irregulares)
        for (const o of state.objs) {
          if (o.type === 'star') {
            ctx.save();
            ctx.translate(o.x, o.y);
            ctx.rotate(o.rot);
            ctx.fillStyle = '#fbbf24';
            ctx.shadowColor = '#fbbf24';
            ctx.shadowBlur = 16;
            ctx.beginPath();
            for (let k = 0; k < 10; k++) {
              const rad = k % 2 === 0 ? o.r : o.r * 0.45;
              const ang = (k * Math.PI) / 5;
              k === 0 ? ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad) : ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
            }
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, o.r * 0.28, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            drawDetailedRock(o);
          }
        }

        // Desenhar nave detalhada
        if (state.invuln <= 0 || Math.floor(state.invuln * 12) % 2 === 0) {
          drawDetailedShip(state.ship.x, state.ship.y, state.ship.tilt);
        }

        Lifecycle.raf(loop);
      }

      return {
        start() {
          const canvas = document.getElementById('p4-canvas');
          canvas.width = W;
          canvas.height = H;
          ctx = canvas.getContext('2d');
          const cfg = cfgMap[GameState.difficulty];

          state = {
            cfg, running: false, collected: 0, lives: cfg.lives, score: 0,
            ship: { x: 118, y: H / 2, tilt: 0 }, invuln: 0, spawnTimer: 0.5, flameEmit: 0,
            objs: [], particles: [], pointerY: null, keys: { up: false, down: false },
            bgStars: Array.from({ length: 75 }, () => {
              const layer = Math.random() < 0.55 ? 1 : Math.random() < 0.85 ? 2 : 3;
              return {
                x: Math.random() * W,
                y: Math.random() * H,
                r: layer === 1 ? 0.9 : layer === 2 ? 1.5 : 2.1,
                sp: layer === 1 ? 45 : layer === 2 ? 110 : 195,
                a: layer === 1 ? 0.35 : layer === 2 ? 0.65 : 0.95
              };
            }),
            lastTime: performance.now()
          };

          document.getElementById('p4-overlay').classList.remove('hidden');
          updateHUD();

          const btnStart = document.getElementById('p4-btn-start');
          const btnUp = document.getElementById('p4-touch-up');
          const btnDown = document.getElementById('p4-touch-down');

          const onStart = () => {
            SoundFX.click();
            document.getElementById('p4-overlay').classList.add('hidden');
            state.running = true;
            state.lastTime = performance.now();
          };

          const setPointer = (clientY) => {
            const rect = canvas.getBoundingClientRect();
            state.pointerY = ((clientY - rect.top) / rect.height) * H;
          };

          const onMouseMove = (e) => { if (state.running) setPointer(e.clientY); };
          const onTouchMove = (e) => { if (state.running && e.touches[0]) { e.preventDefault(); setPointer(e.touches[0].clientY); } };
          const onKeyDown = (e) => {
            if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') { e.preventDefault(); state.keys.up = true; state.pointerY = null; }
            if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') { e.preventDefault(); state.keys.down = true; state.pointerY = null; }
          };
          const onKeyUp = (e) => {
            if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') state.keys.up = false;
            if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') state.keys.down = false;
          };

          const upStart = () => { state.keys.up = true; state.pointerY = null; };
          const upEnd = () => { state.keys.up = false; };
          const downStart = () => { state.keys.down = true; state.pointerY = null; };
          const downEnd = () => { state.keys.down = false; };

          btnStart.addEventListener('click', onStart);
          canvas.addEventListener('mousemove', onMouseMove);
          canvas.addEventListener('touchmove', onTouchMove, { passive: false });
          window.addEventListener('keydown', onKeyDown);
          window.addEventListener('keyup', onKeyUp);
          btnUp.addEventListener('pointerdown', upStart);
          btnUp.addEventListener('pointerup', upEnd);
          btnUp.addEventListener('pointerleave', upEnd);
          btnDown.addEventListener('pointerdown', downStart);
          btnDown.addEventListener('pointerup', downEnd);
          btnDown.addEventListener('pointerleave', downEnd);

          Lifecycle.raf(loop);
          Lifecycle.onCleanup(() => {
            btnStart.removeEventListener('click', onStart);
            canvas.removeEventListener('mousemove', onMouseMove);
            canvas.removeEventListener('touchmove', onTouchMove);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
            btnUp.removeEventListener('pointerdown', upStart);
            btnUp.removeEventListener('pointerup', upEnd);
            btnUp.removeEventListener('pointerleave', upEnd);
            btnDown.removeEventListener('pointerdown', downStart);
            btnDown.removeEventListener('pointerup', downEnd);
            btnDown.removeEventListener('pointerleave', downEnd);
          });
        }
      };
    })();

    /* =========================================================================
       10. PHASE 5 — POUSO SEGURO (MÓDULO LUNAR EAGLE DETALHADO + TERRENO LUNAR)
       ========================================================================= */
    const Phase5 = (() => {
      const W = 800, H = 450, GROUND_Y = 404;
      const cfgMap = {
        easy:   { grav: 52,  padW: 165, fuel: 140, safeVy: 110 },
        medium: { grav: 82,  padW: 120, fuel: 100, safeVy: 82 },
        hard:   { grav: 112, padW: 82,  fuel: 75,  safeVy: 62 }
      };

      let ctx, state;

      function buildTerrain(padX, padW) {
        const pts = [{ x: 0, y: GROUND_Y - 38 }];
        const step = 40;
        for (let x = step; x < W; x += step) {
          if (x >= padX - 24 && x <= padX + padW + 24) {
            pts.push({ x, y: GROUND_Y });
          } else {
            pts.push({ x, y: GROUND_Y - 12 - Math.random() * 44 });
          }
        }
        pts.push({ x: W, y: GROUND_Y - 32 });
        const craters = Array.from({ length: 7 }, () => ({
          x: 40 + Math.random() * (W - 80),
          y: GROUND_Y + 14 + Math.random() * 20,
          rx: 14 + Math.random() * 18,
          ry: 4 + Math.random() * 4
        }));
        return { pts, craters };
      }

      function drawEarthInSky() {
        const ex = 98, ey = 76, er = 32;
        ctx.save();
        const halo = ctx.createRadialGradient(ex, ey, er * 0.8, ex, ey, er * 1.7);
        halo.addColorStop(0, 'rgba(56, 189, 248, 0.32)');
        halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(ex, ey, er * 1.7, 0, Math.PI * 2);
        ctx.fill();

        const ocean = ctx.createRadialGradient(ex - 10, ey - 10, 4, ex, ey, er);
        ocean.addColorStop(0, '#38bdf8');
        ocean.addColorStop(0.65, '#0284c7');
        ocean.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = ocean;
        ctx.beginPath();
        ctx.arc(ex, ey, er, 0, Math.PI * 2);
        ctx.fill();

        // Continentes estilizados
        ctx.fillStyle = 'rgba(34, 197, 94, 0.65)';
        ctx.beginPath();
        ctx.ellipse(ex - 9, ey - 6, 10, 6, -0.4, 0, Math.PI * 2);
        ctx.ellipse(ex + 9, ey + 6, 11, 7, 0.3, 0, Math.PI * 2);
        ctx.fill();

        // Nuvens suaves
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath();
        ctx.ellipse(ex + 2, ey - 12, 13, 3.5, 0.15, 0, Math.PI * 2);
        ctx.ellipse(ex - 6, ey + 11, 10, 3, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawLunarModuleEagle(now) {
        const s = state.ship;
        ctx.save();
        ctx.translate(s.x, s.y);
        const tilt = Math.max(-0.24, Math.min(0.24, s.vx * 0.0022));
        ctx.rotate(tilt);

        // 1. Chama do propulsor principal (volumosa + camadas)
        if (state.running && state.keys.thrust && state.fuel > 0) {
          const fLen = 28 + Math.random() * 20;
          const halo = ctx.createRadialGradient(0, 24, 3, 0, 26, fLen);
          halo.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
          halo.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, 26, fLen, 0, Math.PI * 2);
          ctx.fill();

          const fGrad = ctx.createLinearGradient(0, 14, 0, 16 + fLen);
          fGrad.addColorStop(0, '#ffffff');
          fGrad.addColorStop(0.32, '#7dd3fc');
          fGrad.addColorStop(0.65, '#fbbf24');
          fGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = fGrad;
          ctx.beginPath();
          ctx.moveTo(-9, 15);
          ctx.quadraticCurveTo(-11, 16 + fLen * 0.45, 0, 16 + fLen);
          ctx.quadraticCurveTo(11, 16 + fLen * 0.45, 9, 15);
          ctx.closePath();
          ctx.fill();
        }

        // Jatos laterais RCS (Esquerda/Direita)
        if (state.running && state.fuel > 0) {
          ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
          if (state.keys.left) {
            ctx.beginPath();
            ctx.moveTo(16, -6);
            ctx.lineTo(32 + Math.random() * 10, -6);
            ctx.lineTo(16, -2);
            ctx.closePath();
            ctx.fill();
          }
          if (state.keys.right) {
            ctx.beginPath();
            ctx.moveTo(-16, -6);
            ctx.lineTo(-32 - Math.random() * 10, -6);
            ctx.lineTo(-16, -2);
            ctx.closePath();
            ctx.fill();
          }
        }

        // 2. Pernas de pouso articuladas com pés circulares
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        // Perna esquerda
        ctx.moveTo(-13, 6); ctx.lineTo(-24, 24);
        ctx.moveTo(-15, 13); ctx.lineTo(-21, 18);
        // Perna direita
        ctx.moveTo(13, 6); ctx.lineTo(24, 24);
        ctx.moveTo(15, 13); ctx.lineTo(21, 18);
        ctx.stroke();

        // Pés de pouso (landing pads)
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(-28, 23, 8, 3);
        ctx.fillRect(20, 23, 8, 3);

        // 3. Bocal do motor inferior
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(-7, 11);
        ctx.lineTo(-10, 17);
        ctx.lineTo(10, 17);
        ctx.lineTo(7, 11);
        ctx.closePath();
        ctx.fill();

        // 4. Estágio de Descida (folha dourada Kapton)
        const goldGrad = ctx.createLinearGradient(-16, 2, 16, 13);
        goldGrad.addColorStop(0, '#f59e0b');
        goldGrad.addColorStop(0.5, '#fde047');
        goldGrad.addColorStop(1, '#b45309');
        ctx.fillStyle = goldGrad;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-16, 2);
        ctx.lineTo(16, 2);
        ctx.lineTo(13, 12);
        ctx.lineTo(-13, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 5. Cabine de Subida (Módulo Poligonal Eagle)
        const cabinGrad = ctx.createLinearGradient(-14, -18, 14, 2);
        cabinGrad.addColorStop(0, '#ffffff');
        cabinGrad.addColorStop(0.6, '#cbd5e1');
        cabinGrad.addColorStop(1, '#64748b');
        ctx.fillStyle = cabinGrad;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-11, -16);
        ctx.lineTo(11, -16);
        ctx.lineTo(16, -6);
        ctx.lineTo(13, 2);
        ctx.lineTo(-13, 2);
        ctx.lineTo(-16, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Janelas triangulares da cabine (brilho azul)
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-10, -11); ctx.lineTo(-2, -11); ctx.lineTo(-6, -4); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(10, -11); ctx.lineTo(2, -11); ctx.lineTo(6, -4); ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Escotilha central
        ctx.fillStyle = '#334155';
        ctx.fillRect(-3.5, -2, 7, 4);

        // Antena parabólica de radar no topo
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -16); ctx.lineTo(0, -22);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -24, 5, 0.25 * Math.PI, 0.75 * Math.PI);
        ctx.stroke();

        // Luz estroboscópica piscando no topo
        if (Math.floor(now / 320) % 2 === 0) {
          ctx.fillStyle = '#38bdf8';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(0, -22, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        ctx.restore();
      }

      function loop(now) {
        const dt = Math.min(0.05, (now - state.lastTime) / 1000);
        state.lastTime = now;

        ctx.fillStyle = '#070b14';
        ctx.fillRect(0, 0, W, H);

        // Estrelas cintilantes
        for (const s of state.stars) {
          const twinkle = 0.7 + 0.3 * Math.sin(now * 0.003 + s.x);
          ctx.fillStyle = `rgba(226,232,240,${s.a * twinkle})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Terra ao fundo no céu lunar
        drawEarthInSky();

        // Montanhas e terreno lunar texturizado
        const tGrad = ctx.createLinearGradient(0, GROUND_Y - 48, 0, H);
        tGrad.addColorStop(0, '#475569');
        tGrad.addColorStop(0.55, '#334155');
        tGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = tGrad;
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (const p of state.terrain.pts) ctx.lineTo(p.x, p.y);
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        state.terrain.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();

        // Crateras na superfície
        for (const c of state.terrain.craters) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
          ctx.beginPath();
          ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Plataforma de pouso iluminada com balizas piscantes
        const isSafeSpeed = state.ship.vy <= state.cfg.safeVy;
        const padColor = isSafeSpeed ? '#22c55e' : '#f59e0b';
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(state.padX - 4, GROUND_Y - 2, state.cfg.padW + 8, 10);
        ctx.fillStyle = padColor;
        ctx.shadowColor = padColor;
        ctx.shadowBlur = 14;
        ctx.fillRect(state.padX, GROUND_Y - 4, state.cfg.padW, 6);
        ctx.shadowBlur = 0;

        // Balizas luminosas nas pontas
        const beaconOn = Math.floor(now / 260) % 2 === 0;
        [state.padX + 4, state.padX + state.cfg.padW - 4].forEach((bx) => {
          ctx.fillStyle = beaconOn ? padColor : '#334155';
          ctx.beginPath();
          ctx.arc(bx, GROUND_Y - 8, 4, 0, Math.PI * 2);
          ctx.fill();
        });

        if (state.running) {
          state.ship.vy += state.cfg.grav * dt;
          if (state.keys.thrust && state.fuel > 0) {
            state.ship.vy -= (state.cfg.grav * 2.45) * dt;
            state.fuel = Math.max(0, state.fuel - 28 * dt);
            if (Math.random() < 0.35) SoundFX.thrustTick();

            // Partículas de fogo do propulsor
            state.particles.push({
              x: state.ship.x + (Math.random() - 0.5) * 10,
              y: state.ship.y + 18,
              vx: (Math.random() - 0.5) * 40,
              vy: 95 + Math.random() * 80,
              life: 0.28,
              maxLife: 0.28,
              r: 2.2 + Math.random() * 2.6,
              color: Math.random() < 0.45 ? '#fbbf24' : '#f97316'
            });

            // Poeira lunar levantando perto do solo
            if (GROUND_Y - state.ship.y < 95) {
              state.particles.push({
                x: state.ship.x + (Math.random() - 0.5) * 26,
                y: GROUND_Y - 3,
                vx: (Math.random() < 0.5 ? -1 : 1) * (50 + Math.random() * 85),
                vy: -15 - Math.random() * 25,
                life: 0.45,
                maxLife: 0.45,
                r: 2 + Math.random() * 3,
                color: '#cbd5e1'
              });
            }
          }
          if (state.keys.left && state.fuel > 0) {
            state.ship.vx -= 130 * dt;
            state.fuel = Math.max(0, state.fuel - 10 * dt);
          }
          if (state.keys.right && state.fuel > 0) {
            state.ship.vx += 130 * dt;
            state.fuel = Math.max(0, state.fuel - 10 * dt);
          }

          state.ship.x = Math.max(30, Math.min(W - 30, state.ship.x + state.ship.vx * dt));
          state.ship.y += state.ship.vy * dt;

          const alt = Math.max(0, Math.round((GROUND_Y - 26 - state.ship.y) / 3.2));
          const vyEl = document.getElementById('p5-vy');
          vyEl.textContent = `${state.ship.vy.toFixed(0)} m/s`;
          vyEl.style.color = state.ship.vy <= state.cfg.safeVy ? 'var(--accent-green)' : 'var(--accent-red)';
          document.getElementById('p5-fuel').textContent = `${Math.round((state.fuel / state.cfg.fuel) * 100)}%`;
          document.getElementById('p5-alt').textContent = `${alt}m`;

          if (state.ship.y + 25 >= GROUND_Y) {
            state.running = false;
            const onPad = state.ship.x >= state.padX + 12 && state.ship.x <= state.padX + state.cfg.padW - 12;
            const soft = state.ship.vy <= state.cfg.safeVy && Math.abs(state.ship.vx) <= 65;

            if (onPad && soft) {
              const fuelPct = state.fuel / state.cfg.fuel;
              const stars = fuelPct >= 0.4 ? 3 : fuelPct >= 0.2 ? 2 : 1;
              const score = Math.round(500 + fuelPct * 400);
              Lifecycle.timeout(() => showPhaseVictory(5, score, stars), 350);
            } else {
              SoundFX.explosion();
              for (let k = 0; k < 28; k++) {
                const ang = Math.random() * Math.PI * 2;
                const sp = 40 + Math.random() * 190;
                state.particles.push({
                  x: state.ship.x, y: state.ship.y,
                  vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
                  life: 0.55, maxLife: 0.55, r: 3 + Math.random() * 3,
                  color: k % 2 === 0 ? '#ef4444' : '#fbbf24'
                });
              }
              const reason = !onPad ? 'A cápsula pousou fora da plataforma verde!' : 'Pouso muito rápido! Use mais o propulsor para frear.';
              Lifecycle.timeout(() => showPhaseDefeat(5, 'Pouso Brusco!', reason), 450);
            }
          }
        }

        // Desenhar partículas
        for (let i = state.particles.length - 1; i >= 0; i--) {
          const p = state.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) { state.particles.splice(i, 1); continue; }
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Desenhar Módulo Lunar Eagle detalhado
        drawLunarModuleEagle(now);

        Lifecycle.raf(loop);
      }

      return {
        start() {
          const canvas = document.getElementById('p5-canvas');
          canvas.width = W;
          canvas.height = H;
          ctx = canvas.getContext('2d');
          const cfg = cfgMap[GameState.difficulty];
          const padX = 140 + Math.random() * (W - 280 - cfg.padW);

          state = {
            cfg, running: false, fuel: cfg.fuel,
            padX,
            terrain: buildTerrain(padX, cfg.padW),
            ship: { x: W / 2, y: 54, vx: (Math.random() - 0.5) * 40, vy: 0 },
            keys: { left: false, right: false, thrust: false },
            particles: [],
            stars: Array.from({ length: 75 }, () => ({ x: Math.random() * W, y: Math.random() * (GROUND_Y - 35), r: 0.8 + Math.random() * 1.4, a: 0.4 + Math.random() * 0.6 })),
            lastTime: performance.now()
          };

          document.getElementById('p5-overlay').classList.remove('hidden');
          document.getElementById('p5-vy').textContent = '0 m/s';
          document.getElementById('p5-fuel').textContent = '100%';
          document.getElementById('p5-alt').textContent = '100m';

          const btnStart = document.getElementById('p5-btn-start');
          const bL = document.getElementById('p5-touch-left');
          const bT = document.getElementById('p5-touch-thrust');
          const bR = document.getElementById('p5-touch-right');

          const onStart = () => {
            SoundFX.click();
            document.getElementById('p5-overlay').classList.add('hidden');
            state.running = true;
            state.lastTime = performance.now();
          };
          const onKeyDown = (e) => {
            if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') { e.preventDefault(); state.keys.left = true; }
            if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') { e.preventDefault(); state.keys.right = true; }
            if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w' || e.code === 'Space') { e.preventDefault(); state.keys.thrust = true; }
          };
          const onKeyUp = (e) => {
            if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') state.keys.left = false;
            if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') state.keys.right = false;
            if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w' || e.code === 'Space') state.keys.thrust = false;
          };

          const bindPad = (el, key) => {
            const onDown = (e) => { e.preventDefault(); state.keys[key] = true; el.classList.add('pressed'); };
            const onUp = () => { state.keys[key] = false; el.classList.remove('pressed'); };
            el.addEventListener('pointerdown', onDown);
            el.addEventListener('pointerup', onUp);
            el.addEventListener('pointerleave', onUp);
            Lifecycle.onCleanup(() => {
              el.removeEventListener('pointerdown', onDown);
              el.removeEventListener('pointerup', onUp);
              el.removeEventListener('pointerleave', onUp);
            });
          };

          btnStart.addEventListener('click', onStart);
          window.addEventListener('keydown', onKeyDown);
          window.addEventListener('keyup', onKeyUp);
          bindPad(bL, 'left');
          bindPad(bT, 'thrust');
          bindPad(bR, 'right');

          Lifecycle.raf(loop);
          Lifecycle.onCleanup(() => {
            btnStart.removeEventListener('click', onStart);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
          });
        }
      };
    })();

    /* =========================================================================
       10A. PHASE 6 — JOGO 4: MEMÓRIA ESPACIAL
       ========================================================================= */
    const Phase6 = (() => {
      const CARDS_BANK = [
        { icon: '🚀', fact: 'Katherine calculou a trajetória do foguete Mercury-Redstone 3 que levou Alan Shepard ao espaço em 1961.' },
        { icon: '🌕', fact: 'Seus cálculos orbitais ajudaram a sincronizar o módulo lunar da Apollo 11 no histórico pouso na Lua em 1969.' },
        { icon: '🌍', fact: 'Para o voo orbital de John Glenn em 1962, ela conferiu todas as equações de retorno seguro à Terra.' },
        { icon: '🧮', fact: 'Antes dos computadores digitais modernos, Katherine era chamada de "computadora humana" por sua precisão.' },
        { icon: '🛰️', fact: 'Ela foi a primeira mulher da Divisão de Pesquisa de Voo a assinar um relatório técnico de mecânica orbital.' },
        { icon: '🏅', fact: 'Em 2015, aos 97 anos, Katherine Johnson recebeu a Medalha Presidencial da Liberdade nos EUA.' },
        { icon: '📐', fact: 'Sua especialidade em geometria analítica permitia prever com exatidão onde duas naves se encontrariam no espaço.' },
        { icon: '👩‍🚀', fact: 'Astronautas confiavam tanto em seus números que pediam sua revisão pessoal antes de missões críticas.' },
        { icon: '🔭', fact: 'Mesmo após se aposentar da NASA em 1986, Katherine dedicou a vida a incentivar jovens nas ciências exatas.' },
        { icon: '⭐', fact: 'Em 2017, a NASA inaugurou o Katherine G. Johnson Computational Research Facility em sua homenagem.' }
      ];

      const cfgMap = {
        easy:   { pairs: 4,  cols: 4 },
        medium: { pairs: 6,  cols: 4 },
        hard:   { pairs: 10, cols: 5 }
      };

      let state = {};

      function updateHUD() {
        document.getElementById('p6-pairs').textContent = `${state.matched}/${state.cfg.pairs}`;
        document.getElementById('p6-tries').textContent = state.tries;
        document.getElementById('p6-score').textContent = state.score;
      }

      function initMemory() {
        const cfg = cfgMap[GameState.difficulty];
        const chosen = CARDS_BANK.slice(0, cfg.pairs);
        const deck = [...chosen, ...chosen]
          .map((item, idx) => ({ ...item, uid: idx }))
          .sort(() => Math.random() - 0.5);

        state = { cfg, deck, flipped: [], matched: 0, tries: 0, score: 0, lock: false };
        document.getElementById('p6-cur-emoji').textContent = '✨';
        document.getElementById('p6-cur-text').textContent = 'Vire duas cartas para encontrar pares e desbloquear fatos sobre Katherine Johnson!';
        updateHUD();

        const grid = document.getElementById('p6-grid');
        grid.style.gridTemplateColumns = `repeat(${cfg.cols}, 1fr)`;
        grid.innerHTML = '';

        deck.forEach((cardData, i) => {
          const el = document.createElement('div');
          el.className = 'mem-card';
          el.innerHTML = `
            <div class="mem-card-inner">
              <div class="mem-face mem-front">✦</div>
              <div class="mem-face mem-back">${cardData.icon}</div>
            </div>
          `;
          el.addEventListener('click', () => flipCard(el, cardData));
          grid.appendChild(el);
        });
      }

      function flipCard(el, data) {
        if (state.lock || el.classList.contains('flipped') || el.classList.contains('matched')) return;
        SoundFX.click();
        el.classList.add('flipped');
        state.flipped.push({ el, data });

        if (state.flipped.length === 2) {
          state.tries++;
          const [a, b] = state.flipped;
          if (a.data.icon === b.data.icon) {
            SoundFX.correct();
            a.el.classList.add('matched');
            b.el.classList.add('matched');
            state.matched++;
            state.score += 120;
            state.flipped = [];
            document.getElementById('p6-cur-emoji').textContent = a.data.icon;
            document.getElementById('p6-cur-text').textContent = a.data.fact;
            updateHUD();

            if (state.matched >= state.cfg.pairs) {
              const stars = state.tries <= state.cfg.pairs + 3 ? 3 : state.tries <= state.cfg.pairs * 2 ? 2 : 1;
              Lifecycle.timeout(() => showPhaseVictory(6, state.score, stars), 600);
            }
          } else {
            state.lock = true;
            updateHUD();
            Lifecycle.timeout(() => {
              a.el.classList.remove('flipped');
              b.el.classList.remove('flipped');
              state.flipped = [];
              state.lock = false;
            }, 720);
          }
        }
      }

      return {
        start() {
          initMemory();
          const btn = document.getElementById('p6-btn-restart');
          const onR = () => { SoundFX.click(); initMemory(); };
          btn.addEventListener('click', onR);
          Lifecycle.onCleanup(() => btn.removeEventListener('click', onR));
        }
      };
    })();

    /* =========================================================================
       10B. PHASE 7 — JOGO 6: CÓDIGO OCULTO (TERMO / WORDLE)
       ========================================================================= */
    const Phase7 = (() => {
      const WORDS = {
        easy: [
          { word: 'NASA', hint: 'Agência espacial dos EUA onde Katherine trabalhou.', info: 'Na NASA, Katherine calculou trajetórias para os programas Mercury, Apollo e Ônibus Espacial.' },
          { word: 'NAVE', hint: 'Veículo usado pelos astronautas para viajar pelo espaço.', info: 'Cada nave dependia de cálculos precisos para entrar em órbita e retornar com segurança.' },
          { word: 'LUAR', hint: 'Luz suave refletida pela Lua no céu noturno.', info: 'A Lua foi o grande destino da missão Apollo 11, cujas rotas Katherine ajudou a calcular.' },
          { word: 'LUVA', hint: 'Parte do traje espacial que protege as mãos do astronauta.', info: 'Os trajes espaciais permitem que astronautas operem equipamentos no vácuo do espaço.' }
        ],
        medium: [
          { word: 'ORBITA', hint: 'Caminho curvo que uma nave faz ao redor de um planeta ou lua.', info: 'Katherine Johnson era especialista em mecânica orbital e pontos exatos de encontro no espaço.' },
          { word: 'APOLLO', hint: 'Programa espacial famoso que levou humanos à Lua em 1969.', info: 'No programa Apollo, Katherine calculou o encontro do Módulo Lunar com o Módulo de Comando.' },
          { word: 'ANGULO', hint: 'Medida geométrica crucial para lançar e reentrar na atmosfera.', info: 'Um erro mínimo no ângulo de reentrada poderia desviar a cápsula por centenas de quilômetros.' }
        ],
        hard: [
          { word: 'CALCULO', hint: 'Operação matemática que Katherine dominava melhor que o IBM.', info: 'John Glenn confiou nos cálculos manuais de Katherine antes de aprovar seu voo orbital.' },
          { word: 'MERCURY', hint: 'Primeiro programa espacial tripulado dos Estados Unidos.', info: 'Katherine calculou as trajetórias dos voos de Alan Shepard e John Glenn no projeto Mercury.' },
          { word: 'TRAJETO', hint: 'Rota planejada para uma espaçonave sair da Terra até o destino.', info: 'A geometria analítica permitia traçar o trajeto exato considerando gravidade e rotação.' }
        ]
      };

      const KB_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
      let state = {};

      function initWordle() {
        const list = WORDS[GameState.difficulty];
        const entry = list[Math.floor(Math.random() * list.length)];
        state = {
          entry,
          len: entry.word.length,
          row: 0,
          col: 0,
          grid: Array.from({ length: 6 }, () => Array(entry.word.length).fill('')),
          done: false,
          wins: state.wins || 0
        };

        document.getElementById('p7-hint').textContent = entry.hint;
        document.getElementById('p7-len').textContent = state.len;
        document.getElementById('p7-attempt').textContent = '1/6';
        document.getElementById('p7-wins').textContent = state.wins;
        document.getElementById('p7-feedback').textContent = '';

        const board = document.getElementById('p7-board');
        board.innerHTML = '';
        for (let r = 0; r < 6; r++) {
          const rowEl = document.createElement('div');
          rowEl.className = 'wordle-row';
          for (let c = 0; c < state.len; c++) {
            const tile = document.createElement('div');
            tile.className = 'wordle-tile';
            tile.id = `p7-t-${r}-${c}`;
            rowEl.appendChild(tile);
          }
          board.appendChild(rowEl);
        }

        const kb = document.getElementById('p7-keyboard');
        kb.innerHTML = '';
        KB_ROWS.forEach((letters, idx) => {
          const rEl = document.createElement('div');
          rEl.className = 'wk-row';
          if (idx === 2) {
            const enter = document.createElement('button');
            enter.className = 'wk-key wk-wide';
            enter.type = 'button';
            enter.textContent = 'ENTER';
            enter.addEventListener('click', submitWord);
            rEl.appendChild(enter);
          }
          for (const ch of letters) {
            const k = document.createElement('button');
            k.className = 'wk-key';
            k.type = 'button';
            k.dataset.ch = ch;
            k.textContent = ch;
            k.addEventListener('click', () => addLetter(ch));
            rEl.appendChild(k);
          }
          if (idx === 2) {
            const back = document.createElement('button');
            back.className = 'wk-key wk-wide';
            back.type = 'button';
            back.textContent = '⌫';
            back.addEventListener('click', delLetter);
            rEl.appendChild(back);
          }
          kb.appendChild(rEl);
        });
      }

      function addLetter(ch) {
        if (state.done || state.col >= state.len) return;
        SoundFX.click();
        state.grid[state.row][state.col] = ch;
        const tile = document.getElementById(`p7-t-${state.row}-${state.col}`);
        tile.textContent = ch;
        tile.classList.add('filled');
        state.col++;
      }

      function delLetter() {
        if (state.done || state.col <= 0) return;
        SoundFX.click();
        state.col--;
        state.grid[state.row][state.col] = '';
        const tile = document.getElementById(`p7-t-${state.row}-${state.col}`);
        tile.textContent = '';
        tile.classList.remove('filled');
      }

      function submitWord() {
        if (state.done) return;
        const fb = document.getElementById('p7-feedback');
        if (state.col < state.len) {
          SoundFX.wrong();
          fb.textContent = `Digite todas as ${state.len} letras!`;
          return;
        }
        fb.textContent = '';
        const guess = state.grid[state.row].join('');
        const target = state.entry.word;
        const res = Array(state.len).fill('absent');
        const remain = target.split('');

        for (let i = 0; i < state.len; i++) {
          if (guess[i] === target[i]) { res[i] = 'correct'; remain[i] = null; }
        }
        for (let i = 0; i < state.len; i++) {
          if (res[i] === 'correct') continue;
          const idx = remain.indexOf(guess[i]);
          if (idx !== -1) { res[i] = 'present'; remain[idx] = null; }
        }

        for (let i = 0; i < state.len; i++) {
          const tile = document.getElementById(`p7-t-${state.row}-${i}`);
          tile.classList.add(res[i]);
          const keyEl = document.querySelector(`#p7-keyboard .wk-key[data-ch="${guess[i]}"]`);
          if (keyEl) {
            if (res[i] === 'correct') { keyEl.classList.remove('present', 'absent'); keyEl.classList.add('correct'); }
            else if (res[i] === 'present' && !keyEl.classList.contains('correct')) { keyEl.classList.remove('absent'); keyEl.classList.add('present'); }
            else if (!keyEl.classList.contains('correct') && !keyEl.classList.contains('present')) keyEl.classList.add('absent');
          }
        }

        if (guess === target) {
          state.done = true;
          state.wins++;
          document.getElementById('p7-wins').textContent = state.wins;
          const stars = state.row <= 2 ? 3 : state.row <= 4 ? 2 : 1;
          const score = 700 - state.row * 80;
          Lifecycle.timeout(() => showPhaseVictory(7, score, stars, state.entry.info), 500);
          return;
        }

        state.row++;
        state.col = 0;
        if (state.row >= 6) {
          state.done = true;
          Lifecycle.timeout(() => showPhaseDefeat(7, 'Tentativas Esgotadas!', `A palavra secreta era ${target}. ${state.entry.info}`), 550);
        } else {
          SoundFX.wrong();
          document.getElementById('p7-attempt').textContent = `${state.row + 1}/6`;
        }
      }

      return {
        start() {
          initWordle();
          const btnNew = document.getElementById('p7-btn-new');
          const onNew = () => { SoundFX.click(); initWordle(); };
          const onKey = (e) => {
            if (e.key === 'Enter') { e.preventDefault(); submitWord(); }
            else if (e.key === 'Backspace') { e.preventDefault(); delLetter(); }
            else if (/^[a-zA-Z]$/.test(e.key)) addLetter(e.key.toUpperCase());
          };

          btnNew.addEventListener('click', onNew);
          window.addEventListener('keydown', onKey);
          Lifecycle.onCleanup(() => {
            btnNew.removeEventListener('click', onNew);
            window.removeEventListener('keydown', onKey);
          });
        }
      };
    })();

    /* =========================================================================
       10C. PHASE 8 — JOGO 7: CAÇA-PALAVRAS NASA
       ========================================================================= */
    const Phase8 = (() => {
      const cfgMap = {
        easy: {
          size: 8,
          words: ['NASA', 'LUA', 'GLENN', 'ORBITA'],
          dirs: [[0, 1], [1, 0]]
        },
        medium: {
          size: 11,
          words: ['NASA', 'LUA', 'ORBITA', 'APOLLO', 'ANGULO', 'FOGUETE', 'MERCURY', 'CALCULO', 'ESTRELA'],
          dirs: [[0, 1], [1, 0], [1, 1], [1, -1], [0, -1]]
        },
        hard: {
          size: 14,
          words: ['KATHERINE', 'JOHNSON', 'NASA', 'ORBITA', 'FOGUETE', 'APOLLO', 'ANGULO', 'ESTRELA', 'MERCURY', 'CALCULO', 'TRAJETO', 'MODULO', 'EAGLE'],
          dirs: [[-1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [1, 0], [0, 1]]
        }
      };

      const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      let state = {};

      function buildWordSearch() {
        const cfg = cfgMap[GameState.difficulty];
        const N = cfg.size;
        const grid = Array.from({ length: N }, () => Array(N).fill(''));
        const dirs = cfg.dirs;
        const placed = [];
        const wordsToPlace = [...cfg.words].sort((a, b) => b.length - a.length);

        wordsToPlace.forEach((word, wIdx) => {
          let ok = false;
          for (let tries = 0; tries < 260 && !ok; tries++) {
            const [dr, dc] = tries < dirs.length * 4
              ? dirs[(wIdx + tries) % dirs.length]
              : dirs[Math.floor(Math.random() * dirs.length)];
            const r0 = Math.floor(Math.random() * N);
            const c0 = Math.floor(Math.random() * N);
            const rEnd = r0 + dr * (word.length - 1);
            const cEnd = c0 + dc * (word.length - 1);
            if (rEnd < 0 || rEnd >= N || cEnd < 0 || cEnd >= N) continue;

            let fits = true;
            for (let i = 0; i < word.length; i++) {
              const ch = grid[r0 + dr * i][c0 + dc * i];
              if (ch !== '' && ch !== word[i]) { fits = false; break; }
            }
            if (fits) {
              for (let i = 0; i < word.length; i++) grid[r0 + dr * i][c0 + dc * i] = word[i];
              placed.push(word);
              ok = true;
            }
          }
        });

        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            if (!grid[r][c]) grid[r][c] = ALPHA[Math.floor(Math.random() * ALPHA.length)];
          }
        }

        state = { cfg, N, grid, words: placed, found: new Set(), dragging: false, startCell: null, selected: [] };
        document.getElementById('p8-size').textContent = `${N}x${N}`;
        renderWS();
      }

      function getLineCells(a, b) {
        const dr = b.r - a.r, dc = b.c - a.c;
        const steps = Math.max(Math.abs(dr), Math.abs(dc));
        if (steps === 0) return [a];
        if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return [a];
        const sr = Math.sign(dr), sc = Math.sign(dc);
        const cells = [];
        for (let i = 0; i <= steps; i++) cells.push({ r: a.r + sr * i, c: a.c + sc * i });
        return cells;
      }

      function highlightSelection() {
        document.querySelectorAll('#p8-grid .ws-cell').forEach((el) => el.classList.remove('ws-selecting'));
        state.selected.forEach(({ r, c }) => {
          const el = document.querySelector(`#p8-grid .ws-cell[data-r="${r}"][data-c="${c}"]`);
          if (el) el.classList.add('ws-selecting');
        });
      }

      function renderWS() {
        const gridEl = document.getElementById('p8-grid');
        gridEl.style.gridTemplateColumns = `repeat(${state.N}, 1fr)`;
        gridEl.innerHTML = '';

        for (let r = 0; r < state.N; r++) {
          for (let c = 0; c < state.N; c++) {
            const cell = document.createElement('div');
            cell.className = 'ws-cell';
            cell.dataset.r = r;
            cell.dataset.c = c;
            cell.textContent = state.grid[r][c];
            gridEl.appendChild(cell);
          }
        }
        renderWordList();
      }

      function renderWordList() {
        document.getElementById('p8-found').textContent = `${state.found.size}/${state.words.length}`;
        const list = document.getElementById('p8-words');
        list.innerHTML = '';
        state.words.forEach((w) => {
          const pill = document.createElement('span');
          pill.className = `ws-word-pill${state.found.has(w) ? ' found' : ''}`;
          pill.textContent = w;
          list.appendChild(pill);
        });
      }

      function finishDrag() {
        if (!state.dragging) return;
        state.dragging = false;
        const str = state.selected.map(({ r, c }) => state.grid[r][c]).join('');
        const rev = str.split('').reverse().join('');
        const match = state.words.find((w) => !state.found.has(w) && (w === str || w === rev));

        if (match) {
          SoundFX.correct();
          state.found.add(match);
          state.selected.forEach(({ r, c }) => {
            const el = document.querySelector(`#p8-grid .ws-cell[data-r="${r}"][data-c="${c}"]`);
            if (el) el.classList.add('ws-found');
          });
          renderWordList();

          if (state.found.size >= state.words.length) {
            const score = 500 + state.words.length * 60;
            Lifecycle.timeout(() => showPhaseVictory(8, score, 3), 450);
          }
        }
        state.selected = [];
        highlightSelection();
      }

      return {
        start() {
          buildWordSearch();
          const gridEl = document.getElementById('p8-grid');
          const btnNew = document.getElementById('p8-btn-new');

          const cellFromPoint = (x, y) => {
            const el = document.elementFromPoint(x, y)?.closest?.('.ws-cell');
            if (!el) return null;
            return { r: Number(el.dataset.r), c: Number(el.dataset.c) };
          };

          const onDown = (e) => {
            const c = cellFromPoint(e.clientX, e.clientY);
            if (!c) return;
            state.dragging = true;
            state.startCell = c;
            state.selected = [c];
            highlightSelection();
          };
          const onMove = (e) => {
            if (!state.dragging) return;
            const c = cellFromPoint(e.clientX, e.clientY);
            if (!c) return;
            state.selected = getLineCells(state.startCell, c);
            highlightSelection();
          };
          const onNew = () => { SoundFX.click(); buildWordSearch(); };

          gridEl.addEventListener('pointerdown', onDown);
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', finishDrag);
          btnNew.addEventListener('click', onNew);

          Lifecycle.onCleanup(() => {
            gridEl.removeEventListener('pointerdown', onDown);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', finishDrag);
            btnNew.removeEventListener('click', onNew);
          });
        }
      };
    })();

    /* =========================================================================
       10E. PHASE 9 — JOGO 8: QUEBRA-CABEÇA DESLIZANTE (4 FOTOS REAIS + RECORDES)
       ========================================================================= */
    const Phase9 = (() => {
      const IMAGE_OPTIONS = {
        1: {
          url: 'https://commons.wikimedia.org/wiki/Special:FilePath/A_Man_on_the_Moon,_AS11-40-5903_(cropped).jpg?width=960',
          loaded: false
        },
        2: {
          url: 'https://archive-share.america.gov/wp-content/uploads/2018/08/lrc-2016-h1_p_katherine_g._johnson-050507.jpg',
          loaded: false
        },
        3: {
          url: 'https://newr7-r7-prod.web.arc-cdn.net/resizer/v2/WDRSKCI23FKSTOENZCSORINTWE.jpg?auth=7f6f29192d2a473213b326067f49bde37ec07ce6c9244b97c6f6329391e79725&width=1024&height=576',
          loaded: false
        },
        4: {
          url: 'https://zenite.nu/wp-content/uploads/oldpics/f06/mercury.jpg',
          loaded: false
        }
      };

      const cfgMap = {
        easy:   { size: 3 },
        medium: { size: 4 },
        hard:   { size: 5 }
      };

      let currentOption = 1;
      let showNumbers = true;
      let preloadedPromise = null;
      let state = {};

      function formatTime(totalSec) {
        const mins = Math.floor(totalSec / 60);
        const secs = totalSec % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      }

      function getMovesRecordKey(size) {
        return `puzzle_deslizante_best_moves_${size}x${size}`;
      }

      function getTimeRecordKey(size) {
        return `puzzle_deslizante_best_time_${size}x${size}`;
      }

      function updateRecordsHUD() {
        const N = state.size;
        const bestMovesEl = document.getElementById('p9-best-moves');
        const bestTimeEl = document.getElementById('p9-best-time');
        try {
          const bestMoves = localStorage.getItem(getMovesRecordKey(N));
          const bestTimeRaw = localStorage.getItem(getTimeRecordKey(N));
          const bestTime = bestTimeRaw !== null ? parseInt(bestTimeRaw, 10) : NaN;
          bestMovesEl.textContent = bestMoves ? bestMoves : '--';
          bestTimeEl.textContent = !Number.isNaN(bestTime) ? formatTime(bestTime) : '--:--';
        } catch (_) {
          bestMovesEl.textContent = '--';
          bestTimeEl.textContent = '--:--';
        }
      }

      function saveRecordsIfBetter(moveCount, timeSec) {
        const N = state.size;
        let newMovesRecord = false;
        let newTimeRecord = false;
        try {
          const mKey = getMovesRecordKey(N);
          const tKey = getTimeRecordKey(N);
          const prevMoves = parseInt(localStorage.getItem(mKey), 10);
          const prevTime = parseInt(localStorage.getItem(tKey), 10);

          if (Number.isNaN(prevMoves) || moveCount < prevMoves) {
            localStorage.setItem(mKey, String(moveCount));
            newMovesRecord = true;
          }
          if (Number.isNaN(prevTime) || timeSec < prevTime) {
            localStorage.setItem(tKey, String(timeSec));
            newTimeRecord = true;
          }
        } catch (_) {}
        updateRecordsHUD();
        return { newMovesRecord, newTimeRecord };
      }

      function preloadAllImages() {
        if (preloadedPromise) return preloadedPromise;
        preloadedPromise = Promise.all(
          Object.keys(IMAGE_OPTIONS).map((id) => new Promise((resolve) => {
            const opt = IMAGE_OPTIONS[id];
            const thumb = document.getElementById(`p9-thumb-${id}`);
            const img = new Image();
            img.onload = () => {
              opt.loaded = true;
              if (thumb) thumb.src = opt.url;
              resolve(true);
            };
            img.onerror = () => {
              opt.loaded = false;
              resolve(false);
            };
            img.src = opt.url;
          }))
        );
        return preloadedPromise;
      }

      function createSolvableBoard(N) {
        const total = N * N;
        const arr = Array.from({ length: total }, (_, i) => i);
        let emptyIdx = total - 1;
        let prevIdx = -1;
        const steps = N * N * 22;

        for (let s = 0; s < steps; s++) {
          const r = Math.floor(emptyIdx / N);
          const c = emptyIdx % N;
          const neighbors = [];
          if (r > 0) neighbors.push(emptyIdx - N);
          if (r < N - 1) neighbors.push(emptyIdx + N);
          if (c > 0) neighbors.push(emptyIdx - 1);
          if (c < N - 1) neighbors.push(emptyIdx + 1);

          const valid = neighbors.filter((n) => n !== prevIdx);
          const pick = valid[Math.floor(Math.random() * valid.length)];
          [arr[emptyIdx], arr[pick]] = [arr[pick], arr[emptyIdx]];
          prevIdx = emptyIdx;
          emptyIdx = pick;
        }

        if (arr.every((v, i) => v === i)) {
          [arr[total - 1], arr[total - 2]] = [arr[total - 2], arr[total - 1]];
        }
        return arr;
      }

      function startTimer() {
        if (state.timerId) return;
        state.timerId = Lifecycle.interval(() => {
          state.seconds++;
          document.getElementById('p9-timer').textContent = formatTime(state.seconds);
        }, 1000);
      }

      function stopTimer() {
        if (state.timerId) {
          clearInterval(state.timerId);
          Lifecycle.intervals.delete(state.timerId);
          state.timerId = null;
        }
      }

      function buildBoardDOM() {
        const gridEl = document.getElementById('p9-grid');
        const loadingEl = document.getElementById('p9-loading');
        const loadingText = document.getElementById('p9-loading-text');
        gridEl.innerHTML = '';
        state.tileMap = new Map();

        const opt = IMAGE_OPTIONS[currentOption];
        if (!opt.loaded) {
          loadingText.textContent = 'Não foi possível carregar a foto. Verifique sua conexão.';
          loadingEl.classList.add('visible');
          return;
        }
        loadingEl.classList.remove('visible');

        const N = state.size;
        const total = N * N;
        const tilePct = 100 / N;

        gridEl.dataset.size = String(N);
        gridEl.classList.toggle('show-numbers', showNumbers);
        gridEl.classList.remove('solved');

        for (let tileVal = 0; tileVal < total; tileVal++) {
          const origR = Math.floor(tileVal / N);
          const origC = tileVal % N;

          const tile = document.createElement('div');
          tile.className = 'p9-tile';
          tile.style.width = `${tilePct}%`;
          tile.style.height = `${tilePct}%`;

          const img = document.createElement('img');
          img.src = opt.url;
          img.alt = `Peça ${tileVal + 1}`;
          img.draggable = false;
          img.style.width = `${N * 100}%`;
          img.style.height = `${N * 100}%`;
          img.style.left = `${-origC * 100}%`;
          img.style.top = `${-origR * 100}%`;

          const badge = document.createElement('span');
          badge.className = 'p9-tile-num';
          badge.textContent = String(tileVal + 1);

          tile.appendChild(img);
          tile.appendChild(badge);

          if (tileVal === total - 1) {
            tile.style.opacity = '0';
            tile.style.pointerEvents = 'none';
          } else {
            tile.addEventListener('click', () => handleTileClick(tileVal));
          }

          gridEl.appendChild(tile);
          state.tileMap.set(tileVal, tile);
        }

        renderPositions();
      }

      function renderPositions() {
        const N = state.size;
        const emptyVal = N * N - 1;

        state.board.forEach((tileVal, idx) => {
          const el = state.tileMap.get(tileVal);
          if (!el) return;
          const r = Math.floor(idx / N);
          const c = idx % N;
          el.style.transform = `translate3d(${c * 100}%, ${r * 100}%, 0)`;

          if (tileVal === emptyVal) {
            el.style.opacity = state.solved ? '1' : '0';
            el.style.pointerEvents = 'none';
          }
        });
      }

      function handleTileClick(tileVal) {
        if (state.solved || !IMAGE_OPTIONS[currentOption].loaded) return;

        const N = state.size;
        const emptyVal = N * N - 1;
        const clickedIdx = state.board.indexOf(tileVal);
        const emptyIdx = state.board.indexOf(emptyVal);

        const r1 = Math.floor(clickedIdx / N), c1 = clickedIdx % N;
        const r2 = Math.floor(emptyIdx / N), c2 = emptyIdx % N;
        if (r1 !== r2 && c1 !== c2) return;

        if (!state.started) {
          state.started = true;
          startTimer();
        }

        if (r1 === r2) {
          const step = c1 < c2 ? -1 : 1;
          for (let c = c2; c !== c1; c += step) {
            state.board[r1 * N + c] = state.board[r1 * N + (c + step)];
          }
          state.board[clickedIdx] = emptyVal;
        } else {
          const step = r1 < r2 ? -1 : 1;
          for (let r = r2; r !== r1; r += step) {
            state.board[r * N + c1] = state.board[(r + step) * N + c1];
          }
          state.board[clickedIdx] = emptyVal;
        }

        state.moves++;
        document.getElementById('p9-moves').textContent = String(state.moves);
        SoundFX.click();
        renderPositions();

        if (state.board.every((v, i) => v === i)) {
          state.solved = true;
          stopTimer();
          document.getElementById('p9-grid').classList.add('solved');
          renderPositions();

          const { newMovesRecord, newTimeRecord } = saveRecordsIfBetter(state.moves, state.seconds);
          const ideal = N === 3 ? 35 : N === 4 ? 90 : 180;
          const stars = state.moves <= ideal ? 3 : state.moves <= ideal * 1.6 ? 2 : 1;
          const score = Math.max(300, 950 - state.moves * 3 + N * 80);

          let recordNote = `Concluído em ${state.moves} movimentos e ${formatTime(state.seconds)}! `;
          if (newMovesRecord && newTimeRecord) recordNote = `🏆 Novo recorde de movimentos (${state.moves}) e de tempo (${formatTime(state.seconds)})! `;
          else if (newTimeRecord) recordNote = `⏱️ Novo recorde de tempo (${formatTime(state.seconds)}) na grade ${N}x${N}! `;
          else if (newMovesRecord) recordNote = `🎯 Novo recorde de movimentos (${state.moves}) na grade ${N}x${N}! `;

          const baseFact = MISSIONS.find((m) => m.id === 9)?.curiosity || '';
          Lifecycle.timeout(() => showPhaseVictory(9, score, stars, recordNote + baseFact), 620);
        }
      }

      function initPuzzle() {
        stopTimer();
        const N = cfgMap[GameState.difficulty].size;
        state = {
          size: N,
          board: createSolvableBoard(N),
          tileMap: new Map(),
          moves: 0,
          seconds: 0,
          timerId: null,
          started: false,
          solved: false
        };

        document.getElementById('p9-moves').textContent = '0';
        document.getElementById('p9-timer').textContent = '00:00';
        document.getElementById('p9-size').textContent = `${N}x${N}`;
        document.getElementById('p9-preview').classList.add('hidden');
        document.getElementById('p9-preview-img').src = IMAGE_OPTIONS[currentOption].url;

        document.querySelectorAll('#p9-thumbs .p9-thumb-card').forEach((card) => {
          card.classList.toggle('active', Number(card.dataset.opt) === currentOption);
        });

        const btnNumbers = document.getElementById('p9-btn-numbers');
        btnNumbers.classList.toggle('active-toggle', showNumbers);
        btnNumbers.textContent = showNumbers ? '🔢 Ocultar Números' : '🔢 Mostrar Números';

        updateRecordsHUD();
        buildBoardDOM();
      }

      return {
        start() {
          const loadingEl = document.getElementById('p9-loading');
          const loadingText = document.getElementById('p9-loading-text');
          if (!IMAGE_OPTIONS[currentOption].loaded) {
            loadingText.textContent = 'Carregando fotos espaciais...';
            loadingEl.classList.add('visible');
          }

          preloadAllImages().then(() => {
            if (GameState.currentPhase === 9) initPuzzle();
          });

          const thumbs = document.getElementById('p9-thumbs');
          const btnShuffle = document.getElementById('p9-btn-shuffle');
          const btnNumbers = document.getElementById('p9-btn-numbers');
          const btnPreview = document.getElementById('p9-btn-preview');
          const previewEl = document.getElementById('p9-preview');

          const onThumbClick = (e) => {
            const card = e.target.closest('.p9-thumb-card');
            if (!card) return;
            const optId = Number(card.dataset.opt);
            if (optId === currentOption) return;
            SoundFX.click();
            currentOption = optId;
            initPuzzle();
          };

          const onThumbKey = (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const card = e.target.closest('.p9-thumb-card');
            if (!card) return;
            e.preventDefault();
            const optId = Number(card.dataset.opt);
            SoundFX.click();
            currentOption = optId;
            initPuzzle();
          };

          const onShuffle = () => {
            SoundFX.click();
            initPuzzle();
          };

          const onNumbers = () => {
            SoundFX.click();
            showNumbers = !showNumbers;
            document.getElementById('p9-grid').classList.toggle('show-numbers', showNumbers);
            btnNumbers.classList.toggle('active-toggle', showNumbers);
            btnNumbers.textContent = showNumbers ? '🔢 Ocultar Números' : '🔢 Mostrar Números';
          };

          const onPreview = () => {
            SoundFX.click();
            document.getElementById('p9-preview-img').src = IMAGE_OPTIONS[currentOption].url;
            previewEl.classList.toggle('hidden');
          };

          const onKeyDown = (e) => {
            if (state.solved || !IMAGE_OPTIONS[currentOption].loaded) return;
            const N = state.size;
            const emptyVal = N * N - 1;
            const emptyIdx = state.board.indexOf(emptyVal);
            const r = Math.floor(emptyIdx / N);
            const c = emptyIdx % N;
            let targetIdx = -1;

            if (e.key === 'ArrowUp' && r < N - 1) targetIdx = emptyIdx + N;
            else if (e.key === 'ArrowDown' && r > 0) targetIdx = emptyIdx - N;
            else if (e.key === 'ArrowLeft' && c < N - 1) targetIdx = emptyIdx + 1;
            else if (e.key === 'ArrowRight' && c > 0) targetIdx = emptyIdx - 1;

            if (targetIdx !== -1) {
              e.preventDefault();
              handleTileClick(state.board[targetIdx]);
            }
          };

          thumbs.addEventListener('click', onThumbClick);
          thumbs.addEventListener('keydown', onThumbKey);
          btnShuffle.addEventListener('click', onShuffle);
          btnNumbers.addEventListener('click', onNumbers);
          btnPreview.addEventListener('click', onPreview);
          window.addEventListener('keydown', onKeyDown);

          Lifecycle.onCleanup(() => {
            stopTimer();
            thumbs.removeEventListener('click', onThumbClick);
            thumbs.removeEventListener('keydown', onThumbKey);
            btnShuffle.removeEventListener('click', onShuffle);
            btnNumbers.removeEventListener('click', onNumbers);
            btnPreview.removeEventListener('click', onPreview);
            window.removeEventListener('keydown', onKeyDown);
          });
        }
      };
    })();

    /* =========================================================================
       10F. PHASE 10 — JOGO 9: LINHA DO TEMPO (KATHERINE JOHNSON)
       ========================================================================= */
    const Phase10 = (() => {
      const ALL_EVENTS = [
        { order: 1, year: '1918–1937', icon: '🧮', title: 'Infância prodígio na matemática', desc: 'Desde pequena, Katherine contava tudo ao redor e entrou na faculdade aos 15 anos.' },
        { order: 2, year: '1953', icon: '👩‍🚀', title: 'Entrada na NACA/NASA', desc: 'Começou a trabalhar como "computadora humana" fazendo cálculos para testes de voo.' },
        { order: 3, year: '1961', icon: '🚀', title: 'Cálculo do voo de Alan Shepard', desc: 'Calculou a trajetória da missão Mercury-Redstone 3, primeiro americano no espaço.' },
        { order: 4, year: '1962', icon: '🖥️', title: 'Conferência do IBM para John Glenn', desc: 'John Glenn pediu que Katherine verificasse os números do computador IBM antes de decolar.' },
        { order: 5, year: '1969', icon: '🌕', title: 'Trajetória da Apollo 11 até a Lua', desc: 'Ajudou a sincronizar o módulo lunar com o módulo de comando na chegada humana à Lua.' },
        { order: 6, year: '1970', icon: '🛰️', title: 'Mapas de emergência da Apollo 13', desc: 'Seus procedimentos de navegação estelar ajudaram a trazer a tripulação de volta em segurança.' },
        { order: 7, year: '1986', icon: '📐', title: 'Aposentadoria após 33 anos na NASA', desc: 'Encerrou sua carreira brilhante tendo contribuído até para o programa do Ônibus Espacial.' },
        { order: 8, year: '2015', icon: '🏅', title: 'Medalha Presidencial da Liberdade', desc: 'Aos 97 anos, recebeu a mais alta honraria civil dos EUA por seu legado científico.' }
      ];

      const SUBSETS = {
        easy:   [0, 1, 3, 4],             // 4 eventos principais
        medium: [0, 1, 2, 3, 4, 7],       // 6 eventos históricos
        hard:   [0, 1, 2, 3, 4, 5, 6, 7]  // 8 eventos completos
      };

      let state = {};

      function shuffleNotSorted(arr) {
        let a = [...arr];
        for (let tries = 0; tries < 20; tries++) {
          for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
          }
          if (!a.every((ev, idx) => idx === 0 || a[idx - 1].order < ev.order)) break;
        }
        return a;
      }

      function renderList() {
        const list = document.getElementById('p10-list');
        list.innerHTML = '';

        state.items.forEach((ev, idx) => {
          const card = document.createElement('div');
          card.className = 'tl-card';
          if (state.checked) {
            const expectedOrder = state.sortedOrders[idx];
            card.classList.add(ev.order === expectedOrder ? 'tl-correct' : 'tl-wrong');
          }

          const showYear = state.checked || GameState.difficulty === 'easy';

          card.innerHTML = `
            <div class="tl-left">
              <div class="tl-pos-badge">${idx + 1}º</div>
              <div class="tl-icon">${ev.icon}</div>
              <div class="tl-content">
                <h4>${ev.title}</h4>
                <p>${ev.desc}</p>
                ${showYear ? `<span class="tl-year-pill">${ev.year}</span>` : ''}
              </div>
            </div>
            <div class="tl-arrows">
              <button class="tl-arrow-btn" type="button" aria-label="Subir evento" ${idx === 0 ? 'disabled' : ''}>↑</button>
              <button class="tl-arrow-btn" type="button" aria-label="Descer evento" ${idx === state.items.length - 1 ? 'disabled' : ''}>↓</button>
            </div>
          `;

          const [btnUp, btnDown] = card.querySelectorAll('.tl-arrow-btn');
          btnUp.addEventListener('click', () => moveItem(idx, -1));
          btnDown.addEventListener('click', () => moveItem(idx, 1));
          list.appendChild(card);
        });

        document.getElementById('p10-count').textContent = state.items.length;
        document.getElementById('p10-checks').textContent = state.checks;
      }

      function moveItem(idx, delta) {
        const target = idx + delta;
        if (target < 0 || target >= state.items.length) return;
        SoundFX.click();
        [state.items[idx], state.items[target]] = [state.items[target], state.items[idx]];
        state.checked = false;
        renderList();
      }

      function checkOrder() {
        state.checks++;
        state.checked = true;
        let correctCount = 0;
        state.items.forEach((ev, idx) => {
          if (ev.order === state.sortedOrders[idx]) correctCount++;
        });

        renderList();
        const fb = document.getElementById('p10-feedback');

        if (correctCount === state.items.length) {
          SoundFX.correct();
          fb.style.color = 'var(--accent-green)';
          fb.textContent = '🎉 Perfeito! Você acertou toda a linha do tempo de Katherine Johnson!';
          const stars = state.checks === 1 ? 3 : state.checks === 2 ? 2 : 1;
          const score = Math.max(300, 850 - (state.checks - 1) * 120 + state.items.length * 30);
          Lifecycle.timeout(() => showPhaseVictory(10, score, stars), 650);
        } else {
          SoundFX.wrong();
          fb.style.color = 'var(--accent-gold)';
          fb.textContent = `Você acertou ${correctCount} de ${state.items.length} posições! Os cartões verdes estão no lugar certo.`;
        }
      }

      function initTimeline() {
        const subset = SUBSETS[GameState.difficulty].map(i => ALL_EVENTS[i]);
        state = {
          items: shuffleNotSorted(subset),
          sortedOrders: subset.map(e => e.order),
          checked: false,
          checks: 0
        };
        const fb = document.getElementById('p10-feedback');
        fb.style.color = 'var(--text-muted)';
        fb.textContent = 'Organize os cartões do mais antigo (1º) ao mais recente e clique em "Verificar Ordem".';
        renderList();
      }

      return {
        start() {
          initTimeline();
          const btnShuffle = document.getElementById('p10-btn-shuffle');
          const btnCheck = document.getElementById('p10-btn-check');
          const onShuffle = () => { SoundFX.click(); initTimeline(); };

          btnShuffle.addEventListener('click', onShuffle);
          btnCheck.addEventListener('click', checkOrder);
          Lifecycle.onCleanup(() => {
            btnShuffle.removeEventListener('click', onShuffle);
            btnCheck.removeEventListener('click', checkOrder);
          });
        }
      };
    })();

    /* =========================================================================
       10G. PHASE 11 — JOGO 11: ÓRBITA DE KATHERINE: DESVIO MATEMÁTICO
       ========================================================================= */
    const Phase11 = (() => {
      const W = 800, H = 400;
      const RECORD_KEY = 'orbita_katherine_p11_record_v1';

      const cfgMap = {
        easy:   { goal: 5,  maxTime: 12 },
        medium: { goal: 7,  maxTime: 10 },
        hard:   { goal: 10, maxTime: 7 }
      };

      let ctx, canvas, state;

      function getSavedRecord() {
        try {
          const val = parseInt(localStorage.getItem(RECORD_KEY) || '0', 10);
          return Number.isNaN(val) ? 0 : val;
        } catch (_) { return 0; }
      }

      function saveRecord(val) {
        try { localStorage.setItem(RECORD_KEY, String(val)); } catch (_) {}
      }

      function randInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
      }

      function generateProblem(diff) {
        if (diff === 'easy') {
          const a = randInt(1, 20);
          const b = randInt(1, 15);
          if (Math.random() < 0.58) return { text: `${a} + ${b}`, answer: a + b };
          const hi = Math.max(a, b), lo = Math.min(a, b);
          return { text: `${hi} − ${lo}`, answer: hi - lo };
        }
        if (diff === 'medium') {
          const r = Math.random();
          if (r < 0.5) {
            const a = randInt(3, 12), b = randInt(2, 9);
            return { text: `${a} × ${b}`, answer: a * b };
          }
          if (r < 0.78) {
            const a = randInt(16, 48), b = randInt(12, 39);
            return { text: `${a} + ${b}`, answer: a + b };
          }
          const a = randInt(32, 78), b = randInt(11, 30);
          return { text: `${a} − ${b}`, answer: a - b };
        }
        // Hard: multiplications & combined expressions (ex: 4 × 5 + 3)
        if (Math.random() < 0.65) {
          const a = randInt(3, 9), b = randInt(2, 8), c = randInt(2, 15);
          if (Math.random() < 0.55) return { text: `${a} × ${b} + ${c}`, answer: a * b + c };
          const sub = Math.min(c, a * b - 1);
          return { text: `${a} × ${b} − ${sub}`, answer: a * b - sub };
        }
        const a = randInt(6, 14), b = randInt(4, 11);
        return { text: `${a} × ${b}`, answer: a * b };
      }

      function createAsteroidShape(r) {
        const pts = [];
        for (let i = 0; i < 11; i++) {
          const ang = (i / 11) * Math.PI * 2;
          const rad = r * (0.76 + Math.random() * 0.34);
          pts.push({ x: Math.cos(ang) * rad, y: Math.sin(ang) * rad });
        }
        const craters = Array.from({ length: 3 }, () => ({
          x: (Math.random() - 0.5) * r * 0.65,
          y: (Math.random() - 0.5) * r * 0.65,
          r: r * (0.12 + Math.random() * 0.14)
        }));
        return { pts, craters };
      }

      function setupCanvas() {
        canvas = document.getElementById('p11-canvas');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function spawnParticles(x, y, color, count, speed = 180) {
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const sp = 35 + Math.random() * speed;
          state.particles.push({
            x, y,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp,
            life: 0.4 + Math.random() * 0.4,
            maxLife: 0.8,
            color,
            r: 2 + Math.random() * 3.5
          });
        }
      }

      function showToast(msg, color = '#38bdf8') {
        const el = document.getElementById('p11-toast');
        el.textContent = msg;
        el.style.borderColor = color;
        el.style.color = color;
        el.classList.add('show');
        Lifecycle.timeout(() => el.classList.remove('show'), 1050);
      }

      function updateHUD() {
        document.getElementById('p11-goal').textContent = state.endless
          ? `${state.dodged} (∞)`
          : `${state.dodged}/${state.cfg.goal}`;
        document.getElementById('p11-dist').textContent = `${Math.floor(state.distance)} km`;
        document.getElementById('p11-score').textContent = state.score;
        document.getElementById('p11-record').textContent = state.record;

        const comboEl = document.getElementById('p11-combo');
        if (state.combo >= 2) {
          comboEl.textContent = `🔥 COMBO ${state.combo}x`;
          comboEl.classList.add('visible');
        } else {
          comboEl.classList.remove('visible');
        }
      }

      function renderInput() {
        const el = document.getElementById('p11-answer');
        el.innerHTML = state.input === ''
          ? '<span class="p11-placeholder">Digite...</span>'
          : state.input;
      }

      function spawnNextAsteroid() {
        const speedBoost = state.endless ? Math.min(2.5, (state.dodged - state.cfg.goal) * 0.25) : 0;
        state.maxTime = Math.max(4.5, state.cfg.maxTime - speedBoost);
        state.timeLeft = state.maxTime;
        state.problem = generateProblem(GameState.difficulty);
        state.input = '';

        const r = 30;
        const shape = createAsteroidShape(r);
        state.asteroid = {
          x: W + r + 24,
          y: H * 0.5,
          r,
          rot: 0,
          vrot: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 1.4),
          pts: shape.pts,
          craters: shape.craters
        };

        document.getElementById('p11-equation').textContent = `${state.problem.text} = ?`;
        const tag = document.getElementById('p11-alert-tag');
        tag.textContent = '⚠️ ASTEROIDE EM ROTA';
        tag.style.color = 'var(--accent-gold)';
        document.getElementById('p11-console').classList.remove('danger-pulse', 'success-flash', 'shake');
        renderInput();
        updateHUD();
        SoundFX.alert();
      }

      function resumeEndlessMode() {
        state.endless = true;
        state.mode = 'playing';
        state.ship.targetYOffset = 0;
        state.lastTime = performance.now();
        bindInputs();
        spawnNextAsteroid();
        Lifecycle.raf(drawLoop);
      }

      function submitAnswer() {
        if (state.mode !== 'playing') return;
        if (state.input === '' || state.input === '-') return;

        const val = parseInt(state.input, 10);
        const consoleEl = document.getElementById('p11-console');

        if (val === state.problem.answer) {
          state.mode = 'dodging';
          state.combo++;
          state.dodged++;

          const speedBonus = Math.round((state.timeLeft / state.maxTime) * 120);
          const gained = 100 + speedBonus + (state.combo - 1) * 25;
          state.score += gained;
          state.distance += 260;

          if (state.score > state.record) {
            state.record = state.score;
            saveRecord(state.record);
          }

          SoundFX.laserDodge();
          state.ship.dodgeDir *= -1;
          state.ship.targetYOffset = state.ship.dodgeDir * 82;
          state.ship.laserAlpha = 1;

          consoleEl.classList.remove('danger-pulse', 'shake');
          consoleEl.classList.add('success-flash');
          const tag = document.getElementById('p11-alert-tag');
          tag.textContent = '✓ TRAJETÓRIA SEGURA';
          tag.style.color = 'var(--accent-green)';
          showToast(`+${gained} PTS • DESVIO PERFEITO!`, '#22c55e');

          if (state.asteroid) {
            spawnParticles(state.asteroid.x, state.asteroid.y, '#38bdf8', 14, 150);
            state.passedAsteroids.push({
              ...state.asteroid,
              vx: -740,
              vy: -state.ship.dodgeDir * 95
            });
            state.asteroid = null;
          }

          updateHUD();

          Lifecycle.timeout(() => {
            if (state.mode !== 'dodging') return;
            if (!state.endless && state.dodged >= state.cfg.goal) {
              const stars = state.mistakes === 0 ? 3 : state.mistakes <= 2 ? 2 : 1;
              showPhaseVictory(11, state.score, stars, null, {
                label: '♾️ Continuar p/ Recorde',
                onClick: resumeEndlessMode
              });
              return;
            }
            state.ship.targetYOffset = 0;
            state.mode = 'playing';
            spawnNextAsteroid();
          }, 700);
        } else {
          SoundFX.wrong();
          state.combo = 0;
          state.mistakes++;
          state.input = '';
          renderInput();
          updateHUD();
          consoleEl.classList.remove('shake');
          void consoleEl.offsetWidth;
          consoleEl.classList.add('shake');
          showToast('CÁLCULO INCORRETO — CORRIJA RÁPIDO!', '#ef4444');
        }
      }

      function triggerCollision() {
        state.mode = 'exploding';
        SoundFX.explosion();
        const shipX = W * 0.2;
        const shipY = H * 0.5 + state.ship.yOffset;
        state.shakeTime = 0.55;
        state.flashAlpha = 0.85;
        spawnParticles(shipX + 16, shipY, '#ef4444', 34, 240);
        spawnParticles(shipX + 16, shipY, '#fbbf24', 24, 190);
        spawnParticles(shipX + 16, shipY, '#f8fafc', 14, 140);
        state.asteroid = null;

        if (state.score > (GameState.scores[11] || 0)) {
          GameState.scores[11] = state.score;
          saveProgress();
        }

        Lifecycle.timeout(() => {
          showPhaseDefeat(
            11,
            'Colisão Orbital!',
            `Pontuação: ${state.score} pts • Recorde: ${state.record} pts • Resposta de "${state.problem.text}" era ${state.problem.answer}.`
          );
        }, 720);
      }

      function drawMoon() {
        const progress = Math.min(1, state.distance / 3200);
        const moonR = 44 + progress * 64;
        const mx = W - moonR * 0.78 - 26;
        const my = H * 0.28;

        ctx.save();

        // 1. Halo luminoso externo (brilho azul-prateado + aura dourada suave)
        const outerHalo = ctx.createRadialGradient(mx, my, moonR * 0.85, mx, my, moonR * 2.25);
        outerHalo.addColorStop(0, 'rgba(254, 249, 195, 0.28)');
        outerHalo.addColorStop(0.38, 'rgba(186, 230, 253, 0.16)');
        outerHalo.addColorStop(0.72, 'rgba(56, 189, 248, 0.06)');
        outerHalo.addColorStop(1, 'rgba(11, 15, 25, 0)');
        ctx.fillStyle = outerHalo;
        ctx.beginPath();
        ctx.arc(mx, my, moonR * 2.25, 0, Math.PI * 2);
        ctx.fill();

        // 2. Recorte circular perfeito da esfera lunar
        ctx.beginPath();
        ctx.arc(mx, my, moonR, 0, Math.PI * 2);
        ctx.clip();

        // 3. Superfície iluminada em gradiente 3D realista
        const surface = ctx.createRadialGradient(
          mx - moonR * 0.34, my - moonR * 0.32, moonR * 0.06,
          mx + moonR * 0.08, my + moonR * 0.08, moonR * 1.15
        );
        surface.addColorStop(0, '#fffef7');
        surface.addColorStop(0.32, '#f1f5f9');
        surface.addColorStop(0.68, '#cbd5e1');
        surface.addColorStop(0.9, '#64748b');
        surface.addColorStop(1, '#334155');
        ctx.fillStyle = surface;
        ctx.fillRect(mx - moonR, my - moonR, moonR * 2, moonR * 2);

        // 4. Mares lunares (regiões basálticas mais escuras, como o Mar da Tranquilidade)
        const maria = [
          [-0.28, -0.22, 0.34, 0.22, -0.35, 0.18],
          [0.14,  -0.16, 0.28, 0.20,  0.25, 0.16],
          [0.26,   0.18, 0.32, 0.23, -0.2,  0.19],
          [-0.14,  0.26, 0.24, 0.16,  0.4,  0.14],
          [-0.45,  0.08, 0.22, 0.17,  0.1,  0.15]
        ];
        maria.forEach(([ox, oy, rx, ry, ang, alpha]) => {
          ctx.save();
          ctx.translate(mx + ox * moonR, my + oy * moonR);
          ctx.rotate(ang);
          const mGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * moonR);
          mGrad.addColorStop(0, `rgba(71, 85, 105, ${alpha})`);
          mGrad.addColorStop(0.7, `rgba(51, 65, 85, ${alpha * 0.65})`);
          mGrad.addColorStop(1, 'rgba(51, 65, 85, 0)');
          ctx.fillStyle = mGrad;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx * moonR, ry * moonR, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        // 5. Raios brilhantes sutis ao redor da cratera principal (estilo Tycho)
        const tychoX = mx - 0.16 * moonR;
        const tychoY = my + 0.44 * moonR;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = Math.max(1, moonR * 0.02);
        for (let i = 0; i < 7; i++) {
          const a = -2.6 + i * 0.52;
          ctx.beginPath();
          ctx.moveTo(tychoX, tychoY);
          ctx.lineTo(tychoX + Math.cos(a) * moonR * 0.55, tychoY + Math.sin(a) * moonR * 0.55);
          ctx.stroke();
        }
        ctx.restore();

        // 6. Crateras detalhadas com relevo (borda iluminada + sombra interna)
        const craters = [
          [-0.32, -0.18, 0.14],
          [0.24,   0.14, 0.17],
          [-0.16,  0.44, 0.11],
          [0.08,  -0.36, 0.09],
          [0.42,  -0.14, 0.08],
          [-0.04,  0.04, 0.07],
          [-0.46,  0.22, 0.075],
          [0.06,   0.38, 0.065],
          [-0.22, -0.44, 0.055],
          [0.34,   0.42, 0.06]
        ];
        craters.forEach(([ox, oy, or]) => {
          const cx = mx + ox * moonR;
          const cy = my + oy * moonR;
          const cr = or * moonR;

          // Sombra interna da cratera
          const cGrad = ctx.createRadialGradient(
            cx - cr * 0.25, cy - cr * 0.25, cr * 0.05,
            cx, cy, cr
          );
          cGrad.addColorStop(0, 'rgba(30, 41, 59, 0.34)');
          cGrad.addColorStop(0.75, 'rgba(71, 85, 105, 0.22)');
          cGrad.addColorStop(1, 'rgba(148, 163, 184, 0.08)');
          ctx.fillStyle = cGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, cr, 0, Math.PI * 2);
          ctx.fill();

          // Borda iluminada no lado voltado ao Sol
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
          ctx.lineWidth = Math.max(0.8, moonR * 0.015);
          ctx.beginPath();
          ctx.arc(cx, cy, cr, 0.15 * Math.PI, 0.95 * Math.PI);
          ctx.stroke();
        });

        // 7. Sombra suave de volume (terminador lunar) no lado direito inferior
        const shade = ctx.createRadialGradient(
          mx - moonR * 0.45, my - moonR * 0.4, moonR * 0.45,
          mx + moonR * 0.15, my + moonR * 0.15, moonR * 1.12
        );
        shade.addColorStop(0, 'rgba(15, 23, 42, 0)');
        shade.addColorStop(0.68, 'rgba(15, 23, 42, 0.08)');
        shade.addColorStop(1, 'rgba(11, 15, 25, 0.62)');
        ctx.fillStyle = shade;
        ctx.fillRect(mx - moonR, my - moonR, moonR * 2, moonR * 2);

        // 8. Contorno de luz prateada na borda iluminada
        ctx.strokeStyle = 'rgba(255, 254, 240, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(mx, my, moonR - 0.8, Math.PI * 0.82, Math.PI * 1.68);
        ctx.stroke();

        ctx.restore();
      }

      function drawEagle(x, y, tilt) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);

        const flameLen = 22 + Math.random() * 14 + (state.mode === 'dodging' ? 16 : 0);
        const fGrad = ctx.createLinearGradient(-22, 0, -22 - flameLen, 0);
        fGrad.addColorStop(0, '#ffffff');
        fGrad.addColorStop(0.35, '#fbbf24');
        fGrad.addColorStop(0.8, '#ef4444');
        fGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(-22, -7);
        ctx.lineTo(-22 - flameLen, 0);
        ctx.lineTo(-22, 7);
        ctx.closePath();
        ctx.fill();

        if (state.mode === 'dodging') {
          const jd = -state.ship.dodgeDir;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
          ctx.beginPath();
          ctx.moveTo(-4, jd * 14);
          ctx.lineTo(0, jd * (32 + Math.random() * 10));
          ctx.lineTo(5, jd * 14);
          ctx.closePath();
          ctx.fill();
        }

        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-12, -13); ctx.lineTo(-20, -22); ctx.lineTo(-24, -22);
        ctx.moveTo(-12, 13);  ctx.lineTo(-20, 22);  ctx.lineTo(-24, 22);
        ctx.stroke();

        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-22, -13, 18, 26);
        ctx.strokeRect(-22, -13, 18, 26);

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(-4, -15);
        ctx.lineTo(14, -12);
        ctx.lineTo(24, -6);
        ctx.lineTo(24, 6);
        ctx.lineTo(14, 12);
        ctx.lineTo(-4, 15);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(8, -7);
        ctx.lineTo(19, -4);
        ctx.lineTo(19, 4);
        ctx.lineTo(8, 7);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.restore();
      }

      function drawAsteroid(ast) {
        ctx.save();
        ctx.translate(ast.x, ast.y);
        ctx.rotate(ast.rot);
        const grad = ctx.createRadialGradient(-ast.r * 0.25, -ast.r * 0.25, 4, 0, 0, ast.r * 1.1);
        grad.addColorStop(0, '#94a3b8');
        grad.addColorStop(0.55, '#475569');
        grad.addColorStop(1, '#1e293b');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ast.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        ast.craters.forEach((c) => {
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      function drawLoop(now) {
        const dt = Math.min(0.05, (now - state.lastTime) / 1000);
        state.lastTime = now;

        const starMult = state.mode === 'dodging' ? 2.4 : state.mode === 'playing' ? 1.25 : 0.6;
        for (const s of state.stars) {
          s.x -= s.speed * starMult * dt;
          if (s.x < -4) { s.x = W + 4; s.y = Math.random() * H; }
        }

        const hover = Math.sin(now * 0.004) * 5;
        const diffY = state.ship.targetYOffset - state.ship.yOffset;
        state.ship.yOffset += diffY * Math.min(1, dt * 10);
        const targetTilt = Math.max(-0.32, Math.min(0.32, diffY * 0.006));
        state.ship.tilt += (targetTilt - state.ship.tilt) * Math.min(1, dt * 12);
        if (state.ship.laserAlpha > 0) state.ship.laserAlpha = Math.max(0, state.ship.laserAlpha - dt * 2.4);

        const shipX = W * 0.2;
        const shipY = H * 0.5 + state.ship.yOffset + hover;

        if (state.mode === 'playing' && state.asteroid) {
          state.timeLeft = Math.max(0, state.timeLeft - dt);
          state.distance += dt * 32;
          document.getElementById('p11-dist').textContent = `${Math.floor(state.distance)} km`;

          const ratio = state.timeLeft / state.maxTime;
          const fill = document.getElementById('p11-timer-fill');
          const txt = document.getElementById('p11-timer-text');
          const consoleEl = document.getElementById('p11-console');

          fill.style.width = `${ratio * 100}%`;
          txt.textContent = `${state.timeLeft.toFixed(1)}s`;
          if (ratio < 0.3) {
            fill.style.background = 'var(--accent-red)';
            txt.style.color = 'var(--accent-red)';
            consoleEl.classList.add('danger-pulse');
          } else if (ratio < 0.6) {
            fill.style.background = 'linear-gradient(90deg, #f59e0b, #fbbf24)';
            txt.style.color = 'var(--accent-gold)';
            consoleEl.classList.remove('danger-pulse');
          } else {
            fill.style.background = 'linear-gradient(90deg, var(--accent-green), var(--accent-blue))';
            txt.style.color = 'var(--accent-blue)';
            consoleEl.classList.remove('danger-pulse');
          }

          const startX = W + state.asteroid.r + 18;
          const hitX = shipX + 24 + state.asteroid.r * 0.72;
          state.asteroid.x = hitX + (startX - hitX) * ratio;
          state.asteroid.y = H * 0.5;
          state.asteroid.rot += state.asteroid.vrot * dt;

          if (state.timeLeft <= 0) triggerCollision();
        }

        for (let i = state.passedAsteroids.length - 1; i >= 0; i--) {
          const pa = state.passedAsteroids[i];
          pa.x += pa.vx * dt;
          pa.y += pa.vy * dt;
          pa.rot += pa.vrot * 2.2 * dt;
          if (pa.x < -80) state.passedAsteroids.splice(i, 1);
        }

        for (let i = state.particles.length - 1; i >= 0; i--) {
          const p = state.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) state.particles.splice(i, 1);
        }

        let shakeX = 0, shakeY = 0;
        if (state.shakeTime > 0) {
          state.shakeTime = Math.max(0, state.shakeTime - dt);
          const mag = state.shakeTime * 22;
          shakeX = (Math.random() - 0.5) * mag;
          shakeY = (Math.random() - 0.5) * mag;
        }

        ctx.save();
        ctx.translate(shakeX, shakeY);
        ctx.fillStyle = '#0b0f19';
        ctx.fillRect(-20, -20, W + 40, H + 40);

        for (const s of state.stars) {
          ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }

        drawMoon();

        if (state.mode === 'playing' && state.asteroid) {
          ctx.save();
          ctx.strokeStyle = state.timeLeft / state.maxTime < 0.3
            ? 'rgba(239, 68, 68, 0.55)'
            : 'rgba(56, 189, 248, 0.28)';
          ctx.lineWidth = 2;
          ctx.setLineDash([7, 7]);
          ctx.beginPath();
          ctx.moveTo(shipX + 26, shipY);
          ctx.lineTo(state.asteroid.x - state.asteroid.r, state.asteroid.y);
          ctx.stroke();
          ctx.restore();
        }

        if (state.ship.laserAlpha > 0) {
          ctx.save();
          ctx.globalAlpha = state.ship.laserAlpha;
          ctx.strokeStyle = '#38bdf8';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 16;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(shipX + 22, shipY);
          ctx.lineTo(W, shipY + Math.sin(state.ship.tilt) * W * 0.5);
          ctx.stroke();
          ctx.restore();
        }

        for (const pa of state.passedAsteroids) drawAsteroid(pa);
        if (state.asteroid) drawAsteroid(state.asteroid);
        if (state.mode !== 'exploding') drawEagle(shipX, shipY, state.ship.tilt);

        for (const p of state.particles) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (state.flashAlpha > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${state.flashAlpha})`;
          ctx.fillRect(0, 0, W, H);
          state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.5);
        }
        ctx.restore();

        Lifecycle.raf(drawLoop);
      }

      function handleKey(k) {
        if (state.mode !== 'playing') return;
        if (k === 'SUBMIT') { submitAnswer(); return; }
        if (k === 'BACK') {
          if (state.input.length > 0) { SoundFX.click(); state.input = state.input.slice(0, -1); renderInput(); }
          return;
        }
        if (k === 'CLEAR') {
          if (state.input.length > 0) { SoundFX.click(); state.input = ''; renderInput(); }
          return;
        }
        if (k === '-') {
          SoundFX.click();
          state.input = state.input.startsWith('-') ? state.input.slice(1) : (state.input.length < 5 ? '-' + state.input : state.input);
          renderInput();
          return;
        }
        if (/^[0-9]$/.test(k) && state.input.length < 5) {
          SoundFX.click();
          state.input += k;
          renderInput();
        }
      }

      function bindInputs() {
        const keypad = document.getElementById('p11-keypad');
        const onPadClick = (e) => {
          const btn = e.target.closest('.p11-key');
          if (btn) handleKey(btn.dataset.k);
        };
        const onKeyDown = (e) => {
          if (state.mode === 'ready' && e.key === 'Enter') {
            e.preventDefault();
            startRun();
            return;
          }
          if (state.mode !== 'playing') return;
          if (e.key >= '0' && e.key <= '9') { e.preventDefault(); handleKey(e.key); }
          else if (e.key === 'Backspace') { e.preventDefault(); handleKey('BACK'); }
          else if (e.key === 'Escape' || e.key === 'Delete') { e.preventDefault(); handleKey('CLEAR'); }
          else if (e.key === '-') { e.preventDefault(); handleKey('-'); }
          else if (e.key === 'Enter') { e.preventDefault(); handleKey('SUBMIT'); }
        };

        keypad.addEventListener('click', onPadClick);
        window.addEventListener('keydown', onKeyDown);
        Lifecycle.onCleanup(() => {
          keypad.removeEventListener('click', onPadClick);
          window.removeEventListener('keydown', onKeyDown);
        });
      }

      function startRun() {
        SoundFX.click();
        document.getElementById('p11-overlay').classList.add('hidden');
        state.mode = 'playing';
        state.lastTime = performance.now();
        spawnNextAsteroid();
      }

      return {
        start() {
          setupCanvas();
          const cfg = cfgMap[GameState.difficulty];
          state = {
            cfg,
            mode: 'ready',
            endless: false,
            score: 0,
            record: getSavedRecord(),
            distance: 0,
            combo: 0,
            dodged: 0,
            mistakes: 0,
            input: '',
            problem: { text: '-- + --', answer: 0 },
            maxTime: cfg.maxTime,
            timeLeft: cfg.maxTime,
            ship: { yOffset: 0, targetYOffset: 0, tilt: 0, laserAlpha: 0, dodgeDir: -1 },
            asteroid: null,
            passedAsteroids: [],
            particles: [],
            stars: Array.from({ length: 80 }, () => {
              const l = Math.random() < 0.5 ? 1 : Math.random() < 0.8 ? 2 : 3;
              return {
                x: Math.random() * W,
                y: Math.random() * H,
                r: l === 1 ? 1 : l === 2 ? 1.6 : 2.3,
                speed: l === 1 ? 35 : l === 2 ? 95 : 190,
                alpha: l === 1 ? 0.35 : l === 2 ? 0.65 : 0.95
              };
            }),
            shakeTime: 0,
            flashAlpha: 0,
            lastTime: performance.now()
          };

          document.getElementById('p11-overlay').classList.remove('hidden');
          document.getElementById('p11-equation').textContent = '-- + -- = ?';
          document.getElementById('p11-timer-fill').style.width = '100%';
          document.getElementById('p11-timer-text').textContent = `${cfg.maxTime.toFixed(1)}s`;
          document.getElementById('p11-console').classList.remove('danger-pulse', 'success-flash', 'shake');
          renderInput();
          updateHUD();

          const btnStart = document.getElementById('p11-btn-start');
          btnStart.addEventListener('click', startRun);
          Lifecycle.onCleanup(() => btnStart.removeEventListener('click', startRun));

          bindInputs();
          Lifecycle.raf(drawLoop);
        }
      };
    })();

    /* =========================================================================
       11. GLOBAL UI WIRING & BOOTSTRAP
       ========================================================================= */
    document.querySelectorAll('.diff-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        SoundFX.click();
        GameState.difficulty = btn.dataset.diff;
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.toggle('active', b === btn));
        if (GameState.currentPhase === 0) {
          renderHub();
        } else {
          // Restart active phase with new difficulty cleanly
          startPhase(GameState.currentPhase);
        }
      });
    });

    document.getElementById('btn-sound').addEventListener('click', (e) => {
      const muted = SoundFX.toggleMute();
      e.currentTarget.textContent = muted ? '🔇' : '🔊';
      if (!muted) SoundFX.click();
    });

    btnBackHub.addEventListener('click', () => {
      SoundFX.click();
      goToHub();
    });

    document.getElementById('btn-start-campaign').addEventListener('click', () => {
      SoundFX.click();
      GameState.campaignMode = true;
      startPhase(MISSIONS[0].id);
    });

    document.getElementById('btn-reset-save').addEventListener('click', () => {
      SoundFX.click();
      GameState.stars = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0 };
      GameState.scores = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0 };
      GameState.highScore = 0;
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
      renderHub();
    });

    // Boot App
    loadProgress();
    goToHub();
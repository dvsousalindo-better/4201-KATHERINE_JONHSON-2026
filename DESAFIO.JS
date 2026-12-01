    (() => {
      'use strict';

      /* =====================================================================
         1. MOTOR DE ÁUDIO PROCEDURAL DA NASA (WEB AUDIO API)
         ===================================================================== */
      class NasaAudioEngine {
        constructor() {
          this.ctx = null;
          this.muted = false;
          this.noiseBuffer = null;
          this.lastO2WarningTime = 0;
        }

        ensureContext() {
          if (this.muted) return null;
          try {
            if (!this.ctx) {
              const AudioCtx = window.AudioContext || window.webkitAudioContext;
              if (!AudioCtx) return null;
              this.ctx = new AudioCtx();
              this.createNoiseBuffer();
            }
            if (this.ctx.state === 'suspended') {
              this.ctx.resume();
            }
            return this.ctx;
          } catch (err) {
            return null;
          }
        }

        createNoiseBuffer() {
          if (!this.ctx) return;
          const length = this.ctx.sampleRate * 2.5;
          const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
          }
          this.noiseBuffer = buffer;
        }

        setMuted(muteState) {
          this.muted = Boolean(muteState);
        }

        playKeyBeep(pitch = 920) {
          const ctx = this.ensureContext();
          if (!ctx) return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(pitch, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.085, now + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.07);
        }

        playQuindarBeep(high = true) {
          const ctx = this.ensureContext();
          if (!ctx) return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(high ? 2525 : 2475, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.042, now + 0.012);
          gain.gain.setValueAtTime(0.042, now + 0.14);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.2);
        }

        playThrusterBurn(duration = 1.8) {
          const ctx = this.ensureContext();
          if (!ctx || !this.noiseBuffer) return;
          const now = ctx.currentTime;

          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer;

          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(160, now);
          filter.frequency.exponentialRampToValueAtTime(520, now + 0.35);
          filter.frequency.exponentialRampToValueAtTime(210, now + duration);
          filter.Q.setValueAtTime(0.9, now);

          const noiseGain = ctx.createGain();
          noiseGain.gain.setValueAtTime(0.001, now);
          noiseGain.gain.linearRampToValueAtTime(0.22, now + 0.14);
          noiseGain.gain.setValueAtTime(0.18, now + Math.max(0.2, duration - 0.35));
          noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

          src.connect(filter);
          filter.connect(noiseGain);
          noiseGain.connect(ctx.destination);
          src.start(now);
          src.stop(now + duration + 0.05);

          const rumble = ctx.createOscillator();
          const rumbleGain = ctx.createGain();
          rumble.type = 'sawtooth';
          rumble.frequency.setValueAtTime(58, now);
          rumble.frequency.linearRampToValueAtTime(44, now + duration);

          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(140, now);

          rumbleGain.gain.setValueAtTime(0.001, now);
          rumbleGain.gain.linearRampToValueAtTime(0.1, now + 0.12);
          rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

          rumble.connect(lp);
          lp.connect(rumbleGain);
          rumbleGain.connect(ctx.destination);
          rumble.start(now);
          rumble.stop(now + duration + 0.05);
        }

        playDockingSuccess() {
          const ctx = this.ensureContext();
          if (!ctx) return;
          const now = ctx.currentTime;

          const clunkOsc = ctx.createOscillator();
          const clunkGain = ctx.createGain();
          clunkOsc.type = 'triangle';
          clunkOsc.frequency.setValueAtTime(175, now);
          clunkOsc.frequency.exponentialRampToValueAtTime(46, now + 0.14);
          clunkGain.gain.setValueAtTime(0.26, now);
          clunkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          clunkOsc.connect(clunkGain);
          clunkGain.connect(ctx.destination);
          clunkOsc.start(now);
          clunkOsc.stop(now + 0.2);

          const latchOsc = ctx.createOscillator();
          const latchGain = ctx.createGain();
          latchOsc.type = 'square';
          latchOsc.frequency.setValueAtTime(1180, now + 0.11);
          latchOsc.frequency.exponentialRampToValueAtTime(420, now + 0.17);
          latchGain.gain.setValueAtTime(0.085, now + 0.11);
          latchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          latchOsc.connect(latchGain);
          latchGain.connect(ctx.destination);
          latchOsc.start(now + 0.11);
          latchOsc.stop(now + 0.2);

          const notes = [523.25, 659.25, 783.99, 1046.5];
          notes.forEach((freq, idx) => {
            const start = now + 0.24 + idx * 0.095;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, start);
            gain.gain.setValueAtTime(0.001, start);
            gain.gain.linearRampToValueAtTime(0.11, start + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(start);
            osc.stop(start + 0.38);
          });
        }

        /** Brilho sonoro ao acender cada estrela */
        playStarChime(starIndex = 1) {
          const ctx = this.ensureContext();
          if (!ctx) return;
          const now = ctx.currentTime;
          const baseFreqs = [587.33, 739.99, 987.77];
          const freq = baseFreqs[Math.min(2, Math.max(0, starIndex - 1))];
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.16);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.34);
        }

        /** Coleta de estrela bônus durante o voo de retorno à Terra */
        playPickupStar() {
          const ctx = this.ensureContext();
          if (!ctx) return;
          const now = ctx.currentTime;
          [880, 1318.5].forEach((f, idx) => {
            const t = now + idx * 0.07;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, t);
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.1, t + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + 0.24);
          });
        }

        /** Impacto com asteroide durante o retorno à Terra */
        playAsteroidHit() {
          const ctx = this.ensureContext();
          if (!ctx) return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(140, now);
          osc.frequency.exponentialRampToValueAtTime(38, now + 0.26);
          gain.gain.setValueAtTime(0.24, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.3);
        }

        /** Fanfarra triunfal de pouso na Terra */
        playEarthLandingFanfare() {
          const ctx = this.ensureContext();
          if (!ctx) return;
          const now = ctx.currentTime;
          const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
          const times = [0, 0.12, 0.24, 0.38, 0.56, 0.7];
          melody.forEach((freq, i) => {
            const t = now + times[i];
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.13, t + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, t + (i === melody.length - 1 ? 0.65 : 0.25));
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + 0.7);
          });
        }

        playErrorAlarm() {
          const ctx = this.ensureContext();
          if (!ctx) return;
          const now = ctx.currentTime;
          const pulses = [
            { t: 0, f: 740 },
            { t: 0.16, f: 520 },
            { t: 0.32, f: 740 },
            { t: 0.48, f: 460 }
          ];
          pulses.forEach(({ t, f }) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(f, now + t);
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1600, now + t);
            gain.gain.setValueAtTime(0.001, now + t);
            gain.gain.linearRampToValueAtTime(0.095, now + t + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.14);
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + t);
            osc.stop(now + t + 0.15);
          });
        }

        playLowO2Ping() {
          const nowMs = performance.now();
          if (nowMs - this.lastO2WarningTime < 1500) return;
          this.lastO2WarningTime = nowMs;

          const ctx = this.ensureContext();
          if (!ctx) return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1320, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.055, now + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.14);
        }
      }

      /* =====================================================================
         2. METADADOS DAS DIFICULDADES (SEM DADOS ESCOLARES OU IDADES)
         ===================================================================== */
      const MODE_META = {
        facil: {
          key: 'facil',
          pillText: '★ FÁCIL',
          pillClass: 'mode-facil',
          titleName: 'Cadete Lunar',
          fuelErrorCost: 15,
          o2ErrorCost: 4,
          o2Drain: { 1: 0, 2: 0, 3: 0.55 },
          scoreMultiplier: 1.0,
          returnConfig: {
            duration: 20,
            spawnInterval: 0.96,
            speedMin: 135,
            speedMax: 215,
            hitDamage: 20,
            largeChance: 0.22,
            smallChance: 0.36,
            flamingChance: 0.08,
            waveChance: 0.12
          },
          roadmap: [
            { title: 'NÍVEL 1 • APOLLO 11', desc: 'Somas e subtrações com bolinhas de contagem e O₂ estável.' },
            { title: 'NÍVEL 2 • ÓRBITA RÁPIDA', desc: 'Multiplicação e divisão exata para encontrar a nave-mãe.' },
            { title: 'NÍVEL 3 • APOLLO 13', desc: 'Resgate em dois passos simples na órbita instável.' },
            { title: '🌍 RETORNO À TERRA', desc: 'Controle manual! Pilote a nave acoplada de volta para casa!', earth: true }
          ],
          levelNextTip: {
            1: 'Próxima parada: Nível 2 (Órbita Rápida) com tabuada e divisão exata. Tanques 100% cheios!',
            2: 'Próxima parada: Nível 3 (Resgate Apollo 13)! O oxigênio desce devagarinho para você pensar com calma.',
            3: 'AGORA SEM CÁLCULOS! Você vai controlar a nave acoplada manualmente pelos asteroides até pousar no Planeta Terra!'
          },
          medal: {
            icon: '🌟',
            title: 'MEDALHA ESTRELA LUNAR',
            sub: 'Acoplamento + Pouso Seguro no Planeta Terra!'
          }
        },
        medio: {
          key: 'medio',
          pillText: '◈ MÉDIO',
          pillClass: 'mode-medio',
          titleName: 'Piloto Orbital',
          fuelErrorCost: 22,
          o2ErrorCost: 7,
          o2Drain: { 1: 0.72, 2: 1.25, 3: 2.05 },
          scoreMultiplier: 1.35,
          returnConfig: {
            duration: 80,
            spawnInterval: 0.62,
            speedMin: 195,
            speedMax: 325,
            hitDamage: 28,
            largeChance: 0.30,
            smallChance: 0.38,
            flamingChance: 0.22,
            waveChance: 0.28
          },
          roadmap: [
            { title: 'NÍVEL 1 • APOLLO 11', desc: 'Ângulos, porcentagens exatas e equações de ajuste orbital.' },
            { title: 'NÍVEL 2 • ÓRBITA RÁPIDA', desc: 'Regra de três, raízes exatas e velocidade relativa.' },
            { title: 'NÍVEL 3 • APOLLO 13', desc: 'Teorema de Pitágoras e manobra combinada de resgate.' },
            { title: '🌍 RETORNO À TERRA', desc: 'Controle manual! Desvie dos asteroides e pouse na Terra!', earth: true }
          ],
          levelNextTip: {
            1: 'Próxima parada: Nível 2 (Órbita Rápida) com regra de três e velocidade relativa. Tanques 100% cheios!',
            2: 'ALERTA APOLLO 13! No Nível 3 a órbita oscila e o oxigênio cai mais rápido. Prepare-se!',
            3: 'AGORA SEM CÁLCULOS! Assuma o manche da nave acoplada, desvie dos asteroides e leve a tripulação até o Planeta Terra!'
          },
          medal: {
            icon: '🥈',
            title: 'MEDALHA PILOTO ORBITAL',
            sub: 'Cálculos Precisos + Pilotagem Perfeita até a Terra!'
          }
        },
        dificil: {
          key: 'dificil',
          pillText: '▲ DIFÍCIL',
          pillClass: 'mode-dificil',
          titleName: 'Comandante NASA',
          fuelErrorCost: 25,
          o2ErrorCost: 13,
          o2Drain: { 1: 1.85, 2: 2.85, 3: 4.35 },
          scoreMultiplier: 1.75,
          returnConfig: {
            duration: 180,
            spawnInterval: 0.38,
            speedMin: 255,
            speedMax: 430,
            hitDamage: 34,
            largeChance: 0.34,
            smallChance: 0.42,
            flamingChance: 0.36,
            waveChance: 0.48
          },
          roadmap: [
            { title: 'NÍVEL 1 • APOLLO 11', desc: 'Cinemática MRUV e Equação de Torricelli com valores exatos.' },
            { title: 'NÍVEL 2 • ÓRBITA RÁPIDA', desc: 'Vetores (sen 30° / cos 60°), parábola e ganho logarítmico.' },
            { title: 'NÍVEL 3 • APOLLO 13', desc: 'Momento Linear, Energia Cinética e Lei dos Cossenos.' },
            { title: '🌍 RETORNO À TERRA', desc: 'Pilotagem manual de alta velocidade até o pouso na Terra!', earth: true }
          ],
          levelNextTip: {
            1: 'Próxima parada: Nível 2 (Órbita Rápida) com vetores, parábolas e logaritmos. Tanques 100% cheios!',
            2: 'EMERGÊNCIA APOLLO 13! Nível 3 com dinâmica orbital de alta precisão e O₂ em queda rápida!',
            3: 'AGORA SEM CÁLCULOS! Assuma o comando manual da nave acoplada no campo de asteroides e traga todos vivos para o Planeta Terra!'
          },
          medal: {
            icon: '🥇',
            title: 'MEDALHA COMANDANTE DA NASA',
            sub: 'Mestre dos Cálculos e do Retorno ao Planeta Terra!'
          }
        }
      };

      const LEVEL_BASE = {
        1: { name: 'Órbita Estável', shortTag: 'APOLLO 11 — ÓRBITA ESTÁVEL', orbitSpeed: 0.24, orbitWobble: 0, emergency: false },
        2: { name: 'Órbita Rápida', shortTag: 'ÓRBITA RÁPIDA', orbitSpeed: 0.44, orbitWobble: 0, emergency: false },
        3: { name: 'Resgate Apollo 13', shortTag: 'RESGATE APOLLO 13', orbitSpeed: 0.56, orbitWobble: 16, emergency: true }
      };

      /* =====================================================================
         3. GERADOR DE PROBLEMAS MATEMÁTICOS (RESPOSTAS INTEIRAS EXATAS)
         ===================================================================== */
      function pickRandom(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
      }

      function generateMissionProblem(mode, level, stageInLevel) {
        // MODO FÁCIL
        if (mode === 'facil') {
          if (level === 1 && stageInLevel === 1) {
            const a = pickRandom([3, 4, 5, 6, 7, 8, 9]);
            const b = pickRandom([2, 3, 4, 5, 6, 7, 8]);
            return {
              code: 'PROG 11 • SUBIDA SOMADA',
              unit: 'QUILÔMETROS (km)',
              answer: a + b,
              telemetry: [
                { key: '1º IMPULSO', val: `${a} km` },
                { key: '2º IMPULSO', val: `${b} km` },
                { key: 'OPERAÇÃO', val: 'SOMA (+)' }
              ],
              question: `O Módulo Lunar Eagle subiu <strong>${a} km</strong> na primeira queima e mais <strong>${b} km</strong> na segunda queima. Quantos <strong>km</strong> o Eagle subiu no total?`,
              hint: `Fórmula de Katherine: Junte os dois trechos da subida fazendo ${a} + ${b}. Toque nas bolinhas coloridas para contar!`,
              visualAid: { type: 'add', a, b }
            };
          }
          if (level === 1 && stageInLevel === 2) {
            const total = pickRandom([9, 10, 11, 12, 13, 14, 15, 16]);
            const remove = pickRandom([3, 4, 5, 6]);
            return {
              code: 'PROG 12 • FALTA CHEGAR',
              unit: 'QUILÔMETROS (km)',
              answer: total - remove,
              telemetry: [
                { key: 'DISTÂNCIA TOTAL', val: `${total} km` },
                { key: 'JÁ PERCORRIDO', val: `${remove} km` },
                { key: 'OPERAÇÃO', val: 'SUBTRAIR (−)' }
              ],
              question: `A nave-mãe Columbia está a <strong>${total} km</strong> da Lua. O Eagle já percorreu <strong>${remove} km</strong>. Quantos <strong>km</strong> ainda faltam para acoplar?`,
              hint: `Fórmula de Katherine: Tire a parte que o Eagle já andou (${total} − ${remove}). Conte apenas as bolinhas verdes que NÃO estão riscadas!`,
              visualAid: { type: 'sub', total, remove }
            };
          }
          if (level === 2 && stageInLevel === 1) {
            const perMin = pickRandom([2, 3, 4, 5, 10]);
            const mins = pickRandom([3, 4, 5, 6, 7, 8, 9]);
            return {
              code: 'PROG 21 • TABUADA ORBITAL',
              unit: 'QUILÔMETROS (km)',
              answer: perMin * mins,
              telemetry: [
                { key: 'VELOCIDADE', val: `${perMin} km/min` },
                { key: 'TEMPO DE VOO', val: `${mins} min` },
                { key: 'OPERAÇÃO', val: 'MULTIPLICAR (×)' }
              ],
              question: `Os propulsores levam o Eagle a <strong>${perMin} km por minuto</strong>. Em <strong>${mins} minutos</strong> de voo direto, quantos <strong>km</strong> a nave vai percorrer?`,
              hint: `Fórmula de Katherine: Multiplique a velocidade pelo tempo (${perMin} × ${mins}).`
            };
          }
          if (level === 2 && stageInLevel === 2) {
            const divisor = pickRandom([2, 3, 4, 5, 10]);
            const quotient = pickRandom([3, 4, 5, 6, 7, 8, 9]);
            const dividend = divisor * quotient;
            return {
              code: 'PROG 22 • DIVISÃO EXATA',
              unit: 'MINUTOS',
              answer: quotient,
              telemetry: [
                { key: 'DISTÂNCIA ALVO', val: `${dividend} km` },
                { key: 'VEL. DO EAGLE', val: `${divisor} km/min` },
                { key: 'OPERAÇÃO', val: 'DIVIDIR (÷)' }
              ],
              question: `O ponto de encontro está a <strong>${dividend} km</strong>. Se o Eagle avança <strong>${divisor} km</strong> a cada minuto, quantos <strong>minutos</strong> vai levar para chegar ao Columbia?`,
              hint: `Fórmula de Katherine: Divida a distância pela velocidade (${dividend} ÷ ${divisor}).`
            };
          }
          if (level === 3 && stageInLevel === 1) {
            const target = pickRandom([20, 24, 25, 30]);
            const tankA = pickRandom([6, 7, 8, 9]);
            const tankB = pickRandom([4, 5, 6, 7]);
            return {
              code: 'PROG 31 • RESGATE A-13',
              unit: 'LITROS DE O₂',
              answer: target - (tankA + tankB),
              telemetry: [
                { key: 'META DE O₂', val: `${target} L` },
                { key: 'TANQUE A', val: `${tankA} L` },
                { key: 'TANQUE B', val: `${tankB} L` }
              ],
              question: `RESGATE APOLLO 13! Precisamos de <strong>${target} litros</strong> de oxigênio. Já temos <strong>${tankA} L</strong> no Tanque A e <strong>${tankB} L</strong> no Tanque B. Quantos <strong>litros</strong> ainda faltam?`,
              hint: `Fórmula de Katherine: 1º) Some ${tankA} + ${tankB}. 2º) Subtraia esse resultado de ${target}.`
            };
          }
          const packs = pickRandom([3, 4, 5]);
          const perPack = pickRandom([4, 5, 6]);
          const extra = pickRandom([3, 5, 7, 8]);
          return {
            code: 'PROG 32 • ENCAIXE FINAL',
            unit: 'CÉLULAS',
            answer: packs * perPack + extra,
            telemetry: [
              { key: 'PAINÉIS SOLARES', val: `${packs} un` },
              { key: 'POR PAINEL', val: `${perPack} cél.` },
              { key: 'BATERIA EXTRA', val: `+${extra} cél.` }
            ],
            question: `ACOPLAMENTO FINAL! Ligamos <strong>${packs} painéis</strong> com <strong>${perPack} células</strong> cada um, mais <strong>${extra} células</strong> da bateria reserva. Quantas <strong>células</strong> de energia temos no total?`,
            hint: `Fórmula de Katherine: 1º) Multiplique ${packs} × ${perPack}. 2º) Depois some ${extra}!`
          };
        }

        // MODO MÉDIO
        if (mode === 'medio') {
          if (level === 1 && stageInLevel === 1) {
            const pickType = pickRandom(['triangulo', 'suplementar', 'porcentagem']);
            if (pickType === 'triangulo') {
              const a1 = pickRandom([42, 48, 55, 60, 64]);
              const a2 = pickRandom([38, 45, 52, 65, 70]);
              return {
                code: 'PROG 41 • TRIANGULAÇÃO',
                unit: 'GRAUS (°)',
                answer: 180 - a1 - a2,
                telemetry: [
                  { key: 'ÂNGULO A (LUA)', val: `${a1}°` },
                  { key: 'ÂNGULO B (NAVE)', val: `${a2}°` },
                  { key: 'SOMA INTERNA', val: '180°' }
                ],
                question: `A triangulação do radar forma um triângulo com dois ângulos conhecidos: <strong>${a1}°</strong> e <strong>${a2}°</strong>. Qual é a medida do terceiro <strong>ângulo (em graus)</strong> para travar a rota?`,
                hint: `Fórmula de Katherine: A soma dos ângulos internos de um triângulo é 180°. Some ${a1}° + ${a2}° e subtraia de 180°.`
              };
            }
            if (pickType === 'suplementar') {
              const isComp = Math.random() < 0.45;
              if (isComp) {
                const a1 = pickRandom([24, 28, 32, 37, 41, 53]);
                return {
                  code: 'PROG 41 • ÂNGULO COMPLEMENTAR',
                  unit: 'GRAUS (°)',
                  answer: 90 - a1,
                  telemetry: [
                    { key: 'ÂNGULO ATUAL', val: `${a1}°` },
                    { key: 'REFERÊNCIA', val: '90°' },
                    { key: 'TIPO', val: 'COMPLEMENTAR' }
                  ],
                  question: `O eixo do módulo forma ângulos complementares (soma <strong>90°</strong>) com o horizonte lunar. Se o giroscópio marca <strong>${a1}°</strong>, qual é o seu <strong>ângulo complementar (em graus)</strong>?`,
                  hint: `Fórmula de Katherine: Ângulos complementares somam 90°. Calcule 90° − ${a1}°.`
                };
              }
              const a1 = pickRandom([45, 58, 64, 72, 115, 128]);
              return {
                code: 'PROG 41 • ÂNGULO SUPLEMENTAR',
                unit: 'GRAUS (°)',
                answer: 180 - a1,
                telemetry: [
                  { key: 'ÂNGULO ATUAL', val: `${a1}°` },
                  { key: 'REFERÊNCIA', val: '180°' },
                  { key: 'TIPO', val: 'SUPLEMENTAR' }
                ],
                question: `Na linha orbital (<strong>180°</strong>), o giroscópio mede atualmente <strong>${a1}°</strong>. Qual é o seu <strong>ângulo suplementar (em graus)</strong>?`,
                hint: `Fórmula de Katherine: Ângulos suplementares somam 180°. Calcule 180° − ${a1}°.`
              };
            }
            const pct = pickRandom([10, 20, 25, 30, 40, 50]);
            const totalFuel = pickRandom([120, 160, 200, 240, 280, 320, 400]);
            return {
              code: 'PROG 41 • QUOTA DE QUEIMA',
              unit: 'QUILOGRAMAS (kg)',
              answer: (pct * totalFuel) / 100,
              telemetry: [
                { key: 'TANQUE TOTAL', val: `${totalFuel} kg` },
                { key: 'TAXA DE QUEIMA', val: `${pct}%` },
                { key: 'ÓRBITA', val: 'ESTÁVEL' }
              ],
              question: `O tanque de subida do Eagle contém <strong>${totalFuel} kg</strong> de propelente. A primeira manobra exige exatamente <strong>${pct}%</strong> dessa carga. Quantos <strong>kg</strong> serão queimados?`,
              hint: `Fórmula de Katherine: Calcule (${pct} × ${totalFuel}) ÷ 100.`
            };
          }
          if (level === 1 && stageInLevel === 2) {
            const a = pickRandom([2, 3, 4, 5]);
            const x = pickRandom([7, 8, 9, 11, 12, 14, 15]);
            const b = pickRandom([10, 12, 15, 18, 20, 24]);
            const c = a * x + b;
            return {
              code: 'PROG 42 • EQUAÇÃO ORBITAL',
              unit: 'UNIDADES (x)',
              answer: x,
              telemetry: [
                { key: 'EQUAÇÃO', val: `${a}x + ${b} = ${c}` },
                { key: 'INCÓGNITA', val: 'VALOR DE x' },
                { key: 'ÓRBITA', val: 'ESTÁVEL' }
              ],
              question: `Para equilibrar o empuxo do motor de subida, o parâmetro <strong>x</strong> precisa satisfazer a equação <strong>${a}x + ${b} = ${c}</strong>. Qual é o valor exato de <strong>x</strong>?`,
              hint: `Fórmula de Katherine: Primeiro faça ${c} − ${b}; depois divida o resultado por ${a}.`
            };
          }
          if (level === 2 && stageInLevel === 1) {
            if (Math.random() < 0.55) {
              const cb = pickRandom([
                { d1: 20, c1: 6, d2: 60, ans: 18 },
                { d1: 15, c1: 5, d2: 45, ans: 15 },
                { d1: 25, c1: 8, d2: 75, ans: 24 },
                { d1: 30, c1: 9, d2: 50, ans: 15 },
                { d1: 40, c1: 12, d2: 60, ans: 18 },
                { d1: 12, c1: 8, d2: 30, ans: 20 }
              ]);
              return {
                code: 'PROG 51 • PROPORÇÃO ORBITAL',
                unit: 'QUILOGRAMAS (kg)',
                answer: cb.ans,
                telemetry: [
                  { key: 'REFERÊNCIA', val: `${cb.c1} kg / ${cb.d1} km` },
                  { key: 'TRECHO ALVO', val: `${cb.d2} km` },
                  { key: 'MÉTODO', val: 'REGRA DE 3' }
                ],
                question: `Os motores gastam <strong>${cb.c1} kg</strong> de combustível a cada <strong>${cb.d1} km</strong>. Mantendo a mesma proporção, quantos <strong>kg</strong> serão gastos em <strong>${cb.d2} km</strong>?`,
                hint: `Fórmula de Katherine: Multiplique cruzado: x = (${cb.c1} × ${cb.d2}) ÷ ${cb.d1}.`
              };
            }
            const n = pickRandom([6, 7, 8, 9, 10, 12, 15]);
            const square = n * n;
            const pow = pickRandom([
              { base: 2, exp: 3, val: 8 },
              { base: 3, exp: 2, val: 9 },
              { base: 2, exp: 4, val: 16 },
              { base: 4, exp: 2, val: 16 },
              { base: 5, exp: 2, val: 25 }
            ]);
            return {
              code: 'PROG 51 • CALIBRAÇÃO RADAR',
              unit: 'NÍVEL DE SINAL',
              answer: n + pow.val,
              telemetry: [
                { key: 'EXPRESSÃO', val: `√${square} + ${pow.base}^${pow.exp}` },
                { key: 'RADICAL', val: `√${square}` },
                { key: 'POTÊNCIA', val: `${pow.base}^${pow.exp}` }
              ],
              question: `Calibre o computador de bordo resolvendo a expressão <strong>√${square} + ${pow.base}<sup>${pow.exp}</sup></strong>. Qual é o resultado inteiro exato?`,
              hint: `Fórmula de Katherine: Encontre a raiz quadrada de ${square}, calcule ${pow.base} elevado a ${pow.exp}, e some os dois valores.`
            };
          }
          if (level === 2 && stageInLevel === 2) {
            const c = pickRandom([
              { vm: 15, ve: 45, t: 4 },
              { vm: 12, ve: 32, t: 5 },
              { vm: 18, ve: 43, t: 6 },
              { vm: 14, ve: 34, t: 7 },
              { vm: 20, ve: 50, t: 5 },
              { vm: 16, ve: 36, t: 6 }
            ]);
            const distance = (c.ve - c.vm) * c.t;
            return {
              code: 'PROG 52 • RENDEZVOUS',
              unit: 'MINUTOS',
              answer: c.t,
              telemetry: [
                { key: 'DISTÂNCIA', val: `${distance} km` },
                { key: 'VEL. COLUMBIA', val: `${c.vm} km/min` },
                { key: 'VEL. EAGLE', val: `${c.ve} km/min` }
              ],
              question: `O Columbia está <strong>${distance} km</strong> à frente a <strong>${c.vm} km/min</strong>. Se o Eagle persegue na mesma direção a <strong>${c.ve} km/min</strong>, em quantos <strong>minutos</strong> ocorrerá o encontro?`,
              hint: `Fórmula de Katherine: 1º) Velocidade relativa = ${c.ve} − ${c.vm}. 2º) Divida ${distance} pela velocidade relativa.`
            };
          }
          if (level === 3 && stageInLevel === 1) {
            const tr = pickRandom([
              { a: 3, b: 4, c: 5 },
              { a: 6, b: 8, c: 10 },
              { a: 9, b: 12, c: 15 },
              { a: 12, b: 16, c: 20 },
              { a: 5, b: 12, c: 13 },
              { a: 8, b: 15, c: 17 }
            ]);
            return {
              code: 'PROG 61 • PITÁGORAS A-13',
              unit: 'QUILÔMETROS (km)',
              answer: tr.c,
              telemetry: [
                { key: 'HORIZONTAL', val: `${tr.a} km` },
                { key: 'VERTICAL', val: `${tr.b} km` },
                { key: 'ÂNGULO', val: '90°' }
              ],
              question: `RESGATE APOLLO 13! A nave-mãe está a <strong>${tr.a} km</strong> na horizontal e <strong>${tr.b} km</strong> acima na vertical (triângulo retângulo). Qual é a <strong>distância direta (em km)</strong> até ela?`,
              hint: `Fórmula de Katherine (Pitágoras): d² = ${tr.a}² + ${tr.b}². Calcule a soma e extraia a raiz quadrada exata!`
            };
          }
          const fc = pickRandom([
            { vm: 18, vRel: 20, t: 7 },
            { vm: 16, vRel: 24, t: 5 },
            { vm: 22, vRel: 25, t: 6 },
            { vm: 15, vRel: 25, t: 4 },
            { vm: 21, vRel: 30, t: 4 }
          ]);
          const distance = fc.vRel * fc.t;
          return {
            code: 'PROG 62 • RESGATE FINAL',
            unit: 'km/min',
            answer: fc.vm + fc.vRel,
            telemetry: [
              { key: 'DISTÂNCIA', val: `${distance} km` },
              { key: 'VEL. NAVE-MÃE', val: `${fc.vm} km/min` },
              { key: 'TEMPO DE O₂', val: `${fc.t} min` }
            ],
            question: `MANOBRA FINAL! A Apollo 13 está <strong>${distance} km</strong> à frente afastando-se a <strong>${fc.vm} km/min</strong>. Para acoplar em <strong>${fc.t} minutos</strong>, qual <strong>velocidade (em km/min)</strong> o Eagle precisa atingir?`,
            hint: `Fórmula de Katherine: 1º) Faça ${distance} ÷ ${fc.t}. 2º) Some o resultado à velocidade da nave-mãe (+ ${fc.vm}).`
          };
        }

        // MODO DIFÍCIL
        if (level === 1 && stageInLevel === 1) {
          if (Math.random() < 0.6) {
            const v0 = pickRandom([6, 8, 10, 12]);
            const a = pickRandom([2, 4, 6]);
            const t = pickRandom([4, 5, 6]);
            return {
              code: 'PROG 71 • CINEMÁTICA MRUV',
              unit: 'METROS (m)',
              answer: v0 * t + (a * t * t) / 2,
              telemetry: [
                { key: 'VEL. INICIAL v₀', val: `${v0} m/s` },
                { key: 'ACELERAÇÃO a', val: `${a} m/s²` },
                { key: 'TEMPO t', val: `${t} s` }
              ],
              question: `Em MRUV, o Eagle parte com <strong>v₀ = ${v0} m/s</strong> e aceleração constante <strong>a = ${a} m/s²</strong> durante <strong>t = ${t} s</strong>. Qual é o deslocamento <strong>Δs (em metros)</strong>?`,
              hint: `Fórmula de Katherine: Δs = v₀·t + (a·t²) ÷ 2. Substitua v₀ = ${v0}, a = ${a} e t = ${t}.`
            };
          }
          const v0 = pickRandom([14, 18, 22, 26, 30]);
          const a = pickRandom([3, 4, 5, 6]);
          const t = pickRandom([5, 6, 8, 9]);
          return {
            code: 'PROG 71 • VELOCIDADE MRUV',
            unit: 'm/s',
            answer: v0 + a * t,
            telemetry: [
              { key: 'VEL. INICIAL v₀', val: `${v0} m/s` },
              { key: 'ACELERAÇÃO a', val: `${a} m/s²` },
              { key: 'TEMPO t', val: `${t} s` }
            ],
            question: `O motor acelera o Eagle a <strong>a = ${a} m/s²</strong> partindo de <strong>v₀ = ${v0} m/s</strong> por <strong>t = ${t} s</strong>. Qual será a velocidade final <strong>v (em m/s)</strong>?`,
            hint: `Fórmula de Katherine: v = v₀ + a·t.`
          };
        }
        if (level === 1 && stageInLevel === 2) {
          const tc = pickRandom([
            { v0: 6, a: 2, ds: 16, v: 10 },
            { v0: 8, a: 2, ds: 20, v: 12 },
            { v0: 9, a: 4, ds: 18, v: 15 },
            { v0: 12, a: 3, ds: 30, v: 18 },
            { v0: 10, a: 3, ds: 50, v: 20 },
            { v0: 15, a: 5, ds: 40, v: 25 }
          ]);
          return {
            code: 'PROG 72 • TORRICELLI',
            unit: 'm/s',
            answer: tc.v,
            telemetry: [
              { key: 'VEL. INICIAL v₀', val: `${tc.v0} m/s` },
              { key: 'ACELERAÇÃO a', val: `${tc.a} m/s²` },
              { key: 'DESLOCAMENTO Δs', val: `${tc.ds} m` }
            ],
            question: `Pela Equação de Torricelli, o Eagle acelera a <strong>a = ${tc.a} m/s²</strong> por <strong>Δs = ${tc.ds} m</strong> partindo de <strong>v₀ = ${tc.v0} m/s</strong>. Qual será a velocidade final <strong>v (em m/s)</strong>?`,
            hint: `Fórmula de Katherine: v² = v₀² + 2·a·Δs. Calcule ${tc.v0}² + 2·${tc.a}·${tc.ds} e tire a raiz quadrada!`
          };
        }
        if (level === 2 && stageInLevel === 1) {
          if (Math.random() < 0.5) {
            const mod = pickRandom([36, 48, 54, 68, 76, 84, 96]);
            return {
              code: 'PROG 81 • VETOR EMPUXO',
              unit: 'm/s',
              answer: mod / 2,
              telemetry: [
                { key: 'MÓDULO |V|', val: `${mod} m/s` },
                { key: 'ÂNGULO θ', val: '30°' },
                { key: 'SEN 30°', val: '0,5' }
              ],
              question: `O vetor velocidade tem módulo <strong>${mod} m/s</strong> inclinado a <strong>30°</strong> com o horizonte (<strong>sen 30° = 0,5</strong>). Qual é a componente vertical <strong>Vy (em m/s)</strong>?`,
              hint: `Fórmula de Katherine: Vy = |V| · sen(30°) = ${mod} × 0,5.`
            };
          }
          const mod = pickRandom([42, 56, 64, 74, 88, 92, 108]);
          return {
            code: 'PROG 81 • VETOR ORBITAL',
            unit: 'm/s',
            answer: mod / 2,
            telemetry: [
              { key: 'MÓDULO |V|', val: `${mod} m/s` },
              { key: 'ÂNGULO θ', val: '60°' },
              { key: 'COS 60°', val: '0,5' }
            ],
            question: `O vetor de aproximação tem módulo <strong>${mod} m/s</strong> formando <strong>60°</strong> com a tangente orbital (<strong>cos 60° = 0,5</strong>). Qual é a componente horizontal <strong>Vx (em m/s)</strong>?`,
            hint: `Fórmula de Katherine: Vx = |V| · cos(60°) = ${mod} × 0,5.`
          };
        }
        if (level === 2 && stageInLevel === 2) {
          if (Math.random() < 0.55) {
            const k = pickRandom([1, 2, 3]);
            const xv = pickRandom([5, 6, 7, 8, 9, 10, 12]);
            const b = 2 * k * xv;
            const c = pickRandom([12, 15, 20, 25]);
            const aTerm = k === 1 ? '-t²' : `-${k}t²`;
            return {
              code: 'PROG 82 • ÁPICE PARABÓLICO',
              unit: 'SEGUNDOS (s)',
              answer: xv,
              telemetry: [
                { key: 'FUNÇÃO h(t)', val: `${aTerm}+${b}t+${c}` },
                { key: 'COEF. a', val: `-${k}` },
                { key: 'COEF. b', val: `+${b}` }
              ],
              question: `A altitude parabólica segue <strong>h(t) = ${aTerm} + ${b}t + ${c}</strong>. Em qual instante <strong>t (em segundos)</strong> o Eagle atinge o vértice (ponto mais alto)?`,
              hint: `Fórmula de Katherine: xv = −b ÷ (2·a). Com a = −${k} e b = ${b}, calcule −${b} ÷ (2 × (−${k})).`
            };
          }
          const lc = pickRandom([
            { base: 2, p: 32, mult: 6, ans: 30 },
            { base: 2, p: 64, mult: 5, ans: 30 },
            { base: 2, p: 128, mult: 4, ans: 28 },
            { base: 2, p: 256, mult: 3, ans: 24 },
            { base: 10, p: 1000, mult: 10, ans: 30 },
            { base: 10, p: 10000, mult: 10, ans: 40 }
          ]);
          return {
            code: 'PROG 82 • GANHO LOGARÍTMICO',
            unit: 'DECIBÉIS (dB)',
            answer: lc.ans,
            telemetry: [
              { key: 'FÓRMULA', val: `${lc.mult}·log${lc.base === 2 ? '₂' : '₁₀'}(P)` },
              { key: 'POTÊNCIA P', val: `${lc.p}` },
              { key: 'BASE LOG', val: `Base ${lc.base}` }
            ],
            question: `O ganho da antena segue <strong>G = ${lc.mult} · log<sub>${lc.base}</sub>(P)</strong>. Para <strong>P = ${lc.p}</strong>, qual é o ganho <strong>G (em dB)</strong>?`,
            hint: `Fórmula de Katherine: Descubra o expoente que faz ${lc.base} virar ${lc.p} e multiplique por ${lc.mult}.`
          };
        }
        if (level === 3 && stageInLevel === 1) {
          if (Math.random() < 0.55) {
            const mc = pickRandom([
              { m1: 4, v1: 20, m2: 6, v2: 10, vf: 14 },
              { m1: 3, v1: 24, m2: 5, v2: 8, vf: 14 },
              { m1: 4, v1: 25, m2: 4, v2: 11, vf: 18 },
              { m1: 5, v1: 22, m2: 5, v2: 12, vf: 17 },
              { m1: 6, v1: 30, m2: 4, v2: 15, vf: 24 }
            ]);
            return {
              code: 'PROG 91 • MOMENTO LINEAR',
              unit: 'm/s',
              answer: mc.vf,
              telemetry: [
                { key: 'EAGLE (m₁, v₁)', val: `${mc.m1}t • ${mc.v1}m/s` },
                { key: 'NAVE (m₂, v₂)', val: `${mc.m2}t • ${mc.v2}m/s` },
                { key: 'SISTEMA', val: 'ISOLADO' }
              ],
              question: `RESGATE APOLLO 13! O Eagle (<strong>${mc.m1} t</strong> a <strong>${mc.v1} m/s</strong>) acopla ao Módulo (<strong>${mc.m2} t</strong> a <strong>${mc.v2} m/s</strong>). Pela Conservação do Momento Linear, qual será a velocidade conjunta <strong>vf (em m/s)</strong>?`,
              hint: `Fórmula de Katherine: vf = (m₁·v₁ + m₂·v₂) ÷ (m₁ + m₂).`
            };
          }
          const kc = pickRandom([
            { m: 4, v: 6, ans: 72 },
            { m: 6, v: 5, ans: 75 },
            { m: 8, v: 6, ans: 144 },
            { m: 4, v: 9, ans: 162 },
            { m: 10, v: 6, ans: 180 },
            { m: 6, v: 8, ans: 192 }
          ]);
          return {
            code: 'PROG 91 • ENERGIA CINÉTICA',
            unit: 'QUILOJOULES (kJ)',
            answer: kc.ans,
            telemetry: [
              { key: 'MASSA m', val: `${kc.m} t` },
              { key: 'VELOCIDADE v', val: `${kc.v} m/s` },
              { key: 'FÓRMULA', val: 'm·v² / 2' }
            ],
            question: `RESGATE APOLLO 13! Calcule a Energia Cinética (em kJ) de um módulo de <strong>m = ${kc.m} t</strong> a <strong>v = ${kc.v} m/s</strong> usando <strong>Ec = m·v² / 2</strong>.`,
            hint: `Fórmula de Katherine: Eleve ${kc.v} ao quadrado, multiplique por ${kc.m} e divida por 2.`
          };
        }
        if (Math.random() < 0.6) {
          const ct = pickRandom([
            { a: 3, b: 8, c: 7 },
            { a: 5, b: 8, c: 7 },
            { a: 6, b: 16, c: 14 },
            { a: 10, b: 16, c: 14 },
            { a: 7, b: 15, c: 13 },
            { a: 8, b: 15, c: 13 }
          ]);
          return {
            code: 'PROG 92 • LEI DOS COSSENOS',
            unit: 'QUILÔMETROS (km)',
            answer: ct.c,
            telemetry: [
              { key: 'LADO a', val: `${ct.a} km` },
              { key: 'LADO b', val: `${ct.b} km` },
              { key: 'ÂNGULO θ', val: '60° (cos=0,5)' }
            ],
            question: `MANOBRA FINAL! As naves estão a <strong>a = ${ct.a} km</strong> e <strong>b = ${ct.b} km</strong> de uma sonda, formando <strong>60°</strong> entre si (<strong>cos 60° = 0,5</strong>). Pela Lei dos Cossenos, qual é a <strong>distância c (em km)</strong> entre elas?`,
            hint: `Fórmula de Katherine: c² = a² + b² − a·b (pois 2·cos 60° = 1). Calcule ${ct.a}² + ${ct.b}² − (${ct.a}×${ct.b}) e tire a raiz!`
          };
        }
        const bc = pickRandom([
          { v0: 20, a: 4, ds: 50 },
          { v0: 18, a: 3, ds: 54 },
          { v0: 28, a: 7, ds: 56 },
          { v0: 30, a: 5, ds: 90 },
          { v0: 24, a: 3, ds: 96 }
        ]);
        return {
          code: 'PROG 92 • FRENAGEM FINAL',
          unit: 'METROS (m)',
          answer: bc.ds,
          telemetry: [
            { key: 'VEL. INICIAL v₀', val: `${bc.v0} m/s` },
            { key: 'DESACEL. |a|', val: `${bc.a} m/s²` },
            { key: 'VEL. FINAL v', val: '0 m/s' }
          ],
          question: `MANOBRA FINAL! O Eagle se aproxima a <strong>v₀ = ${bc.v0} m/s</strong> e freia com desaceleração de <strong>${bc.a} m/s²</strong> até <strong>v = 0</strong>. A que <strong>distância Δs (em metros)</strong> deve iniciar a frenagem?`,
          hint: `Fórmula de Katherine: Δs = v₀² ÷ (2·a) = ${bc.v0}² ÷ (2 × ${bc.a}).`
        };
      }

      /* =====================================================================
         4. ESTADO CENTRAL DO JOGO (ACOPLAMENTO + RETORNO MANUAL À TERRA)
         ===================================================================== */
      const state = {
        mode: 'facil',
        pendingMode: 'facil',
        // Fases: START, PLAYING, PAUSED_MODE, ANIMATING_SUCCESS, ANIMATING_FAIL, DOCKED_HOLD, LEVEL_MODAL, RETURN_FLIGHT, EARTH_LANDING, GAME_OVER, VICTORY
        phase: 'START',
        phaseBeforePause: 'PLAYING',
        level: 1,
        stageInLevel: 1,
        nextActionAfterLevelModal: 'NEXT_LEVEL', // 'NEXT_LEVEL' | 'START_RETURN'
        totalStagesCompleted: 0,
        oxygen: 100,
        fuel: 100,
        score: 0,
        totalAttempts: 0,
        correctAttempts: 0,

        // Sistema de Estrelas (3 por nível + 3 no Retorno à Terra = 12 máx)
        levelErrors: 0,
        levelHintsUsed: 0,
        starsByPhase: { 1: 0, 2: 0, 3: 0, return: 0 },

        inputStr: '',
        currentProblem: null,
        hintOpen: false,

        // Estado da Animação Orbital (Acoplamento)
        time: 0,
        orbitPhase: 0.35,
        orbitDir: 1,
        animTimer: 0,
        animDuration: 2.15,
        animType: null,
        dockedHoldTimer: 0,
        toastTimeout: null,
        screenShake: 0,

        eaglePos: { x: 0, y: 0, angle: -Math.PI / 2 },
        eagleStart: { x: 0, y: 0 },
        columbiaPos: { x: 0, y: 0, angle: 0, dockX: 0, dockY: 0 },
        flightTrail: [],
        particles: [],
        stars: [],
        craters: [],

        // Estado da Missão de Pilotagem Manual: RETORNO À TERRA
        ret: {
          progress: 0,         // 0 (Lua) -> 1 (Terra)
          duration: 24,
          shipX: 160,
          shipY: 220,
          vx: 0,
          vy: 0,
          tilt: 0,
          shield: 100,
          turbo: 100,
          invuln: 0,
          hits: 0,
          bonusStars: 0,
          spawnTimer: 0,
          pickupTimer: 1.4,
          landingTimer: 0,
          asteroids: [],
          pickups: [],
          keys: { up: false, down: false, left: false, right: false, turbo: false },
          pointer: { active: false, x: 0, y: 0 }
        }
      };

      const audio = new NasaAudioEngine();

      /* =====================================================================
         5. REFERÊNCIAS DO DOM
         ===================================================================== */
      const dom = {
        appShell: document.getElementById('appShell'),
        hudModePill: document.getElementById('hudModePill'),
        hudLevelTag: document.getElementById('hudLevelTag'),
        gauge1Label: document.getElementById('gauge1Label'),
        gauge2Label: document.getElementById('gauge2Label'),
        o2ValueText: document.getElementById('o2ValueText'),
        o2FillBar: document.getElementById('o2FillBar'),
        fuelValueText: document.getElementById('fuelValueText'),
        fuelFillBar: document.getElementById('fuelFillBar'),
        hudStarsText: document.getElementById('hudStarsText'),
        scoreValueText: document.getElementById('scoreValueText'),
        modeSwitchBtn: document.getElementById('modeSwitchBtn'),
        muteToggleBtn: document.getElementById('muteToggleBtn'),
        muteIcon: document.getElementById('muteIcon'),
        muteLabel: document.getElementById('muteLabel'),

        radarDot: document.getElementById('radarDot'),
        radarHeaderLeft: document.getElementById('radarHeaderLeft'),
        radarHeaderRight: document.getElementById('radarHeaderRight'),
        canvasContainer: document.getElementById('canvasContainer'),
        canvas: document.getElementById('spaceCanvas'),
        canvasToast: document.getElementById('canvasToast'),

        lampComp: document.getElementById('lampComp'),
        lampUplink: document.getElementById('lampUplink'),
        lampO2: document.getElementById('lampO2'),
        lampTrack: document.getElementById('lampTrack'),

        calcPanelSection: document.getElementById('calcPanelSection'),
        flightPanelSection: document.getElementById('flightPanelSection'),

        missionCodeLabel: document.getElementById('missionCodeLabel'),
        missionStepLabel: document.getElementById('missionStepLabel'),
        telemetryGrid: document.getElementById('telemetryGrid'),
        questionText: document.getElementById('questionText'),
        visualAidBox: document.getElementById('visualAidBox'),
        visualAidLabel: document.getElementById('visualAidLabel'),
        visualAidCounter: document.getElementById('visualAidCounter'),
        beadsStage: document.getElementById('beadsStage'),
        hintToggleBtn: document.getElementById('hintToggleBtn'),
        hintBox: document.getElementById('hintBox'),
        inputUnitLabel: document.getElementById('inputUnitLabel'),
        inputDisplay: document.getElementById('inputDisplay'),
        dskyKeypad: document.getElementById('dskyKeypad'),
        igniteBtn: document.getElementById('igniteBtn'),

        // Controles de Pilotagem Manual (Retorno à Terra)
        flightDistVal: document.getElementById('flightDistVal'),
        flightShieldVal: document.getElementById('flightShieldVal'),
        flightBonusVal: document.getElementById('flightBonusVal'),
        flightPercentText: document.getElementById('flightPercentText'),
        flightProgressBar: document.getElementById('flightProgressBar'),
        flightDpad: document.getElementById('flightDpad'),
        flightTurboBtn: document.getElementById('flightTurboBtn'),

        // Modais
        startModal: document.getElementById('startModal'),
        startModeGrid: document.getElementById('startModeGrid'),
        startRoadmap: document.getElementById('startRoadmap'),
        startMissionBtn: document.getElementById('startMissionBtn'),

        modeModal: document.getElementById('modeModal'),
        pauseModeGrid: document.getElementById('pauseModeGrid'),
        pauseRoadmap: document.getElementById('pauseRoadmap'),
        resumeMissionBtn: document.getElementById('resumeMissionBtn'),
        applyModeBtn: document.getElementById('applyModeBtn'),

        levelModal: document.getElementById('levelModal'),
        levelModalCard: document.getElementById('levelModalCard'),
        levelModalKicker: document.getElementById('levelModalKicker'),
        levelModalTitle: document.getElementById('levelModalTitle'),
        levelStarsShowcase: document.getElementById('levelStarsShowcase'),
        levelStarsCaption: document.getElementById('levelStarsCaption'),
        levelModalDesc: document.getElementById('levelModalDesc'),
        lvlModalStarsTotal: document.getElementById('lvlModalStarsTotal'),
        lvlModalScore: document.getElementById('lvlModalScore'),
        lvlModalErrors: document.getElementById('lvlModalErrors'),
        levelModalTip: document.getElementById('levelModalTip'),
        continueLevelBtn: document.getElementById('continueLevelBtn'),

        gameOverModal: document.getElementById('gameOverModal'),
        gameOverTitle: document.getElementById('gameOverTitle'),
        gameOverReason: document.getElementById('gameOverReason'),
        goScoreVal: document.getElementById('goScoreVal'),
        goStarsVal: document.getElementById('goStarsVal'),
        goAccuracyVal: document.getElementById('goAccuracyVal'),
        goChangeModeBtn: document.getElementById('goChangeModeBtn'),
        retryLevelBtn: document.getElementById('retryLevelBtn'),
        restartFullBtn: document.getElementById('restartFullBtn'),

        victoryModal: document.getElementById('victoryModal'),
        victoryStarsShowcase: document.getElementById('victoryStarsShowcase'),
        victoryStarsCaption: document.getElementById('victoryStarsCaption'),
        victorySummaryText: document.getElementById('victorySummaryText'),
        victoryMedalIcon: document.getElementById('victoryMedalIcon'),
        victoryMedalTitle: document.getElementById('victoryMedalTitle'),
        victoryMedalSub: document.getElementById('victoryMedalSub'),
        vicScoreVal: document.getElementById('vicScoreVal'),
        vicStarsVal: document.getElementById('vicStarsVal'),
        vicShieldVal: document.getElementById('vicShieldVal'),
        vicChangeModeBtn: document.getElementById('vicChangeModeBtn'),
        replayReturnBtn: document.getElementById('replayReturnBtn'),
        playAgainBtn: document.getElementById('playAgainBtn')
      };

      const ctx = dom.canvas.getContext('2d');
      let canvasWidth = 800;
      let canvasHeight = 520;

      /* =====================================================================
         6. AUXILIARES DE ESTRELAS, PAINÉIS E INTERFACE
         ===================================================================== */
      function getTotalStars() {
        return (
          (state.starsByPhase[1] || 0) +
          (state.starsByPhase[2] || 0) +
          (state.starsByPhase[3] || 0) +
          (state.starsByPhase.return || 0)
        );
      }

      function calculateLevelStars(errors, hints) {
        if (errors === 0 && hints <= 1) return 3;
        if (errors <= 2) return 2;
        return 1;
      }

      function calculateReturnStars(shield, hits) {
        if (hits === 0 || shield >= 80) return 3;
        if (shield >= 45) return 2;
        return 1;
      }

      function animateStarsShowcase(containerEl, earnedCount) {
        const slots = containerEl.querySelectorAll('.star-slot');
        slots.forEach((slot) => slot.classList.remove('earned'));
        for (let i = 1; i <= earnedCount; i++) {
          setTimeout(() => {
            const slot = containerEl.querySelector(`.star-slot[data-star="${i}"]`);
            if (slot) {
              slot.classList.add('earned');
              audio.playStarChime(i);
            }
          }, 190 * i);
        }
      }

      function setPanelMode(isFlightMode) {
        dom.calcPanelSection.classList.toggle('hidden', isFlightMode);
        dom.flightPanelSection.classList.toggle('hidden', !isFlightMode);
      }

      function renderRoadmap(containerEl, modeKey) {
        const meta = MODE_META[modeKey];
        containerEl.innerHTML = '';
        meta.roadmap.forEach((item) => {
          const div = document.createElement('div');
          div.className = item.earth ? 'roadmap-step earth-step' : 'roadmap-step';
          div.innerHTML = `<b>${item.title}</b><span>${item.desc}</span>`;
          containerEl.appendChild(div);
        });
      }

      function syncModeGridSelection(gridEl, selectedMode) {
        const cards = gridEl.querySelectorAll('.mode-card');
        cards.forEach((card) => {
          card.classList.toggle('selected', card.dataset.mode === selectedMode);
        });
      }

      function showToast(message, type = 'info', durationMs = 2800) {
        if (state.toastTimeout) clearTimeout(state.toastTimeout);
        dom.canvasToast.textContent = message;
        dom.canvasToast.className = `canvas-toast ${type} visible`;
        if (durationMs > 0) {
          state.toastTimeout = setTimeout(() => {
            dom.canvasToast.classList.remove('visible');
          }, durationMs);
        }
      }

      function hideToast() {
        if (state.toastTimeout) clearTimeout(state.toastTimeout);
        dom.canvasToast.classList.remove('visible');
      }

      function renderVisualAid(visualAid) {
        dom.beadsStage.innerHTML = '';
        if (!visualAid) {
          dom.visualAidBox.classList.remove('active');
          return;
        }

        dom.visualAidBox.classList.add('active');
        dom.visualAidCounter.textContent = 'MARCADAS: 0';

        const updateCountedLabel = () => {
          const count = dom.beadsStage.querySelectorAll('.bead.counted').length;
          dom.visualAidCounter.textContent = `MARCADAS: ${count}`;
        };

        const createBead = (num, cssClass, clickable = true) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `bead ${cssClass}`;
          btn.textContent = String(num);
          if (clickable) {
            btn.addEventListener('click', () => {
              btn.classList.toggle('counted');
              audio.playKeyBeep(btn.classList.contains('counted') ? 1040 : 680);
              updateCountedLabel();
            });
          } else {
            btn.disabled = true;
            btn.setAttribute('aria-label', `Bolinha ${num} removida`);
          }
          return btn;
        };

        if (visualAid.type === 'add') {
          dom.visualAidLabel.textContent = 'CONTE TODAS AS BOLINHAS (TOQUE PARA MARCAR)';
          const grpA = document.createElement('div');
          grpA.className = 'beads-group';
          for (let i = 1; i <= visualAid.a; i++) grpA.appendChild(createBead(i, 'group-a', true));

          const op = document.createElement('span');
          op.className = 'beads-op';
          op.textContent = '+';

          const grpB = document.createElement('div');
          grpB.className = 'beads-group';
          for (let i = 1; i <= visualAid.b; i++) grpB.appendChild(createBead(i, 'group-b', true));

          dom.beadsStage.appendChild(grpA);
          dom.beadsStage.appendChild(op);
          dom.beadsStage.appendChild(grpB);
        } else if (visualAid.type === 'sub') {
          dom.visualAidLabel.textContent = 'CONTE AS BOLINHAS VERDES QUE SOBRARAM';
          const grp = document.createElement('div');
          grp.className = 'beads-group';
          const remain = visualAid.total - visualAid.remove;
          for (let i = 1; i <= visualAid.total; i++) {
            if (i <= remain) grp.appendChild(createBead(i, 'group-a', true));
            else grp.appendChild(createBead(i, 'crossed', false));
          }
          dom.beadsStage.appendChild(grp);
        }
      }

      function updateHUD() {
        const meta = MODE_META[state.mode];
        const isFlight = state.phase === 'RETURN_FLIGHT' || state.phase === 'EARTH_LANDING' ||
          (state.phase === 'PAUSED_MODE' && (state.phaseBeforePause === 'RETURN_FLIGHT' || state.phaseBeforePause === 'EARTH_LANDING'));

        dom.hudModePill.textContent = meta.pillText;
        dom.hudModePill.className = `mode-pill ${meta.pillClass}`;
        dom.hudStarsText.textContent = `⭐ ${getTotalStars()}/12`;
        dom.scoreValueText.textContent = String(state.score).padStart(4, '0');

        dom.appShell.classList.remove('emergency-mode', 'return-mode');
        dom.radarDot.classList.remove('emergency', 'earth');

        if (isFlight) {
          dom.appShell.classList.add('return-mode');
          dom.radarDot.classList.add('earth');
          dom.hudLevelTag.textContent = 'MISSÃO FINAL • LEVANDO A NAVE ACOPLADA PARA A TERRA 🌍';
          dom.radarHeaderLeft.textContent = 'PILOTAGEM MANUAL • RUMO AO PLANETA TERRA';
          dom.radarHeaderRight.textContent = 'NAVE: COLUMBIA + EAGLE';

          const shieldInt = Math.max(0, Math.ceil(state.ret.shield));
          const turboInt = Math.max(0, Math.ceil(state.ret.turbo));
          dom.gauge1Label.textContent = 'ESCUDO NAVE';
          dom.gauge2Label.textContent = 'TURBO MOTOR';
          dom.o2ValueText.textContent = `${shieldInt}%`;
          dom.fuelValueText.textContent = `${turboInt}%`;
          dom.o2FillBar.style.width = `${shieldInt}%`;
          dom.fuelFillBar.style.width = `${turboInt}%`;

          dom.o2FillBar.className = 'gauge-fill shield';
          dom.o2ValueText.className = 'gauge-value';
          if (shieldInt <= 30) {
            dom.o2FillBar.classList.add('danger');
            dom.o2ValueText.classList.add('danger');
            dom.lampO2.className = 'lamp active-red';
          } else if (shieldInt <= 60) {
            dom.o2FillBar.classList.add('warn');
            dom.o2ValueText.classList.add('warn');
            dom.lampO2.className = 'lamp active-amber';
          } else {
            dom.lampO2.className = 'lamp active-blue';
          }

          dom.fuelFillBar.className = 'gauge-fill fuel';
          dom.fuelValueText.className = 'gauge-value';

          // Atualiza telemetria do painel de voo
          const kmLeft = Math.max(0, Math.round((1 - state.ret.progress) * 384000));
          dom.flightDistVal.textContent = `${kmLeft.toLocaleString('pt-BR')} km`;
          dom.flightShieldVal.textContent = `${shieldInt}%`;
          dom.flightBonusVal.textContent = `${state.ret.bonusStars}`;
          const pct = Math.min(100, Math.round(state.ret.progress * 100));
          dom.flightPercentText.textContent = `${pct}% DO TRAJETO`;
          dom.flightProgressBar.style.width = `${pct}%`;
          return;
        }

        // Modo Cálculo Orbital
        const lvl = LEVEL_BASE[state.level];
        const globalStep = (state.level - 1) * 2 + state.stageInLevel;
        const o2Int = Math.max(0, Math.ceil(state.oxygen));
        const fuelInt = Math.max(0, Math.ceil(state.fuel));
        const isO2Stable = meta.o2Drain[state.level] === 0;

        dom.hudLevelTag.textContent = `NÍVEL ${state.level} • ETAPA ${globalStep}/6 — ${lvl.shortTag}`;
        dom.gauge1Label.textContent = 'OXIGÊNIO (O₂)';
        dom.gauge2Label.textContent = 'COMBUSTÍVEL';
        dom.o2ValueText.textContent = isO2Stable ? `${o2Int}% (ESTÁVEL)` : `${o2Int}%`;
        dom.fuelValueText.textContent = `${fuelInt}%`;
        dom.o2FillBar.style.width = `${Math.max(0, Math.min(100, state.oxygen))}%`;
        dom.fuelFillBar.style.width = `${Math.max(0, Math.min(100, state.fuel))}%`;

        dom.o2FillBar.className = 'gauge-fill o2';
        dom.o2ValueText.className = 'gauge-value';
        if (state.oxygen <= 25) {
          dom.o2FillBar.classList.add('danger');
          dom.o2ValueText.classList.add('danger');
          dom.lampO2.className = 'lamp active-red';
        } else if (state.oxygen <= 50) {
          dom.o2FillBar.classList.add('warn');
          dom.o2ValueText.classList.add('warn');
          dom.lampO2.className = 'lamp active-amber';
        } else {
          if (isO2Stable) dom.o2ValueText.classList.add('stable');
          dom.lampO2.className = 'lamp';
        }

        dom.fuelFillBar.className = 'gauge-fill fuel';
        dom.fuelValueText.className = 'gauge-value';
        if (state.fuel <= 25) {
          dom.fuelFillBar.classList.add('danger');
          dom.fuelValueText.classList.add('danger');
        } else if (state.fuel <= 50) {
          dom.fuelFillBar.classList.add('warn');
          dom.fuelValueText.classList.add('warn');
        }

        if (lvl.emergency) {
          dom.appShell.classList.add('emergency-mode');
          dom.radarDot.classList.add('emergency');
          dom.radarHeaderLeft.textContent = 'ALERTA APOLLO 13 • ÓRBITA INSTÁVEL';
          dom.radarHeaderRight.textContent = 'RESGATE EM CURSO';
        } else {
          dom.radarHeaderLeft.textContent = 'RADAR LOR • APOLLO GUIDANCE';
          dom.radarHeaderRight.textContent = 'ALVO: MÓDULO COLUMBIA';
        }
      }

      function updateInputDisplay() {
        if (!state.inputStr) {
          dom.inputDisplay.textContent = '000';
          dom.inputDisplay.classList.add('placeholder');
        } else {
          dom.inputDisplay.textContent = state.inputStr;
          dom.inputDisplay.classList.remove('placeholder');
        }
      }

      function setControlsEnabled(enabled) {
        dom.igniteBtn.disabled = !enabled;
        const keys = dom.dskyKeypad.querySelectorAll('.key-btn');
        keys.forEach((btn) => { btn.disabled = !enabled; });
      }

      function renderMissionPanel(problem) {
        const globalStep = (state.level - 1) * 2 + state.stageInLevel;
        dom.missionCodeLabel.textContent = problem.code;
        dom.missionStepLabel.textContent = `ETAPA ${globalStep}/6`;
        dom.inputUnitLabel.textContent = `UNIDADE: ${problem.unit}`;
        dom.questionText.innerHTML = problem.question;
        dom.hintBox.textContent = problem.hint;

        state.hintOpen = false;
        dom.hintBox.classList.remove('open');
        dom.hintToggleBtn.textContent = '💡 FÓRMULA DE KATHERINE';

        dom.telemetryGrid.innerHTML = '';
        problem.telemetry.slice(0, 3).forEach((item) => {
          const card = document.createElement('div');
          card.className = 'telemetry-item';
          card.innerHTML = `<span class="telemetry-key">${item.key}</span><span class="telemetry-val">${item.val}</span>`;
          dom.telemetryGrid.appendChild(card);
        });

        renderVisualAid(problem.visualAid || null);

        dom.lampUplink.className = 'lamp active-amber';
        setTimeout(() => { dom.lampUplink.className = 'lamp active-green'; }, 420);
      }

      /* =====================================================================
         7. FLUXO DA CAMPANHA (CÁLCULOS -> PARABÉNS/ESTRELAS -> RETORNO À TERRA)
         ===================================================================== */
      function resetEagleToLaunchpad() {
        const startX = canvasWidth * 0.5;
        const startY = canvasHeight * 0.77;
        state.eagleStart.x = startX;
        state.eagleStart.y = startY;
        state.eaglePos.x = startX;
        state.eaglePos.y = startY;
        state.eaglePos.angle = -Math.PI / 2;
        state.flightTrail = [];
      }

      function clearFlightInputs() {
        state.ret.keys = { up: false, down: false, left: false, right: false, turbo: false };
        state.ret.pointer.active = false;
        dom.flightDpad.querySelectorAll('.dpad-btn').forEach((b) => b.classList.remove('pressed'));
        dom.flightTurboBtn.classList.remove('pressed');
      }

      function closeAllModals() {
        dom.startModal.classList.remove('open');
        dom.modeModal.classList.remove('open');
        dom.levelModal.classList.remove('open');
        dom.gameOverModal.classList.remove('open');
        dom.victoryModal.classList.remove('open');
      }

      function loadStage(level, stageInLevel, refillAll = false) {
        setPanelMode(false);
        state.level = level;
        state.stageInLevel = stageInLevel;
        if (stageInLevel === 1) {
          state.levelErrors = 0;
          state.levelHintsUsed = 0;
        }
        state.inputStr = '';
        state.animType = null;
        state.animTimer = 0;

        if (refillAll) {
          state.oxygen = 100;
          state.fuel = 100;
        } else {
          state.oxygen = Math.min(100, state.oxygen + 30);
          state.fuel = Math.min(100, state.fuel + 25);
        }

        state.currentProblem = generateMissionProblem(state.mode, level, stageInLevel);
        renderMissionPanel(state.currentProblem);
        updateInputDisplay();
        resetEagleToLaunchpad();

        dom.lampTrack.className = 'lamp';
        dom.lampComp.className = 'lamp active-green';

        state.phase = 'PLAYING';
        setControlsEnabled(true);
        updateHUD();
        audio.playQuindarBeep(true);
      }

      function startNewCampaign(chosenMode = state.mode) {
        state.mode = chosenMode;
        state.pendingMode = chosenMode;
        closeAllModals();
        hideToast();
        clearFlightInputs();

        state.score = 0;
        state.totalAttempts = 0;
        state.correctAttempts = 0;
        state.totalStagesCompleted = 0;
        state.starsByPhase = { 1: 0, 2: 0, 3: 0, return: 0 };
        state.ret.shield = 100;
        state.particles = [];
        loadStage(1, 1, true);
        showToast(`MISSÃO INICIADA • ${MODE_META[state.mode].pillText}`, 'info', 2500);
      }

      /** Inicia a missão interativa de levar a nave acoplada até o Planeta Terra! */
      function startReturnToEarthMission() {
        closeAllModals();
        hideToast();
        clearFlightInputs();
        setPanelMode(true);

        const cfg = MODE_META[state.mode].returnConfig;
        state.ret.progress = 0;
        state.ret.duration = cfg.duration;
        state.ret.shipX = canvasWidth * 0.22;
        state.ret.shipY = canvasHeight * 0.5;
        state.ret.vx = 0;
        state.ret.vy = 0;
        state.ret.tilt = 0;
        state.ret.shield = 100;
        state.ret.turbo = 100;
        state.ret.invuln = 1.0;
        state.ret.hits = 0;
        state.ret.bonusStars = 0;
        state.ret.spawnTimer = 0.85;
        state.ret.pickupTimer = 1.6;
        state.ret.landingTimer = 0;
        state.ret.asteroids = [];
        state.ret.pickups = [];
        state.particles = [];

        dom.lampComp.className = 'lamp active-blue';
        dom.lampUplink.className = 'lamp active-blue';
        dom.lampTrack.className = 'lamp active-green';

        state.phase = 'RETURN_FLIGHT';
        updateHUD();
        audio.playThrusterBurn(1.0);
        showToast('🌍 NAVE ACOPLADA! CONTROLE MANUAL ATIVO — LEVE OS ASTRONAUTAS PARA A TERRA!', 'earth', 3400);
      }

      function retryCurrentPhase() {
        closeAllModals();
        hideToast();
        state.particles = [];
        if (state.phaseBeforePause === 'RETURN_FLIGHT' || state.ret.shield <= 0) {
          startReturnToEarthMission();
          return;
        }
        state.totalStagesCompleted = (state.level - 1) * 2;
        loadStage(state.level, 1, true);
        showToast(`NÍVEL ${state.level} REINICIADO — TANQUES REABASTECIDOS!`, 'info', 2400);
      }

      function openModeSwitchModal() {
        if (state.phase === 'START') return;
        audio.playKeyBeep(880);
        if (state.phase !== 'PAUSED_MODE') {
          state.phaseBeforePause = state.phase;
        }
        clearFlightInputs();
        state.phase = 'PAUSED_MODE';
        state.pendingMode = state.mode;
        setControlsEnabled(false);

        syncModeGridSelection(dom.pauseModeGrid, state.pendingMode);
        renderRoadmap(dom.pauseRoadmap, state.pendingMode);

        const canResume = ['PLAYING', 'ANIMATING_SUCCESS', 'ANIMATING_FAIL', 'DOCKED_HOLD', 'RETURN_FLIGHT'].includes(state.phaseBeforePause);
        dom.resumeMissionBtn.style.display = canResume ? '' : 'none';

        dom.gameOverModal.classList.remove('open');
        dom.victoryModal.classList.remove('open');
        dom.levelModal.classList.remove('open');
        dom.modeModal.classList.add('open');
      }

      function resumeFromModeModal() {
        dom.modeModal.classList.remove('open');
        state.phase = state.phaseBeforePause;
        setControlsEnabled(state.phase === 'PLAYING');
        audio.playKeyBeep(960);
      }

      /** Tela de PARABÉNS com sistema de 1 a 3 estrelas ao finalizar cada nível */
      function showLevelCongratulationsModal(completedLevel) {
        const meta = MODE_META[state.mode];
        const earned = calculateLevelStars(state.levelErrors, state.levelHintsUsed);
        state.starsByPhase[completedLevel] = Math.max(state.starsByPhase[completedLevel] || 0, earned);

        const starBonusPts = earned * 100;
        state.score += starBonusPts;

        state.phase = 'LEVEL_MODAL';
        setControlsEnabled(false);
        updateHUD();

        const isLastMathLevel = completedLevel === 3;
        state.nextActionAfterLevelModal = isLastMathLevel ? 'START_RETURN' : 'NEXT_LEVEL';

        dom.levelModalCard.classList.remove('alert-theme', 'gold-theme', 'earth-theme');
        if (isLastMathLevel) {
          dom.levelModalCard.classList.add('earth-theme');
          dom.levelModalKicker.textContent = '🎉 TODOS OS ACOPLAMENTOS CONCLUÍDOS!';
          dom.levelModalTitle.innerHTML = `Parabéns! Nível 3 Finalizado!<br /><span>Hora de Voltar para a Terra!</span>`;
          dom.levelModalDesc.textContent = `A nave Eagle e a nave-mãe estão totalmente acopladas e os astronautas estão a salvo a bordo! Agora tire a calculadora da frente: assuma o controle manual e pilote a nave acoplada de volta para o Planeta Terra!`;
          dom.levelModalTip.className = 'tribute-box earth-box';
          dom.levelModalTip.textContent = meta.levelNextTip[3];
          dom.continueLevelBtn.className = 'btn-primary earth';
          dom.continueLevelBtn.textContent = '🌍 ASSUMIR CONTROLE E VOLTAR PARA A TERRA';
        } else {
          const nextLvl = completedLevel + 1;
          dom.levelModalCard.classList.add(nextLvl === 3 ? 'alert-theme' : 'gold-theme');
          dom.levelModalKicker.textContent = `🎉 FASE ${completedLevel} CONCLUÍDA COM SUCESSO!`;
          dom.levelModalTitle.innerHTML = `Parabéns! Nível ${completedLevel} Finalizado!`;
          dom.levelModalDesc.textContent = `Você completou o Nível ${completedLevel} (${LEVEL_BASE[completedLevel].name}) e ganhou +${starBonusPts} pontos de bônus pelas estrelas!`;
          dom.levelModalTip.className = 'tribute-box';
          dom.levelModalTip.textContent = meta.levelNextTip[completedLevel];
          dom.continueLevelBtn.className = nextLvl === 3 ? 'btn-primary amber' : 'btn-primary';
          dom.continueLevelBtn.textContent = `🚀 AVANÇAR PARA O NÍVEL ${nextLvl}`;
        }

        const captions = {
          3: '3 DE 3 ESTRELAS • PRECISÃO PERFEITA DE KATHERINE!',
          2: '2 DE 3 ESTRELAS • ÓTIMO TRABALHO ORBITAL!',
          1: '1 DE 3 ESTRELAS • MISSÃO CUMPRIDA!'
        };
        dom.levelStarsCaption.textContent = captions[earned];
        dom.lvlModalStarsTotal.textContent = `⭐ ${getTotalStars()}/12`;
        dom.lvlModalScore.textContent = state.score;
        dom.lvlModalErrors.textContent = state.levelErrors;

        dom.levelModal.classList.add('open');
        animateStarsShowcase(dom.levelStarsShowcase, earned);
      }

      function triggerGameOver(reasonType) {
        state.phaseBeforePause = reasonType === 'SHIELD' ? 'RETURN_FLIGHT' : 'PLAYING';
        state.phase = 'GAME_OVER';
        setControlsEnabled(false);
        clearFlightInputs();
        audio.playErrorAlarm();

        const accuracy = state.totalAttempts > 0
          ? Math.round((state.correctAttempts / state.totalAttempts) * 100)
          : 100;

        if (reasonType === 'SHIELD') {
          dom.gameOverTitle.textContent = 'Escudo Danificado!';
          dom.gameOverReason.textContent = 'Os asteroides danificaram o escudo da nave acoplada na viagem de volta. Reparos concluídos — tente pilotar novamente até a Terra!';
          dom.retryLevelBtn.textContent = '🌍 TENTAR RETORNO À TERRA';
        } else if (reasonType === 'OXYGEN') {
          dom.gameOverTitle.textContent = 'Oxigênio Esgotado!';
          dom.gameOverReason.textContent = 'O tanque de oxigênio acabou antes do acoplamento. Recarregamos tudo para você tentar esta fase novamente!';
          dom.retryLevelBtn.textContent = 'TENTAR ESTE NÍVEL';
        } else {
          dom.gameOverTitle.textContent = 'Combustível Esgotado!';
          dom.gameOverReason.textContent = 'Os propulsores ficaram sem combustível. Tanques reabastecidos — vamos tentar novamente!';
          dom.retryLevelBtn.textContent = 'TENTAR ESTE NÍVEL';
        }

        dom.goScoreVal.textContent = state.score;
        dom.goStarsVal.textContent = `⭐ ${getTotalStars()}/12`;
        dom.goAccuracyVal.textContent = `${accuracy}%`;
        dom.gameOverModal.classList.add('open');
      }

      function triggerEarthVictory() {
        state.phase = 'VICTORY';
        setControlsEnabled(false);
        clearFlightInputs();

        const retStars = calculateReturnStars(state.ret.shield, state.ret.hits);
        state.starsByPhase.return = Math.max(state.starsByPhase.return || 0, retStars);
        const landingBonus = 400 + retStars * 150 + state.ret.bonusStars * 50;
        state.score += landingBonus;
        updateHUD();

        const meta = MODE_META[state.mode];
        dom.victoryMedalIcon.textContent = meta.medal.icon;
        dom.victoryMedalTitle.textContent = meta.medal.title;
        dom.victoryMedalSub.textContent = `${meta.titleName} • ${getTotalStars()} de 12 estrelas conquistadas`;

        dom.victoryStarsCaption.textContent = `RETORNO À TERRA: ${retStars} DE 3 ESTRELAS (+${landingBonus} PTS)`;
        dom.victorySummaryText.textContent = `Pouso perfeito no oceano da Terra! Você trouxe a nave acoplada (Columbia + Eagle) e toda a tripulação para casa coletando ${state.ret.bonusStars} estrelas bônus pelo caminho!`;

        dom.vicScoreVal.textContent = state.score;
        dom.vicStarsVal.textContent = `⭐ ${getTotalStars()}/12`;
        dom.vicShieldVal.textContent = `${Math.max(0, Math.ceil(state.ret.shield))}%`;

        dom.victoryModal.classList.add('open');
        audio.playEarthLandingFanfare();
        animateStarsShowcase(dom.victoryStarsShowcase, retStars);
      }

      /** Processa o disparo dos propulsores na fase de cálculo */
      function fireThrusters() {
        if (state.phase !== 'PLAYING') return;
        if (!state.inputStr) {
          audio.playErrorAlarm();
          showToast('DIGITE UM NÚMERO NO PAINEL ANTES DE ACIONAR!', 'error', 2100);
          return;
        }

        const userVal = parseInt(state.inputStr, 10);
        if (Number.isNaN(userVal)) return;

        const meta = MODE_META[state.mode];
        state.totalAttempts += 1;
        setControlsEnabled(false);
        state.flightTrail = [];
        state.animTimer = 0;

        const targetVal = state.currentProblem.answer;
        audio.ensureContext();

        if (userVal === targetVal) {
          state.correctAttempts += 1;
          state.fuel = Math.max(8, state.fuel - 14);
          state.animType = 'SUCCESS';
          state.animDuration = 2.15;
          state.phase = 'ANIMATING_SUCCESS';
          dom.lampComp.className = 'lamp active-amber';
          audio.playThrusterBurn(2.0);
          showToast('PROPULSORES ACIONADOS • TRAJETÓRIA PERFEITA CONFIRMADA!', 'info', 2000);
        } else {
          state.levelErrors += 1;
          state.fuel = Math.max(0, state.fuel - meta.fuelErrorCost);
          if (meta.o2Drain[state.level] > 0) {
            state.oxygen = Math.max(0, state.oxygen - meta.o2ErrorCost);
          }

          state.animType = userVal > targetVal ? 'OVERSHOOT' : 'UNDERSHOOT';
          state.animDuration = 1.85;
          state.phase = 'ANIMATING_FAIL';
          dom.lampComp.className = 'lamp active-red';
          audio.playThrusterBurn(1.3);

          const feedback = state.mode === 'facil'
            ? (userVal > targetVal
                ? 'QUASE LÁ! PASSOU UM POUQUINHO — TENTE UM NÚMERO MENOR!'
                : 'QUASE LÁ! FICOU CURTO — TENTE UM NÚMERO MAIOR!')
            : (userVal > targetVal
                ? 'TRAJETÓRIA LONGA DEMAIS (OVERSHOOT)! RECALCULE!'
                : 'IMPULSO CURTO DEMAIS (UNDERSHOOT)! RECALCULE!');
          showToast(feedback, 'error', 2600);
        }

        updateHUD();
      }

      function onDockingCompleted() {
        state.phase = 'DOCKED_HOLD';
        state.dockedHoldTimer = 0;
        state.totalStagesCompleted += 1;

        const meta = MODE_META[state.mode];
        const levelBase = state.level * 220;
        const o2Bonus = Math.round(state.oxygen * 2.5);
        const noHintBonus = state.hintOpen ? 0 : 70;
        const gained = Math.round((levelBase + o2Bonus + noHintBonus) * meta.scoreMultiplier);
        state.score += gained;

        dom.lampTrack.className = 'lamp active-green';
        dom.lampComp.className = 'lamp active-green';
        updateHUD();

        audio.playDockingSuccess();
        spawnDockingBurst(state.columbiaPos.dockX, state.columbiaPos.dockY);
        state.screenShake = 5;

        showToast(`ACOPLAMENTO CONCLUÍDO! ASTRONAUTAS A SALVO! (+${gained} PTS)`, 'success', 2700);
      }

      function advanceAfterDocking() {
        if (state.stageInLevel < 2) {
          loadStage(state.level, 2, false);
        } else {
          // Concluiu o nível inteiro (1, 2 ou 3) -> Parabéns com Estrelas!
          showLevelCongratulationsModal(state.level);
        }
      }

      /* =====================================================================
         8. EVENTOS DE INTERAÇÃO (DSKY, PILOTAGEM MANUAL, TECLADO E MODAIS)
         ===================================================================== */
      function handleKeyInput(key) {
        if (state.phase !== 'PLAYING') return;
        if (key === 'CLR') {
          state.inputStr = '';
          audio.playKeyBeep(540);
        } else if (key === 'DEL') {
          state.inputStr = state.inputStr.slice(0, -1);
          audio.playKeyBeep(640);
        } else if (/^[0-9]$/.test(key)) {
          if (state.inputStr.length < 4) {
            state.inputStr += key;
            audio.playKeyBeep(820 + parseInt(key, 10) * 32);
          }
        }
        updateInputDisplay();
      }

      dom.dskyKeypad.addEventListener('click', (e) => {
        const btn = e.target.closest('.key-btn');
        if (!btn || btn.disabled) return;
        handleKeyInput(btn.dataset.key);
      });

      dom.igniteBtn.addEventListener('click', fireThrusters);

      dom.hintToggleBtn.addEventListener('click', () => {
        if (state.phase !== 'PLAYING') return;
        if (!state.hintOpen) state.levelHintsUsed += 1;
        state.hintOpen = !state.hintOpen;
        dom.hintBox.classList.toggle('open', state.hintOpen);
        dom.hintToggleBtn.textContent = state.hintOpen
          ? '▼ OCULTAR FÓRMULA DE KATHERINE'
          : '💡 FÓRMULA DE KATHERINE';
        audio.playKeyBeep(1120);
      });

      dom.modeSwitchBtn.addEventListener('click', openModeSwitchModal);

      dom.muteToggleBtn.addEventListener('click', () => {
        const nextMute = !audio.muted;
        audio.setMuted(nextMute);
        dom.muteIcon.textContent = nextMute ? '🔇' : '🔊';
        dom.muteLabel.textContent = nextMute ? 'MUDO' : 'SOM';
        dom.muteToggleBtn.classList.toggle('muted', nextMute);
        if (!nextMute) audio.playKeyBeep(980);
      });

      // Botões D-PAD e Turbo para pilotagem manual (Pointer Events: Mouse + Toque)
      function bindHoldButton(el, keyName) {
        const press = (e) => {
          e.preventDefault();
          audio.ensureContext();
          state.ret.keys[keyName] = true;
          el.classList.add('pressed');
        };
        const release = (e) => {
          if (e) e.preventDefault();
          state.ret.keys[keyName] = false;
          el.classList.remove('pressed');
        };
        el.addEventListener('pointerdown', press);
        el.addEventListener('pointerup', release);
        el.addEventListener('pointerleave', release);
        el.addEventListener('pointercancel', release);
      }

      dom.flightDpad.querySelectorAll('.dpad-btn').forEach((btn) => {
        bindHoldButton(btn, btn.dataset.dir);
      });
      bindHoldButton(dom.flightTurboBtn, 'turbo');

      // Controle direto arrastando / tocando no Canvas durante o Retorno à Terra!
      function updateCanvasPointer(e) {
        const rect = dom.canvas.getBoundingClientRect();
        state.ret.pointer.x = e.clientX - rect.left;
        state.ret.pointer.y = e.clientY - rect.top;
      }

      dom.canvas.addEventListener('pointerdown', (e) => {
        if (state.phase !== 'RETURN_FLIGHT') return;
        e.preventDefault();
        audio.ensureContext();
        state.ret.pointer.active = true;
        updateCanvasPointer(e);
      });

      dom.canvas.addEventListener('pointermove', (e) => {
        if (state.phase !== 'RETURN_FLIGHT' || !state.ret.pointer.active) return;
        e.preventDefault();
        updateCanvasPointer(e);
      });

      window.addEventListener('pointerup', () => {
        state.ret.pointer.active = false;
      });
      window.addEventListener('pointercancel', () => {
        state.ret.pointer.active = false;
      });

      // Modais
      dom.startModeGrid.addEventListener('click', (e) => {
        const card = e.target.closest('.mode-card');
        if (!card) return;
        state.mode = card.dataset.mode;
        state.pendingMode = state.mode;
        syncModeGridSelection(dom.startModeGrid, state.mode);
        renderRoadmap(dom.startRoadmap, state.mode);
        updateHUD();
        audio.playKeyBeep(960);
      });

      dom.pauseModeGrid.addEventListener('click', (e) => {
        const card = e.target.closest('.mode-card');
        if (!card) return;
        state.pendingMode = card.dataset.mode;
        syncModeGridSelection(dom.pauseModeGrid, state.pendingMode);
        renderRoadmap(dom.pauseRoadmap, state.pendingMode);
        audio.playKeyBeep(960);
      });

      dom.startMissionBtn.addEventListener('click', () => startNewCampaign(state.mode));

      dom.resumeMissionBtn.addEventListener('click', resumeFromModeModal);
      dom.applyModeBtn.addEventListener('click', () => startNewCampaign(state.pendingMode));

      dom.continueLevelBtn.addEventListener('click', () => {
        dom.levelModal.classList.remove('open');
        if (state.nextActionAfterLevelModal === 'START_RETURN') {
          startReturnToEarthMission();
        } else {
          loadStage(state.level + 1, 1, true);
        }
      });

      dom.retryLevelBtn.addEventListener('click', retryCurrentPhase);
      dom.restartFullBtn.addEventListener('click', () => startNewCampaign(state.mode));
      dom.playAgainBtn.addEventListener('click', () => startNewCampaign(state.mode));
      dom.replayReturnBtn.addEventListener('click', startReturnToEarthMission);
      dom.goChangeModeBtn.addEventListener('click', openModeSwitchModal);
      dom.vicChangeModeBtn.addEventListener('click', openModeSwitchModal);

      // Teclado Físico (tanto para DSKY quanto para Pilotagem Manual!)
      window.addEventListener('keydown', (e) => {
        if (state.phase === 'RETURN_FLIGHT') {
          const k = e.key.toLowerCase();
          if (k === 'arrowup' || k === 'w') { e.preventDefault(); state.ret.keys.up = true; }
          else if (k === 'arrowdown' || k === 's') { e.preventDefault(); state.ret.keys.down = true; }
          else if (k === 'arrowleft' || k === 'a') { e.preventDefault(); state.ret.keys.left = true; }
          else if (k === 'arrowright' || k === 'd') { e.preventDefault(); state.ret.keys.right = true; }
          else if (e.code === 'Space' || k === 'shift') { e.preventDefault(); state.ret.keys.turbo = true; }
          return;
        }

        if (state.phase !== 'PLAYING') return;
        if (e.key >= '0' && e.key <= '9') {
          e.preventDefault();
          handleKeyInput(e.key);
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          handleKeyInput('DEL');
        } else if (e.key === 'Escape' || e.key === 'Delete') {
          e.preventDefault();
          handleKeyInput('CLR');
        } else if (e.key === 'Enter') {
          e.preventDefault();
          fireThrusters();
        }
      });

      window.addEventListener('keyup', (e) => {
        const k = e.key.toLowerCase();
        if (k === 'arrowup' || k === 'w') state.ret.keys.up = false;
        else if (k === 'arrowdown' || k === 's') state.ret.keys.down = false;
        else if (k === 'arrowleft' || k === 'a') state.ret.keys.left = false;
        else if (k === 'arrowright' || k === 'd') state.ret.keys.right = false;
        else if (e.code === 'Space' || k === 'shift') state.ret.keys.turbo = false;
      });

      /* =====================================================================
         9. ASSETS ESPACIAIS, FÍSICA DO ACOPLAMENTO E DO RETORNO À TERRA
         ===================================================================== */
      function initSpaceAssets() {
        state.stars = [];
        for (let i = 0; i < 145; i++) {
          state.stars.push({
            nx: Math.random(),
            ny: Math.random() * 0.96,
            r: Math.random() < 0.16 ? 1.85 : Math.random() * 1.15 + 0.35,
            layer: (i % 3) + 1,
            twinkleSpeed: 1.2 + Math.random() * 3.0,
            twinklePhase: Math.random() * Math.PI * 2,
            tint: Math.random() < 0.2 ? '#bfe2ff' : Math.random() < 0.12 ? '#ffe5b4' : '#ffffff'
          });
        }

        state.craters = [
          { angleOffset: -0.26, depth: 18, rx: 28, ry: 9 },
          { angleOffset: -0.14, depth: 34, rx: 42, ry: 13 },
          { angleOffset: -0.05, depth: 16, rx: 19, ry: 6 },
          { angleOffset: 0.06, depth: 30, rx: 35, ry: 11 },
          { angleOffset: 0.17, depth: 20, rx: 24, ry: 8 },
          { angleOffset: 0.27, depth: 38, rx: 46, ry: 14 },
          { angleOffset: -0.34, depth: 42, rx: 32, ry: 10 }
        ];
      }

      function resizeCanvas() {
        const rect = dom.canvasContainer.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvasWidth = Math.max(300, Math.floor(rect.width));
        canvasHeight = Math.max(240, Math.floor(rect.height));

        dom.canvas.width = Math.floor(canvasWidth * dpr);
        dom.canvas.height = Math.floor(canvasHeight * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (state.phase === 'START' || state.phase === 'PLAYING' || state.phase === 'LEVEL_MODAL') {
          resetEagleToLaunchpad();
        } else {
          state.eagleStart.x = canvasWidth * 0.5;
          state.eagleStart.y = canvasHeight * 0.77;
        }

        // Mantém nave de retorno dentro da área visível
        state.ret.shipX = Math.max(46, Math.min(canvasWidth - 60, state.ret.shipX));
        state.ret.shipY = Math.max(36, Math.min(canvasHeight - 36, state.ret.shipY));
      }

      function getOrbitPoint(u, timeSec = state.time) {
        const lvl = LEVEL_BASE[state.level];
        const marginX = canvasWidth * 0.11;
        const x = marginX + u * (canvasWidth - marginX * 2);
        const arch = Math.sin(u * Math.PI);
        const baseY = canvasHeight * 0.255 - arch * (canvasHeight * 0.085);
        const wobble = lvl.orbitWobble > 0
          ? Math.sin(timeSec * 3.1 + u * 8) * lvl.orbitWobble * 0.65
          : 0;
        return { x, y: baseY + wobble };
      }

      function updateColumbiaTransform() {
        const p = getOrbitPoint(state.orbitPhase, state.time);
        const eps = 0.012 * state.orbitDir;
        const pNext = getOrbitPoint(Math.max(0.01, Math.min(0.99, state.orbitPhase + eps)), state.time);
        const angle = Math.atan2(pNext.y - p.y, pNext.x - p.x);

        state.columbiaPos.x = p.x;
        state.columbiaPos.y = p.y;
        state.columbiaPos.angle = angle;
        state.columbiaPos.dockX = p.x + Math.cos(angle) * 30;
        state.columbiaPos.dockY = p.y + Math.sin(angle) * 30;
      }

      function spawnThrusterParticles(x, y, angle, intensity = 1) {
        const count = Math.max(1, Math.round(3 * intensity));
        const backX = -Math.cos(angle);
        const backY = -Math.sin(angle);
        for (let i = 0; i < count; i++) {
          const spread = (Math.random() - 0.5) * 0.65;
          const dirAngle = Math.atan2(backY, backX) + spread;
          const spd = (75 + Math.random() * 95) * intensity;
          state.particles.push({
            x: x + backX * 16 + (Math.random() - 0.5) * 4,
            y: y + backY * 16 + (Math.random() - 0.5) * 4,
            vx: Math.cos(dirAngle) * spd,
            vy: Math.sin(dirAngle) * spd,
            life: 0.24 + Math.random() * 0.22,
            maxLife: 0.46,
            size: 2 + Math.random() * 2.6,
            kind: 'flame'
          });
        }
      }

      function spawnDockingBurst(x, y, kind = 'sparkGreen') {
        if (kind === 'sparkGreen') {
          state.particles.push({
            x,
            y,
            vx: 0,
            vy: 0,
            life: 0.55,
            maxLife: 0.55,
            size: 8,
            kind: 'ring'
          });
        }
        const count = kind === 'sparkRed' ? 22 : 18;
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
          const spd = 45 + Math.random() * 135;
          state.particles.push({
            x,
            y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.4 + Math.random() * 0.35,
            maxLife: 0.75,
            size: 2 + Math.random() * 2.5,
            kind
          });
        }
      }

      function spawnApollo13Vent() {
        if (Math.random() > 0.32) return;
        const ang = state.columbiaPos.angle + Math.PI * 0.65 + (Math.random() - 0.5) * 0.5;
        const spd = 28 + Math.random() * 48;
        state.particles.push({
          x: state.columbiaPos.x - Math.cos(state.columbiaPos.angle) * 14,
          y: state.columbiaPos.y - Math.sin(state.columbiaPos.angle) * 14,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.55 + Math.random() * 0.4,
          maxLife: 0.95,
          size: 1.8 + Math.random() * 2.2,
          kind: 'vent'
        });
      }

      function spawnAsteroid(forcedKind = null, yOverride = null) {
        const cfg = MODE_META[state.mode].returnConfig;
        const progressBoost = 1 + state.ret.progress * 0.38;

        // Define categoria do meteoro: pequeno (veloz), médio, grande (gigante) ou flamejante
        let kind = forcedKind;
        if (!kind) {
          const r = Math.random();
          if (r < cfg.flamingChance) kind = 'flaming';
          else if (r < cfg.flamingChance + cfg.largeChance) kind = 'large';
          else if (r < cfg.flamingChance + cfg.largeChance + cfg.smallChance) kind = 'small';
          else kind = 'medium';
        }

        let radius, speedMult, vyRange, numV, palette;
        if (kind === 'small') {
          radius = 9 + Math.random() * 6;
          speedMult = 1.28 + Math.random() * 0.28;
          vyRange = 95;
          numV = 8;
          palette = { light: '#cbd5e1', mid: '#64748b', dark: '#1e293b', rim: '#e2e8f0' };
        } else if (kind === 'large') {
          radius = 30 + Math.random() * 16;
          speedMult = 0.72 + Math.random() * 0.2;
          vyRange = 40;
          numV = 13;
          palette = { light: '#a89f91', mid: '#57534e', dark: '#1c1917', rim: '#d6d3d1' };
        } else if (kind === 'flaming') {
          radius = 12 + Math.random() * 9;
          speedMult = 1.48 + Math.random() * 0.34;
          vyRange = 135;
          numV = 9;
          palette = { light: '#fdba74', mid: '#9a3412', dark: '#2c1008', rim: '#fef08a' };
        } else {
          radius = 17 + Math.random() * 10;
          speedMult = 0.96 + Math.random() * 0.22;
          vyRange = 62;
          numV = 10;
          palette = { light: '#b0b8c4', mid: '#525d6e', dark: '#1e2633', rim: '#cbd5e1' };
        }

        const vertices = [];
        for (let i = 0; i < numV; i++) {
          const ang = (Math.PI * 2 * i) / numV;
          const jitter = kind === 'large' ? 0.78 + Math.random() * 0.3 : 0.74 + Math.random() * 0.36;
          vertices.push({ x: Math.cos(ang) * radius * jitter, y: Math.sin(ang) * radius * jitter });
        }

        // Crateras internas para dar aspecto rochoso realista
        const craters = [];
        const craterCount = kind === 'large' ? 4 : kind === 'medium' ? 2 : 1;
        for (let i = 0; i < craterCount; i++) {
          const a = Math.random() * Math.PI * 2;
          const d = radius * (0.18 + Math.random() * 0.36);
          craters.push({
            x: Math.cos(a) * d,
            y: Math.sin(a) * d,
            r: radius * (0.14 + Math.random() * 0.14)
          });
        }

        const baseSpeed = cfg.speedMin + Math.random() * (cfg.speedMax - cfg.speedMin);
        const spawnY = yOverride !== null
          ? Math.max(radius + 16, Math.min(canvasHeight - radius - 16, yOverride))
          : (radius + 20) + Math.random() * Math.max(40, canvasHeight - (radius + 20) * 2);

        // Meteoros flamejantes tendem a mirar suavemente na direção da nave para aumentar o desafio
        let vy = (Math.random() - 0.5) * vyRange;
        if (kind === 'flaming') {
          const dy = state.ret.shipY - spawnY;
          vy = Math.max(-135, Math.min(135, dy * 0.52 + (Math.random() - 0.5) * 45));
        }

        state.ret.asteroids.push({
          kind,
          x: canvasWidth + radius + 24,
          y: spawnY,
          vx: -(baseSpeed * speedMult * progressBoost),
          vy,
          r: radius,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * (kind === 'large' ? 1.15 : 3.2),
          vertices,
          craters,
          palette
        });
      }

      function spawnReturnPickup() {
        state.ret.pickups.push({
          x: canvasWidth + 24,
          y: 44 + Math.random() * (canvasHeight - 88),
          vx: -(125 + Math.random() * 45),
          r: 13,
          pulse: Math.random() * Math.PI * 2
        });
      }

      function cubicBezier(p0, p1, p2, p3, t) {
        const u = 1 - t;
        const tt = t * t;
        const uu = u * u;
        return {
          x: uu * u * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + tt * t * p3.x,
          y: uu * u * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + tt * t * p3.y
        };
      }

      function easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      }

      /* =====================================================================
         10. LOOP DE ATUALIZAÇÃO (ACOPLAMENTO + VOO MANUAL ATÉ A TERRA)
         ===================================================================== */
      function updateReturnFlight(dt) {
        const ret = state.ret;
        const cfg = MODE_META[state.mode].returnConfig;

        if (ret.invuln > 0) ret.invuln = Math.max(0, ret.invuln - dt);

        // Turbo
        const isTurbo = ret.keys.turbo && ret.turbo > 4;
        if (isTurbo) {
          ret.turbo = Math.max(0, ret.turbo - 36 * dt);
        } else {
          ret.turbo = Math.min(100, ret.turbo + 22 * dt);
        }

        // Progresso da viagem (Lua -> Terra)
        const progressRate = (1 / ret.duration) * (isTurbo ? 1.6 : 1.0);
        ret.progress = Math.min(1, ret.progress + progressRate * dt);

        // Movimento manual da nave acoplada
        const moveSpeed = isTurbo ? 350 : 255;
        let ax = 0;
        let ay = 0;

        if (ret.keys.left) ax -= 1;
        if (ret.keys.right) ax += 1;
        if (ret.keys.up) ay -= 1;
        if (ret.keys.down) ay += 1;

        if (ax !== 0 || ay !== 0) {
          const len = Math.hypot(ax, ay);
          ret.vx = (ax / len) * moveSpeed;
          ret.vy = (ay / len) * moveSpeed;
        } else if (ret.pointer.active) {
          const dx = ret.pointer.x - ret.shipX;
          const dy = ret.pointer.y - ret.shipY;
          const dist = Math.hypot(dx, dy);
          if (dist > 6) {
            const spd = Math.min(moveSpeed, dist * 7);
            ret.vx = (dx / dist) * spd;
            ret.vy = (dy / dist) * spd;
          } else {
            ret.vx *= 0.75;
            ret.vy *= 0.75;
          }
        } else {
          ret.vx *= Math.pow(0.05, dt);
          ret.vy *= Math.pow(0.05, dt);
        }

        ret.shipX += ret.vx * dt;
        ret.shipY += ret.vy * dt;

        // Mantém a nave acoplada dentro da área segura do espaço
        ret.shipX = Math.max(48, Math.min(canvasWidth * 0.78, ret.shipX));
        ret.shipY = Math.max(32, Math.min(canvasHeight - 32, ret.shipY));

        // Inclinação suave conforme sobe ou desce
        const targetTilt = Math.max(-0.32, Math.min(0.32, ret.vy * 0.0011));
        ret.tilt += (targetTilt - ret.tilt) * Math.min(1, dt * 10);

        // Partículas do propulsor durante o voo de retorno
        if (Math.random() < (isTurbo ? 0.9 : 0.45)) {
          state.particles.push({
            x: ret.shipX - 46,
            y: ret.shipY + (Math.random() - 0.5) * 8,
            vx: -(140 + Math.random() * 110) * (isTurbo ? 1.5 : 1),
            vy: (Math.random() - 0.5) * 35,
            life: 0.25 + Math.random() * 0.18,
            maxLife: 0.43,
            size: isTurbo ? 3.4 : 2.2,
            kind: isTurbo ? 'vent' : 'flame'
          });
        }

        // Geração de asteroides (ondas mais intensas conforme se aproxima da Terra)
        if (ret.progress < 0.91) {
          const difficultyRamp = 1 + ret.progress * 0.45;
          ret.spawnTimer -= dt * (isTurbo ? 1.32 : 1.0) * difficultyRamp;
          if (ret.spawnTimer <= 0) {
            spawnAsteroid();

            // Chuva/onda extra de meteoros pequenos ou médios para elevar o desafio
            if (Math.random() < cfg.waveChance) {
              const offsetDir = Math.random() < 0.5 ? -1 : 1;
              const extraY = ret.shipY + offsetDir * (65 + Math.random() * 90);
              spawnAsteroid(Math.random() < 0.65 ? 'small' : 'medium', extraY);

              // No modo difícil, pode surgir um terceiro meteoro rápido na mesma onda
              if (state.mode === 'dificil' && Math.random() < 0.42) {
                spawnAsteroid('small', Math.random() * canvasHeight);
              }
            }

            ret.spawnTimer = cfg.spawnInterval * (0.68 + Math.random() * 0.5);
          }

          ret.pickupTimer -= dt;
          if (ret.pickupTimer <= 0) {
            spawnReturnPickup();
            ret.pickupTimer = 2.6 + Math.random() * 1.8;
          }
        }

        // Atualiza asteroides e verifica colisões
        const shipHitR = 19;
        for (let i = ret.asteroids.length - 1; i >= 0; i--) {
          const ast = ret.asteroids[i];
          ast.x += ast.vx * (isTurbo ? 1.3 : 1.0) * dt;
          ast.y += ast.vy * dt;
          ast.rot += ast.vRot * dt;

          // Rastro incandescente nos meteoros flamejantes
          if (ast.kind === 'flaming' && Math.random() < 0.72) {
            state.particles.push({
              x: ast.x + ast.r * 0.55 + (Math.random() - 0.5) * 6,
              y: ast.y + (Math.random() - 0.5) * 6,
              vx: -ast.vx * 0.18 + (Math.random() - 0.5) * 28,
              vy: -ast.vy * 0.18 + (Math.random() - 0.5) * 28,
              life: 0.22 + Math.random() * 0.18,
              maxLife: 0.4,
              size: 2.2 + Math.random() * 3.2,
              kind: Math.random() < 0.45 ? 'sparkGold' : 'flame'
            });
          }

          if (ast.x < -ast.r - 60 || ast.y < -ast.r - 80 || ast.y > canvasHeight + ast.r + 80) {
            ret.asteroids.splice(i, 1);
            continue;
          }

          const dist = Math.hypot(ast.x - ret.shipX, ast.y - ret.shipY);
          const hitFactor = ast.kind === 'large' ? 0.84 : 0.78;
          if (dist < ast.r * hitFactor + shipHitR && ret.invuln <= 0) {
            ret.hits += 1;
            const sizeDmgMult = ast.kind === 'large' ? 1.25 : ast.kind === 'small' ? 0.72 : 1.0;
            const dmg = Math.round(cfg.hitDamage * sizeDmgMult);
            ret.shield = Math.max(0, ret.shield - dmg);
            ret.invuln = 1.35;
            state.screenShake = ast.kind === 'large' ? 13 : 8;
            audio.playAsteroidHit();
            spawnDockingBurst(ast.x, ast.y, 'sparkRed');
            ret.asteroids.splice(i, 1);

            if (ret.shield <= 0) {
              updateHUD();
              triggerGameOver('SHIELD');
              return;
            } else {
              const hitMsg = ast.kind === 'large'
                ? 'IMPACTO DE METEORO GIGANTE! ESCUDO CRÍTICO!'
                : ast.kind === 'flaming'
                  ? 'METEORO INCANDESCENTE ATINGIU A NAVE!'
                  : 'IMPACTO DE METEORO! DESVIE PARA PROTEGER A NAVE!';
              showToast(hitMsg, 'error', 1800);
            }
          }
        }

        // Atualiza estrelas douradas bônus
        for (let i = ret.pickups.length - 1; i >= 0; i--) {
          const pk = ret.pickups[i];
          pk.x += pk.vx * (isTurbo ? 1.3 : 1.0) * dt;
          pk.pulse += dt * 5;

          if (pk.x < -30) {
            ret.pickups.splice(i, 1);
            continue;
          }

          const dist = Math.hypot(pk.x - ret.shipX, pk.y - ret.shipY);
          if (dist < pk.r + 24) {
            ret.bonusStars += 1;
            state.score += 75;
            ret.shield = Math.min(100, ret.shield + 10);
            audio.playPickupStar();
            spawnDockingBurst(pk.x, pk.y, 'sparkGold');
            ret.pickups.splice(i, 1);
          }
        }

        updateHUD();

        // Chegou ao Planeta Terra!
        if (ret.progress >= 1) {
          state.phase = 'EARTH_LANDING';
          ret.landingTimer = 0;
          ret.asteroids = [];
          ret.pickups = [];
          clearFlightInputs();
          audio.playQuindarBeep(true);
          showToast('🌍 ENTRANDO NA ATMOSFERA DA TERRA! PARAQUEDAS PREPARADOS!', 'earth', 3000);
        }
      }

      function updateEarthLanding(dt) {
        const ret = state.ret;
        ret.landingTimer += dt;
        const t = Math.min(1, ret.landingTimer / 3.2);

        // Nave desliza suavemente até o centro-direita (Planeta Terra)
        const targetX = canvasWidth * 0.68;
        const targetY = canvasHeight * 0.54;
        ret.shipX += (targetX - ret.shipX) * Math.min(1, dt * 2.2);
        ret.shipY += (targetY - ret.shipY) * Math.min(1, dt * 2.2);
        ret.tilt += (0.18 - ret.tilt) * Math.min(1, dt * 3);

        // Brilho de reentrada nos primeiros 1.4s
        if (ret.landingTimer < 1.4 && Math.random() < 0.7) {
          state.particles.push({
            x: ret.shipX + 26 + (Math.random() - 0.5) * 10,
            y: ret.shipY + (Math.random() - 0.5) * 16,
            vx: -90 - Math.random() * 60,
            vy: (Math.random() - 0.5) * 35,
            life: 0.35,
            maxLife: 0.35,
            size: 3 + Math.random() * 3,
            kind: 'flame'
          });
        }

        // Fogos de celebração quando abre o paraquedas
        if (ret.landingTimer > 1.7 && Math.random() < 0.14) {
          spawnDockingBurst(
            canvasWidth * (0.25 + Math.random() * 0.55),
            canvasHeight * (0.2 + Math.random() * 0.4),
            Math.random() < 0.5 ? 'sparkGreen' : 'sparkGold'
          );
        }

        if (t >= 1) {
          triggerEarthVictory();
        }
      }

      function updateSimulation(dt) {
        if (state.phase === 'PAUSED_MODE') return;

        state.time += dt;
        if (state.screenShake > 0) {
          state.screenShake = Math.max(0, state.screenShake - dt * 18);
        }

        // Atualiza partículas em qualquer fase ativa
        for (let i = state.particles.length - 1; i >= 0; i--) {
          const pt = state.particles[i];
          pt.life -= dt;
          if (pt.life <= 0) {
            state.particles.splice(i, 1);
            continue;
          }
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          if (pt.kind === 'ring') pt.size += dt * 115;
        }

        if (state.phase === 'RETURN_FLIGHT') {
          updateReturnFlight(dt);
          return;
        }
        if (state.phase === 'EARTH_LANDING') {
          updateEarthLanding(dt);
          return;
        }

        const lvl = LEVEL_BASE[state.level];
        const meta = MODE_META[state.mode];

        const speedFactor = state.phase === 'DOCKED_HOLD' ? 0.32 : 1.0;
        state.orbitPhase += state.orbitDir * lvl.orbitSpeed * 0.25 * dt * speedFactor;
        if (state.orbitPhase >= 0.88) {
          state.orbitPhase = 0.88;
          state.orbitDir = -1;
        } else if (state.orbitPhase <= 0.12) {
          state.orbitPhase = 0.12;
          state.orbitDir = 1;
        }
        updateColumbiaTransform();

        if (lvl.emergency) spawnApollo13Vent();

        if (state.phase === 'PLAYING') {
          const drainRate = meta.o2Drain[state.level];
          if (drainRate > 0) {
            state.oxygen -= drainRate * dt;
            if (state.oxygen <= 25 && state.oxygen > 0) audio.playLowO2Ping();
            if (state.oxygen <= 0) {
              state.oxygen = 0;
              updateHUD();
              triggerGameOver('OXYGEN');
              return;
            }
            updateHUD();
          }

          state.eaglePos.x = state.eagleStart.x + Math.sin(state.time * 1.4) * 3;
          state.eaglePos.y = state.eagleStart.y + Math.sin(state.time * 2.3) * 3.5;
          state.eaglePos.angle = -Math.PI / 2 + Math.sin(state.time * 1.1) * 0.04;
        }

        if (state.phase === 'ANIMATING_SUCCESS') {
          state.animTimer += dt;
          const rawT = Math.min(1, state.animTimer / state.animDuration);
          const t = easeInOutCubic(rawT);

          const dockAngle = state.columbiaPos.angle;
          const finalX = state.columbiaPos.dockX + Math.cos(dockAngle) * 14;
          const finalY = state.columbiaPos.dockY + Math.sin(dockAngle) * 14;

          const p0 = { x: state.eagleStart.x, y: state.eagleStart.y };
          const curveSide = state.columbiaPos.x >= p0.x ? -1 : 1;
          const p1 = { x: p0.x + curveSide * canvasWidth * 0.12, y: p0.y - canvasHeight * 0.28 };
          const p2 = { x: finalX + Math.cos(dockAngle) * 95, y: finalY + Math.sin(dockAngle) * 95 + 40 };
          const p3 = { x: finalX, y: finalY };

          const pos = cubicBezier(p0, p1, p2, p3, t);
          const nextPos = cubicBezier(p0, p1, p2, p3, Math.min(1, t + 0.02));
          const tangentAngle = Math.atan2(nextPos.y - pos.y, nextPos.x - pos.x);
          const alignAngle = dockAngle + Math.PI;

          let finalAngle = tangentAngle;
          if (rawT > 0.72) {
            const blend = (rawT - 0.72) / 0.28;
            let diff = alignAngle - tangentAngle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            finalAngle = tangentAngle + diff * blend;
          }

          state.eaglePos.x = pos.x;
          state.eaglePos.y = pos.y;
          state.eaglePos.angle = finalAngle;
          state.flightTrail.push({ x: pos.x, y: pos.y, good: true });

          if (rawT < 0.92) spawnThrusterParticles(pos.x, pos.y, finalAngle, 1.15);
          if (rawT >= 1) onDockingCompleted();
        }

        if (state.phase === 'DOCKED_HOLD') {
          state.dockedHoldTimer += dt;
          const dockAngle = state.columbiaPos.angle;
          state.eaglePos.x = state.columbiaPos.dockX + Math.cos(dockAngle) * 14;
          state.eaglePos.y = state.columbiaPos.dockY + Math.sin(dockAngle) * 14;
          state.eaglePos.angle = dockAngle + Math.PI;

          if (state.dockedHoldTimer >= 2.25) advanceAfterDocking();
        }

        if (state.phase === 'ANIMATING_FAIL') {
          state.animTimer += dt;
          const rawT = Math.min(1, state.animTimer / state.animDuration);
          const t = easeInOutCubic(rawT);

          const p0 = { x: state.eagleStart.x, y: state.eagleStart.y };
          const dirX = state.columbiaPos.x >= p0.x ? 1 : -1;
          let p1, p2, p3;

          if (state.animType === 'OVERSHOOT') {
            p1 = { x: p0.x + dirX * canvasWidth * 0.08, y: p0.y - canvasHeight * 0.34 };
            p2 = { x: p0.x + dirX * canvasWidth * 0.25, y: canvasHeight * 0.05 };
            p3 = { x: p0.x + dirX * canvasWidth * 0.42, y: -40 };
          } else {
            p1 = { x: p0.x + dirX * canvasWidth * 0.09, y: p0.y - canvasHeight * 0.26 };
            p2 = { x: p0.x + dirX * canvasWidth * 0.18, y: p0.y - canvasHeight * 0.19 };
            p3 = { x: p0.x + dirX * canvasWidth * 0.26, y: p0.y + 12 };
          }

          const pos = cubicBezier(p0, p1, p2, p3, t);
          const nextPos = cubicBezier(p0, p1, p2, p3, Math.min(1, t + 0.02));
          const angle = Math.atan2(nextPos.y - pos.y, nextPos.x - pos.x);

          state.eaglePos.x = pos.x;
          state.eaglePos.y = pos.y;
          state.eaglePos.angle = angle;
          state.flightTrail.push({ x: pos.x, y: pos.y, good: false });

          if (rawT < 0.72) spawnThrusterParticles(pos.x, pos.y, angle, state.animType === 'OVERSHOOT' ? 1.4 : 0.65);

          if (rawT >= 1) {
            audio.playErrorAlarm();
            state.screenShake = 6;
            if (state.fuel <= 0) triggerGameOver('FUEL');
            else if (state.oxygen <= 0) triggerGameOver('OXYGEN');
            else {
              state.inputStr = '';
              updateInputDisplay();
              resetEagleToLaunchpad();
              state.phase = 'PLAYING';
              dom.lampComp.className = 'lamp active-green';
              setControlsEnabled(true);
            }
          }
        }
      }

      /* =====================================================================
         11. RENDERIZAÇÃO DO CANVAS (CENÁRIO LUNAR & RETORNO AO PLANETA TERRA)
         ===================================================================== */
      function drawSpaceBackground(speedMult = 1) {
        const grad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
        grad.addColorStop(0, '#02040a');
        grad.addColorStop(0.55, '#070f1d');
        grad.addColorStop(1, '#0d1726');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        const isFlight = state.phase === 'RETURN_FLIGHT' || state.phase === 'EARTH_LANDING';
        if (!isFlight && LEVEL_BASE[state.level].emergency) {
          const pulse = 0.06 + Math.sin(state.time * 4) * 0.035;
          const emGrad = ctx.createRadialGradient(
            canvasWidth * 0.5, canvasHeight * 0.22, 10,
            canvasWidth * 0.5, canvasHeight * 0.22, canvasWidth * 0.65
          );
          emGrad.addColorStop(0, `rgba(255, 59, 48, ${pulse})`);
          emGrad.addColorStop(1, 'rgba(255, 59, 48, 0)');
          ctx.fillStyle = emGrad;
          ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        }

        state.stars.forEach((s) => {
          const drift = (state.time * 1.4 * speedMult * s.layer) % canvasWidth;
          const x = ((s.nx * canvasWidth - drift) % canvasWidth + canvasWidth) % canvasWidth;
          const y = s.ny * canvasHeight;
          const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(state.time * s.twinkleSpeed + s.twinklePhase));
          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.tint;
          ctx.beginPath();
          ctx.arc(x, y, s.r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }

      function drawTelemetryGrid() {
        const cx = canvasWidth * 0.5;
        const moonCenterY = canvasHeight + canvasWidth * 0.72;
        const baseR = canvasWidth * 0.72;

        ctx.save();
        ctx.strokeStyle = 'rgba(57, 255, 20, 0.075)';
        ctx.lineWidth = 1;

        for (let i = 1; i <= 4; i++) {
          ctx.beginPath();
          ctx.arc(cx, moonCenterY, baseR + i * (canvasHeight * 0.19), Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
        }

        for (let deg = -30; deg <= 30; deg += 15) {
          const rad = (deg - 90) * (Math.PI / 180);
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(rad) * (baseR + 20), moonCenterY + Math.sin(rad) * (baseR + 20));
          ctx.lineTo(cx + Math.cos(rad) * (baseR + canvasHeight * 0.92), moonCenterY + Math.sin(rad) * (baseR + canvasHeight * 0.92));
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(57, 255, 20, 0.42)';
        ctx.font = '11px "Share Tech Mono", monospace';
        ctx.fillText('SETOR ORBITAL: MAR DA TRANQUILIDADE', 12, 22);
        ctx.fillText('REF: LOR-K.JOHNSON', 12, 37);
        ctx.restore();
      }

      function drawMoonSurface() {
        const cx = canvasWidth * 0.5;
        const radius = Math.max(canvasWidth * 0.85, 520);
        const moonTopY = canvasHeight * 0.855;
        const cy = moonTopY + radius;

        ctx.save();
        const glow = ctx.createRadialGradient(cx, cy, radius - 4, cx, cy, radius + 24);
        glow.addColorStop(0, 'rgba(205, 224, 255, 0.25)');
        glow.addColorStop(1, 'rgba(205, 224, 255, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 24, Math.PI * 1.1, Math.PI * 1.9);
        ctx.fill();

        const moonGrad = ctx.createRadialGradient(cx - radius * 0.15, moonTopY + 10, 12, cx, cy, radius);
        moonGrad.addColorStop(0, '#c8d0dc');
        moonGrad.addColorStop(0.22, '#9aa5b5');
        moonGrad.addColorStop(0.65, '#687382');
        moonGrad.addColorStop(1, '#37414f');

        ctx.beginPath();
        ctx.arc(cx, cy, radius, Math.PI * 1.05, Math.PI * 1.95);
        ctx.lineTo(canvasWidth, canvasHeight);
        ctx.lineTo(0, canvasHeight);
        ctx.closePath();
        ctx.fillStyle = moonGrad;
        ctx.fill();
        ctx.clip();

        ctx.fillStyle = 'rgba(46, 54, 68, 0.28)';
        ctx.beginPath();
        ctx.ellipse(cx - canvasWidth * 0.22, moonTopY + 46, 95, 28, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx + canvasWidth * 0.2, moonTopY + 58, 115, 34, 0.12, 0, Math.PI * 2);
        ctx.fill();

        state.craters.forEach((cr) => {
          const angle = -Math.PI / 2 + cr.angleOffset;
          const x = cx + Math.cos(angle) * (radius - cr.depth);
          const y = cy + Math.sin(angle) * (radius - cr.depth);
          ctx.fillStyle = 'rgba(30, 38, 50, 0.55)';
          ctx.beginPath();
          ctx.ellipse(x, y, cr.rx, cr.ry, cr.angleOffset * 0.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(232, 240, 250, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(x + 1.5, y + 1.5, cr.rx * 0.92, cr.ry * 0.86, cr.angleOffset * 0.8, 0.2, Math.PI * 0.95);
          ctx.stroke();
        });
        ctx.restore();

        ctx.strokeStyle = 'rgba(226, 236, 252, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }

      function drawOrbitalPaths() {
        const lvl = LEVEL_BASE[state.level];
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const pt = getOrbitPoint(i / 48, state.time);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = lvl.emergency ? 'rgba(255, 86, 74, 0.44)' : 'rgba(56, 232, 255, 0.34)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);

        if (state.phase === 'PLAYING' || state.phase === 'START' || state.phase === 'LEVEL_MODAL' || state.phase === 'PAUSED_MODE') {
          const leadU = Math.max(0.14, Math.min(0.86, state.orbitPhase + state.orbitDir * 0.12));
          const interceptPt = getOrbitPoint(leadU, state.time);
          const p0 = { x: state.eagleStart.x, y: state.eagleStart.y - 14 };
          const curveSide = interceptPt.x >= p0.x ? -1 : 1;
          const p1 = { x: p0.x + curveSide * canvasWidth * 0.11, y: p0.y - canvasHeight * 0.28 };
          const p2 = { x: interceptPt.x + curveSide * 45, y: interceptPt.y + 55 };

          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, interceptPt.x, interceptPt.y);
          ctx.strokeStyle = 'rgba(57, 255, 20, 0.62)';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 7]);
          ctx.lineDashOffset = -state.time * 26;
          ctx.stroke();
          ctx.setLineDash([]);

          const pulseR = 7 + Math.sin(state.time * 5) * 2;
          ctx.strokeStyle = 'rgba(57, 255, 20, 0.85)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(interceptPt.x, interceptPt.y, pulseR, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (state.flightTrail.length > 1) {
          ctx.beginPath();
          state.flightTrail.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          const isGood = state.flightTrail[0].good;
          ctx.strokeStyle = isGood ? 'rgba(57, 255, 20, 0.8)' : 'rgba(255, 59, 48, 0.8)';
          ctx.lineWidth = 2.6;
          ctx.setLineDash(isGood ? [] : [6, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }

      function drawColumbiaShape(dockedGlow = false, isEmergency = false) {
        const beaconAlpha = 0.45 + 0.55 * Math.sin(state.time * 6.5);
        const beaconColor = dockedGlow
          ? 'rgba(57, 255, 20, 0.95)'
          : isEmergency
            ? `rgba(255, 176, 0, ${beaconAlpha})`
            : `rgba(57, 255, 20, ${beaconAlpha})`;

        // Farol luminoso na escotilha de acoplamento
        const glow = ctx.createRadialGradient(29, 0, 1, 29, 0, 16);
        glow.addColorStop(0, beaconColor);
        glow.addColorStop(1, 'rgba(57, 255, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(29, 0, 16, 0, Math.PI * 2);
        ctx.fill();

        // Bocal do motor SPS (Service Propulsion System) com gradiente metálico escuro
        const bellGrad = ctx.createLinearGradient(0, -10, 0, 10);
        bellGrad.addColorStop(0, '#64748b');
        bellGrad.addColorStop(0.5, '#334155');
        bellGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = bellGrad;
        ctx.beginPath();
        ctx.moveTo(-24, -5);
        ctx.lineTo(-37, -10.5);
        ctx.lineTo(-37, 10.5);
        ctx.lineTo(-24, 5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Anéis de reforço do bocal
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)';
        ctx.beginPath();
        ctx.moveTo(-31, -8);
        ctx.lineTo(-31, 8);
        ctx.stroke();

        // Antena de alto ganho (4 pratos estilo Apollo)
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(-21, -10);
        ctx.lineTo(-28, -19);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-29, -20, 3.6, 0.35, Math.PI * 1.45);
        ctx.stroke();

        // Módulo de Serviço (cilindro metálico com painéis radiadores)
        const smGrad = ctx.createLinearGradient(0, -11, 0, 11);
        smGrad.addColorStop(0, '#f1f5f9');
        smGrad.addColorStop(0.32, '#cbd5e1');
        smGrad.addColorStop(0.65, '#64748b');
        smGrad.addColorStop(1, '#334155');
        ctx.fillStyle = smGrad;
        ctx.fillRect(-24, -10.5, 25, 21);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.strokeRect(-24, -10.5, 25, 21);

        // Radiadores e blocos RCS no Módulo de Serviço
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-20, -7.5, 16, 4.2);
        ctx.fillRect(-20, 3.3, 16, 4.2);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-12, -10.5);
        ctx.lineTo(-12, 10.5);
        ctx.stroke();

        // Jatos RCS laterais
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-7, -12.5, 4, 2.2);
        ctx.fillRect(-7, 10.3, 4, 2.2);

        // Escudo térmico (anel dourado-escuro entre Serviço e Comando)
        ctx.fillStyle = '#92400e';
        ctx.fillRect(0.5, -10.5, 2.8, 21);

        // Cápsula do Módulo de Comando (cone clássico Apollo metálico)
        const cmGrad = ctx.createLinearGradient(0, -10.5, 0, 10.5);
        cmGrad.addColorStop(0, '#ffffff');
        cmGrad.addColorStop(0.35, '#dce4ee');
        cmGrad.addColorStop(0.7, '#94a3b8');
        cmGrad.addColorStop(1, '#475569');
        ctx.fillStyle = cmGrad;
        ctx.beginPath();
        ctx.moveTo(3, -10.5);
        ctx.lineTo(23, -4.4);
        ctx.lineTo(23, 4.4);
        ctx.lineTo(3, 10.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Linhas de painel da cápsula
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(11, -8);
        ctx.lineTo(11, 8);
        ctx.stroke();

        // Janela iluminada da tripulação
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(10, -4.6);
        ctx.lineTo(16.5, -3.1);
        ctx.lineTo(16.5, 0.4);
        ctx.lineTo(10, -0.7);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.fillRect(11.2, -3.6, 2.6, 1.1);

        // Colar e sonda de acoplamento
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(23, -3.2, 4.5, 6.4);
        ctx.fillStyle = dockedGlow ? '#39ff14' : '#ffffff';
        ctx.beginPath();
        ctx.arc(29, 0, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      function drawEagleShape(showFlame = false, dockedGlow = false) {
        // Chama multi-camada dos propulsores de subida do Módulo Lunar
        if (showFlame) {
          const flicker = 16 + Math.random() * 16;
          const outerGrad = ctx.createLinearGradient(-15, 0, -15 - flicker, 0);
          outerGrad.addColorStop(0, '#ffffff');
          outerGrad.addColorStop(0.28, '#fde047');
          outerGrad.addColorStop(0.68, '#f97316');
          outerGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = outerGrad;
          ctx.beginPath();
          ctx.moveTo(-15, -6.2);
          ctx.lineTo(-15 - flicker, 0);
          ctx.lineTo(-15, 6.2);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.beginPath();
          ctx.moveTo(-15, -2.8);
          ctx.lineTo(-15 - flicker * 0.45, 0);
          ctx.lineTo(-15, 2.8);
          ctx.closePath();
          ctx.fill();
        }

        // Bocal do motor de subida
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(-11, -4.5);
        ctx.lineTo(-16, -6.5);
        ctx.lineTo(-16, 6.5);
        ctx.lineTo(-11, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // Base octogonal com folha térmica dourada Kapton (visual clássico da Eagle!)
        const goldGrad = ctx.createLinearGradient(0, -11, 0, 11);
        goldGrad.addColorStop(0, '#fde047');
        goldGrad.addColorStop(0.45, '#d97706');
        goldGrad.addColorStop(1, '#78350f');
        ctx.fillStyle = goldGrad;
        ctx.beginPath();
        ctx.moveTo(-11, -8);
        ctx.lineTo(-2, -11);
        ctx.lineTo(3, -9);
        ctx.lineTo(3, 9);
        ctx.lineTo(-2, 11);
        ctx.lineTo(-11, 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Hastes / suportes dos propulsores RCS laterais
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-5, -10);
        ctx.lineTo(-10, -15);
        ctx.moveTo(-5, 10);
        ctx.lineTo(-10, 15);
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-12, -16.5, 4, 3);
        ctx.fillRect(-12, 13.5, 4, 3);

        // Cabine de subida (cinza-prata facetada)
        const cabinGrad = ctx.createLinearGradient(0, -10, 0, 10);
        cabinGrad.addColorStop(0, '#f8fafc');
        cabinGrad.addColorStop(0.5, '#cbd5e1');
        cabinGrad.addColorStop(1, '#64748b');
        ctx.fillStyle = cabinGrad;
        ctx.beginPath();
        ctx.moveTo(2, -9.5);
        ctx.lineTo(13, -7.5);
        ctx.lineTo(19, -4);
        ctx.lineTo(19, 4);
        ctx.lineTo(13, 7.5);
        ctx.lineTo(2, 9.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Janelas triangulares da cabine do Eagle
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.moveTo(9, -6);
        ctx.lineTo(15.5, -3.5);
        ctx.lineTo(11.5, -1.2);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(9, 6);
        ctx.lineTo(15.5, 3.5);
        ctx.lineTo(11.5, 1.2);
        ctx.closePath();
        ctx.fill();

        // Antena de radar de encontro no topo
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(10, -7.8);
        ctx.lineTo(13, -13);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(14, -13.5, 2.4, 0, Math.PI * 2);
        ctx.stroke();

        // Escotilha frontal de acoplamento
        ctx.fillStyle = '#334155';
        ctx.fillRect(19, -3.5, 4, 7);
        ctx.fillStyle = dockedGlow ? '#39ff14' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(24, 0, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      /** Desenha a Lua ficando para trás na borda esquerda no início do retorno */
      function drawRecedingMoon(progress) {
        if (progress > 0.42) return;
        const fade = 1 - progress / 0.42;
        const r = Math.min(canvasWidth, canvasHeight) * 0.24 * (0.55 + fade * 0.45);
        const mx = -r * 0.45 - progress * canvasWidth * 0.55;
        const my = canvasHeight * 0.54;

        ctx.save();
        ctx.globalAlpha = Math.max(0, fade * 0.95);
        const g = ctx.createRadialGradient(mx + r * 0.25, my - r * 0.2, r * 0.1, mx, my, r);
        g.addColorStop(0, '#d6dde8');
        g.addColorStop(0.65, '#8a95a6');
        g.addColorStop(1, '#3b4352');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(42, 50, 65, 0.38)';
        ctx.beginPath();
        ctx.arc(mx + r * 0.25, my - r * 0.15, r * 0.18, 0, Math.PI * 2);
        ctx.arc(mx + r * 0.42, my + r * 0.24, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      /** Desenha um Planeta Terra realista e majestoso com continentes, nuvens, polos e atmosfera */
      function drawEarthPlanet(cx, cy, r) {
        ctx.save();

        // 1. Halo atmosférico externo (espalhamento azul Rayleigh)
        const outerHalo = ctx.createRadialGradient(cx, cy, r * 0.88, cx, cy, r * 1.48);
        outerHalo.addColorStop(0, 'rgba(96, 195, 255, 0.58)');
        outerHalo.addColorStop(0.35, 'rgba(56, 189, 248, 0.24)');
        outerHalo.addColorStop(0.75, 'rgba(14, 165, 233, 0.06)');
        outerHalo.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = outerHalo;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
        ctx.fill();

        // Recorte circular do globo terrestre
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();

        // 2. Oceanos com iluminação solar (sol vindo de cima-esquerda)
        const oceanGrad = ctx.createRadialGradient(
          cx - r * 0.34, cy - r * 0.32, r * 0.08,
          cx, cy, r * 1.15
        );
        oceanGrad.addColorStop(0, '#38bdf8');
        oceanGrad.addColorStop(0.28, '#0284c7');
        oceanGrad.addColorStop(0.65, '#1d4ed8');
        oceanGrad.addColorStop(0.88, '#172554');
        oceanGrad.addColorStop(1, '#070f2b');
        ctx.fillStyle = oceanGrad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

        // 3. Continentes detalhados (Américas + Europa/África + Groenlândia com rotação suave)
        const driftX = Math.sin(state.time * 0.14) * r * 0.09;

        const drawContinent = (pts, fillStyle, coastColor) => {
          ctx.beginPath();
          pts.forEach((p, idx) => {
            const px = cx + p[0] * r + driftX;
            const py = cy + p[1] * r;
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.closePath();
          if (coastColor) {
            ctx.strokeStyle = coastColor;
            ctx.lineWidth = Math.max(1.5, r * 0.032);
            ctx.lineJoin = 'round';
            ctx.stroke();
          }
          ctx.fillStyle = fillStyle;
          ctx.fill();
        };

        // América do Norte (verde floresta + oeste árido)
        const naGrad = ctx.createLinearGradient(cx - r * 0.8, cy - r * 0.7, cx - r * 0.1, cy + r * 0.1);
        naGrad.addColorStop(0, '#4d7c0f');
        naGrad.addColorStop(0.5, '#22c55e');
        naGrad.addColorStop(1, '#a16207');
        drawContinent([
          [-0.74, -0.58], [-0.52, -0.68], [-0.26, -0.60], [-0.14, -0.44],
          [-0.24, -0.26], [-0.36, -0.14], [-0.30, -0.02], [-0.42, 0.04],
          [-0.54, -0.10], [-0.66, -0.24], [-0.78, -0.42]
        ], naGrad, 'rgba(56, 232, 255, 0.35)');

        // América do Sul (Amazônia verde vibrante + Andes dourados)
        const saGrad = ctx.createLinearGradient(cx - r * 0.45, cy, cx - r * 0.02, cy + r * 0.72);
        saGrad.addColorStop(0, '#16a34a');
        saGrad.addColorStop(0.45, '#15803d');
        saGrad.addColorStop(0.8, '#65a30d');
        saGrad.addColorStop(1, '#a3a375');
        drawContinent([
          [-0.36, 0.05], [-0.16, 0.09], [-0.04, 0.24], [-0.10, 0.44],
          [-0.22, 0.64], [-0.31, 0.74], [-0.38, 0.60], [-0.39, 0.36],
          [-0.44, 0.19]
        ], saGrad, 'rgba(56, 232, 255, 0.35)');

        // Groenlândia (neve e gelo)
        drawContinent([
          [-0.16, -0.78], [0.06, -0.82], [0.14, -0.66], [-0.02, -0.56], [-0.16, -0.64]
        ], '#e2e8f0', 'rgba(186, 230, 253, 0.5)');

        // Europa + África (verde ao norte, Saara dourado, savana e floresta tropical)
        const afGrad = ctx.createLinearGradient(cx + r * 0.2, cy - r * 0.4, cx + r * 0.75, cy + r * 0.65);
        afGrad.addColorStop(0, '#4ade80');
        afGrad.addColorStop(0.28, '#eab308');
        afGrad.addColorStop(0.52, '#ca8a04');
        afGrad.addColorStop(0.75, '#15803d');
        afGrad.addColorStop(1, '#4d7c0f');
        drawContinent([
          [0.24, -0.56], [0.54, -0.62], [0.76, -0.44], [0.64, -0.26],
          [0.42, -0.24], [0.24, -0.34]
        ], '#22c55e', 'rgba(56, 232, 255, 0.28)');
        drawContinent([
          [0.20, -0.18], [0.46, -0.20], [0.74, -0.08], [0.80, 0.16],
          [0.64, 0.46], [0.48, 0.62], [0.36, 0.42], [0.32, 0.18],
          [0.16, 0.04]
        ], afGrad, 'rgba(56, 232, 255, 0.28)');

        // 4. Calotas Polares (Ártico e Antártida)
        ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
        ctx.beginPath();
        ctx.ellipse(cx, cy - r * 0.94, r * 0.58, r * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx + r * 0.04, cy + r * 0.95, r * 0.62, r * 0.15, 0, 0, Math.PI * 2);
        ctx.fill();

        // 5. Camadas de nuvens brancas translúcidas em movimento suave
        const cloudDrift = ((state.time * 0.045) % 1) * r * 0.35;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        const clouds = [
          { x: -0.42, y: -0.36, rx: 0.44, ry: 0.085, rot: -0.18 },
          { x: 0.12, y: -0.48, rx: 0.38, ry: 0.075, rot: 0.12 },
          { x: -0.14, y: 0.04, rx: 0.52, ry: 0.07, rot: -0.08 },
          { x: 0.32, y: 0.28, rx: 0.40, ry: 0.08, rot: 0.22 },
          { x: -0.35, y: 0.48, rx: 0.46, ry: 0.075, rot: -0.14 },
          { x: 0.05, y: -0.16, rx: 0.30, ry: 0.055, rot: 0.08 }
        ];
        clouds.forEach((c, idx) => {
          const offset = (idx % 2 === 0 ? 1 : -1) * cloudDrift * 0.5;
          ctx.beginPath();
          ctx.ellipse(cx + c.x * r + offset, cy + c.y * r, c.rx * r, c.ry * r, c.rot, 0, Math.PI * 2);
          ctx.fill();
        });

        // 6. Sombra do lado noturno (terminador realista 3D)
        const nightGrad = ctx.createRadialGradient(
          cx - r * 0.44, cy - r * 0.36, r * 0.42,
          cx + r * 0.12, cy + r * 0.1, r * 1.18
        );
        nightGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        nightGrad.addColorStop(0.56, 'rgba(4, 12, 32, 0.12)');
        nightGrad.addColorStop(0.78, 'rgba(3, 9, 24, 0.62)');
        nightGrad.addColorStop(1, 'rgba(2, 6, 18, 0.88)');
        ctx.fillStyle = nightGrad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

        // Pontinhos dourados sutis de cidades no lado noturno
        ctx.fillStyle = 'rgba(255, 215, 110, 0.72)';
        const cityLights = [
          [0.52, 0.14], [0.58, 0.22], [0.46, 0.34], [0.64, 0.04],
          [0.54, 0.42], [0.68, 0.28], [0.42, 0.48], [0.60, -0.06]
        ];
        cityLights.forEach(([lx, ly]) => {
          ctx.beginPath();
          ctx.arc(cx + lx * r, cy + ly * r, Math.max(1.1, r * 0.015), 0, Math.PI * 2);
          ctx.fill();
        });

        // 7. Brilho especular na atmosfera diurna (borda iluminada)
        const limbGrad = ctx.createRadialGradient(cx, cy, r * 0.82, cx, cy, r);
        limbGrad.addColorStop(0, 'rgba(125, 211, 252, 0)');
        limbGrad.addColorStop(0.75, 'rgba(56, 189, 248, 0.18)');
        limbGrad.addColorStop(1, 'rgba(186, 230, 253, 0.68)');
        ctx.fillStyle = limbGrad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

        ctx.restore();

        // Contorno atmosférico fino brilhante no lado iluminado
        ctx.save();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.lineWidth = Math.max(1.5, r * 0.024);
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 1.65);
        ctx.stroke();
        ctx.restore();
      }

      /** Desenha um meteoro realista (pequeno, médio, gigante ou flamejante) */
      function drawRealisticAsteroid(ast) {
        ctx.save();
        ctx.translate(ast.x, ast.y);

        // Cauda de plasma para meteoros flamejantes (antes da rotação da rocha)
        if (ast.kind === 'flaming') {
          const tailAngle = Math.atan2(-ast.vy, -ast.vx);
          ctx.save();
          ctx.rotate(tailAngle);
          const tailLen = ast.r * 3.8 + Math.random() * 14;
          const tailGrad = ctx.createLinearGradient(0, 0, tailLen, 0);
          tailGrad.addColorStop(0, 'rgba(255, 250, 200, 0.92)');
          tailGrad.addColorStop(0.28, 'rgba(251, 146, 60, 0.75)');
          tailGrad.addColorStop(0.65, 'rgba(220, 38, 38, 0.35)');
          tailGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
          ctx.fillStyle = tailGrad;
          ctx.beginPath();
          ctx.moveTo(0, -ast.r * 0.95);
          ctx.lineTo(tailLen, 0);
          ctx.lineTo(0, ast.r * 0.95);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        ctx.rotate(ast.rot);

        // Gradiente rochoso 3D
        const rockGrad = ctx.createRadialGradient(
          -ast.r * 0.35, -ast.r * 0.35, ast.r * 0.1,
          0, 0, ast.r * 1.15
        );
        rockGrad.addColorStop(0, ast.palette.light);
        rockGrad.addColorStop(0.55, ast.palette.mid);
        rockGrad.addColorStop(1, ast.palette.dark);

        ctx.beginPath();
        ast.vertices.forEach((vertex, i) => {
          if (i === 0) ctx.moveTo(vertex.x, vertex.y);
          else ctx.lineTo(vertex.x, vertex.y);
        });
        ctx.closePath();
        ctx.fillStyle = rockGrad;
        ctx.fill();
        ctx.strokeStyle = ast.palette.rim;
        ctx.lineWidth = ast.kind === 'large' ? 1.8 : 1.15;
        ctx.stroke();

        // Crateras sombreadas na superfície do meteoro
        ast.craters.forEach((cr) => {
          ctx.fillStyle = 'rgba(10, 14, 22, 0.45)';
          ctx.beginPath();
          ctx.arc(cr.x, cr.y, cr.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(cr.x - cr.r * 0.15, cr.y - cr.r * 0.15, cr.r * 0.82, 0.3, Math.PI * 1.1);
          ctx.stroke();
        });

        // Fissuras incandescentes em meteoros flamejantes ou gigantes
        if (ast.kind === 'flaming') {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-ast.r * 0.45, -ast.r * 0.15);
          ctx.lineTo(0, ast.r * 0.1);
          ctx.lineTo(ast.r * 0.38, -ast.r * 0.22);
          ctx.stroke();
        }

        ctx.restore();
      }

      /** Desenha a nave acoplada (Columbia + Eagle bem encaixados!) no voo de retorno à Terra */
      function drawDockedReturnShip(isTurbo, invulnTimer, isLanding, landingTimer) {
        ctx.save();

        // Piscar suave quando está invulnerável após dano
        if (invulnTimer > 0 && Math.floor(invulnTimer * 14) % 2 === 0) {
          ctx.globalAlpha = 0.55;
        }

        // 1. Chama principal do motor SPS da nave acoplada (na traseira esquerda)
        if (!isLanding || landingTimer < 1.1) {
          const flameLen = (isTurbo ? 46 : 24) + Math.random() * (isTurbo ? 22 : 12);
          const flameW = isTurbo ? 11.5 : 7.2;
          const flameGrad = ctx.createLinearGradient(-38, 0, -38 - flameLen, 0);
          flameGrad.addColorStop(0, '#ffffff');
          flameGrad.addColorStop(0.24, isTurbo ? '#38e8ff' : '#fde047');
          flameGrad.addColorStop(0.62, isTurbo ? '#0284c7' : '#f97316');
          flameGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = flameGrad;
          ctx.beginPath();
          ctx.moveTo(-38, -flameW);
          ctx.lineTo(-38 - flameLen, 0);
          ctx.lineTo(-38, flameW);
          ctx.closePath();
          ctx.fill();

          // Núcleo branco intenso do jato
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.beginPath();
          ctx.moveTo(-38, -flameW * 0.42);
          ctx.lineTo(-38 - flameLen * 0.48, 0);
          ctx.lineTo(-38, flameW * 0.42);
          ctx.closePath();
          ctx.fill();
        }

        // 2. Nave-mãe Columbia (traseira + cápsula central) deslocada para esquerda
        ctx.save();
        ctx.translate(-12, 0);
        drawColumbiaShape(true, false);
        ctx.restore();

        // 3. Módulo Lunar Eagle acoplado perfeitamente nariz-a-nariz na frente!
        ctx.save();
        ctx.translate(32, 0);
        ctx.scale(-0.78, 0.78);
        drawEagleShape(false, true);
        ctx.restore();

        // 4. Anel luminoso verde confirmando a trava de acoplamento entre as naves
        ctx.strokeStyle = 'rgba(57, 255, 20, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(15, -5.5);
        ctx.lineTo(15, 5.5);
        ctx.stroke();

        // 5. Escudo defletor azul visível no turbo ou após impacto
        if (isTurbo || invulnTimer > 0) {
          const shieldColor = invulnTimer > 0 ? 'rgba(255, 176, 0, 0.45)' : 'rgba(56, 232, 255, 0.35)';
          ctx.strokeStyle = shieldColor;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(2, 0, 52, 22, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 6. Efeitos especiais da reentrada atmosférica e 3 paraquedas Apollo no pouso na Terra
        if (isLanding) {
          if (landingTimer < 1.5) {
            // Arco de plasma alaranjado na frente da nave durante a reentrada
            const heatAlpha = Math.sin((landingTimer / 1.5) * Math.PI);
            ctx.strokeStyle = `rgba(255, 140, 20, ${heatAlpha * 0.9})`;
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(18, 0, 34, -Math.PI * 0.42, Math.PI * 0.42);
            ctx.stroke();
          } else {
            // 3 paraquedas laranja e branco clássicos da Apollo abrindo atrás da cápsula!
            const openT = Math.min(1, (landingTimer - 1.5) / 0.7);
            const chuteOffsets = [-22, 0, 22];
            chuteOffsets.forEach((oy) => {
              const cx = -62 - openT * 28;
              const cy = oy * openT;
              const cr = 13 * openT;

              // Cordas dos paraquedas
              ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(-20, 0);
              ctx.lineTo(cx + cr * 0.3, cy - cr * 0.75);
              ctx.moveTo(-20, 0);
              ctx.lineTo(cx + cr * 0.3, cy + cr * 0.75);
              ctx.stroke();

              // Copa do paraquedas listrada laranja/branco
              ctx.fillStyle = '#f97316';
              ctx.beginPath();
              ctx.arc(cx, cy, cr, Math.PI * 0.55, Math.PI * 1.45);
              ctx.closePath();
              ctx.fill();

              ctx.fillStyle = '#f8fafc';
              ctx.beginPath();
              ctx.arc(cx, cy, cr, Math.PI * 0.82, Math.PI * 1.18);
              ctx.lineTo(cx, cy);
              ctx.closePath();
              ctx.fill();
            });
          }
        }

        ctx.restore();
      }

      function renderGameFrame() {
        ctx.save();

        if (state.screenShake > 0) {
          ctx.translate(
            (Math.random() - 0.5) * state.screenShake,
            (Math.random() - 0.5) * state.screenShake
          );
        }

        const isFlight = state.phase === 'RETURN_FLIGHT' || state.phase === 'EARTH_LANDING';
        const isTurboNow = isFlight && state.ret.keys.turbo && state.ret.turbo > 4;
        drawSpaceBackground(isFlight ? (isTurboNow ? 4.4 : 2.3) : 1);

        if (isFlight) {
          // Lua ficando para trás na esquerda no começo do trajeto
          drawRecedingMoon(state.ret.progress);

          // Planeta Terra crescendo majestoso conforme a nave se aproxima!
          const minDim = Math.min(canvasWidth, canvasHeight);
          const landingGrow = state.phase === 'EARTH_LANDING'
            ? Math.min(1, state.ret.landingTimer / 2.8) * 0.14
            : 0;
          const earthR = minDim * (0.14 + state.ret.progress * 0.25 + landingGrow);
          const earthX = canvasWidth * (0.94 - state.ret.progress * 0.10 - landingGrow * 0.35);
          const earthY = canvasHeight * 0.5;

          drawEarthPlanet(earthX, earthY, earthR);

          // Avisos na borda direita para meteoros flamejantes prestes a entrar
          state.ret.asteroids.forEach((ast) => {
            if (ast.kind === 'flaming' && ast.x > canvasWidth - 10) {
              ctx.save();
              ctx.fillStyle = '#ff3b30';
              ctx.font = 'bold 14px "Share Tech Mono", monospace';
              ctx.fillText('⚠️', canvasWidth - 26, Math.max(24, Math.min(canvasHeight - 16, ast.y + 5)));
              ctx.restore();
            }
            drawRealisticAsteroid(ast);
          });

          // Estrelas douradas bônus
          state.ret.pickups.forEach((pk) => {
            ctx.save();
            ctx.translate(pk.x, pk.y);
            ctx.rotate(state.time * 2.1);
            const s = 1 + Math.sin(pk.pulse) * 0.12;
            ctx.scale(s, s);
            ctx.fillStyle = '#ffd700';
            ctx.shadowColor = '#ffd700';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
              const radius = i % 2 === 0 ? pk.r : pk.r * 0.44;
              const angle = -Math.PI / 2 + i * Math.PI / 5;
              const x = Math.cos(angle) * radius;
              const y = Math.sin(angle) * radius;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          });

          // Nave acoplada (Columbia + Eagle) pilotada manualmente
          ctx.save();
          ctx.translate(state.ret.shipX, state.ret.shipY);
          ctx.rotate(state.ret.tilt);
          drawDockedReturnShip(
            isTurboNow,
            state.ret.invuln,
            state.phase === 'EARTH_LANDING',
            state.ret.landingTimer
          );
          ctx.restore();
        } else {
          drawMoonSurface();
          drawTelemetryGrid();
          drawOrbitalPaths();

          updateColumbiaTransform();
          ctx.save();
          ctx.translate(state.columbiaPos.x, state.columbiaPos.y);
          ctx.rotate(state.columbiaPos.angle);
          drawColumbiaShape(state.phase === 'DOCKED_HOLD', LEVEL_BASE[state.level].emergency);
          ctx.restore();

          ctx.save();
          ctx.translate(state.eaglePos.x, state.eaglePos.y);
          ctx.rotate(state.eaglePos.angle);
          drawEagleShape(
            state.phase === 'ANIMATING_SUCCESS' || state.phase === 'ANIMATING_FAIL',
            state.phase === 'DOCKED_HOLD'
          );
          ctx.restore();
        }

        state.particles.forEach((pt) => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          if (pt.kind === 'ring') {
            ctx.strokeStyle = '#39ff14';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            const colors = {
              flame: '#ffb000',
              vent: '#60a5fa',
              sparkRed: '#ff3b30',
              sparkGold: '#ffd700',
              sparkGreen: '#39ff14'
            };
            ctx.fillStyle = colors[pt.kind] || '#ffffff';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });

        ctx.restore();
      }

      let lastFrameTime = performance.now();

      function animationLoop(now) {
        const dt = Math.min(0.033, Math.max(0, (now - lastFrameTime) / 1000));
        lastFrameTime = now;
        updateSimulation(dt);
        renderGameFrame();
        requestAnimationFrame(animationLoop);
      }

      function initializeGame() {
        initSpaceAssets();
        resizeCanvas();
        renderRoadmap(dom.startRoadmap, state.mode);
        syncModeGridSelection(dom.startModeGrid, state.mode);
        updateHUD();
        dom.startModal.classList.add('open');
      }

      window.addEventListener('resize', resizeCanvas);
      initializeGame();
      requestAnimationFrame(animationLoop);
    })();
/* Alle Geräusche werden im Browser erzeugt, es gibt keine Audiodateien. */
(function () {
  'use strict';

  function baueTon(ctx) {
    const sr = ctx.sampleRate;
    const rnd = (a, b) => a + Math.random() * (b - a);

    const summe = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14; limiter.knee.value = 10; limiter.ratio.value = 8;
    limiter.attack.value = 0.002; limiter.release.value = 0.28;
    summe.connect(limiter); limiter.connect(ctx.destination);

    function puffer(sek, kanaele, f) {
      const n = Math.floor(sek * sr), b = ctx.createBuffer(kanaele, n, sr);
      for (let c = 0; c < kanaele; c++) f(b.getChannelData(c), n);
      return b;
    }
    const rauschen = puffer(4, 2, (d, n) => { for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; });

    // Nachhall der Bucht
    const hall = ctx.createConvolver();
    hall.buffer = puffer(3.2, 2, (d, n) => {
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        lp += ((Math.random() * 2 - 1) - lp) * (0.5 * (1 - t) + 0.03);
        d[i] = lp * Math.pow(1 - t, 3.2) * (i < sr * 0.03 ? i / (sr * 0.03) : 1);
      }
    });
    const hallPegel = ctx.createGain(); hallPegel.gain.value = 0.55;
    hall.connect(hallPegel); hallPegel.connect(summe);

    // Knistern: viele winzige Funkenschläge
    const knistern = puffer(2.4, 2, (d, n) => {
      for (let k = 0; k < 190; k++) {
        const s = Math.floor(Math.pow(Math.random(), 1.3) * (n - 600)), a = rnd(0.15, 1) * (1 - s / n), l = rnd(40, 260);
        for (let i = 0; i < l * 2; i++) d[s + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / (l * 0.3));
      }
    });

    function ausgang(pan, trocken, nass) {
      const g = ctx.createGain(); let ende = g;
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)) * 0.7; g.connect(p); ende = p; }
      const a = ctx.createGain(), b = ctx.createGain();
      a.gain.value = trocken; b.gain.value = nass;
      ende.connect(a); a.connect(summe); ende.connect(b); b.connect(hall);
      return g;
    }
    function quelle(buf, t, dauer, rate, loop) {
      const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate || 1; s.loop = !!loop;
      s.start(t, loop ? Math.random() * 3 : 0); if (dauer) s.stop(t + dauer);
      return s;
    }
    function filter(typ, f, q) { const x = ctx.createBiquadFilter(); x.type = typ; x.frequency.value = f; x.Q.value = q || 0.7; return x; }

    function meer() {
      const t = ctx.currentTime, g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 3); g.connect(summe);
      [[420, 0.09, 0.55, 0.3], [1500, 0.13, 0.10, 0.09]].forEach(([freq, lfoF, basis, hub], i) => {
        const s = quelle(rauschen, t, 0, i ? 1 : 0.6, true), f = filter(i ? 'bandpass' : 'lowpass', freq, 0.5), a = ctx.createGain();
        a.gain.value = basis;
        const lfo = ctx.createOscillator(), h = ctx.createGain(); lfo.frequency.value = lfoF; h.gain.value = hub;
        lfo.connect(h); h.connect(a.gain); lfo.start(t);
        s.connect(f); f.connect(a); a.connect(g);
      });
    }

    function rakete(pan, dauer, laut) {
      const t = ctx.currentTime, o = ausgang(pan, 0.8 * laut, 0.35 * laut);
      const s = quelle(rauschen, t, dauer + 0.1, 1, true), f = filter('bandpass', 700, 1.1), g = ctx.createGain();
      f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2600, t + dauer);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.08); g.gain.exponentialRampToValueAtTime(0.012, t + dauer);
      s.connect(f); f.connect(g); g.connect(o);
      if (Math.random() < 0.45) {
        const p = ctx.createOscillator(), pg = ctx.createGain(), hoch = rnd(1500, 2300);
        p.type = 'sine';
        p.frequency.setValueAtTime(hoch * 0.55, t); p.frequency.exponentialRampToValueAtTime(hoch, t + dauer * 0.55); p.frequency.exponentialRampToValueAtTime(hoch * 0.8, t + dauer);
        pg.gain.setValueAtTime(0.0001, t); pg.gain.exponentialRampToValueAtTime(0.035, t + dauer * 0.3); pg.gain.exponentialRampToValueAtTime(0.0006, t + dauer);
        p.connect(pg); pg.connect(o); p.start(t); p.stop(t + dauer);
      }
    }

    function knall(pan, kraft, knister, warten) {
      const t = ctx.currentTime + 0.06 + (warten || 0), o = ausgang(pan, 0.85 * kraft, 0.75 * kraft);
      // Druckwelle
      const b = ctx.createOscillator(), bg = ctx.createGain(), f0 = rnd(95, 135);
      b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(36, t + 0.32);
      bg.gain.setValueAtTime(0.0001, t); bg.gain.exponentialRampToValueAtTime(1.0, t + 0.012); bg.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
      b.connect(bg); bg.connect(o); b.start(t); b.stop(t + 0.85);
      // Grollen
      const s = quelle(rauschen, t, 1.5, rnd(0.6, 1), true), f = filter('lowpass', 1600, 0.6), g = ctx.createGain();
      f.frequency.setValueAtTime(3800, t); f.frequency.exponentialRampToValueAtTime(220, t + 0.9);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.85, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + 1.3);
      s.connect(f); f.connect(g); g.connect(o);
      if (knister) {
        const k = quelle(knistern, t + rnd(0.35, 0.6), 0, rnd(0.85, 1.25)), kf = filter('highpass', 1800), kg = ctx.createGain();
        kg.gain.value = 0.5; k.connect(kf); kf.connect(kg); kg.connect(o);
      }
    }

    function glocke(t, f, laut, lang) {
      const o = ausgang(rnd(-0.5, 0.5), laut, laut * 0.9);
      [[0.5, 0.35, 1], [1, 0.6, 0.9], [1.19, 0.32, 0.7], [1.5, 0.2, 0.6], [2, 0.36, 0.5], [2.74, 0.16, 0.3], [4.1, 0.08, 0.18]].forEach(([m, a, d]) => {
        const x = ctx.createOscillator(), g = ctx.createGain(); x.frequency.value = f * m;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0005, t + lang * d);
        x.connect(g); g.connect(o); x.start(t); x.stop(t + lang * d + 0.05);
      });
    }

    // Glitzern, während sich 2027 bildet, dann Glockenschläge
    function funkeln() {
      const t = ctx.currentTime, leiter = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349.3, 2637, 3136, 3520];
      for (let i = 0; i < 34; i++) {
        const z = t + 0.2 + i * 0.075 + rnd(0, 0.05), f = leiter[Math.min(9, Math.floor(i / 34 * 6 + rnd(0, 4)))];
        const x = ctx.createOscillator(), g = ctx.createGain(), o = ausgang(rnd(-1, 1), 0.5, 0.9);
        x.frequency.value = f;
        g.gain.setValueAtTime(0.0001, z); g.gain.exponentialRampToValueAtTime(rnd(0.03, 0.085), z + 0.006); g.gain.exponentialRampToValueAtTime(0.0004, z + rnd(0.5, 1.4));
        x.connect(g); g.connect(o); x.start(z); x.stop(z + 1.5);
      }
      [261.6, 329.6, 392, 523.3].forEach((f, i) => {
        const x = ctx.createOscillator(), g = ctx.createGain(); x.type = 'triangle'; x.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 2.2 + i * 0.2); g.gain.linearRampToValueAtTime(0.0001, t + 9);
        x.connect(g); g.connect(hall); g.connect(summe); x.start(t); x.stop(t + 9.1);
      });
      [261.6, 196, 220, 261.6, 196, 261.6].forEach((f, i) => glocke(t + 2.4 + i * 1.25, f, 0.2, 4.5));
    }

    return { ctx, summe, meer, rakete, knall, funkeln };
  }

  window.baueTon = baueTon;
})();

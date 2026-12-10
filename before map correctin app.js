(() => {
      'use strict';

      const $ = (id) => document.getElementById(id);
      const escapeHTML = (str) =>
        String(str ?? '').replace(/[&<>"']/g, (ch) => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[ch]));


      
      const STORAGE = {
        JAR: 'leahos_hub_biscuit_jar_v5',
        MAP: 'leahos_hub_map_progress_v6',
        NOTES: 'leahos_hub_tiny_blog_notes_v5',
        TESTIMONIALS_PENDING: 'leahos_hub_testimonials_pending_v2',
        CUDDLES: 'leahos_hub_cuddle_count_v5',
        VISITOR_ID: 'leahos_visitor_id_v1',
        DEVICE_FP: 'leahos_device_fp_v1',
        VISITOR_EMAIL: 'leahos_visitor_email_v1',
        SHEET_URL: 'leahos_sheet_webhook_url_v1',
        SHEET_LOG: 'leahos_visitor_sheet_log_v1',
        REWARD_CLAIM: 'leahos_sealed_envelope_v1'
      };

      /* =====================================================================
         SITE CONFIGURATION (FIREBASE ADMIN, GSHEETS WEBHOOK & APP LINKS)
         ===================================================================== */
      const DEFAULT_SHEET_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbyw3WM3fAmu-KQ3JhRrajVGOPaHVS0ra39RKuqF8hns4lSX8JhC4kiV3S8eaoAZJ72S/exec';
      const BUSINESS_CONTACT_EMAIL = 'doyenwilfred@gmail.com';
      const FIREBASE_ADMIN_EMAIL = 'doyenwilfred@gmail.com';

      // Paste your Firebase Web App config from Firebase Console → Project Settings:
      const FIREBASE_CONFIG = {
        apiKey: 'AIzaSyAzlDkcQpA6re5EJ9M7c01QsDPc24qcAJM',
        authDomain: 'leahportfolio-b347a.firebaseapp.com',
        projectId: 'leahportfolio-b347a',
        storageBucket: 'leahportfolio-b347a.firebasestorage.app',
        messagingSenderId: '1016654298604',
        appId: '1:1016654298604:web:797b1f610ee58a123094c9'
      };

      const APP_LINKS = {
        study: 'https://ss-orpin-beta.vercel.app/',
        plan: 'https://leahplan.web.app',
        nourish: 'https://b0607ea4.sibforms.com/serve/MUIFAOEGQAbkt7lj6ncITmX6kPPRs5xK7t8fCeYXfXQma4MxdLcpHbylhSxI_F0KZ903FxWgB3pteCom7GR0N94_hl17hi7tM6Z69Ttg0i4_51SxUSuHkBzfs8k0cOS66PMGFlFHJEpfQdP7i3W_bq7YiWGIBJ2NmVW2OR9dmZwsH7DjgKkftNAyGk6JlUrjUS0h2APpQXZU7lIFLg==',
        lagom: 'https://leahlagom.web.app',
        runway: 'https://b0607ea4.sibforms.com/serve/MUIFAEiZ0bnK088eq_-vYaB0g_-aaRH31Yw7kd3yd0x5gR_kEIbj4BD6fq9OCZWihVyTkYcZmqOU9AONiq5rkv8MPSWdJOr1vgPzU0Z1LbxOuQtzGvBqD-2XVANSYLLNPuTfO9j-0RtTEKLr9gedSdlcDbZu2HmYpSNy9uckGhgOksMNZDlB4qlf_ifZTrn18sdwEoonPYHrrGloYQ==',
        buddy: 'https://b0607ea4.sibforms.com/serve/MUIFAKGMdLSoTddRPD7s2qgMgXftGeUXZ6VHzdKP2Eg114olL9opRlBBrcCDP-p_R0VtU_EpacTlRiGDchOjqWUdKdG9gKFVdFAWGrY6cHFdkiYqpSUxPm797mwLjDpach7XNyDn2CBeDt0Xz2GunXGMovEFPz5SrdGqUy7A91WgPGlHZgHpL9wH57ytFoe8BbCoprInYWXAnS7gWw==',
        anchor: 'leahanchor_leahos_daily_concrete_wins_log.html'
      };

      let fbAuth = null;
      let fbDb = null;
      const isFirebaseConfigured = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
      if (isFirebaseConfigured && typeof window.firebase !== 'undefined') {
        try {
          if (!window.firebase.apps.length) {
            window.firebase.initializeApp(FIREBASE_CONFIG);
          }
          fbAuth = window.firebase.auth();
          fbDb = window.firebase.firestore();
        } catch (_) {}
      }

      /* =====================================================================
         VISITOR ID, DEVICE FINGERPRINT & GOOGLE SHEET SYNC ENGINE
         ===================================================================== */

      function hashStringFNV1a(str) {
        let h = 0x811c9dc5;
        for (let i = 0; i < str.length; i++) {
          h ^= str.charCodeAt(i);
          h = Math.imul(h, 0x01000193);
        }
        return (h >>> 0).toString(16).padStart(8, '0');
      }

      function computeDeviceFingerprint() {
        try {
          let canvasSig = '';
          try {
            const c = document.createElement('canvas');
            c.width = 180;
            c.height = 36;
            const cx = c.getContext('2d');
            if (cx) {
              cx.textBaseline = 'top';
              cx.font = '14px Arial';
              cx.fillStyle = '#3c214e';
              cx.fillText('LeahOS-FP-2026', 4, 4);
              canvasSig = c.toDataURL().slice(-64);
            }
          } catch (_) {}

          const signals = [
            navigator.userAgent || '',
            navigator.language || '',
            (navigator.languages || []).join(','),
            navigator.platform || '',
            String(navigator.hardwareConcurrency || ''),
            String(navigator.deviceMemory || ''),
            String(navigator.maxTouchPoints || 0),
            `${screen.width}x${screen.height}x${screen.colorDepth}`,
            Intl.DateTimeFormat().resolvedOptions().timeZone || '',
            String(new Date().getTimezoneOffset()),
            canvasSig
          ].join('|');

          const fp = 'fp_' + hashStringFNV1a(signals) + hashStringFNV1a(signals.split('').reverse().join(''));
          writeJSON(STORAGE.DEVICE_FP, fp);
          return fp;
        } catch (_) {
          return readJSON(STORAGE.DEVICE_FP, '') || 'fp_unknown';
        }
      }

      function getOrCreateVisitorId() {
        let vid = readJSON(STORAGE.VISITOR_ID, '');
        if (!vid) {
          const rand = (window.crypto && crypto.randomUUID)
            ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
            : (Math.random().toString(36).slice(2, 10) + Date.now().toString(36));
          vid = 'vis_' + rand;
          writeJSON(STORAGE.VISITOR_ID, vid);
        }
        return vid;
      }

      const VISITOR_ID = getOrCreateVisitorId();
      const DEVICE_FINGERPRINT = computeDeviceFingerprint();

      function getSheetWebhookUrl() {
        const saved = readJSON(STORAGE.SHEET_URL, '');
        return (saved || DEFAULT_SHEET_WEBHOOK_URL || '').trim();
      }

      function getSheetLogs() {
        const logs = readJSON(STORAGE.SHEET_LOG, []);
        return Array.isArray(logs) ? logs : [];
      }

      function updateSheetLogCounter() {
        const pill = $('sheet-log-count-pill');
        if (pill) {
          const count = getSheetLogs().length;
          pill.textContent = `${count} row${count === 1 ? '' : 's'} logged`;
        }
      }

      async function sendRowToGoogleSheet(row, webhookUrl) {
        if (!webhookUrl) return false;
        try {
          const res = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(row)
          });
          return Boolean(res && res.ok);
        } catch (_) {
          return false;
        }
      }

      async function recordVisitorSheetRow({ eventType = 'page_visit', email = '', name = '', details = '', extra = {} } = {}) {
        const cleanEmail = (email || '').trim();
        if (cleanEmail) {
          writeJSON(STORAGE.VISITOR_EMAIL, cleanEmail);
        }
        const effectiveEmail = cleanEmail || readJSON(STORAGE.VISITOR_EMAIL, '') || '';
        const webhookUrl = getSheetWebhookUrl();

        const row = {
          id: 'row_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          timestamp: new Date().toISOString(),
          visitorId: VISITOR_ID,
          deviceFingerprint: DEVICE_FINGERPRINT,
          email: effectiveEmail,
          eventType,
          name: (name || '').trim(),
          details: (details || '').trim(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
          screen: `${screen.width}x${screen.height}`,
          platform: navigator.platform || '',
          ...extra,
          synced: false
        };

        if (webhookUrl) {
          row.synced = await sendRowToGoogleSheet(row, webhookUrl);
        }

        const logs = getSheetLogs();
        logs.unshift(row);
        writeJSON(STORAGE.SHEET_LOG, logs.slice(0, 250));
        updateSheetLogCounter();
        return row;
      }

      function exportSheetLogsToCSV() {
        const logs = getSheetLogs();
        const headers = [
          'Timestamp',
          'Visitor ID',
          'Device Fingerprint',
          'Email Address',
          'Event Type',
          'Name / Context',
          'Details',
          'Timezone',
          'Screen',
          'Platform'
        ];
        const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lines = [
          headers.join(','),
          ...logs.map((r) => [
            r.timestamp,
            r.visitorId,
            r.deviceFingerprint,
            r.email,
            r.eventType,
            r.name,
            r.details,
            r.timezone,
            r.screen,
            r.platform
          ].map(csvEscape).join(','))
        ];
        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `leahos-visitors-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }

      function readJSON(key, fallback) {
        try {
          const raw = localStorage.getItem(key);
          return raw ? JSON.parse(raw) : fallback;
        } catch (_) {
          return fallback;
        }
      }

      function writeJSON(key, val) {
        try {
          localStorage.setItem(key, JSON.stringify(val));
        } catch (_) {}
      }

      function readSession(key, fallback = null) {
        try {
          const val = sessionStorage.getItem(key);
          return val !== null ? val : fallback;
        } catch (_) {
          return fallback;
        }
      }

      function writeSession(key, val) {
        try {
          sessionStorage.setItem(key, String(val));
        } catch (_) {}
      }

      function removeSession(key) {
        try {
          sessionStorage.removeItem(key);
        } catch (_) {}
      }

      async function copyTextToClipboard(text) {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try {
            await navigator.clipboard.writeText(text);
            return true;
          } catch (_) {}
        }
        const temp = document.createElement('textarea');
        temp.value = text;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        let ok = false;
        try {
          ok = document.execCommand('copy');
        } catch (_) {}
        document.body.removeChild(temp);
        return ok;
      }

      /* =====================================================================
         0. CUTE WEB AUDIO CHIMES/BARKS + OPTIONAL SPEECH SYNTHESIS
         ===================================================================== */
      let voiceEnabled = false;
      let audioCtx = null;

      function ensureAudioContext() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        if (!audioCtx) audioCtx = new AudioContextClass();
        if (audioCtx.state === 'suspended') {
          audioCtx.resume().catch(() => {});
        }
        return audioCtx;
      }

      function playMascotSound(who) {
        if (!voiceEnabled) return;
        try {
          const ctxAudio = ensureAudioContext();
          if (!ctxAudio) return;
          const now = ctxAudio.currentTime;
          const osc = ctxAudio.createOscillator();
          const gain = ctxAudio.createGain();

          if (who === 'dave') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(340, now);
            osc.frequency.exponentialRampToValueAtTime(560, now + 0.08);
            osc.frequency.exponentialRampToValueAtTime(290, now + 0.18);
            gain.gain.setValueAtTime(0.14, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.connect(gain);
            gain.connect(ctxAudio.destination);
            osc.start(now);
            osc.stop(now + 0.23);
          } else if (who === 'robin') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(660, now);
            osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
            osc.frequency.exponentialRampToValueAtTime(740, now + 0.19);
            gain.gain.setValueAtTime(0.12, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
            osc.connect(gain);
            gain.connect(ctxAudio.destination);
            osc.start(now);
            osc.stop(now + 0.25);
          } else {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(523.25, now);
            osc.frequency.setValueAtTime(659.25, now + 0.1);
            gain.gain.setValueAtTime(0.11, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
            osc.connect(gain);
            gain.connect(ctxAudio.destination);
            osc.start(now);
            osc.stop(now + 0.36);
          }
        } catch (_) {}
      }

      function playChimeNotes(notes = [523.25, 659.25, 783.99]) {
        if (!voiceEnabled) return;
        try {
          const ctxAudio = ensureAudioContext();
          if (!ctxAudio) return;
          const now = ctxAudio.currentTime;
          notes.forEach((freq, idx) => {
            const osc = ctxAudio.createOscillator();
            const gain = ctxAudio.createGain();
            osc.type = 'sine';
            const t0 = now + idx * 0.085;
            osc.frequency.setValueAtTime(freq, t0);
            gain.gain.setValueAtTime(0.0001, t0);
            gain.gain.exponentialRampToValueAtTime(0.09, t0 + 0.025);
            gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
            osc.connect(gain);
            gain.connect(ctxAudio.destination);
            osc.start(t0);
            osc.stop(t0 + 0.58);
          });
        } catch (_) {}
      }

      let cachedVoices = [];

      function loadMascotVoices() {
        if (!('speechSynthesis' in window)) return;
        try {
          cachedVoices = window.speechSynthesis.getVoices() || [];
        } catch (_) {}
      }

      if ('speechSynthesis' in window) {
        loadMascotVoices();
        window.speechSynthesis.onvoiceschanged = loadMascotVoices;
      }

      function pickMascotVoice(who) {
        if (!cachedVoices.length) loadMascotVoices();
        const enVoices = cachedVoices.filter((v) => /^en/i.test(v.lang));
        if (!enVoices.length) return null;

        const daveVoice =
          enVoices.find((v) => /male|daniel|david|alex|george|arthur|ryan|guy|uk english male/i.test(v.name)) ||
          enVoices[0];

        if (who === 'dave') return daveVoice;

        const plushieVoice =
          enVoices.find((v) => v !== daveVoice && /female|samantha|victoria|karen|serena|moira|aria|jenny|zira|uk english female/i.test(v.name)) ||
          enVoices.find((v) => v !== daveVoice) ||
          enVoices[0];

        if (who === 'robin') {
          return enVoices.find((v) => v !== daveVoice && v !== plushieVoice) || daveVoice;
        }

        return plushieVoice;
      }

      function speakAloud(text, who) {
        if (!voiceEnabled) return;
        playMascotSound(who);
        try {
          if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const cleanText = text.replace(/[“”*🐕🧸🎀🌀🤗✨💚💜🌿🛫🧩⏱️🗓️🍵🌙🐬🐦🥤🍶⚓]/g, '');
            const utter = new SpeechSynthesisUtterance(cleanText);
            const chosenVoice = pickMascotVoice(who);
            if (chosenVoice) utter.voice = chosenVoice;
            if (who === 'dave') {
              utter.pitch = 1.42;
              utter.rate = 1.18;
            } else if (who === 'robin') {
              utter.pitch = 1.24;
              utter.rate = 1.14;
            } else {
              utter.pitch = 0.86;
              utter.rate = 0.88;
            }
            window.speechSynthesis.speak(utter);
          }
        } catch (_) {}
      }

      /* =====================================================================
         1. VIEW NAVIGATION & COMPANION BOUNDARY ENFORCEMENT
         - `home`: Clean welcome hero only (guide bar hidden)
         - `business` & `testimonials`: Strictly companion-free (guide bar hidden)
         - `ecosystem`, `map`, `maze`, `blog`: Guide bar mounted & active
         ===================================================================== */
      const VIEWS = ['home', 'ecosystem', 'business', 'map', 'maze', 'testimonials', 'blog', 'contact'];
      const COMPANION_ALLOWED_VIEWS = new Set(['ecosystem', 'map', 'maze', 'blog']);

      function syncCompanionBoundary(viewName) {
        const guideBar = $('companion-guide-bar');
        const isAllowed = COMPANION_ALLOWED_VIEWS.has(viewName);
        if (guideBar) {
          guideBar.classList.toggle('hidden', !isAllowed);
          guideBar.setAttribute('aria-hidden', String(!isAllowed));
        }
        if (!isAllowed) {
          document.querySelectorAll('.floating-cuddle-particle').forEach((el) => el.remove());
          $('companion-toast')?.classList.add('hidden');
          if ('speechSynthesis' in window) {
            try { window.speechSynthesis.cancel(); } catch (_) {}
          }
        }
      }

      function switchView(viewName) {
        if (!VIEWS.includes(viewName)) viewName = 'home';

        VIEWS.forEach((v) => {
          const sec = $('view-' + v);
          const tab = $('tab-' + v);
          const isMatch = v === viewName;
          if (sec) sec.classList.toggle('hidden', !isMatch);
          if (tab) {
            tab.classList.toggle('active', isMatch);
            tab.setAttribute('aria-current', isMatch ? 'page' : 'false');
          }
        });

        syncCompanionBoundary(viewName);
        if (typeof window.gtag === 'function') {
          window.gtag('event', 'page_view', {
            page_title: `LeahOS - ${viewName}`,
            page_path: `/${viewName}`
          });
        }
        if (typeof syncTourToView === 'function') {
          syncTourToView(viewName);
        }

        if (viewName === 'maze' && typeof drawMaze === 'function') {
          drawMaze(performance.now());
        }
        if (viewName === 'testimonials' && typeof loadApprovedTestimonialsFromSheet === 'function') {
          loadApprovedTestimonialsFromSheet();
        }
      }

      document.querySelectorAll('.nav-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          const v = btn.dataset.view;
          if (!v) return;
          switchView(v);
          if (v === 'ecosystem') {
            daveSay('“Okay, while you’re here 👀  -  explore all 7 personal tools from Study Tracker to LeahAnchor!”');
            plushieSay('“*soft plushie hug* Take your time-no guilt spirals, small sessions count too.”');
            robinSay('“WEE-WOO! Hydration Patrol active 🐬🐦🥤🍶 — grab a sip of water while you browse!”');
          } else if (v === 'map') {
            daveSay('“Tap any of the 9 stops on the Personal Map! Mr Plushie, Robin, and I will guide you through every app.”');
          } else if (v === 'maze') {
            daveSay('“Burrow Dash! Scoop up all 5 sparkles to wake up the portal in the bottom-right corner.”');
          } else if (v === 'blog') {
            plushieSay('“*soft page rustle* Welcome to the Tiny Blog & Future Notes shelf.”');
          }
        });
      });

      document.querySelectorAll('[data-go-view]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const targetView = btn.dataset.goView;
          const focusPlace = btn.dataset.focusPlace;
          switchView(targetView);
          if (targetView === 'map' && focusPlace && typeof openStopRoom === 'function') {
            openStopRoom(focusPlace);
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      $('brand-home-trigger')?.addEventListener('click', () => {
        switchView('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      $('brand-home-trigger')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          switchView('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });

      $('btn-hero-business')?.addEventListener('click', () => {
        switchView('business');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      $('btn-hero-start-tour')?.addEventListener('click', () => {
        switchView('ecosystem');
        triggerDaveTailChase({ silentSpeech: true });
        triggerCuddlesGalore({ silentSpeech: true, countCuddle: false });
        triggerHydrationPatrol({ silentSpeech: true });
        daveSay('“Stop 1/4: Welcome to the animated tour! I’m Dave 🐕-let’s check out Study Tracker, Leah Plan, Leah Nourish, Leah Lagom, LeahAnchor, AuDHD Runway, and LeahBuddy!”', true);
        plushieSay('“And I’m Mr Plushie 🧸🎀! Free cuddles galore while you explore your study era and gentle daily rhythms.”', false);
        robinSay('“And I’m Rob the Cup Cop 🐦! Hydration Patrol on duty—take a sip of water before we roll!”', false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      /* =====================================================================
         2. DAVE 🐕, MR PLUSHIE 🧸🎀 & ROBIN THE HYDRATION GOBLIN 🐬🐦 🥤🍶
         ===================================================================== */
      const tourStops = [
        {
          view: 'ecosystem',
          dave: '“Stop 1/4: Personal Ecosystem! Explore Study Tracker, LeahPlan, Leah Nourish, and LeahAnchor for your study era and daily rhythms.”',
          plushie: '“*cozy hug* Soft weekly planning, mindful eating, and study momentum with zero guilt spirals.”',
          robin: '“WEE-WOO! Robin the Blue Hydration Menace checking your water bottle before Stop 2 🐬🐦🥤🍶!”'
        },
        {
          view: 'map',
          dave: '“Stop 2/4: The 9-Stop Land of LeahOS! Tap any stop to view its description below and collect pocket trinkets.”',
          plushie: '“Every single app and tool has its own stop description and interactive check-in!”',
          robin: '“I’m hosting Stop 9 at LeahAnchor ⚓—come log your 3 daily wins and hydrate!”'
        },
        {
          view: 'maze',
          dave: '“Stop 3/4: Burrow Dash! Grab all 5 sparkles to open the portal in the bottom-right corner.”',
          plushie: '“I’ll be cheering you on with my bow 🎀 every step of the way!”',
          robin: '“Maze sprint hydration check! One sip per sparkle collected 🥤!”'
        },
        {
          view: 'blog',
          dave: '“Stop 4/4: Tiny Blog! Read Leah’s short notes here, or switch to Business Tools anytime from the top bar.”',
          plushie: '“*cuddles galore* Thanks for touring with us! Come back whenever you’d like.”',
          robin: '“Tour complete—Siren still armed! Stay hydrated out there, citizen 🐦!”'
        }
      ];

      let daveIdx = 0;
      let plushieIdx = 0;
      let robinIdx = 0;
      let tourIdx = 0;

      function syncTourToView(viewName) {
        const pos = tourStops.findIndex((s) => s.view === viewName);
        if (pos === -1) return;
        tourIdx = (pos + 1) % tourStops.length;
        const btn = $('btn-take-tour');
        if (btn) {
          btn.textContent = tourIdx === 0
            ? '✨ Restart Tour (1/4)'
            : `✨ Next Tour Stop (${tourIdx + 1}/${tourStops.length})`;
        }
      }
      let cuddleCount = Number(readJSON(STORAGE.CUDDLES, 0)) || 0;
      let chaseTimer = null;
      let robinTimer = null;

      function updateCuddlePill() {
        const pill = $('cuddle-counter-pill');
        if (pill) pill.textContent = `🤗 ${cuddleCount} cuddle${cuddleCount === 1 ? '' : 's'}`;
      }

      function animateBubble(bubbleEl, text) {
        if (!bubbleEl) return;
        bubbleEl.textContent = text;
        bubbleEl.classList.remove('bubble-pop');
        void bubbleEl.offsetWidth;
        bubbleEl.classList.add('bubble-pop');
      }

      function daveSay(text, audible = false) {
        animateBubble($('dave-speech-bubble'), text);
        if (audible) speakAloud(text, 'dave');
      }

      function plushieSay(text, audible = false) {
        animateBubble($('plushie-speech-bubble'), text);
        if (audible) speakAloud(text, 'plushie');
      }

      function robinSay(text, audible = false) {
        animateBubble($('robin-speech-bubble'), text);
        if (audible) speakAloud(text, 'robin');
      }

      window.guideSpeak = (who, text) => {
        const lower = (who || '').toLowerCase();
        if (lower.includes('plushie')) plushieSay(text, true);
        else if (lower.includes('robin') || lower.includes('rob')) robinSay(text, true);
        else daveSay(text, true);
      };

      function triggerDaveTailChase({ silentSpeech = false } = {}) {
        const arena = $('dave-arena');
        const badge = $('dave-status-badge');
        if (arena) {
          arena.classList.remove('chasing-tail');
          void arena.offsetWidth;
          arena.classList.add('chasing-tail');
          clearTimeout(chaseTimer);
          chaseTimer = setTimeout(() => {
            arena.classList.remove('chasing-tail');
            if (badge) badge.textContent = 'READY FOR ZOOMIES';
          }, 3400);
        }
        if (badge) badge.textContent = 'CHASING TAIL!';

        if (!silentSpeech) {
          const zoomieLines = [
            '“NYOOOM! Chasing my tail right now! Almost got it. WHOA dizzy doggo! 🐕🌀”',
            '“BORK BORK! Tail-chase mode! Count how fast I spin - okay, getting dizzy!”',
            '“*spins in a circle* Look at me go! Alright, settling back down now!”'
          ];
          const line = zoomieLines[daveIdx % zoomieLines.length];
          daveIdx++;
          daveSay(line, true);
        }
      }

      function spawnCuddleShower(originEl) {
        const emojis = ['🤗', '💚', '🎀', '🫂', '✨', '🌿', '🧸'];
        const rect = originEl
          ? originEl.getBoundingClientRect()
          : { left: window.innerWidth * 0.5, top: 140, width: 60, height: 60 };

        for (let i = 0; i < 14; i++) {
          const span = document.createElement('span');
          span.className = 'floating-cuddle-particle';
          span.textContent = emojis[i % emojis.length];
          const spreadX = (Math.random() - 0.5) * 260;
          const startX = Math.max(16, Math.min(window.innerWidth - 44, rect.left + rect.width / 2 + spreadX));
          const startY = Math.max(40, rect.top + (Math.random() - 0.3) * 40);
          span.style.left = startX + 'px';
          span.style.top = startY + 'px';
          span.style.animationDelay = (i * 0.05) + 's';
          document.body.appendChild(span);
          setTimeout(() => span.remove(), 2500);
        }
      }

      function triggerCuddlesGalore({ silentSpeech = false, countCuddle = true } = {}) {
        if (countCuddle) {
          cuddleCount += 1;
          writeJSON(STORAGE.CUDDLES, cuddleCount);
          updateCuddlePill();
        }

        const arena = $('plushie-arena');
        if (arena) {
          arena.classList.remove('cuddle-burst');
          void arena.offsetWidth;
          arena.classList.add('cuddle-burst');
        }

        spawnCuddleShower(arena);

        if (!silentSpeech) {
          const cuddleSpeeches = [
            '“*MEGA SQUISH* Cuddles galore! Sending warm mint-and-lavender hugs your way! 🧸🎀💚”',
            '“*tight cozy squeeze* A soft hug for right now - zero rush, zero pressure.”',
            '“Mr Plushie 🎀 here with extra cuddles! You’re doing great.”',
            '“*softest plushie hug* Even Dave is giving a happy tail-wag from his spot! 🐕🧸”'
          ];
          const line = cuddleSpeeches[plushieIdx % cuddleSpeeches.length];
          plushieIdx++;
          plushieSay(line, true);
        }
      }

      function triggerHydrationPatrol({ silentSpeech = false } = {}) {
        const arena = $('robin-arena');
        const badge = $('robin-status-badge');
        if (arena) {
          arena.classList.remove('patrol-burst');
          void arena.offsetWidth;
          arena.classList.add('patrol-burst');
        }
        if (badge) {
          badge.textContent = 'PATROL ACTIVE!';
          clearTimeout(robinTimer);
          robinTimer = setTimeout(() => {
            badge.textContent = 'SIREN ARMED';
          }, 3200);
        }

        if (!silentSpeech) {
          const patrolLines = [
            '“WEE-WOO! Robin the Blue Hydration Menace here 🐬🐦🥤🍶 — take three sips of water right now, citizen!”',
            '“Cup Cop inspection! Is your water bottle empty? Refill time—hydration keeps the brain fog away!”',
            '“*chirp-splash* Official Hydration Patrol reminder: unclench your jaw, drop your shoulders, and sip some water!”'
          ];
          const line = patrolLines[robinIdx % patrolLines.length];
          robinIdx++;
          robinSay(line, true);
        }
      }

      $('dave-arena')?.addEventListener('click', () => triggerDaveTailChase());
      $('dave-arena')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerDaveTailChase();
        }
      });
      $('btn-chase-tail')?.addEventListener('click', () => triggerDaveTailChase());

      $('plushie-arena')?.addEventListener('click', () => triggerCuddlesGalore());
      $('plushie-arena')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerCuddlesGalore();
        }
      });
      $('btn-cuddles-galore')?.addEventListener('click', () => triggerCuddlesGalore());

      $('robin-arena')?.addEventListener('click', () => triggerHydrationPatrol());
      $('robin-arena')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerHydrationPatrol();
        }
      });
      $('btn-hydration-patrol')?.addEventListener('click', () => triggerHydrationPatrol());

      $('btn-take-tour')?.addEventListener('click', () => {
        const stop = tourStops[tourIdx % tourStops.length];
        switchView(stop.view);
        if (stop.view === 'ecosystem') {
          triggerDaveTailChase({ silentSpeech: true });
        }
        daveSay(stop.dave, true);
        plushieSay(stop.plushie, false);
        if (stop.robin) robinSay(stop.robin, false);
      });

      $('btn-toggle-voice')?.addEventListener('click', () => {
        voiceEnabled = !voiceEnabled;
        const btn = $('btn-toggle-voice');
        btn.setAttribute('aria-pressed', String(voiceEnabled));
        btn.textContent = voiceEnabled ? '🔊 Voice & Chimes: On' : '🔇 Voice: Off (Tap for Sound)';
        if (voiceEnabled) {
          ensureAudioContext();
          playChimeNotes([587.33, 880, 1174.66]);
          daveSay('“Sound and chimes are ON! Click me anytime to watch me chase my tail.”', true);
        } else if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      });

      updateCuddlePill();

      
      /* =====================================================================
         4. INTERACTIVE EXPLORATION MAP ("THE LAND OF LEAHOS")
         ONLY keeps:
         1. Description under the map (Stop Room Panel)
         2. Trinkets
         3. Explorer's Pocket Log
         ===================================================================== */
      const STOP_ORDER = ['burrow', 'study', 'plan', 'nourish', 'lagom', 'runway', 'buddy', 'moon', 'anchor'];

      const LANDMARKS = {
        burrow: {
          title: '🏡 Cozy Burrow  -  Home Base & Hub',
          eyebrow: '🧸 Personal Ecosystem Hub',
          roomType: 'personal',
          host: 'plushie',
          hostAvatar: '🧸🎀',
          hostName: 'Mr Plushie 🧸🎀 · Personal Ecosystem Host',
          x: 110,
          y: 125,
          speech: '“*velvety welcome hug* Welcome inside the Cozy Burrow! Tap along the trail to explore all 7 of Leah’s personal webapps with me, Dave 🐕, and Robin 🐦.”',
          desc: 'Leah’s central home base - bringing tools for your study era, soft planning, mindful eating, procrastination busting, concrete daily wins, and AuDHD-friendly task starts together in one calm meadow.',
          widgetTitle: '✨ Cozy Burrow Room Check-In:',
          widgetOptions: [
            { label: '📚 In My Study Era', response: 'Mr Plushie: “Start at Study Tracker or Leah Plan right down the path!”' },
            { label: '🧠 Need Help Starting', response: 'Mr Plushie: “Dave 🐕 is waving from Leah Lagom, AuDHD Runway, and LeahBuddy!”' },
            { label: '🤗 Just Visiting & Cuddling', response: 'Mr Plushie: “*extra squishy hug* Zero pressure - enjoy wandering the map!”' }
          ],
          actionLabel: '✨ View All 7 Personal Apps',
          actionFn: () => switchView('ecosystem')
        },
        study: {
          title: '⏱️ Study Tracker  -  Study & Focus (Live · Freemium)',
          eyebrow: '🧸 Personal App · Live · Freemium',
          roomType: 'personal',
          host: 'plushie',
          hostAvatar: '🧸🎀',
          hostName: 'Mr Plushie 🧸🎀 · Study & Focus Guide',
          x: 225,
          y: 300,
          speech: '“See where your hours actually went. No guilt spiral, small sessions count too!”',
          desc: 'Study Tracker helps you gently observe your study hours, spot patterns with kindness, and celebrate every small session without burnout.',
          widgetTitle: '⏱️ Pick a gentle focus rhythm to preview:',
          widgetOptions: [
            { label: '🌱 15m Small Session', response: 'Small sessions count too! Logged with zero guilt spiral.' },
            { label: '☕ 10m Tea & Stretch', response: 'Rest counts too! Mr Plushie approves your restorative break.' },
            { label: '📊 View Weekly Hours', response: 'Honest, kind clarity on where your study hours actually went.' }
          ],
          actionLabel: 'Go track it →',
          actionFn: () => window.open(APP_LINKS.study, '_blank', 'noopener,noreferrer')
        },
        plan: {
          title: '🗓️ Leah Plan  -  Soft Planning (Live · Freemium)',
          eyebrow: '🧸 Personal App · Live · Freemium',
          roomType: 'personal',
          host: 'plushie',
          hostAvatar: '🧸🎀',
          hostName: 'Mr Plushie 🧸🎀 · Soft Planning Guide',
          x: 335,
          y: 110,
          speech: '“Your to-do list is not your whole personality. Plan the week softly, change your mind freely!”',
          desc: 'Leah Plan gives you a flexible, low-pressure space to shape your week around real energy levels - so shifting plans feels natural instead of like failure.',
          widgetTitle: '🗓️ Try a soft weekly adjustment:',
          widgetOptions: [
            { label: '🌤️ Light Energy Day', response: 'Moved non-urgent tasks to Thursday - your week adapts to your energy!' },
            { label: '🎯 1 Gentle Anchor', response: 'Picked one main intention for today. Everything else is a bonus.' },
            { label: '🔄 Reshuffle Freely', response: 'Plans updated with zero guilt - your to-do list works for you.' }
          ],
          actionLabel: 'Plan it chill →',
          actionFn: () => window.open(APP_LINKS.plan, '_blank', 'noopener,noreferrer')
        },
        nourish: {
          title: '🍵 Leah Nourish  -  Mindful Eating (Live · Free)',
          eyebrow: '🧸 Personal App · Live · Free',
          roomType: 'personal',
          host: 'plushie',
          hostAvatar: '🧸🎀',
          hostName: 'Mr Plushie 🧸🎀 · Mindful Eating Guide',
          x: 445,
          y: 290,
          speech: '“For when food feels like a fight you keep losing. Gentle, mindful eating support without rigid food rules or all-or-nothing guilt!”',
          desc: 'Leah Nourish offers calm, compassionate check-ins around meals, hunger cues, and hydration - free from strict tracking rules or shame.',
          widgetTitle: '🍵 Choose a mindful nourishment check-in:',
          widgetOptions: [
            { label: '💧 Sip of Water', response: 'Hydration check complete! Gentle care for your body right now.' },
            { label: '🍲 Warm Meal Check', response: 'Noticed hunger cues early and enjoyed a satisfying, rule-free meal.' },
            { label: '🧺 Easy Snack Idea', response: 'Low-prep nourishment ready when executive bandwidth is low.' }
          ],
          actionLabel: 'Explore LeahNourish →',
          actionFn: () => window.open(APP_LINKS.nourish, '_blank', 'noopener,noreferrer')
        },
        lagom: {
          title: '🌿 Leah Lagom  -  Procrastination Killer (Live · Free)',
          eyebrow: '🐕 Personal App · Live · Free',
          roomType: 'personal',
          host: 'dave',
          hostAvatar: '🐕',
          hostName: 'Dave 🐕 · Momentum & Zoomies Guide',
          x: 565,
          y: 115,
          speech: '“Staring at the task for an hour? Let’s do just-enough Lagom momentum - not too much, not too little, just begin!”',
          desc: 'Leah Lagom is your live, free procrastination killer - designed to melt starting friction with calm, just-enough nudges instead of harsh hustle pressure.',
          widgetTitle: '🌿 Try a Lagom anti-procrastination nudge:',
          widgetOptions: [
            { label: '🐾 2-Minute Tiny Start', response: 'Dave: “Boom! Opening the doc for two minutes breaks the freeze!”' },
            { label: '⚖️ Just-Enough Goal', response: 'Dave: “No perfectionism allowed - done-and-calm beats never-started!”' },
            { label: '🔄 Reset the Friction', response: 'Dave: “Shook off the overwhelm - ready for one tiny step.”' }
          ],
          actionLabel: 'Try Leah Lagom →',
          actionFn: () => window.open(APP_LINKS.lagom, '_blank', 'noopener,noreferrer')
        },
        runway: {
          title: '🛫 AuDHD Runway  -  Focus Takeoff (Coming Soon · Free)',
          eyebrow: '🐕 Personal App · Coming Soon · Free',
          roomType: 'personal',
          host: 'dave',
          hostAvatar: '🐕',
          hostName: 'Dave 🐕 · Runway Ground Crew',
          x: 675,
          y: 325,
          speech: '“You crashed again, and now you are calling yourself lazy. Check how overloaded you really are, calm your space, take one tiny step, and rest without guilt. It is not a character flaw. Your setup just needs adjusting. Brains aren’t light switches - they need a smooth runway! AuDHD Runway is warming up on the tarmac and will be free!”',
          desc: 'Coming soon (free): AuDHD Runway creates a low-friction transition ramp so neurodivergent brains can shift gears cleanly without jarring context-switch crashes. 5 quick steps: How overloaded am I? → Calm my space → Start tiny → Check my body → Rest, guilt-free.',
          widgetTitle: '🛫 Preview a Runway pre-flight check:',
          widgetOptions: [
            { label: '🎧 Sensory Comfort Check', response: 'Dave: “Lighting, sound, and water bottle checked - clear for takeoff!”' },
            { label: '⏳ 3-Minute Warmup', response: 'Dave: “Easing into focus gently instead of forcing an instant sprint.”' },
            { label: '🛬 Soft Landing Cue', response: 'Dave: “Planned a gentle wrap-up cue so stopping feels safe too.”' }
          ],
          actionLabel: 'Peek at runway.web.app →',
          actionFn: () => window.open(APP_LINKS.runway, '_blank', 'noopener,noreferrer')
        },
        buddy: {
          title: '🧩 LeahBuddy  -  Task Slicer (Coming Soon · Paid)',
          eyebrow: '🐕 Personal App · Coming Soon · Paid',
          roomType: 'personal',
          host: 'dave',
          hostAvatar: '🐕',
          hostName: 'Dave 🐕 · Task Slicer Co-Pilot',
          x: 785,
          y: 215,
          speech: '“The task is so big you do not know where to start? Executive or decision paralysis hitting hard? LeahBuddy slices giant fuzzy mountains into tiny, bite-sized first moves!”',
          desc: 'Coming soon (paid): LeahBuddy is a dedicated Task Slicer built for moments when executive dysfunction or decision paralysis hits and you are unsure where to even begin.',
          widgetTitle: '🧩 Preview how LeahBuddy slices a stuck task:',
          widgetOptions: [
            { label: '🧊 Frozen: Too Many Choices', response: 'Dave: “Picked ONE tiny low-stakes starter step so your brain doesn’t have to decide.”' },
            { label: '🏔️ Task Feels Huge', response: 'Dave: “Sliced into 3 micro-steps - only Step 1 is shown right now!”' },
            { label: '💌 Join Early Invites', response: 'Dave: “Drop your email in the Personal Ecosystem check-in box for launch news!”' }
          ],
          actionLabel: '💌 Join Launch Updates →',
          actionFn: () => {
            $('footer-optin-box')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => $('visitor-checkin-email')?.focus(), 200);
          }
        },
        moon: {
          title: '🌙 Moonlight Nook  -  Tiny Blog & Notes Room',
          eyebrow: '🧸 Quiet Reflections & Notes',
          roomType: 'personal',
          host: 'plushie',
          hostAvatar: '🧸🎀',
          hostName: 'Mr Plushie 🧸🎀 · Tiny Blog Keeper',
          x: 775,
          y: 80,
          speech: '“*soft lantern glow* Moonlight Nook holds Leah’s bite-sized reflections on calm rhythms and building thoughtful tools.”',
          desc: 'A cozy reading corner for short notes, build logs, and quiet reflections on sustainable pacing.',
          widgetTitle: '🌙 Browse Tiny Blog topics:',
          widgetOptions: [
            { label: '💜 Personal Suite Notes', response: 'Mr Plushie: “Reflections on gentle pacing and low-friction routines.”' },
            { label: '🌿 LeahOS Build Logs', response: 'Mr Plushie: “Behind-the-scenes notes on keeping tools calm and human.”' }
          ],
          actionLabel: '📝 Open Tiny Blog',
          actionFn: () => switchView('blog')
        },
        anchor: {
          title: '⚓ LeahAnchor  -  Concrete Daily Wins (Live · Free Forever)',
          eyebrow: '🐦 Personal App · Live · Free Forever · Waitlist',
          roomType: 'personal',
          host: 'robin',
          hostAvatar: '🐬🐦',
          hostName: 'ROB THE CUP COP 🐦 · HYDRATION PATROL (SIREN ARMED)',
          x: 845,
          y: 145,
          speech: '“WEE-WOO! Your brain deletes every single thing you did by bedtime and tricks you into thinking you wasted the day! Drop 3 concrete anchors here—and drink some water while you log them 🐬🐦🥤🍶!”',
          desc: 'Live & free forever (with waitlist updates): LeahAnchor captures 3 concrete daily proof points—Momentum/Small Win, Relief/Connection, and Resourceful/Done—so hard evidence overrides end-of-day amnesia.',
          widgetTitle: '⚓ Log a quick 3-point concrete anchor preview:',
          widgetOptions: [
            { label: '1️⃣ Momentum / Small Win', response: 'Rob the Cup Cop: “Logged! Even one concept or tiny step counts as undeniable proof.”' },
            { label: '2️⃣ Relief / Connection', response: 'Rob the Cup Cop: “Noted! Pausing, getting support, or taking a breather is real progress.”' },
            { label: '3️⃣ Resourceful / Done', response: 'Rob the Cup Cop: “Boom! Finished or solved—now take a victory sip of water 🥤!”' }
          ],
          actionLabel: 'Open LeahAnchor →',
          actionFn: () => window.open(APP_LINKS.anchor, '_blank', 'noopener,noreferrer')
        }
      };

      const TRINKET_CATALOG = [
        {
          id: 'biscuit',
          emoji: '🍪',
          name: 'Oat Biscuit',
          desc: 'An oat biscuit that never runs out of crumbs.',
          toastWho: 'dave',
          toastSpeaker: 'Dave 🐕 · Snack Radar',
          toastAvatar: '🐕',
          toastText: '“*sniff sniff* Did you just find an Oat Biscuit?! Sharing is caring, just saying…”'
        },
        {
          id: 'pebble',
          emoji: '🪻',
          name: 'Lavender Pebble',
          desc: 'A smooth lavender pebble that feels calm to hold.',
          toastWho: 'plushie',
          toastSpeaker: 'Mr Plushie 🧸🎀 · Calm Pocket Note',
          toastAvatar: '🧸',
          toastText: '“*gentle squish* Hold that Lavender Pebble for three slow breaths whenever your shoulders creep up.”'
        },
        {
          id: 'star',
          emoji: '✨',
          name: 'Pocket Star',
          desc: 'A pocket star for taking things one step at a time.',
          toastWho: 'plushie',
          toastSpeaker: 'Mr Plushie 🧸🎀 · Encouragement Drop',
          toastAvatar: '🧸',
          toastText: '“A Pocket Star! Small sessions count too - tuck this away for a low-energy day.”'
        },
        {
          id: 'mint',
          emoji: '🌿',
          name: 'Fresh Mint Leaf',
          desc: 'A fresh mint leaf from the garden path.',
          toastWho: 'dave',
          toastSpeaker: 'Dave 🐕 · Meadow Refresh',
          toastAvatar: '🐕',
          toastText: '“Fresh Mint Leaf! Instant trail refresh - quick hydration check while you’re at it!”'
        },
        {
          id: 'ribbon',
          emoji: '🎀',
          name: 'Plushie Ribbon',
          desc: 'A soft ribbon from Mr Plushie’s collection.',
          toastWho: 'plushie',
          toastSpeaker: 'Mr Plushie 🧸🎀 · Bow Club',
          toastAvatar: '🧸',
          toastText: '“*fixes bow* That’s one of my spare Velvet Ribbons! Official Cuddle Officer honor.”'
        },
        {
          id: 'acorn',
          emoji: '🌰',
          name: 'Golden Acorn',
          desc: 'A tiny lucky acorn Dave dug up near the meadow trail.',
          toastWho: 'dave',
          toastSpeaker: 'Dave 🐕 · Buried Treasure',
          toastAvatar: '🐕',
          toastText: '“WHOA my lucky Golden Acorn! Buried it yesterday and completely forgot where!”'
        }
      ];

      const TRINKET_SETS = [
        {
          id: 'meadow_tea',
          icon: '🍵',
          name: 'Cozy Tea Break Trio',
          items: ['biscuit', 'mint', 'pebble'],
          bonusTokens: 5,
          title: '🌿 Keeper of Calm Pauses'
        },
        {
          id: 'starlight_crew',
          icon: '🌟',
          name: 'Starlight Trail Trio',
          items: ['star', 'ribbon', 'acorn'],
          bonusTokens: 5,
          title: '✨ Starlight Burrow Pathfinder'
        }
      ];

      const PERSONAL_OFFERINGS = [
        'LeahBuddy (Task Slicer)',
        'LeahPlan (Soft Weekly Planning)',
        'Study Tracker (Study & Focus)',
        'LeahAnchor (Concrete Daily Wins)'
      ];

      const BUSINESS_OFFERINGS = [
        'SignBoard (Business Visibility)',
        'LeahAssist (Virtual Assistance)',
        'OS Setup / BusinessOS',
        'Role Boosters (Workflows)'
      ];

      const REWARD_TIERS = {
        gold: {
          key: 'gold',
          label: 'Gold Scratch Card',
          badge: '🥇 Gold Scratch Card',
          discount: '20% off',
          discountBig: '20% OFF',
          cssClass: 'tier-gold',
          scopeNotice: 'Valid on all offerings  -  Personal Apps & Business Services',
          offerings: [...PERSONAL_OFFERINGS, ...BUSINESS_OFFERINGS]
        },
        platinum: {
          key: 'platinum',
          label: 'Platinum Scratch Card',
          badge: '💎 Platinum Scratch Card',
          discount: '40% off',
          discountBig: '40% OFF',
          cssClass: 'tier-platinum',
          scopeNotice: 'Valid on Personal Apps only (excludes OS Setup, Role Boosters & Business Services)',
          offerings: [...PERSONAL_OFFERINGS]
        },
        titanium: {
          key: 'titanium',
          label: 'Titanium Scratch Card',
          badge: '🌌 Titanium Scratch Card',
          discount: '60% off',
          discountBig: '60% OFF',
          cssClass: 'tier-titanium',
          scopeNotice: 'Valid on Personal Apps only (excludes OS Setup, Role Boosters & Business Services)',
          offerings: [...PERSONAL_OFFERINGS]
        }
      };

      let mapState = readJSON(STORAGE.MAP, {
        current: 'burrow',
        tokens: 0,
        visited: ['burrow'],
        satchel: {},
        unlockedSets: [],
        trinketClicks: 0,
        chronicle: ['Arrived in The Land of LeahOS with Dave 🐕, Mr Plushie 🧸 & Robin 🐦.']
      });
      if (!Array.isArray(mapState.visited)) mapState.visited = ['burrow'];
      if (!mapState.satchel || typeof mapState.satchel !== 'object' || Array.isArray(mapState.satchel)) {
        mapState.satchel = {};
      }
      // Migrate legacy flat trinket strings if present
      if (Array.isArray(mapState.trinkets) && mapState.trinkets.length) {
        mapState.trinkets.forEach((raw) => {
          const s = String(raw || '').toLowerCase();
          const matched = TRINKET_CATALOG.find((item) => s.includes(item.name.toLowerCase()) || s.includes(item.id));
          if (matched) {
            mapState.satchel[matched.id] = (mapState.satchel[matched.id] || 0) + 1;
          }
        });
        delete mapState.trinkets;
      }
      if (!Array.isArray(mapState.unlockedSets)) mapState.unlockedSets = [];
      if (!Array.isArray(mapState.chronicle) || !mapState.chronicle.length) {
        mapState.chronicle = ['Arrived in The Land of LeahOS with Dave 🐕, Mr Plushie 🧸 & Robin 🐦.'];
      }
      mapState.visited = mapState.visited.filter((k) => STOP_ORDER.includes(k));
      if (typeof mapState.trinketClicks !== 'number') {
        mapState.trinketClicks = Object.values(mapState.satchel).reduce((sum, n) => sum + (Number(n) || 0), 0);
      }

      let rewardState = readJSON(STORAGE.REWARD_CLAIM, null);
      if (rewardState && (!rewardState.tierKey || !REWARD_TIERS[rewardState.tierKey])) {
        rewardState = null;
      }

      function saveMapState() {
        writeJSON(STORAGE.MAP, mapState);
      }

      function saveRewardState() {
        writeJSON(STORAGE.REWARD_CLAIM, rewardState);
      }

      function getTotalTrinketsCount() {
        return Object.values(mapState.satchel).reduce((sum, n) => sum + (Number(n) || 0), 0);
      }

      let toastTimer = null;
      function showCompanionToast({ avatar = '🐕', speaker = 'Dave 🐕 · Trail Note', text = '' } = {}) {
        const toast = $('companion-toast');
        if (!toast || !text) return;
        const mapView = $('view-map');
        if (mapView && mapView.classList.contains('hidden')) return;
        $('companion-toast-avatar').textContent = avatar;
        $('companion-toast-speaker').textContent = speaker;
        $('companion-toast-text').textContent = text;
        toast.classList.remove('hidden');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          toast.classList.add('hidden');
        }, 4500);
      }

      $('btn-close-toast')?.addEventListener('click', () => {
        $('companion-toast')?.classList.add('hidden');
        clearTimeout(toastTimer);
      });

      function renderChronicle() {
        const ul = $('map-chronicle');
        if (ul) {
          ul.innerHTML = mapState.chronicle.map((entry) => `<li>${escapeHTML(entry)}</li>`).join('');
        }
        const titlesRow = $('earned-titles-row');
        if (titlesRow) {
          const earned = TRINKET_SETS.filter((s) => mapState.unlockedSets.includes(s.id));
          titlesRow.innerHTML = earned.map((s) => `<span class="chronicle-title-pill">${escapeHTML(s.title)}</span>`).join('');
        }
      }

      function addChronicle(text) {
        mapState.chronicle.unshift(text);
        mapState.chronicle = mapState.chronicle.slice(0, 35);
        saveMapState();
        renderChronicle();
      }

      function renderSetBonuses() {
        const strip = $('set-bonus-strip');
        if (!strip) return;
        strip.innerHTML = TRINKET_SETS.map((setDef) => {
          const ownedCount = setDef.items.filter((id) => (mapState.satchel[id] || 0) > 0).length;
          const unlocked = mapState.unlockedSets.includes(setDef.id);
          const reqIcons = setDef.items
            .map((id) => {
              const item = TRINKET_CATALOG.find((t) => t.id === id);
              const has = (mapState.satchel[id] || 0) > 0;
              return `<span style="opacity:${has ? '1' : '0.35'}" title="${escapeHTML(item?.name || id)}">${item?.emoji || ''}</span>`;
            })
            .join(' ');
          return `
            <div class="set-bonus-pill ${unlocked ? 'set-complete' : ''}">
              <span>${setDef.icon} <strong>${escapeHTML(setDef.name)}</strong> (${reqIcons})</span>
              <span>${unlocked ? `✓ ${escapeHTML(setDef.title)}` : `${ownedCount}/3 · +${setDef.bonusTokens} ✨`}</span>
            </div>
          `;
        }).join('');
      }

      function renderTrinketShelf(highlightId = '') {
        const shelf = $('trinket-shelf');
        const countEl = $('map-trinkets-count');
        const total = getTotalTrinketsCount();
        if (countEl) countEl.textContent = String(total);
        if (!shelf) return;

        const owned = TRINKET_CATALOG.filter((item) => (mapState.satchel[item.id] || 0) > 0);
        if (!owned.length) {
          shelf.innerHTML = '<span style="font-size:0.85rem; color:var(--plum-muted);">Your satchel is empty - tap “Find a Trinket” above to start collecting!</span>';
        } else {
          shelf.innerHTML = owned.map((item) => {
            const qty = mapState.satchel[item.id] || 0;
            const popCls = item.id === highlightId ? 'satchel-pop' : '';
            return `<span class="trinket-badge ${popCls}" title="${escapeHTML(item.desc)}">${item.emoji} ${escapeHTML(item.name)} <span class="trinket-qty">×${qty}</span></span>`;
          }).join('');
        }
        renderSetBonuses();
        renderEnvelopeCallout();
      }

      function renderEnvelopeCallout() {
        const callout = $('envelope-callout');
        if (!callout) return;
        if (!rewardState) {
          callout.classList.add('hidden');
          return;
        }
        callout.classList.remove('hidden');
        callout.classList.toggle('claimed-callout', Boolean(rewardState.claimed));
        const tier = REWARD_TIERS[rewardState.tierKey] || REWARD_TIERS.gold;
        if (rewardState.claimed) {
          $('envelope-callout-title').textContent = `✅ ${tier.label} (${tier.discount}) Claimed!`;
          $('envelope-callout-sub').textContent = `Locked for ${rewardState.offering} · Ref ${rewardState.claimRef}`;
          $('btn-open-envelope').textContent = '📜 View Receipt';
          $('btn-open-envelope').className = 'btn-emerald';
        } else if (rewardState.scratched) {
          $('envelope-callout-title').textContent = `✨ ${tier.label} (${tier.discount}) Revealed!`;
          $('envelope-callout-sub').textContent = 'Open to lock in your reward with Email & WhatsApp.';
          $('btn-open-envelope').textContent = '🔒 Claim Reward';
          $('btn-open-envelope').className = 'btn-plum';
        } else {
          $('envelope-callout-title').textContent = '💌 You found a Sealed Lavender Envelope!';
          $('envelope-callout-sub').textContent = 'Scratch off the foil to reveal your exclusive LeahOS reward tier.';
          $('btn-open-envelope').textContent = '💌 Scratch Envelope';
          $('btn-open-envelope').className = 'btn-plum';
        }
      }

      /* Lotto 1–100: 1–50 Gold (50/100), 51–80 Platinum (30/100), 81–100 Titanium (20/100) */
      function rollWeightedTierKey() {
        const lotto = Math.floor(Math.random() * 100) + 1;
        if (lotto <= 50) return 'gold';
        if (lotto <= 80) return 'platinum';
        return 'titanium';
      }

      function discoverSealedEnvelope(reasonText, forcedTierKey = null) {
        if (rewardState) return false;
        const tierKey = forcedTierKey && REWARD_TIERS[forcedTierKey] ? forcedTierKey : rollWeightedTierKey();
        const refRand = Math.random().toString(36).slice(2, 8).toUpperCase();
        rewardState = {
          tierKey,
          scratched: false,
          claimed: false,
          claimRef: `ENV-${tierKey.toUpperCase().slice(0, 4)}-${refRand}`,
          discoveredAt: new Date().toISOString()
        };
        saveRewardState();
        renderEnvelopeCallout();
        playChimeNotes([523.25, 659.25, 783.99, 1046.5]);
        speakAloud("You've uncovered a treasure! Open the Sealed Lavender Envelope to find what you have uncovered.", 'plushie');
        addChronicle(`💌 Discovered a Sealed Lavender Envelope (${reasonText})! Open it from your Satchel to scratch & reveal.`);
        showCompanionToast({
          avatar: '💌',
          speaker: 'Dave 🐕 & Mr Plushie 🧸 · Rare Drop!',
          text: '“You’ve uncovered a treasure! Open the Sealed Lavender Envelope to find what you have uncovered.”'
        });
        return true;
      }

      function checkSetBonuses() {
        TRINKET_SETS.forEach((setDef) => {
          if (mapState.unlockedSets.includes(setDef.id)) return;
          const isComplete = setDef.items.every((id) => (mapState.satchel[id] || 0) > 0);
          if (isComplete) {
            mapState.unlockedSets.push(setDef.id);
            mapState.tokens += setDef.bonusTokens;
            saveMapState();
            playChimeNotes([523.25, 659.25, 783.99, 1046.5]);
            addChronicle(`🏆 Set Bonus Unlocked: ${setDef.name} (+${setDef.bonusTokens} ✨)  -  Earned title: “${setDef.title}”!`);
            showCompanionToast({
              avatar: '🏆',
              speaker: 'Set Bonus Unlocked! (+5 ✨)',
              text: `${setDef.icon} ${setDef.name} complete! You earned the title “${setDef.title}”!`
            });
          }
        });
      }

      function renderMapHUD(highlightTrinketId = '') {
        $('map-tokens').textContent = String(mapState.tokens);
        $('map-visited').textContent = String(mapState.visited.length);
        renderTrinketShelf(highlightTrinketId);
        renderChronicle();

        STOP_ORDER.forEach((key) => {
          const node = $('node-' + key);
          if (node) {
            node.classList.toggle('visited-node', mapState.visited.includes(key));
            node.classList.toggle('active-node', mapState.current === key);
          }
        });
      }

      function openStopRoom(placeKey, { silent = false } = {}) {
        const safeKey = LANDMARKS[placeKey] ? placeKey : 'burrow';
        const place = LANDMARKS[safeKey];

        mapState.current = safeKey;
        const travelers = $('map-travelers');
        if (travelers) {
          travelers.setAttribute('transform', `translate(${place.x}, ${place.y})`);
        }

        let isNew = false;
        if (!silent && !mapState.visited.includes(safeKey)) {
          mapState.visited.push(safeKey);
          mapState.tokens += 1;
          isNew = true;
        }
        saveMapState();
        renderMapHUD();

        const roomPanel = $('stop-room-panel');
        if (roomPanel) {
          roomPanel.classList.remove('hidden');
          roomPanel.classList.toggle('business-room', place.roomType === 'business');
        }

        const eyebrow = $('room-eyebrow');
        eyebrow.textContent = place.eyebrow;
        eyebrow.classList.toggle('eyebrow-plum', place.roomType !== 'business');

        $('room-title').textContent = place.title;
        $('room-host-avatar').textContent = place.hostAvatar;
        $('room-host-name').textContent = place.hostName;
        $('room-host-speech').textContent = place.speech;
        $('room-detail-desc').textContent = place.desc;

        const stopIndex = STOP_ORDER.indexOf(safeKey) + 1;
        $('room-stop-counter').textContent = `Stop ${stopIndex} of ${STOP_ORDER.length}`;

        $('room-widget-title').textContent = place.widgetTitle;
        const controls = $('room-widget-controls');
        const feedback = $('room-widget-feedback');
        feedback.textContent = place.widgetOptions[0]?.response || '';
        controls.innerHTML = place.widgetOptions.map((opt, idx) => `
          <button type="button" class="room-chip ${idx === 0 ? 'selected' : ''}" data-room-opt="${idx}">
            ${escapeHTML(opt.label)}
          </button>
        `).join('');

        controls.querySelectorAll('[data-room-opt]').forEach((chip) => {
          chip.addEventListener('click', () => {
            controls.querySelectorAll('.room-chip').forEach((c) => c.classList.remove('selected'));
            chip.classList.add('selected');
            const opt = place.widgetOptions[Number(chip.dataset.roomOpt)];
            if (opt) feedback.textContent = opt.response;
            playChimeNotes([587.33, 783.99]);
          });
        });

        const actionBtn = $('btn-room-launch');
        actionBtn.textContent = place.actionLabel;
        actionBtn.className = place.roomType === 'business' ? 'btn-emerald' : 'btn-plum';
        actionBtn.onclick = place.actionFn;

        if (!silent) {
          if (place.host === 'dave') {
            daveSay(place.speech, true);
          } else if (place.host === 'robin') {
            robinSay(place.speech, true);
          } else {
            plushieSay(place.speech, true);
          }

          addChronicle(
            isNew
              ? `Entered ${place.title.split('—')[0].trim()} room (+1 ✨ Wonder Token)!`
              : `Stepped into ${place.title.split('—')[0].trim()} room.`
          );

          // Scenario 1: Exploring 6+ stops on the map -> strictly drop the Gold Tier
          if (!rewardState && mapState.visited.length >= 6) {
            discoverSealedEnvelope('exploring 6+ stops on the map', 'gold');
          }
        }
      }

      window.openStopRoom = openStopRoom;

      document.querySelectorAll('.map-landmark').forEach((node) => {
        node.addEventListener('click', () => {
          openStopRoom(node.dataset.place);
          $('stop-room-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
        node.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openStopRoom(node.dataset.place);
            $('stop-room-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        });
      });

      $('btn-room-prev')?.addEventListener('click', () => {
        const idx = STOP_ORDER.indexOf(mapState.current);
        const prevIdx = (idx - 1 + STOP_ORDER.length) % STOP_ORDER.length;
        openStopRoom(STOP_ORDER[prevIdx]);
      });

      $('btn-room-next')?.addEventListener('click', () => {
        const idx = STOP_ORDER.indexOf(mapState.current);
        const nextIdx = (idx + 1) % STOP_ORDER.length;
        openStopRoom(STOP_ORDER[nextIdx]);
      });

      $('btn-map-cuddle')?.addEventListener('click', () => {
        const place = LANDMARKS[mapState.current] || LANDMARKS.burrow;
        triggerCuddlesGalore();
        $('room-host-speech').textContent =
          '“Mr Plushie leans in with a cozy hug while Dave wags his tail beside you. Cuddle deployed! 🧸🎀🐕”';
        addChronicle(`Deployed a cuddle in ${place.title.split('—')[0].trim()}.`);
      });

      $('btn-map-trinket')?.addEventListener('click', () => {
        const item = TRINKET_CATALOG[Math.floor(Math.random() * TRINKET_CATALOG.length)];
        const prevQty = mapState.satchel[item.id] || 0;
        mapState.satchel[item.id] = prevQty + 1;
        mapState.tokens += 1;
        mapState.trinketClicks = (Number(mapState.trinketClicks) || 0) + 1;
        saveMapState();

        $('room-host-speech').textContent = `🎁 Satchel +1! ${item.emoji} ${item.name} (now ×${prevQty + 1}) — ${item.desc} (+1 ✨)`;
        addChronicle(`Found ${item.emoji} ${item.name} (Satchel ×${prevQty + 1}): ${item.desc}`);

        // Companion Micro-Event toast on first discovery, milestone drops, or occasional chance
        const shouldToast = prevQty === 0 || (prevQty + 1) % 3 === 0 || Math.random() < 0.45;
        if (shouldToast) {
          showCompanionToast({
            avatar: item.toastAvatar,
            speaker: item.toastSpeaker,
            text: item.toastText
          });
        }

        checkSetBonuses();

        // Scenario 2: Hitting Find a Trinket button 24+ times -> run 1-100 lotto (1-50 Gold, 51-80 Platinum, 81-100 Titanium)
        const envelopeDropped = !rewardState && mapState.trinketClicks >= 24
          ? discoverSealedEnvelope('foraging 24+ times along the trail')
          : false;

        if (!envelopeDropped) {
          speakAloud(`You've found ${item.name}!`, item.toastWho || 'dave');
        }

        renderMapHUD(item.id);
      });

      /* =====================================================================
         4B. INTERACTIVE SEALED LAVENDER ENVELOPE (CANVAS SCRATCH CARD MODAL)
         ===================================================================== */
      const scratchCanvas = $('scratchCanvas');
      const scratchCtx = scratchCanvas ? scratchCanvas.getContext('2d', { willReadFrequently: true }) : null;
      let isScratching = false;
      let lastScratchPt = null;
      let scratchClearedPct = 0;
      let lastEnvelopeTrigger = null;

      function paintScratchFoil() {
        if (!scratchCanvas || !scratchCtx) return;
        const w = scratchCanvas.width;
        const h = scratchCanvas.height;
        scratchCtx.globalCompositeOperation = 'source-over';
        scratchCtx.clearRect(0, 0, w, h);

        const grad = scratchCtx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#7c5fa8');
        grad.addColorStop(0.5, '#b89ce6');
        grad.addColorStop(1, '#654d86');
        scratchCtx.fillStyle = grad;
        scratchCtx.fillRect(0, 0, w, h);

        // Soft shimmer pattern
        scratchCtx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        scratchCtx.lineWidth = 2;
        for (let x = -h; x < w + h; x += 26) {
          scratchCtx.beginPath();
          scratchCtx.moveTo(x, 0);
          scratchCtx.lineTo(x + h, h);
          scratchCtx.stroke();
        }

        scratchCtx.fillStyle = '#ffffff';
        scratchCtx.textAlign = 'center';
        scratchCtx.textBaseline = 'middle';
        scratchCtx.font = 'bold 20px Georgia, serif';
        scratchCtx.fillText('💌 Sealed Lavender Foil', w / 2, h / 2 - 14);
        scratchCtx.font = 'bold 14px system-ui, sans-serif';
        scratchCtx.fillStyle = '#f6f0ff';
        scratchCtx.fillText('Scratch here to reveal your LeahOS reward tier ✨', w / 2, h / 2 + 16);

        scratchCanvas.classList.remove('cleared');
        scratchClearedPct = 0;
        if ($('scratch-progress-label')) {
          $('scratch-progress-label').textContent = 'Foil cleared: 0% (60% needed)';
        }
      }

      function computeScratchProgress() {
        if (!scratchCanvas || !scratchCtx) return 0;
        const w = scratchCanvas.width;
        const h = scratchCanvas.height;
        const img = scratchCtx.getImageData(0, 0, w, h).data;
        let cleared = 0;
        let sampled = 0;
        // Sample every 4th pixel for fast, smooth mobile performance
        for (let idx = 3; idx < img.length; idx += 16) {
          sampled++;
          if (img[idx] < 60) cleared++;
        }
        return sampled ? Math.round((cleared / sampled) * 100) : 0;
      }

      function populateRewardOfferings(tier) {
        const select = $('reward-offering');
        if (!select) return;
        select.innerHTML = tier.offerings
          .map((opt) => `<option value="${escapeHTML(opt)}">${escapeHTML(opt)}</option>`)
          .join('');
      }

      function revealEnvelopeClaimForm() {
        if (!rewardState) return;
        const alreadyRevealed = rewardState.scratched;
        rewardState.scratched = true;
        saveRewardState();

        scratchCanvas?.classList.add('cleared');
        if ($('scratch-progress-label')) {
          $('scratch-progress-label').textContent = '✨ Foil cleared! Reward unlocked below.';
        }
        $('btn-scratch-assist')?.classList.add('hidden');

        if (!rewardState.claimed) {
          const form = $('reward-claim-form');
          form?.classList.remove('hidden');
          const savedEmail = readJSON(STORAGE.VISITOR_EMAIL, '');
          if (savedEmail && $('reward-email') && !$('reward-email').value) {
            $('reward-email').value = savedEmail;
          }
        }

        renderEnvelopeCallout();

        if (!alreadyRevealed) {
          const tier = REWARD_TIERS[rewardState.tierKey] || REWARD_TIERS.gold;
          playChimeNotes([523.25, 659.25, 783.99, 1046.5, 1318.51]);
          addChronicle(`✨ Scratched Sealed Lavender Envelope and revealed: ${tier.label} (${tier.discount})!`);
        }
      }

      function scratchAtPoint(clientX, clientY) {
        if (!scratchCanvas || !scratchCtx || !rewardState || rewardState.scratched) return;
        const rect = scratchCanvas.getBoundingClientRect();
        const scaleX = scratchCanvas.width / rect.width;
        const scaleY = scratchCanvas.height / rect.height;
        const x = (clientX - rect.left) * scaleX;
        const y = (clientY - rect.top) * scaleY;

        scratchCtx.globalCompositeOperation = 'destination-out';
        scratchCtx.lineCap = 'round';
        scratchCtx.lineJoin = 'round';
        scratchCtx.lineWidth = 40;

        scratchCtx.beginPath();
        if (lastScratchPt) {
          scratchCtx.moveTo(lastScratchPt.x, lastScratchPt.y);
          scratchCtx.lineTo(x, y);
        } else {
          scratchCtx.arc(x, y, 20, 0, Math.PI * 2);
        }
        scratchCtx.stroke();
        lastScratchPt = { x, y };

        scratchClearedPct = computeScratchProgress();
        if ($('scratch-progress-label')) {
          $('scratch-progress-label').textContent = `Foil cleared: ${scratchClearedPct}% (60% needed)`;
        }
        if (scratchClearedPct >= 60) {
          isScratching = false;
          lastScratchPt = null;
          revealEnvelopeClaimForm();
        }
      }

      function scratchBurstAssist() {
        if (!scratchCanvas || !scratchCtx || !rewardState || rewardState.scratched) return;
        scratchCtx.globalCompositeOperation = 'destination-out';
        const w = scratchCanvas.width;
        const h = scratchCanvas.height;
        for (let k = 0; k < 10; k++) {
          const rx = Math.random() * w;
          const ry = Math.random() * h;
          scratchCtx.beginPath();
          scratchCtx.arc(rx, ry, 32, 0, Math.PI * 2);
          scratchCtx.fill();
        }
        scratchClearedPct = computeScratchProgress();
        if ($('scratch-progress-label')) {
          $('scratch-progress-label').textContent = `Foil cleared: ${scratchClearedPct}% (60% needed)`;
        }
        if (scratchClearedPct >= 60) {
          revealEnvelopeClaimForm();
        }
      }

      if (scratchCanvas) {
        scratchCanvas.addEventListener('pointerdown', (e) => {
          if (!rewardState || rewardState.scratched) return;
          isScratching = true;
          lastScratchPt = null;
          if (scratchCanvas.setPointerCapture) {
            try { scratchCanvas.setPointerCapture(e.pointerId); } catch (_) {}
          }
          scratchAtPoint(e.clientX, e.clientY);
        });
        scratchCanvas.addEventListener('pointermove', (e) => {
          if (!isScratching) return;
          scratchAtPoint(e.clientX, e.clientY);
        });
        const stopScratch = () => {
          isScratching = false;
          lastScratchPt = null;
        };
        scratchCanvas.addEventListener('pointerup', stopScratch);
        scratchCanvas.addEventListener('pointercancel', stopScratch);
        scratchCanvas.addEventListener('keydown', (e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            scratchBurstAssist();
          }
        });
      }

      $('btn-scratch-assist')?.addEventListener('click', scratchBurstAssist);

      function renderRewardReceipt() {
        if (!rewardState || !rewardState.claimed) return;
        const tier = REWARD_TIERS[rewardState.tierKey] || REWARD_TIERS.gold;
        $('reward-claim-form')?.classList.add('hidden');
        $('reward-receipt-box')?.classList.remove('hidden');
        $('receipt-headline').textContent = `✅ ${tier.label} (${tier.discount}) Locked In!`;
        $('receipt-main-msg').textContent =
          `Saved for ${rewardState.email} / ${rewardState.whatsapp}  -  Leah will reach out shortly with your discounted link.`;
        $('receipt-meta').innerHTML = `
          <div><strong>Selected Offering:</strong> ${escapeHTML(rewardState.offering)}</div>
          <div><strong>Scope:</strong> ${escapeHTML(tier.scopeNotice)}</div>
          <div><strong>Reference ID:</strong> <code>${escapeHTML(rewardState.claimRef)}</code></div>
        `;
      }

      function openEnvelopeModal() {
        if (!rewardState) return;
        const backdrop = $('envelope-modal-backdrop');
        if (backdrop?.classList.contains('hidden')) {
          lastEnvelopeTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }
        const tier = REWARD_TIERS[rewardState.tierKey] || REWARD_TIERS.gold;

        const underlay = $('scratch-underlay');
        if (underlay) {
          underlay.className = `scratch-underlay ${tier.cssClass}`;
        }
        $('scratch-tier-badge').textContent = tier.badge;
        $('scratch-discount-text').textContent = tier.discountBig;
        $('scratch-scope-notice').textContent = tier.scopeNotice;
        populateRewardOfferings(tier);

        $('reward-claim-error')?.classList.add('hidden');

        if (rewardState.claimed) {
          scratchCanvas?.classList.add('cleared');
          $('btn-scratch-assist')?.classList.add('hidden');
          $('scratch-progress-label').textContent = '🔒 Reward claimed & locked to this browser.';
          $('envelope-intro-copy').textContent = 'Your Sealed Lavender Envelope reward is locked in below.';
          renderRewardReceipt();
        } else if (rewardState.scratched) {
          scratchCanvas?.classList.add('cleared');
          $('btn-scratch-assist')?.classList.add('hidden');
          $('scratch-progress-label').textContent = '✨ Foil cleared! Reward unlocked below.';
          $('envelope-intro-copy').textContent = 'Pick your eligible offering and drop your Email & WhatsApp below to lock it in.';
          $('reward-receipt-box')?.classList.add('hidden');
          $('reward-claim-form')?.classList.remove('hidden');
          const savedEmail = readJSON(STORAGE.VISITOR_EMAIL, '');
          if (savedEmail && $('reward-email') && !$('reward-email').value) {
            $('reward-email').value = savedEmail;
          }
        } else {
          $('envelope-intro-copy').textContent = 'Rub your finger or cursor across the lavender foil below to reveal your reward tier (clear 60%+ to unlock your claim form).';
          $('reward-claim-form')?.classList.add('hidden');
          $('reward-receipt-box')?.classList.add('hidden');
          $('btn-scratch-assist')?.classList.remove('hidden');
          paintScratchFoil();
        }

        backdrop?.classList.remove('hidden');
        $('btn-close-envelope-modal')?.focus();
      }

      function closeEnvelopeModal() {
        $('envelope-modal-backdrop')?.classList.add('hidden');
        if (lastEnvelopeTrigger && typeof lastEnvelopeTrigger.focus === 'function') {
          lastEnvelopeTrigger.focus();
          lastEnvelopeTrigger = null;
        }
      }

      $('btn-open-envelope')?.addEventListener('click', openEnvelopeModal);
      $('btn-close-envelope-modal')?.addEventListener('click', closeEnvelopeModal);
      $('envelope-modal-backdrop')?.addEventListener('click', (e) => {
        if (e.target === $('envelope-modal-backdrop')) closeEnvelopeModal();
      });

      document.addEventListener('keydown', (e) => {
        const backdrop = $('envelope-modal-backdrop');
        if (!backdrop || backdrop.classList.contains('hidden')) return;
        if (e.key === 'Escape') {
          closeEnvelopeModal();
          return;
        }
        if (e.key === 'Tab') {
          const focusables = Array.from(
            backdrop.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), canvas[tabindex="0"], [tabindex]:not([tabindex="-1"])')
          ).filter((el) => !el.closest('.hidden'));
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      });

      $('reward-claim-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!rewardState || rewardState.claimed) return;

        const tier = REWARD_TIERS[rewardState.tierKey] || REWARD_TIERS.gold;
        const offering = ($('reward-offering')?.value || '').trim();
        const email = ($('reward-email')?.value || '').trim();
        const whatsapp = ($('reward-whatsapp')?.value || '').trim();
        const errEl = $('reward-claim-error');
        const submitBtn = $('btn-lock-reward');

        if (!tier.offerings.includes(offering)) {
          if (errEl) {
            errEl.textContent = '⚠️ Please choose an eligible offering for your card tier.';
            errEl.classList.remove('hidden');
          }
          return;
        }
        if (!email || whatsapp.replace(/[^0-9]/g, '').length < 7) {
          if (errEl) {
            errEl.textContent = '⚠️ Please enter a valid email address and WhatsApp number (including country code).';
            errEl.classList.remove('hidden');
          }
          return;
        }
        if (errEl) errEl.classList.add('hidden');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = '⏳ Locking In Reward…';
        }

        const claimedAt = new Date().toISOString();
        try {
          await recordVisitorSheetRow({
            eventType: 'scratch_reward_claimed',
            email,
            name: whatsapp,
            details: `${tier.label} (${tier.discount}) → ${offering} | Ref ${rewardState.claimRef}`,
            extra: {
              claimRef: rewardState.claimRef,
              tier: tier.label,
              discount: tier.discount,
              offering,
              whatsapp,
              claimedAt
            }
          });

          rewardState = {
            ...rewardState,
            scratched: true,
            claimed: true,
            offering,
            email,
            whatsapp,
            claimedAt
          };
          saveRewardState();
          renderEnvelopeCallout();
          renderRewardReceipt();
          $('scratch-progress-label').textContent = '🔒 Reward claimed & locked to this browser.';
          addChronicle(`🔒 Locked in ${tier.label} (${tier.discount}) for ${offering} (Ref ${rewardState.claimRef}).`);
          playChimeNotes([523.25, 659.25, 783.99, 1046.5]);
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = '🔒 Lock In My Reward';
          }
        }
      });

      openStopRoom(mapState.current || 'burrow', { silent: true });

      /* =====================================================================
         5. CHEEKY MAZE GAME ("BURROW DASH")  -  3.5s CHIME & SPARKLE ANIMATION
         ===================================================================== */
      const canvas = $('burrowCanvas');
      const ctx = canvas ? canvas.getContext('2d') : null;
      const COLS = 13;
      const ROWS = 9;
      const TILE = 36;
      const SPARKLE_ANIM_MS = 3500;

      const MAZE_LEVELS = [
        {
          name: '🌿 Level 1 · Meadow Path',
          bg: '#f7f1ff',
          wall: '#654d86',
          grid: [
            '#############',
            '#...........#',
            '#.###.###.#.#',
            '#...#.....#.#',
            '###.#.###.#.#',
            '#...#...#...#',
            '#.#####.###.#',
            '#...........#',
            '#############'
          ],
          treats: [[3, 1], [5, 3], [9, 1], [7, 5], [9, 7]],
          winMsg: 'Meadow Path cleared! Off to the Mushroom Maze! 🍄'
        },
        {
          name: '🍄 Level 2 · Mushroom Maze',
          bg: '#eef9f1',
          wall: '#28724d',
          grid: [
            '#############',
            '#...#.......#',
            '#.#.#.#####.#',
            '#.#...#.....#',
            '#.#####.###.#',
            '#.....#...#.#',
            '###.#.#.#.#.#',
            '#...#.....#.#',
            '#############'
          ],
          treats: [[3, 1], [7, 3], [11, 3], [5, 5], [9, 7]],
          winMsg: 'Mushroom Maze cleared! Welcome to the Moonlit Burrow! 🌙'
        },
        {
          name: '🌙 Level 3 · Moonlit Burrow',
          bg: '#f1eaff',
          wall: '#3c214e',
          grid: [
            '#############',
            '#...........#',
            '#.#####.###.#',
            '#.....#.....#',
            '###.#.#.###.#',
            '#...#...#...#',
            '#.#####.#.###',
            '#...........#',
            '#############'
          ],
          treats: [[5, 1], [11, 1], [1, 5], [7, 5], [9, 7]],
          winMsg: '🏆 BURROW HERO! All 3 mazes conquered! Dave is doing happy zoomies! 🐕🧸💚'
        }
      ];

      const TREAT_ICONS = ['✨', '⭐', '💎', '🌼', '💧'];
      const PORTAL = { x: 11, y: 7 };

      let mazeLevel = 0;
      let mazePlayer = { x: 1, y: 1 };
      let mazeCollected = [];
      let mazeWon = false;
      let sparkleAnim = null;
      let mazeRafId = null;

      function sayMaze(msg) {
        const el = $('maze-speech');
        if (el) el.textContent = msg;
      }

      function updateMazeHUD() {
        const lvl = MAZE_LEVELS[mazeLevel];
        const total = lvl.treats.length;
        const unlocked = mazeCollected.length === total;

        $('maze-level-label').textContent = lvl.name;
        $('maze-sparkle-label').textContent =
          `✨ ${mazeCollected.length} / ${total} sparkles · ` +
          (unlocked ? '🌀 Portal OPEN — reach bottom-right!' : '🔒 Portal sleeping');
      }

      function isMazeWall(x, y) {
        const grid = MAZE_LEVELS[mazeLevel].grid;
        return x < 0 || y < 0 || x >= COLS || y >= ROWS || grid[y][x] === '#';
      }

      function tickSparkleAnim(now) {
        drawMaze(now);
        if (sparkleAnim && (now - sparkleAnim.startedAt) < SPARKLE_ANIM_MS) {
          mazeRafId = requestAnimationFrame(tickSparkleAnim);
        } else {
          sparkleAnim = null;
          mazeRafId = null;
          drawMaze(now);
        }
      }

      function triggerSparkleChimeAnim(x, y, icon) {
        sparkleAnim = { x, y, icon, startedAt: performance.now() };
        playChimeNotes([659.25, 987.77, 1318.51]);
        if (!mazeRafId) {
          mazeRafId = requestAnimationFrame(tickSparkleAnim);
        }
      }

      function resetMazeLevel() {
        mazePlayer = { x: 1, y: 1 };
        mazeCollected = [];
        mazeWon = false;
        sparkleAnim = null;
        if (mazeRafId) {
          cancelAnimationFrame(mazeRafId);
          mazeRafId = null;
        }
        updateMazeHUD();
        drawMaze(performance.now());
        sayMaze('“Dave and Mr Plushie are ready! Scoop up all 5 sparkles to wake up the portal in the bottom-right corner. 🐕🧸✨”');
      }

      function moveMazePlayer(dx, dy) {
        if (mazeWon) return;
        const nx = mazePlayer.x + dx;
        const ny = mazePlayer.y + dy;

        if (isMazeWall(nx, ny)) {
          const bonks = [
            '“BONK! Wall says: not that way, Dave. Mr Plushie is giggling. 🐕🧸”',
            '“Boop! Solid plum hedge. Let’s try another path!”',
            '“Dave tried to sniff through the wall. 10/10 enthusiasm, 0/10 passage.”'
          ];
          sayMaze(bonks[Math.floor(Math.random() * bonks.length)]);
          return;
        }

        mazePlayer = { x: nx, y: ny };
        const lvl = MAZE_LEVELS[mazeLevel];

        const foundIdx = lvl.treats.findIndex(
          ([tx, ty], i) => tx === nx && ty === ny && !mazeCollected.includes(i)
        );
        if (foundIdx >= 0) {
          mazeCollected.push(foundIdx);
          triggerSparkleChimeAnim(nx, ny, TREAT_ICONS[foundIdx]);
          const remaining = lvl.treats.length - mazeCollected.length;
          if (remaining === 0) {
            sayMaze('“🎐 ALL 5 SPARKLES COLLECTED! The portal (🌀) in the bottom-right corner is wide awake!”');
          } else {
            const cheers = [
              `“🎐✨ Sparkle collected! ${remaining} more to go!”`,
              `“🎐💫 Shiny treat! Dave’s tail is doing happy spins. ${remaining} left!”`,
              `“🎐🌟 Mr Plushie approves! Only ${remaining} sparkle(s) left!”`
            ];
            sayMaze(cheers[mazeCollected.length % cheers.length]);
          }
        }

        if (nx === PORTAL.x && ny === PORTAL.y) {
          if (mazeCollected.length === lvl.treats.length) {
            if (mazeLevel < MAZE_LEVELS.length - 1) {
              const clearedText = lvl.winMsg;
              mazeLevel += 1;
              resetMazeLevel();
              playChimeNotes([523.25, 659.25, 783.99, 1046.5]);
              sayMaze(`“${clearedText}”`);
              return;
            } else {
              mazeWon = true;
              updateMazeHUD();
              drawMaze(performance.now());
              playChimeNotes([523.25, 659.25, 783.99, 1046.5, 1318.51]);
              sayMaze(`“${lvl.winMsg}”`);
              return;
            }
          } else {
            const need = lvl.treats.length - mazeCollected.length;
            sayMaze(`“The portal is still snoozing! Gather ${need} more sparkle(s) first. ✨”`);
          }
        }

        updateMazeHUD();
        drawMaze(performance.now());
      }

      function drawMaze(now = performance.now()) {
        if (!ctx || !canvas) return;
        const lvl = MAZE_LEVELS[mazeLevel];
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = lvl.bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        for (let y = 0; y < ROWS; y++) {
          for (let x = 0; x < COLS; x++) {
            if (lvl.grid[y][x] === '#') {
              ctx.fillStyle = lvl.wall;
              ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
              ctx.fillStyle = 'rgba(255,255,255,0.12)';
              ctx.fillRect(x * TILE + 4, y * TILE + 4, TILE - 8, TILE - 8);
            } else {
              ctx.fillStyle = (x + y) % 2 === 0 ? 'rgba(255,255,255,0.55)' : 'rgba(238,229,255,0.35)';
              ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
            }
          }
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        lvl.treats.forEach(([tx, ty], i) => {
          if (!mazeCollected.includes(i)) {
            ctx.font = '22px system-ui, sans-serif';
            ctx.fillText(TREAT_ICONS[i], tx * TILE + TILE / 2, ty * TILE + TILE / 2);
          }
        });

        const portalOpen = mazeCollected.length === lvl.treats.length;
        ctx.beginPath();
        ctx.arc(PORTAL.x * TILE + TILE / 2, PORTAL.y * TILE + TILE / 2, 14, 0, Math.PI * 2);
        ctx.fillStyle = portalOpen ? 'rgba(40, 114, 77, 0.22)' : 'rgba(101, 77, 134, 0.14)';
        ctx.fill();
        ctx.font = '24px system-ui, sans-serif';
        ctx.fillText(portalOpen ? '🌀' : '🔒', PORTAL.x * TILE + TILE / 2, PORTAL.y * TILE + TILE / 2);

        ctx.beginPath();
        ctx.arc(mazePlayer.x * TILE + TILE / 2, mazePlayer.y * TILE + TILE / 2, 15, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#3c214e';
        ctx.stroke();

        ctx.font = '22px system-ui, sans-serif';
        ctx.fillText('🐕', mazePlayer.x * TILE + TILE / 2 - 2, mazePlayer.y * TILE + TILE / 2);
        ctx.font = '14px system-ui, sans-serif';
        ctx.fillText('🧸', mazePlayer.x * TILE + TILE - 5, mazePlayer.y * TILE + TILE - 5);

        if (sparkleAnim) {
          const elapsed = now - sparkleAnim.startedAt;
          const p = Math.min(1, Math.max(0, elapsed / SPARKLE_ANIM_MS));
          const alpha = Math.max(0, 1 - p);
          const cx = sparkleAnim.x * TILE + TILE / 2;
          const cy = sparkleAnim.y * TILE + TILE / 2;
          const lift = p * 34;

          ctx.save();
          ctx.globalAlpha = alpha;

          ctx.beginPath();
          ctx.arc(cx, cy, 12 + p * 32, 0, Math.PI * 2);
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#28724d';
          ctx.stroke();

          ctx.save();
          ctx.translate(cx, cy - lift - 10);
          ctx.rotate(Math.sin(elapsed * 0.015) * 0.25);
          ctx.font = '26px system-ui, sans-serif';
          ctx.fillText('🎐', 0, 0);
          ctx.restore();

          ctx.font = '20px system-ui, sans-serif';
          ctx.fillText(sparkleAnim.icon, cx - 18 - p * 10, cy - lift + 6);
          ctx.fillText('✨', cx + 18 + p * 10, cy - lift + 4);
          ctx.restore();
        }

        if (mazeWon) {
          ctx.fillStyle = 'rgba(246, 240, 255, 0.9)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.font = 'bold 26px Georgia, serif';
          ctx.fillStyle = '#3c214e';
          ctx.fillText('BURROW HERO!', canvas.width / 2, canvas.height / 2 - 14);
          ctx.font = '24px system-ui, sans-serif';
          ctx.fillText('🐕✨🧸✨🏆', canvas.width / 2, canvas.height / 2 + 24);
        }
      }

      document.querySelectorAll('[data-maze-move]').forEach((btn) => {
        const [dx, dy] = btn.dataset.mazeMove.split(',').map(Number);
        btn.addEventListener('click', () => moveMazePlayer(dx, dy));
      });

      document.addEventListener('keydown', (e) => {
        const mazeView = $('view-maze');
        if (!mazeView || mazeView.classList.contains('hidden')) return;
        const legalOpen = !$('legal-modal-backdrop')?.classList.contains('hidden');
        const envelopeOpen = !$('envelope-modal-backdrop')?.classList.contains('hidden');
        if (legalOpen || envelopeOpen) return;
        const activeEl = document.activeElement;
        if (activeEl && (activeEl.matches('input, textarea, select') || activeEl.isContentEditable)) {
          return;
        }
        const k = e.key.toLowerCase();
        const keyMap = {
          arrowup: [0, -1],
          w: [0, -1],
          arrowdown: [0, 1],
          s: [0, 1],
          arrowleft: [-1, 0],
          a: [-1, 0],
          arrowright: [1, 0],
          d: [1, 0]
        };
        if (keyMap[k]) {
          e.preventDefault();
          moveMazePlayer(...keyMap[k]);
        }
      });

      if (canvas) {
        let touchStartX = 0;
        let touchStartY = 0;
        canvas.addEventListener('touchstart', (e) => {
          if (e.touches.length !== 1) return;
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }, { passive: true });
        canvas.addEventListener('touchend', (e) => {
          if (!e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          const dy = e.changedTouches[0].clientY - touchStartY;
          const absX = Math.abs(dx);
          const absY = Math.abs(dy);
          if (Math.max(absX, absY) < 24) return;
          if (absX > absY) moveMazePlayer(dx > 0 ? 1 : -1, 0);
          else moveMazePlayer(0, dy > 0 ? 1 : -1);
        }, { passive: true });
      }

      $('btn-maze-restart')?.addEventListener('click', resetMazeLevel);
      $('btn-maze-new')?.addEventListener('click', () => {
        mazeLevel = 0;
        resetMazeLevel();
        sayMaze('“Fresh adventure from Level 1! Dave and Mr Plushie are ready to roll. 🐕🧸”');
      });

      resetMazeLevel();

      /* =====================================================================
         6. TESTIMONIALS PAGE (AUTO-LIVE WITH SPAM APPROVAL)
         ===================================================================== */
      const DEFAULT_TESTIMONIALS = [];

      let approvedTestimonials = [...DEFAULT_TESTIMONIALS];
      let pendingOwnTestimonials = readJSON(STORAGE.TESTIMONIALS_PENDING, []);
      if (!Array.isArray(pendingOwnTestimonials)) pendingOwnTestimonials = [];

      let editingTestimonialId = null;

      function resetTestimonialForm() {
        editingTestimonialId = null;
        $('testi-name').value = '';
        $('testi-role').value = '';
        if ($('testi-email')) $('testi-email').value = '';
        $('testi-area').value = 'Study Tracker';
        $('testi-quote').value = '';
        $('testimonial-form-eyebrow').textContent = '✍️ Share Your Experience';
        $('testimonial-form-heading').textContent = 'Submit a Testimonial';
        $('btn-submit-testimonial').textContent = '✨ Submit Testimonial';
        $('btn-cancel-edit-testimonial').classList.add('hidden');
      }

      function getCombinedTestimonials() {
        const approvedIds = new Set(approvedTestimonials.map((t) => t.id));
        // Automatically retire local pending copy once approved & returned by Admin
        const stillPending = pendingOwnTestimonials.filter((p) => !approvedIds.has(p.id));
        if (stillPending.length !== pendingOwnTestimonials.length) {
          pendingOwnTestimonials = stillPending;
          writeJSON(STORAGE.TESTIMONIALS_PENDING, pendingOwnTestimonials);
        }
        return [...stillPending, ...approvedTestimonials];
      }

      function renderTestimonials() {
        const listEl = $('testimonials-list');
        const countPill = $('testimonial-count-pill');
        const combined = getCombinedTestimonials();
        if (countPill) {
          countPill.textContent = `${approvedTestimonials.length} live${pendingOwnTestimonials.length ? ` · ${pendingOwnTestimonials.length} pending` : ''}`;
        }
        if (!listEl) return;
        if (!combined.length) {
          listEl.innerHTML = '<div class="card"><p style="color:var(--plum-muted); margin:0;">No approved testimonials yet - be the first to share a note on the left!</p></div>';
          return;
        }

        listEl.innerHTML = combined.map((item) => {
          const isEditing = item.id === editingTestimonialId;
          const isPending = item.status === 'Pending';
          const canEdit = Boolean(isPending && item.ownerVisitorId && item.ownerVisitorId === VISITOR_ID);
          return `
            <article class="testimonial-card ${isEditing ? 'editing-highlight' : ''}">
              <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem;">
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.4rem;">
                  <span class="blog-tag-pill">${escapeHTML(item.area)}</span>
                  ${isPending ? '<span class="app-status-pill status-pending">⏳ Pending Spam-Check Approval</span>' : ''}
                </div>
                <span style="font-size:0.78rem; font-weight:700; color:var(--plum-muted);">${escapeHTML(item.date)}</span>
              </div>
              <p class="testimonial-quote">“${escapeHTML(item.quote)}”</p>
              <div class="testimonial-footer">
                <div class="testimonial-author-block">
                  <span class="testimonial-author">${escapeHTML(item.name)}</span>
                  ${item.role ? `<span class="testimonial-role">${escapeHTML(item.role)}</span>` : ''}
                </div>
                ${canEdit ? `
                  <button type="button" class="btn-soft" data-edit-testimonial="${escapeHTML(item.id)}" style="min-height: 36px; padding: 0.35rem 0.8rem; font-size: 0.82rem;">
                    ✏️ Edit
                  </button>
                ` : ''}
              </div>
            </article>
          `;
        }).join('');
      }

      async function loadApprovedTestimonialsFromSheet() {
        const url = getSheetWebhookUrl();
        const feedStatus = $('testimonials-feed-status');
        if (!url) {
          if (feedStatus) feedStatus.textContent = 'Showing featured testimonials.';
          renderTestimonials();
          return;
        }
        if (feedStatus) feedStatus.textContent = '⏳ Checking for newly approved testimonials…';
        try {
          const sep = url.includes('?') ? '&' : '?';
          const res = await fetch(`${url}${sep}action=testimonials`, { method: 'GET' });
          if (!res.ok) throw new Error('Sheet GET failed');
          const data = await res.json();
          if (data && Array.isArray(data.testimonials)) {
            if (data.testimonials.length > 0) {
              approvedTestimonials = data.testimonials.map((t) => ({ ...t, status: 'Approved' }));
              if (feedStatus) feedStatus.textContent = '✓ Live approved testimonials synced from Leah’s Admin.';
            } else {
              approvedTestimonials = [...DEFAULT_TESTIMONIALS];
              if (feedStatus) feedStatus.textContent = '✓ Connected to Leah’s Admin · Showing featured notes until new entries are approved.';
            }
          } else {
            if (feedStatus) feedStatus.textContent = 'Showing featured testimonials (redeploy Apps Script with doGet for live sync).';
          }
        } catch (_) {
          if (feedStatus) feedStatus.textContent = 'Showing featured testimonials (live feed will sync once Apps Script doGet is deployed).';
        }
        renderTestimonials();
      }

      $('btn-refresh-testimonials')?.addEventListener('click', loadApprovedTestimonialsFromSheet);

      $('testimonial-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = $('testi-name').value.trim();
        const role = $('testi-role').value.trim();
        const email = $('testi-email')?.value.trim() || '';
        const area = $('testi-area').value;
        const quote = $('testi-quote').value.trim();
        if (!name || !quote) return;

        const isEdit = Boolean(editingTestimonialId);
        const testimonialId = isEdit ? editingTestimonialId : ('testi-' + Date.now());

        const row = await recordVisitorSheetRow({
          eventType: isEdit ? 'testimonial_edited' : 'testimonial_submitted',
          email,
          name: role ? `${name} (${role})` : name,
          details: `${area}: ${quote}`,
          extra: {
            testimonialId,
            rawName: name,
            role,
            area,
            quote
          }
        });

        const dateLabel = new Date().toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
        const statusEl = $('testimonial-status');

        if (isEdit) {
          pendingOwnTestimonials = pendingOwnTestimonials.map((t) =>
            t.id === testimonialId
              ? { ...t, name, role, area, quote, date: `Edited · ${dateLabel}`, status: 'Pending' }
              : t
          );
          statusEl.textContent = row.synced
            ? '✓ Updated! Your edited testimonial has been sent to Leah for quick approval.'
            : '✓ Updated locally! It will sync to Leah’s Admin approval when connection is available.';
        } else {
          pendingOwnTestimonials.unshift({
            id: testimonialId,
            ownerVisitorId: VISITOR_ID,
            name,
            role,
            area,
            quote,
            date: `Submitted · ${dateLabel}`,
            status: 'Pending'
          });
          statusEl.textContent = row.synced
            ? '✨ Thank you! Submitted  -  it will appear live for everyone right after a quick spam check.'
            : '✨ Saved locally! Your note is queued for spam check.';
        }

        resetTestimonialForm();
        statusEl.classList.remove('hidden');
        writeJSON(STORAGE.TESTIMONIALS_PENDING, pendingOwnTestimonials);
        renderTestimonials();
      });

      $('testimonials-list')?.addEventListener('click', (e) => {
        const editBtn = e.target.closest('[data-edit-testimonial]');
        if (!editBtn) return;
        const item = pendingOwnTestimonials.find((t) => t.id === editBtn.dataset.editTestimonial);
        if (!item || item.ownerVisitorId !== VISITOR_ID) return;

        editingTestimonialId = item.id;
        $('testi-name').value = item.name;
        $('testi-role').value = item.role || '';
        $('testi-area').value = item.area || 'LeahOS Ecosystem';
        $('testi-quote').value = item.quote;

        $('testimonial-form-eyebrow').textContent = '✏️ Editing Your Pending Testimony';
        $('testimonial-form-heading').textContent = 'Edit Testimonial';
        $('btn-submit-testimonial').textContent = '💾 Save & Resubmit for Approval';
        $('btn-cancel-edit-testimonial').classList.remove('hidden');
        $('testimonial-status').classList.add('hidden');

        renderTestimonials();
        $('testimonial-form').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        $('testi-quote').focus();
      });

      $('btn-cancel-edit-testimonial')?.addEventListener('click', () => {
        resetTestimonialForm();
        $('testimonial-status').classList.add('hidden');
        renderTestimonials();
      });

      renderTestimonials();
      loadApprovedTestimonialsFromSheet();

      /* =====================================================================
         7. TINY BLOG & FUTURE NOTES COMPOSER (SERVER-SIDE FIREBASE AUTH + FIRESTORE)
         ===================================================================== */
      const DEFAULT_POSTS = [
        {
          id: 'post-calm-pace',
          title: 'Why gentle pacing beats all-or-nothing sprints',
          tag: 'Personal Suite',
          status: 'Published',
          date: 'Note 01',
          excerpt: 'Progress sticks better when you don’t have to recover from burnout every other week.',
          body: 'Whether you’re using Study Tracker to see where your hours went without a guilt spiral, Leah Plan to plan the week softly, or Leah Nourish for gentle mindful eating support, small steady steps go much further than rigid rules.'
        },
        {
          id: 'post-leahos-roof',
          title: 'Personal rhythms and business clarity under one roof',
          tag: 'LeahOS',
          status: 'Published',
          date: 'Note 02',
          excerpt: 'Bringing study & daily rhythm tools together with structured business workflows.',
          body: 'LeahOS connects personal ecosystem tools (Study Tracker, Leah Plan, Leah Nourish, Leah Lagom, LeahAnchor, AuDHD Runway, and LeahBuddy) with a clean, focused Business Suite (Role Boosters, BusinessOS, and SignBoard) so both sides of your life have the right atmosphere.'
        },
        {
          id: 'post-future-idea',
          title: 'Future idea: A quiet checklist for busy weeks',
          tag: 'Business Suite',
          status: 'Future Note',
          date: 'Future Note',
          excerpt: 'A short note on how Role Boosters, BusinessOS, and SignBoard take routine busywork off your plate.',
          body: 'Drafting a tiny blog note about how handing off repetitive tasks, centralizing projects and clients, and keeping a proper front door online give business owners back their day.'
        }
      ];

      let customBlogNotes = readJSON(STORAGE.NOTES, []);
      if (!Array.isArray(customBlogNotes)) customBlogNotes = [];
      let activeBlogTag = 'All';
      let editingNoteId = null;
      const expandedPostIds = new Set();

      let isAdminUnlocked = false;
      let currentAdminEmail = '';

      async function loadBlogPostsFromFirestore() {
        if (!fbDb) {
          renderBlogPosts();
          return;
        }
        try {
          const ref = fbDb.collection('tiny_blog_posts');
          const snap = isAdminUnlocked
            ? await ref.orderBy('createdAt', 'desc').get()
            : await ref.where('status', '==', 'Published').orderBy('createdAt', 'desc').get();
          const fetched = [];
          snap.forEach((doc) => {
            const d = doc.data() || {};
            fetched.push({
              id: doc.id,
              title: d.title || 'Untitled Note',
              tag: d.tag || 'LeahOS',
              status: d.status || 'Published',
              date: d.date || 'Published',
              excerpt: d.excerpt || '',
              body: d.body || '',
              fromCloud: true
            });
          });
          customBlogNotes = fetched;
          writeJSON(STORAGE.NOTES, customBlogNotes);
        } catch (_) {
          // Fallback if composite index isn't created yet: fetch without orderBy
          try {
            const ref = fbDb.collection('tiny_blog_posts');
            const snap = isAdminUnlocked
              ? await ref.get()
              : await ref.where('status', '==', 'Published').get();
            const fetched = [];
            snap.forEach((doc) => {
              const d = doc.data() || {};
              fetched.push({
                id: doc.id,
                title: d.title || 'Untitled Note',
                tag: d.tag || 'LeahOS',
                status: d.status || 'Published',
                date: d.date || 'Published',
                excerpt: d.excerpt || '',
                body: d.body || '',
                createdAt: d.createdAt || 0,
                fromCloud: true
              });
            });
            fetched.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            customBlogNotes = fetched;
            writeJSON(STORAGE.NOTES, customBlogNotes);
          } catch (_) {}
        }
        renderBlogPosts();
      }

      function syncAdminUI() {
        const panel = $('admin-blog-panel');
        const gate = $('admin-gate-box');
        const exportBtn = $('btn-export-notes-json');
        const toggleBtn = $('btn-toggle-admin-gate');
        const signedPill = $('admin-signedin-pill');

        if (isAdminUnlocked) {
          panel?.classList.remove('hidden');
          gate?.classList.add('hidden');
          exportBtn?.classList.remove('hidden');
          if (toggleBtn) {
            toggleBtn.textContent = '🔓 Blog Admin Active';
            toggleBtn.setAttribute('aria-expanded', 'true');
          }
          if (signedPill) {
            signedPill.textContent = `🔐 ${currentAdminEmail || FIREBASE_ADMIN_EMAIL}`;
          }
        } else {
          panel?.classList.add('hidden');
          exportBtn?.classList.add('hidden');
          if (toggleBtn) {
            toggleBtn.textContent = '🔒 Blog Admin';
            toggleBtn.setAttribute('aria-expanded', 'false');
          }
        }
        renderBlogPosts();
      }

      if (fbAuth) {
        fbAuth.onAuthStateChanged((user) => {
          const isLeah = Boolean(
            user &&
            user.email &&
            user.email.toLowerCase() === FIREBASE_ADMIN_EMAIL.toLowerCase()
          );
          if (user && !isLeah) {
            fbAuth.signOut().catch(() => {});
          }
          isAdminUnlocked = isLeah;
          currentAdminEmail = isLeah ? user.email : '';
          syncAdminUI();
          loadBlogPostsFromFirestore();
        });
      }

      $('btn-toggle-admin-gate')?.addEventListener('click', () => {
        if (isAdminUnlocked) {
          switchView('blog');
          $('admin-blog-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          return;
        }
        const gate = $('admin-gate-box');
        const isNowHidden = gate?.classList.toggle('hidden');
        $('btn-toggle-admin-gate')?.setAttribute('aria-expanded', String(!isNowHidden));
        if (!isNowHidden) {
          if (!isFirebaseConfigured) {
            $('admin-gate-msg').textContent = '⚠️ Paste your Firebase Web App config into FIREBASE_CONFIG at the top of <script> to enable server-side Admin sign-in.';
          }
          $('admin-password-input')?.focus();
        }
      });

      $('btn-close-admin-gate')?.addEventListener('click', () => {
        $('admin-gate-box')?.classList.add('hidden');
        $('btn-toggle-admin-gate')?.setAttribute('aria-expanded', 'false');
      });

      $('admin-unlock-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const msgEl = $('admin-gate-msg');
        const signInBtn = $('btn-admin-signin');
        if (!fbAuth) {
          if (msgEl) msgEl.textContent = '⚠️ Firebase is not configured yet. Paste your Firebase Web App keys into FIREBASE_CONFIG in the HTML file.';
          return;
        }
        const email = ($('admin-email-input')?.value || '').trim();
        const password = $('admin-password-input')?.value || '';
        if (email.toLowerCase() !== FIREBASE_ADMIN_EMAIL.toLowerCase()) {
          if (msgEl) msgEl.textContent = '❌ This admin portal is restricted to Leah’s account.';
          return;
        }
        if (signInBtn) signInBtn.disabled = true;
        if (msgEl) msgEl.textContent = '⏳ Verifying with Firebase Auth…';
        try {
          await fbAuth.signInWithEmailAndPassword(email, password);
          $('admin-password-input').value = '';
          if (msgEl) msgEl.textContent = 'Verified server-side via Firebase Auth  -  zero passcodes stored in this file.';
          switchView('blog');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          plushieSay('“*soft chime* Welcome back, Leah! Your server-verified ✍️ Tiny Blog composer is unlocked.”', true);
        } catch (err) {
          if (msgEl) msgEl.textContent = `❌ Sign-in failed: ${err?.message || 'Invalid email or password.'}`;
          $('admin-password-input').value = '';
        } finally {
          if (signInBtn) signInBtn.disabled = false;
        }
      });

      $('btn-admin-lock')?.addEventListener('click', async () => {
        if (fbAuth) {
          try { await fbAuth.signOut(); } catch (_) {}
        }
        isAdminUnlocked = false;
        currentAdminEmail = '';
        resetNoteComposer();
        syncAdminUI();
      });

      function filterBlogTag(tag) {
        activeBlogTag = tag;
        document.querySelectorAll('.tag-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.blogTag === tag);
        });
        renderBlogPosts();
      }

      function resetNoteComposer() {
        editingNoteId = null;
        $('new-note-title').value = '';
        $('new-note-tag').value = 'LeahOS';
        $('new-note-status').value = 'Published';
        $('new-note-body').value = '';
        $('btn-submit-note').textContent = '💾 Save Post';
        $('btn-cancel-edit-note').classList.add('hidden');
      }

      function renderBlogPosts() {
        const container = $('blog-posts-container');
        if (!container) return;

        const allPosts = [...customBlogNotes, ...DEFAULT_POSTS];
        const roleFiltered = isAdminUnlocked
          ? allPosts
          : allPosts.filter((p) => p.status !== 'Future Note');
        const visible = roleFiltered.filter((p) => activeBlogTag === 'All' || p.tag === activeBlogTag);

        if (!visible.length) {
          container.innerHTML = '<div class="card"><p style="color:var(--plum-muted);">No published notes under this tag yet.</p></div>';
          return;
        }

        container.innerHTML = visible.map((post) => {
          const isOpen = expandedPostIds.has(post.id);
          const isFuture = post.status === 'Future Note';
          const isCustom = customBlogNotes.some((c) => c.id === post.id);
          return `
            <article class="blog-card ${isFuture ? 'future-note-card' : ''}">
              <div class="blog-meta">
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.4rem;">
                  <span class="blog-tag-pill">${escapeHTML(post.tag)}</span>
                  ${isAdminUnlocked ? `<span class="future-status-pill">${isFuture ? '🌱 Future Note (Admin Draft)' : '✨ Published'}</span>` : ''}
                </div>
                <span style="color:var(--plum-muted); font-weight:700;">${escapeHTML(post.date)}</span>
              </div>
              <h3 style="margin: 0 0 0.45rem; font-size: 1.35rem;">${escapeHTML(post.title)}</h3>
              <p style="color: var(--plum-rich);">${escapeHTML(post.excerpt)}</p>
              ${isOpen ? `<div class="blog-body-full"><p>${escapeHTML(post.body)}</p></div>` : ''}
              <div style="margin-top: 0.85rem; display:flex; flex-wrap:wrap; gap:0.45rem;">
                <button type="button" class="btn-soft" data-toggle-post="${escapeHTML(post.id)}" style="min-height: 36px; padding: 0.35rem 0.8rem; font-size: 0.82rem;">
                  ${isOpen ? '▲ Collapse note' : '▼ Read full note'}
                </button>
                ${(isAdminUnlocked && isCustom) ? `
                  <button type="button" class="btn-mint" data-edit-note="${escapeHTML(post.id)}" style="min-height: 36px; padding: 0.35rem 0.75rem; font-size: 0.82rem;">
                    ✏️ Edit
                  </button>
                  <button type="button" class="btn-ghost" data-delete-note="${escapeHTML(post.id)}" style="min-height: 36px; padding: 0.35rem 0.75rem; font-size: 0.82rem;">
                    🗑 Delete
                  </button>
                ` : ''}
              </div>
            </article>
          `;
        }).join('');
      }

      document.querySelectorAll('.tag-btn').forEach((btn) => {
        btn.addEventListener('click', () => filterBlogTag(btn.dataset.blogTag));
      });

      $('blog-posts-container')?.addEventListener('click', async (e) => {
        const toggleBtn = e.target.closest('[data-toggle-post]');
        if (toggleBtn) {
          const id = toggleBtn.dataset.togglePost;
          if (expandedPostIds.has(id)) expandedPostIds.delete(id);
          else expandedPostIds.add(id);
          renderBlogPosts();
          return;
        }

        const editBtn = e.target.closest('[data-edit-note]');
        if (editBtn && isAdminUnlocked) {
          const note = customBlogNotes.find((n) => n.id === editBtn.dataset.editNote);
          if (!note) return;
          editingNoteId = note.id;
          $('new-note-title').value = note.title;
          $('new-note-tag').value = note.tag;
          $('new-note-status').value = note.status || 'Future Note';
          $('new-note-body').value = note.body;
          $('btn-submit-note').textContent = '💾 Update Note';
          $('btn-cancel-edit-note').classList.remove('hidden');
          $('blog-composer-form').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          return;
        }

        const delBtn = e.target.closest('[data-delete-note]');
        if (delBtn && isAdminUnlocked) {
          const id = delBtn.dataset.deleteNote;
          if (fbDb) {
            try {
              await fbDb.collection('tiny_blog_posts').doc(id).delete();
            } catch (err) {
              $('note-composer-feedback').textContent = `❌ Could not delete from Firestore: ${err?.message || 'Permission denied'}`;
              return;
            }
          }
          customBlogNotes = customBlogNotes.filter((n) => n.id !== id);
          expandedPostIds.delete(id);
          if (editingNoteId === id) resetNoteComposer();
          writeJSON(STORAGE.NOTES, customBlogNotes);
          renderBlogPosts();
        }
      });

      $('btn-cancel-edit-note')?.addEventListener('click', () => {
        resetNoteComposer();
        $('note-composer-feedback').textContent = '';
      });

      $('blog-composer-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!isAdminUnlocked) return;
        const title = $('new-note-title').value.trim();
        const tag = $('new-note-tag').value;
        const status = $('new-note-status').value;
        const body = $('new-note-body').value.trim();
        if (!title || !body) return;

        const excerpt = body.length > 135 ? body.slice(0, 132).trim() + '…' : body;
        const dateStamp = new Date().toLocaleDateString([], { month: 'short', day: 'numeric' });
        const submitBtn = $('btn-submit-note');
        if (submitBtn) submitBtn.disabled = true;

        try {
          if (editingNoteId) {
            const payload = {
              title,
              tag,
              status,
              excerpt,
              body,
              date: `${status} · ${dateStamp}`,
              updatedAt: Date.now()
            };
            if (fbDb) {
              await fbDb.collection('tiny_blog_posts').doc(editingNoteId).set(payload, { merge: true });
            }
            customBlogNotes = customBlogNotes.map((n) =>
              n.id === editingNoteId ? { ...n, ...payload } : n
            );
            expandedPostIds.add(editingNoteId);
            $('note-composer-feedback').textContent = fbDb ? '✓ Note synced to Firestore!' : '✓ Note updated!';
            resetNoteComposer();
          } else {
            const payload = {
              title,
              tag,
              status,
              date: `${status} · ${dateStamp}`,
              excerpt,
              body,
              createdAt: Date.now()
            };
            let newId = 'local-note-' + Date.now();
            if (fbDb) {
              const docRef = await fbDb.collection('tiny_blog_posts').add(payload);
              newId = docRef.id;
            }
            const newPost = { id: newId, ...payload, fromCloud: Boolean(fbDb) };
            customBlogNotes.unshift(newPost);
            expandedPostIds.add(newId);
            $('note-composer-feedback').textContent = fbDb
              ? `✓ Saved to Firestore as ${status}!`
              : `✓ Saved as ${status}!`;
            resetNoteComposer();
          }

          writeJSON(STORAGE.NOTES, customBlogNotes);
          if (activeBlogTag !== 'All' && activeBlogTag !== tag) {
            filterBlogTag('All');
          } else {
            renderBlogPosts();
          }
          playChimeNotes([523.25, 659.25, 783.99]);
        } catch (err) {
          $('note-composer-feedback').textContent = `❌ Firestore save failed: ${err?.message || 'Check your Firestore Rules.'}`;
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });

      $('btn-export-notes-json')?.addEventListener('click', () => {
        const payload = {
          exportedAt: new Date().toISOString(),
          notes: [...customBlogNotes, ...DEFAULT_POSTS]
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'leahos-tiny-blog-notes.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        $('note-composer-feedback').textContent = '⬇ Exported leahos-tiny-blog-notes.json!';
      });

      /* =====================================================================
         8. TERMS OF SERVICE & PRIVACY POLICY MODAL (FOOTER CONTROLS)
         ===================================================================== */
      const LEGAL_DOCS = {
        tos: {
          eyebrow: '📜 Terms of Service',
          title: 'LeahOS Terms of Service',
          html: `
            <h3>1. Welcome &amp; Scope</h3>
            <p>Welcome to <strong>LeahOS</strong>. By browsing this website, exploring the interactive map, playing Burrow Dash, or using the Personal Ecosystem and Business Suite resources, you agree to these simple, human-readable Terms of Service.</p>
            <h3>2. Personal Ecosystem &amp; Wellness Disclaimer</h3>
            <p>Tools in the Personal Ecosystem - including <strong>Study Tracker</strong>, <strong>Leah Plan</strong>, <strong>Leah Nourish</strong>, <strong>Leah Lagom</strong>, <strong>LeahAnchor</strong>, <strong>AuDHD Runway</strong>, and <strong>LeahBuddy</strong> - are designed for gentle personal organization, reflection, and mindful daily rhythms. They do not constitute medical, nutritional, psychological, or professional clinical advice.</p>
            <h3>3. Business Suite Services</h3>
            <p><strong>Role Boosters</strong>, <strong>BusinessOS</strong>, and <strong>SignBoard</strong> represent workflow, operational, and web visibility offerings. Specific project deliverables, timelines, and commercial terms are confirmed separately in writing when engaging Leah for client work.</p>
            <h3>4. Intellectual Property &amp; Fair Use</h3>
            <p>All original writing, interface design, illustrations, and LeahOS brand elements belong to Leah unless otherwise credited. You are welcome to share links to this site for personal or professional reference.</p>
            <h3>5. Availability &amp; Updates</h3>
            <p>LeahOS is provided “as is” and evolves thoughtfully over time. Features, copy, and interactive experiences may be updated periodically to keep things calm, accessible, and helpful.</p>
          `
        },
        privacy: {
          eyebrow: '🛡️ Privacy Policy',
          title: 'LeahOS Privacy Policy',
          html: `
            <h3>1. Privacy &amp; Analytics</h3>
            <p>Your privacy matters. <strong>LeahOS</strong> does not sell your browsing activity, and uses Google Analytics for aggregate traffic insights alongside local browser storage.</p>
            <h3>2. What Stays in Your Browser</h3>
            <p>To make interactive features convenient without requiring an account, the following data is stored inside your browser:</p>
            <ul>
              <li><strong>Visitor Session Identifier &amp; Device Fingerprint:</strong> A pseudonymous visitor ID and basic browser/device signature used to recognize returning sessions and keep duplicate entries tidy.</li>
              <li><strong>Testimonials &amp; Draft Notes:</strong> Testimonials you publish or edit on the Testimonials page and local business drafts.</li>
              <li><strong>Map &amp; Companion Progress:</strong> Stops visited, Wonder Tokens, collected trinkets, and cuddle counts.</li>
              <li><strong>Analytics &amp; Email service provider:</strong> We use Google Analytics, the privacy policy of third party service providers do not reside with us. </li>
            </ul>
            <h3>3. Direct Inquiries, Optional Email Check-Ins &amp; Email Removal</h3>
            <p>When you voluntarily submit your email address through a Business Inquiry, Contact Note, Testimonial, or Updates check-in, your email address - paired with your pseudonymous visitor ID and device signature - may be recorded solely to respond to your inquiry or send requested updates.</p>
            <p>Want your email removed from Leah’s sheet? Use the contact page with the subject <strong>Remove My Email</strong> - your email address will be deleted from private records, while any approved public testimonials remain live with your private email hidden.</p>
            <p><button type="button" class="btn-soft" data-open-remove-email style="min-height:38px; padding:0.4rem 0.85rem; font-size:0.84rem;">✉️ Open Contact Page (Remove My Email)</button></p>
            <h3>4. Clearing Your Local Data</h3>
            <p>You stay in complete control. Clearing your browser site data or local storage for this page immediately removes all locally saved notes, testimonials, map tokens, and preferences.</p>
          `
        }
      };

      let lastLegalTrigger = null;

      function openLegalModal(docKey) {
        const backdrop = $('legal-modal-backdrop');
        if (backdrop?.classList.contains('hidden')) {
          lastLegalTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }
        const doc = LEGAL_DOCS[docKey] || LEGAL_DOCS.tos;
        $('legal-modal-eyebrow').textContent = doc.eyebrow;
        $('legal-modal-title').textContent = doc.title;
        $('legal-modal-body').innerHTML = doc.html;
        backdrop?.classList.remove('hidden');
        $('btn-close-legal-modal')?.focus();
      }

      function closeLegalModal() {
        $('legal-modal-backdrop')?.classList.add('hidden');
        if (lastLegalTrigger && typeof lastLegalTrigger.focus === 'function') {
          lastLegalTrigger.focus();
          lastLegalTrigger = null;
        }
      }

      $('btn-open-tos')?.addEventListener('click', () => openLegalModal('tos'));
      $('btn-open-privacy')?.addEventListener('click', () => openLegalModal('privacy'));
      $('btn-switch-tos')?.addEventListener('click', () => openLegalModal('tos'));
      $('btn-switch-privacy')?.addEventListener('click', () => openLegalModal('privacy'));
      $('btn-close-legal-modal')?.addEventListener('click', closeLegalModal);
      $('btn-done-legal-modal')?.addEventListener('click', closeLegalModal);

      $('legal-modal-backdrop')?.addEventListener('click', (e) => {
        if (e.target === $('legal-modal-backdrop')) closeLegalModal();
      });

      document.addEventListener('keydown', (e) => {
        const backdrop = $('legal-modal-backdrop');
        if (!backdrop || backdrop.classList.contains('hidden')) return;
        if (e.key === 'Escape') {
          closeLegalModal();
          return;
        }
        if (e.key === 'Tab') {
          const focusables = Array.from(
            backdrop.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
          );
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      });

      $('visitor-email-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = $('visitor-checkin-email');
        const email = input?.value.trim() || '';
        if (!email) return;
        await recordVisitorSheetRow({
          eventType: 'visitor_checkin',
          email,
          details: 'Personal Ecosystem updates opt-in'
        });
        input.value = '';
        const st = $('visitor-checkin-status');
        if (st) {
          st.textContent = '💚 Saved! Thank you for checking in.';
          st.classList.remove('hidden');
        }
        plushieSay('“*happy plushie wiggle* Got your note! No spam ever, just gentle updates.”', true);
      });

      const sheetUrlInput = $('sheet-webhook-url');
      if (sheetUrlInput) {
        sheetUrlInput.value = getSheetWebhookUrl();
      }
      updateSheetLogCounter();

      $('btn-save-sheet-url')?.addEventListener('click', () => {
        const val = ($('sheet-webhook-url')?.value || '').trim();
        writeJSON(STORAGE.SHEET_URL, val);
        const fb = $('sheet-sync-feedback');
        if (fb) {
          fb.textContent = val
            ? '✓ Google Sheet Web App URL saved! New visits and emails will stream automatically.'
            : 'Cleared Google Sheet URL (local CSV logging remains active).';
        }
      });

      $('btn-export-sheet-csv')?.addEventListener('click', () => {
        exportSheetLogsToCSV();
        const fb = $('sheet-sync-feedback');
        if (fb) {
          fb.textContent = '⬇ Downloaded CSV with Visitor ID, Device Fingerprint, and Email Address columns!';
        }
      });

      $('btn-sync-pending-sheet')?.addEventListener('click', async () => {
        const btn = $('btn-sync-pending-sheet');
        const url = getSheetWebhookUrl();
        const fb = $('sheet-sync-feedback');
        if (!url) {
          if (fb) fb.textContent = '⚠️ Paste and save your Google Apps Script Web App URL first.';
          return;
        }
        if (btn) btn.disabled = true;
        try {
          const snapshot = getSheetLogs();
          const syncedIds = new Set();
          let attempted = 0;
          for (const r of snapshot) {
            if (!r.synced) {
              attempted++;
              const ok = await sendRowToGoogleSheet(r, url);
              if (ok) {
                syncedIds.add(r.id);
              }
            }
          }
          if (syncedIds.size > 0) {
            const latestLogs = getSheetLogs().map((r) =>
              syncedIds.has(r.id) ? { ...r, synced: true } : r
            );
            writeJSON(STORAGE.SHEET_LOG, latestLogs);
          }
          if (fb) {
            if (attempted === 0) {
              fb.textContent = '✓ All logged rows are already synced!';
            } else if (syncedIds.size === attempted) {
              fb.textContent = `🔄 Synced ${syncedIds.size} pending row(s) to your Google Sheet!`;
            } else if (syncedIds.size > 0) {
              fb.textContent = `⚠️ Synced ${syncedIds.size} of ${attempted} pending row(s). Check your Web App URL or connection and retry.`;
            } else {
              fb.textContent = '❌ Sync failed  -  verify your Google Apps Script Web App is deployed with access set to Anyone.';
            }
          }
        } finally {
          if (btn) btn.disabled = false;
        }
      });

      // Dedicated Contact Page Logic
      if ($('leah-email-contact')) {
        $('leah-email-contact').textContent = BUSINESS_CONTACT_EMAIL;
      }

      $('btn-copy-email-contact')?.addEventListener('click', async () => {
        const email = $('leah-email-contact').textContent.trim();
        const copied = await copyTextToClipboard(email);
        $('btn-copy-email-contact').textContent = copied ? '✓ Copied' : '⚠️ Select & Copy';
        setTimeout(() => { $('btn-copy-email-contact').textContent = '📋 Copy'; }, 1800);
      });

      function openContactWithSubject(subjectVal) {
        switchView('contact');
        const subj = $('contact-subject');
        const msg = $('contact-message');
        if (subj && subjectVal) {
          subj.value = subjectVal;
        }
        if (subjectVal === 'Remove My Email' && msg && !msg.value.trim()) {
          msg.value = 'Please remove my email address from Leah’s private sheet records.';
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => $('contact-email')?.focus(), 120);
      }

      $('legal-modal-body')?.addEventListener('click', (e) => {
        const trigger = e.target.closest('[data-open-remove-email]');
        if (!trigger) return;
        closeLegalModal();
        openContactWithSubject('Remove My Email');
      });

      $('contact-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = $('contact-name').value.trim() || 'Visitor';
        const email = $('contact-email').value.trim();
        const subject = $('contact-subject').value;
        const message = $('contact-message').value.trim();
        const btn = $('btn-submit-contact');
        const status = $('contact-status');
        if (!email || !message) return;

        if (btn) {
          btn.disabled = true;
          btn.textContent = '⏳ Sending…';
        }
        try {
          await recordVisitorSheetRow({
            eventType: 'contact_message',
            email,
            name,
            details: `${subject}: ${message}`
          });

          if (subject === 'Remove My Email') {
            const savedEmail = readJSON(STORAGE.VISITOR_EMAIL, '');
            if (savedEmail && savedEmail.toLowerCase() === email.toLowerCase()) {
              writeJSON(STORAGE.VISITOR_EMAIL, '');
            }
            status.textContent = '🛡️ Your Remove My Email request has been sent to Leah. Your email will be deleted from private records, while any approved public testimonials remain live with your private email hidden.';
          } else {
            status.textContent = '✉️ Message sent! Thank you for reaching out - Leah will get back to you soon.';
          }
          $('contact-message').value = '';
          status.classList.remove('hidden');
        } finally {
          if (btn) {
            btn.disabled = false;
            btn.textContent = '✉️ Send Message';
          }
        }
      });

      syncAdminUI();

     // Open requested hash view (#map, #maze, etc.) or default to Welcome/Hero
      function getRequestedViewFromUrl() {
        const params = new URLSearchParams(window.location.search);
        const queryView = (params.get('view') || '').trim().toLowerCase();
        const hashView = window.location.hash.replace('#', '').trim().toLowerCase();
        if (VIEWS.includes(queryView)) return queryView;
        if (VIEWS.includes(hashView)) return hashView;
        return 'home';
      }

      window.addEventListener('hashchange', () => {
        const v = getRequestedViewFromUrl();
        if (v !== 'home') switchView(v);
      });

      switchView(getRequestedViewFromUrl());
    })();

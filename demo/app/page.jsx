'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createAvatar } from '@dicebear/core';
import { adventurer, micah, bigSmile, lorelei, funEmoji, notionists } from '@dicebear/collection';
import { LANGS, SCENARIOS, DEFAULT_LANG, firstScenario } from '../lib/scenario';

const STYLE_MAP = { adventurer, micah, 'big-smile': bigSmile, lorelei, 'fun-emoji': funEmoji, notionists };
const STYLE_LIST = [
  { key: 'adventurer', label: '冒险' }, { key: 'micah', label: '简约' }, { key: 'big-smile', label: '微笑' },
  { key: 'lorelei', label: '线条' }, { key: 'fun-emoji', label: '萌趣' }, { key: 'notionists', label: '手绘' },
];
function avatarUri(styleKey, seed) {
  try { return createAvatar(STYLE_MAP[styleKey] || adventurer, { seed: seed || 'Yappy', radius: 50 }).toDataUri(); } catch { return ''; }
}

const REWARDS = ['🎁 +20 金币', '✨ 双倍 XP 券', '👗 新装扮碎片', '🔥 连胜保护卡', '⭐ 限定表情'];
const ERR_MAP = {
  'not-allowed': '麦克风被拒绝。请点地址栏左侧图标允许麦克风权限后重试。',
  'service-not-allowed': '浏览器拒绝了语音服务。请用 Chrome/Edge 并允许麦克风。',
  'audio-capture': '没检测到麦克风设备，请检查系统麦克风。',
  'network': '浏览器内置语音识别依赖 Google 服务器，国内网络或非官方 Chrome 浏览器通常访问不到（不是你的网络问题）。请先用下方打字框聊；想要国内可用的语音输入，可接入豆包语音识别。',
};

const ACHIEVEMENTS = [
  { id: 'first', emoji: '🎤', label: '初次开口', test: (p) => p.totalSessions >= 1 },
  { id: 'lv2', emoji: '⭐', label: '升到 Lv.2', test: (p) => p.xp >= 100 },
  { id: 'streak3', emoji: '🔥', label: '连续 3 天', test: (p) => p.streak >= 3 },
  { id: 'chatter', emoji: '💬', label: '单场说满 8 句', test: (p) => p.maxTurns >= 8 },
  { id: 'explorer', emoji: '🧭', label: '体验 5 个场景', test: (p) => (p.scenariosDone || []).length >= 5 },
  { id: 'polyglot', emoji: '🌏', label: '三语种全试', test: (p) => (p.langsTried || []).length >= 3 },
  { id: 'streak7', emoji: '🏆', label: '连续 7 天', test: (p) => p.streak >= 7 },
  { id: 'veteran', emoji: '🎓', label: '完成 10 场', test: (p) => p.totalSessions >= 10 },
];
const DEFAULT_PROFILE = { xp: 0, streak: 0, lastActive: '', totalSessions: 0, maxTurns: 0, achievements: [], langsTried: [], scenariosDone: [] };
const CONFETTI_COLORS = ['#6c5ce7', '#a29bfe', '#00b894', '#fdcb6e', '#e17055', '#ff7675'];
const LEVELS = [['beginner', '初学'], ['easy', '能简单说'], ['confident', '进阶']];

let _audioCtx = null;
function playTones(freqs, soundOn) {
  if (!soundOn || typeof window === 'undefined') return;
  try {
    _audioCtx = _audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const ctx = _audioCtx;
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const t = ctx.currentTime + i * 0.11;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.22);
    });
  } catch {}
}
function dayKey(d) { return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }

function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 36 }).map((_, i) => (
        <i key={i} style={{ left: `${(i * 2.7) % 100}%`, background: CONFETTI_COLORS[i % CONFETTI_COLORS.length], animationDelay: `${(i % 9) * 0.06}s` }} />
      ))}
    </div>
  );
}

export default function YappyDemo() {
  const [lang, setLang] = useState(DEFAULT_LANG);
  const [scenarioId, setScenarioId] = useState(firstScenario(DEFAULT_LANG));
  const [started, setStarted] = useState(false);
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | listening | thinking | speaking
  const [textInput, setTextInput] = useState('');
  const [interim, setInterim] = useState('');
  const [warning, setWarning] = useState('');
  const [source, setSource] = useState(null);
  const [micSupported, setMicSupported] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [bargeOn, setBargeOn] = useState(true);
  const [showHint, setShowHint] = useState(true);
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState('');
  const [mouthFrame, setMouthFrame] = useState(0);
  const [styleKey, setStyleKey] = useState('adventurer');

  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [levelHint, setLevelHint] = useState('easy');
  const [soundOn, setSoundOn] = useState(true);
  const [confetti, setConfetti] = useState(false);
  const [toast, setToast] = useState(null);
  const [xpPop, setXpPop] = useState(null);
  const [combo, setCombo] = useState(0);

  const [review, setReview] = useState(null);
  const [reward, setReward] = useState(null);
  const [boxOpened, setBoxOpened] = useState(false);

  const recognitionRef = useRef(null);
  const scrollRef = useRef(null);
  const statusRef = useRef('idle');
  const finalRef = useRef('');
  const interimRef = useRef('');
  const submitRef = useRef(null);
  const submitTimerRef = useRef(null);
  const abortRef = useRef(null);
  const ttsPendingRef = useRef(0);
  const streamDoneRef = useRef(true);
  const sentenceBufRef = useRef('');
  const streamTextRef = useRef('');
  const genRef = useRef(0);
  const speakStartedAtRef = useRef(0);
  const messagesRef = useRef([]);
  const liveRef = useRef(false);
  const micOnRef = useRef(true);
  const bargeOnRef = useRef(true);
  const selectedVoiceRef = useRef('');
  const langRef = useRef(DEFAULT_LANG);
  const profileRef = useRef(DEFAULT_PROFILE);
  const levelHintRef = useRef('easy');
  const soundOnRef = useRef(true);

  const scenario = (SCENARIOS[lang] && SCENARIOS[lang][scenarioId]) || SCENARIOS[lang][firstScenario(lang)];
  const xp = profile.xp;
  const streak = profile.streak;
  const level = Math.floor(xp / 100) + 1;
  const xpInLevel = xp % 100;

  function setStatusBoth(s) { statusRef.current = s; setStatus(s); }
  function changeLang(l) { setLang(l); langRef.current = l; setScenarioId(firstScenario(l)); setSelectedVoice(''); selectedVoiceRef.current = ''; }

  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { micOnRef.current = micOn; }, [micOn]);
  useEffect(() => { bargeOnRef.current = bargeOn; }, [bargeOn]);
  useEffect(() => { selectedVoiceRef.current = selectedVoice; }, [selectedVoice]);
  useEffect(() => { langRef.current = lang; }, [lang]);
  useEffect(() => { levelHintRef.current = levelHint; }, [levelHint]);
  useEffect(() => { soundOnRef.current = soundOn; }, [soundOn]);
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem('yappy_profile') || 'null');
      if (p) { const merged = { ...DEFAULT_PROFILE, ...p }; profileRef.current = merged; setProfile(merged); }
      const pr = JSON.parse(localStorage.getItem('yappy_prefs') || 'null');
      if (pr) { if (pr.styleKey) setStyleKey(pr.styleKey); if (pr.levelHint) setLevelHint(pr.levelHint); if (typeof pr.soundOn === 'boolean') setSoundOn(pr.soundOn); }
    } catch {}
  }, []);
  useEffect(() => { try { localStorage.setItem('yappy_prefs', JSON.stringify({ styleKey, levelHint, soundOn })); } catch {} }, [styleKey, levelHint, soundOn]);
  // 说话时驱动嘴型动画
  useEffect(() => {
    if (status !== 'speaking') { setMouthFrame(0); return; }
    const id = setInterval(() => setMouthFrame(1 + Math.floor(Math.random() * 3)), 110);
    return () => clearInterval(id);
  }, [status]);
  useEffect(() => { submitRef.current = submit; });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, status, interim]);

  // 预加载浏览器语音并收集英文音色
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const load = () => {
      const all = window.speechSynthesis.getVoices() || [];
      setVoices(all);
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
  }, []);

  // 初始化连续语音识别
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    setMicSupported(true);
    const rec = new SR();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (e) => {
      let it = '', finals = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const seg = e.results[i][0].transcript;
        if (e.results[i].isFinal) finals += seg + ' '; else it += seg;
      }
      interimRef.current = it; setInterim(it);
      const words = (finals + ' ' + it).trim().split(/\s+/).filter(Boolean);

      if (statusRef.current === 'speaking' || statusRef.current === 'thinking') {
        const canBarge = bargeOnRef.current && words.length >= 2 && (Date.now() - speakStartedAtRef.current > 700);
        if (canBarge) bargeIn(); else return; // 否则忽略（回声/抢话）
      }
      if (statusRef.current === 'listening') {
        if (finals) finalRef.current += finals;
        clearTimeout(submitTimerRef.current);
        submitTimerRef.current = setTimeout(() => {
          const t = (finalRef.current + ' ' + interimRef.current).trim();
          if (t && statusRef.current === 'listening') {
            finalRef.current = ''; interimRef.current = ''; setInterim('');
            submitRef.current && submitRef.current(t);
          }
        }, 900);
      }
    };
    rec.onerror = (e) => {
      const msg = ERR_MAP[e.error];
      if (['not-allowed', 'service-not-allowed', 'audio-capture', 'network'].includes(e.error)) { micOnRef.current = false; setMicOn(false); }
      if (msg) setWarning(msg);
    };
    rec.onend = () => {
      if (liveRef.current && micOnRef.current) { try { rec.start(); } catch {} }
    };
    recognitionRef.current = rec;
    return () => { liveRef.current = false; try { rec.abort(); } catch {} };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function ensureRecognition() {
    if (!recognitionRef.current || !micOnRef.current || !liveRef.current) return;
    try { recognitionRef.current.start(); } catch {}
  }

  function pickVoice() {
    try {
      const all = window.speechSynthesis.getVoices() || [];
      const lng = langRef.current || 'en';
      const prefix = (LANGS[lng] || LANGS.en).ttsPrefix;
      const pool = all.filter((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
      if (!pool.length) return null;
      if (selectedVoiceRef.current) { const sel = pool.find((v) => v.voiceURI === selectedVoiceRef.current); if (sel) return sel; }
      const gender = scenario.partner.gender || 'female';
      const PREF = {
        en: { female: ['Ava', 'Samantha', 'Allison', 'Serena', 'Zoe', 'Karen', 'Google US English', 'Google UK English Female'], male: ['Aaron', 'Tom', 'Daniel', 'Alex', 'Google UK English Male', 'Rishi'] },
        ja: { female: ['Kyoko', 'O-ren', 'Google'], male: ['Otoya', 'Hattori', 'Google'] },
        ko: { female: ['Yuna', 'Suhyun', 'Google'], male: ['Sora', 'Google'] },
      };
      const prefer = (PREF[lng] || PREF.en)[gender] || [];
      for (const n of prefer) { const hit = pool.find((v) => v.name.includes(n)); if (hit) return hit; }
      return pool[0];
    } catch { return null; }
  }

  function persist(p) { try { localStorage.setItem('yappy_profile', JSON.stringify(p)); } catch {} }
  function fireCelebrate() { setConfetti(true); setTimeout(() => setConfetti(false), 1700); }
  function showAchievement(a) { setToast(a); fireCelebrate(); playTones([659, 880], soundOnRef.current); setTimeout(() => setToast(null), 2800); }
  function applyProfile(patch) {
    const next = { ...profileRef.current, ...patch };
    const newly = ACHIEVEMENTS.filter((a) => !(next.achievements || []).includes(a.id) && a.test(next));
    if (newly.length) next.achievements = [...(next.achievements || []), ...newly.map((a) => a.id)];
    profileRef.current = next;
    setProfile(next);
    persist(next);
    if (newly.length) showAchievement(newly[0]);
    return next;
  }
  function touchStreak() {
    const p = profileRef.current; const now = new Date(); const t = dayKey(now);
    if (p.lastActive === t) return;
    const y = dayKey(new Date(now.getTime() - 86400000));
    applyProfile({ streak: p.lastActive === y ? (p.streak || 0) + 1 : 1, lastActive: t });
  }
  function awardXp(amount) {
    const before = profileRef.current.xp;
    applyProfile({ xp: before + amount });
    setXpPop({ amount, key: Date.now() });
    setTimeout(() => setXpPop(null), 1000);
    if (Math.floor((before + amount) / 100) > Math.floor(before / 100)) { fireCelebrate(); playTones([523, 659, 784], soundOnRef.current); }
  }

  function speakSentence(text) {
    const t = (text || '').trim();
    if (!t || typeof window === 'undefined' || !window.speechSynthesis) return;
    if (statusRef.current !== 'speaking') { speakStartedAtRef.current = Date.now(); setStatusBoth('speaking'); }
    const u = new SpeechSynthesisUtterance(t);
    const v = pickVoice();
    if (v) u.voice = v;
    u.lang = (v && v.lang) || (LANGS[langRef.current] || LANGS.en).asr;
    u.rate = levelHintRef.current === 'beginner' ? 0.88 : levelHintRef.current === 'confident' ? 1.0 : 0.95;
    u.pitch = 1.0;
    ttsPendingRef.current++;
    const done = () => {
      ttsPendingRef.current = Math.max(0, ttsPendingRef.current - 1);
      if (streamDoneRef.current && ttsPendingRef.current === 0) finishSpeaking();
    };
    u.onend = done; u.onerror = done;
    window.speechSynthesis.speak(u);
  }

  function flushSentences(force) {
    let buf = sentenceBufRef.current;
    if (!buf) return;
    if (force) { sentenceBufRef.current = ''; speakSentence(buf); return; }
    const idx = Math.max(buf.lastIndexOf('.'), buf.lastIndexOf('!'), buf.lastIndexOf('?'), buf.lastIndexOf('。'), buf.lastIndexOf('！'), buf.lastIndexOf('？'), buf.lastIndexOf('\n'));
    if (idx >= 0) { const ready = buf.slice(0, idx + 1); sentenceBufRef.current = buf.slice(idx + 1); speakSentence(ready); }
  }

  function finishSpeaking() {
    if (statusRef.current === 'speaking' || statusRef.current === 'thinking') setStatusBoth('listening');
    ensureRecognition();
  }

  function cancelSpeaking() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch {}
    ttsPendingRef.current = 0;
  }

  function bargeIn() {
    genRef.current++;
    cancelSpeaking();
    if (abortRef.current) { try { abortRef.current.abort(); } catch {} abortRef.current = null; }
    streamDoneRef.current = true; sentenceBufRef.current = '';
    setStatusBoth('listening');
  }

  function appendAssistant(text) {
    setMessages((m) => {
      const copy = [...m];
      for (let i = copy.length - 1; i >= 0; i--) { if (copy[i].role === 'assistant') { copy[i] = { ...copy[i], content: text }; break; } }
      return copy;
    });
  }

  async function submit(text) {
    const clean = (text || '').trim();
    if (!clean) return;
    const myGen = ++genRef.current;
    cancelSpeaking();
    if (abortRef.current) { try { abortRef.current.abort(); } catch {} }
    clearTimeout(submitTimerRef.current);
    finalRef.current = ''; interimRef.current = ''; setInterim('');

    const userMsg = { role: 'user', content: clean };
    const apiMessages = [...messagesRef.current.filter((m) => m.content), userMsg];
    setMessages((m) => [...m, userMsg, { role: 'assistant', content: '' }]);
    setTextInput('');

    const nextCombo = combo + 1; setCombo(nextCombo);
    awardXp(10 + (nextCombo % 3 === 0 ? 5 : 0));

    setStatusBoth('thinking');
    streamDoneRef.current = false; sentenceBufRef.current = ''; streamTextRef.current = ''; ttsPendingRef.current = 0;

    const ac = new AbortController(); abortRef.current = ac;
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages, scenarioId, lang, level: levelHint, stream: true }),
        signal: ac.signal,
      });
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split('\n\n');
        buf = parts.pop();
        for (const part of parts) {
          const line = part.split('\n').find((x) => x.startsWith('data:'));
          if (!line) continue;
          let obj; try { obj = JSON.parse(line.slice(5).trim()); } catch { continue; }
          if (genRef.current !== myGen) return; // 被打断/被新一轮取代
          if (obj.meta?.source) setSource(obj.meta.source);
          if (obj.warning) setWarning(obj.warning);
          if (obj.delta) {
            streamTextRef.current += obj.delta;
            appendAssistant(streamTextRef.current);
            sentenceBufRef.current += obj.delta;
            flushSentences(false);
          }
        }
      }
    } catch (e) {
      if (e.name !== 'AbortError' && genRef.current === myGen) setWarning('网络错误，请检查 dev 服务。');
    }
    if (genRef.current !== myGen) return;
    streamDoneRef.current = true;
    flushSentences(true);
    if (ttsPendingRef.current === 0) finishSpeaking();
  }

  async function startSession() {
    setStarted(true); liveRef.current = true;
    if (recognitionRef.current) { try { recognitionRef.current.lang = (LANGS[lang] || LANGS.en).asr; } catch {} }
    touchStreak();
    const p0 = profileRef.current;
    applyProfile({
      totalSessions: p0.totalSessions + 1,
      langsTried: p0.langsTried.includes(lang) ? p0.langsTried : [...p0.langsTried, lang],
      scenariosDone: p0.scenariosDone.includes(`${lang}:${scenarioId}`) ? p0.scenariosDone : [...p0.scenariosDone, `${lang}:${scenarioId}`],
    });
    setMessages([]); setCombo(0);
    setReview(null); setReward(null); setBoxOpened(false);
    setWarning(''); setInterim('');
    finalRef.current = ''; interimRef.current = ''; streamDoneRef.current = true; sentenceBufRef.current = '';
    setMessages([{ role: 'assistant', content: scenario.opener }]);
    setStatusBoth('speaking'); speakStartedAtRef.current = Date.now();
    ttsPendingRef.current = 0; streamDoneRef.current = true;
    speakSentence(scenario.opener);
    ensureRecognition();
  }

  function toggleMic() {
    const next = !micOn; setMicOn(next); micOnRef.current = next;
    if (next) ensureRecognition();
    else { try { recognitionRef.current?.stop(); } catch {}; clearTimeout(submitTimerRef.current); }
  }

  async function endSession() {
    liveRef.current = false;
    genRef.current++;
    cancelSpeaking();
    if (abortRef.current) { try { abortRef.current.abort(); } catch {} }
    try { recognitionRef.current?.stop(); } catch {}
    clearTimeout(submitTimerRef.current);
    setStatusBoth('idle');
    const msgs = messagesRef.current.filter((m) => m.content);
    const turns = msgs.filter((m) => m.role === 'user').length;
    applyProfile({ maxTurns: Math.max(profileRef.current.maxTurns, turns) });
    try {
      const res = await fetch('/api/review', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: msgs, scenarioId, lang }),
      });
      const data = await res.json();
      setReview(data.review);
    } catch { setReview(null); }
    setReward(REWARDS[Math.floor((xp + msgs.length) % REWARDS.length)]);
  }

  function goHome() {
    liveRef.current = false;
    try { recognitionRef.current?.stop(); } catch {}
    cancelSpeaking();
    setReview(null); setStarted(false);
    setMessages([]); setInterim(''); setSource(null);
    setStatusBoth('idle');
  }

  const userTurns = messages.filter((m) => m.role === 'user').length;
  const langVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith((LANGS[lang] || LANGS.en).ttsPrefix));
  const statusText = status === 'listening' ? '在听你说…' : status === 'thinking' ? '思考中…' : status === 'speaking' ? '说话中（可打断）' : '准备好了';

  return (
    <main className="wrap">
      <header className="hud">
        <div className="brand">Yappy <span>唠唠</span></div>
        <div className="stats">
          <div className="pill streak" title="连续天数">🔥 {streak}</div>
          <div className="pill level" title="等级">Lv.{level}</div>
          <div className="pill xp" title="经验值">
            <div className="xpbar"><span style={{ width: `${xpInLevel}%` }} /></div>
            <em>{xp} XP</em>
            {xpPop && <b key={xpPop.key} className="xppop">+{xpPop.amount}</b>}
          </div>
          <button className="pill sound" onClick={() => setSoundOn((s) => !s)} title="音效开关">{soundOn ? '🔊' : '🔇'}</button>
        </div>
      </header>

      {warning && <div className="warn" onClick={() => setWarning('')}>⚠️ {warning}（点击关闭）</div>}

      {!started ? (
        <section className="start">
          <div className="hero-avatar"><Avatar partner={scenario.partner} status="idle" styleKey={styleKey} /></div>
          <h1>跟 AI 伙伴练口语，不怕说错 🎙️</h1>
          <p className="sub">实时连续对话 · 说错没关系 · AI 说话时你可以随时插话打断。</p>
          <div className="growth">🔥 连续 {streak} 天 · Lv.{level} · 成就 {profile.achievements.length}/{ACHIEVEMENTS.length}</div>
          <div className="badges">
            {ACHIEVEMENTS.map((a) => (
              <span key={a.id} className={`badge ${profile.achievements.includes(a.id) ? 'on' : ''}`} title={a.label}>{a.emoji}</span>
            ))}
          </div>
          <div className="lang-picker">
            {Object.values(LANGS).map((l) => (
              <button key={l.key} className={`lang-btn ${lang === l.key ? 'active' : ''}`} onClick={() => changeLang(l.key)}>{l.flag} {l.label}</button>
            ))}
          </div>
          <div className="scenarios">
            {Object.values(SCENARIOS[lang]).map((s) => (
              <button key={s.id} className={`scenario ${scenarioId === s.id ? 'active' : ''}`} onClick={() => setScenarioId(s.id)}>
                <span className="emoji">{s.emoji}</span><span>{s.title}</span>
              </button>
            ))}
          </div>
          <div className="style-label">选个形象风格</div>
          <div className="style-picker">
            {STYLE_LIST.map((s) => (
              <button key={s.key} className={`style-thumb ${styleKey === s.key ? 'active' : ''}`} onClick={() => setStyleKey(s.key)}>
                <img src={avatarUri(s.key, scenario.partner.name)} alt={s.label} />
                <span>{s.label}</span>
              </button>
            ))}
          </div>
          <div className="level-label">你的水平（AI 难度自适应）</div>
          <div className="level-picker">
            {LEVELS.map(([k, lbl]) => (
              <button key={k} className={`level-btn ${levelHint === k ? 'active' : ''}`} onClick={() => setLevelHint(k)}>{lbl}</button>
            ))}
          </div>
          <button className="cta" onClick={startSession}>开始对练 ▶</button>
          <p className="tip">🎧 建议戴耳机，外放时麦克风可能听到 AI 声音导致误打断。</p>
        </section>
      ) : (
        <section className="stage">
          <div className="partner">
            <div className={`avatar-ring ${status}`}><Avatar partner={scenario.partner} status={status} styleKey={styleKey} /></div>
            <div className="partner-name">{scenario.emoji} {scenario.partner.name}
              <span className={`status-dot ${status}`}>{statusText}</span>
            </div>
            {source && <div className="src">{source === 'doubao' ? '🟢 豆包实时' : '🟡 演示模式(mock)'} · 流式 {bargeOn ? '· 可打断' : ''}</div>}
          </div>

          {showHint && <div className="hint-bar" onClick={() => setShowHint(false)}>🎧 连续对话已开启：说完停顿一下会自动发送；AI 说话时你直接开口即可打断。（点击关闭）</div>}

          <div className="chat" ref={scrollRef}>
            {messages.map((m, i) => (m.content || m.role === 'user') && (
              <div key={i} className={`bubble ${m.role}`}>
                {m.role === 'assistant' && <span className="who">{scenario.partner.name}</span>}
                {m.content || '…'}
              </div>
            ))}
            {status === 'thinking' && !streamTextRef.current && <div className="bubble assistant typing"><i></i><i></i><i></i></div>}
          </div>

          {micSupported && micOn && (
            <div className={`interim ${status}`}>
              {status === 'speaking' ? '🔊 AI 说话中…（直接开口即可打断）'
                : status === 'thinking' ? '⏳ 生成回复中…'
                : `🗣️ ${interim || '到你了，开口说吧（说完停顿即自动发送）'}`}
            </div>
          )}

          <div className="hints">
            {scenario.hints.map((h, i) => (
              <button key={i} className="hint" onClick={() => submit(h)} disabled={status === 'thinking'}>💡 {h}</button>
            ))}
          </div>

          <div className="controls">
            {micSupported ? (
              <div className="live-bar">
                <button className={`mic ${micOn ? 'on' : 'off'}`} onClick={toggleMic}>
                  {micOn ? '🎙 麦克风已开（点击关闭）' : '🔇 麦克风已关（点击开启）'}
                </button>
                <label className="barge"><input type="checkbox" checked={bargeOn} onChange={(e) => setBargeOn(e.target.checked)} /> 可打断 🎧</label>
              </div>
            ) : (
              <div className="warn" style={{ cursor: 'default' }}>当前浏览器不支持语音识别，请用 Chrome/Edge，或在下方打字。</div>
            )}
            {langVoices.length > 0 && (
              <div className="voice-row">
                <span>🔈 音色</span>
                <select value={selectedVoice} onChange={(e) => setSelectedVoice(e.target.value)} disabled={status === 'speaking' || status === 'thinking'}>
                  <option value="">默认（{scenario.partner.gender === 'male' ? '男声' : '女声'}）</option>
                  {langVoices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
                </select>
                <button type="button" className="try" disabled={status === 'speaking' || status === 'thinking'}
                  onClick={() => { try { window.speechSynthesis.cancel(); } catch {} const sample = { en: 'Hi! Let us practice together.', ja: 'こんにちは！一緒に練習しましょう。', ko: '안녕하세요! 같이 연습해요.' }[lang] || 'Hi!'; const u = new SpeechSynthesisUtterance(sample); const v = pickVoice(); if (v) u.voice = v; u.lang = (v && v.lang) || (LANGS[lang] || LANGS.en).asr; u.rate = 0.95; window.speechSynthesis.speak(u); }}>试听</button>
              </div>
            )}
            <form className="textform" onSubmit={(e) => { e.preventDefault(); submit(textInput); }}>
              <input value={textInput} onChange={(e) => setTextInput(e.target.value)} placeholder={micOn ? '也可以打字…' : `用${(LANGS[lang] || LANGS.en).label}输入…`} />
              <button type="submit" disabled={!textInput.trim()}>发送</button>
            </form>
            <button className="end" onClick={endSession} disabled={userTurns === 0}>结束并复盘</button>
          </div>
        </section>
      )}

      {review && (
        <div className="modal-mask" onClick={(e) => { if (e.target.classList.contains('modal-mask')) goHome(); }}>
          <div className="modal">
            <h2>🎉 本次对练复盘</h2>
            <div className="score-row">
              <ScoreRing score={review.score} />
              <div className="reward-box">
                {!boxOpened ? <button className="box" onClick={() => setBoxOpened(true)}>🎁<span>点击开宝箱</span></button>
                  : <div className="box opened">{reward}<span>奖励到手！</span></div>}
              </div>
            </div>
            {review.highlights?.length > 0 && <div className="rv"><h3>✅ 做得好</h3><ul>{review.highlights.map((h, i) => <li key={i}>{h}</li>)}</ul></div>}
            {review.corrections?.length > 0 && <div className="rv"><h3>✏️ 可以更地道</h3><ul>{review.corrections.map((c, i) => <li key={i}><s>{c.said}</s> → <b>{c.better}</b><em>{c.why}</em></li>)}</ul></div>}
            {review.newPhrases?.length > 0 && <div className="rv"><h3>🌟 新表达</h3><div className="chips">{review.newPhrases.map((p, i) => <span key={i}>{p}</span>)}</div></div>}
            {review.encouragement && <p className="encourage">💛 {review.encouragement}</p>}
            <div className="modal-actions">
              <button className="again" onClick={startSession}>再练一次</button>
              <button className="close" onClick={goHome}>返回首页</button>
            </div>
          </div>
        </div>
      )}

      {confetti && <Confetti />}
      {toast && <div className="ach-toast">🎉 解锁成就 {toast.emoji} {toast.label}</div>}
      <footer className="foot">Yappy（唠唠）· AI 多语种口语陪练 Demo · 流式·可打断 · 接豆包 Seed-2.0</footer>
    </main>
  );
}

function Avatar({ partner, status = 'idle', styleKey = 'adventurer' }) {
  const uri = useMemo(() => avatarUri(styleKey, partner?.name), [styleKey, partner?.name]);
  return (
    <div className={`avatar-img ${status}`}>
      {uri ? <img src={uri} alt={partner?.name || 'avatar'} draggable="false" /> : null}
    </div>
  );
}

function ScoreRing({ score = 0 }) {
  const deg = Math.round((score / 100) * 360);
  return (
    <div className="ring" style={{ background: `conic-gradient(#6c5ce7 ${deg}deg, #e9e6ff 0)` }}>
      <div className="ring-inner"><b>{score}</b><span>发音分</span></div>
    </div>
  );
}

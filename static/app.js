// ---- DOM refs ----
const statusText = document.getElementById('status-text');
const statusDot = document.getElementById('status-dot');
const chatHistory = document.getElementById('chat-history');
const textInput = document.getElementById('text-input');
const sendBtn = document.getElementById('send-btn');
const voiceBtn = document.getElementById('voice-btn');
const voiceSelect = document.getElementById('voice-select');
const aiBackend = document.getElementById('ai-backend');
const apiKeyLabel = document.getElementById('api-key-label');
const apiKeyInput = document.getElementById('api-key');
const baseUrlLabel = document.getElementById('base-url-label');
const baseUrlInput = document.getElementById('base-url');
const aiModel = document.getElementById('ai-model');
const alwaysOnTop = document.getElementById('always-on-top');
const photoUpload = document.getElementById('photo-upload');
const photoModeRow = document.getElementById('photo-mode-row');
const photoMode = document.getElementById('photo-mode');
const clearPhoto = document.getElementById('clear-photo');
const canvasContainer = document.getElementById('canvas-container');

// ---- State ----
let state = 'idle';
let speechVoices = [];
let currentUtterance = null;
let model = null;
let appPixi = null;
let idleMotionIndex = 0;
let mouthOpenness = 0;
let targetMouthOpenness = 0;
let expressionTimer = null;
let currentFocus = { x: 0.5, y: 0.5 };
let photoSprite = null;
let photoCompanionSprite = null;
let baseY = 0;
let jumpOffset = 0;

// ---- Pixi + Live2D setup ----
const MODEL_PATH = 'live2d/Haru/Haru.model3.json';

appPixi = new PIXI.Application({
  view: document.createElement('canvas'),
  resizeTo: window,
  autoDensity: true,
  resolution: window.devicePixelRatio || 1,
  backgroundAlpha: 0,
  antialias: true,
});
canvasContainer.appendChild(appPixi.view);

// Background layer (behind avatar)
const bg = new PIXI.Graphics();
appPixi.stage.addChild(bg);
function drawBg() {
  bg.clear();
  const w = appPixi.screen.width;
  const h = appPixi.screen.height;
  bg.beginFill(0x141423);
  bg.drawRect(0, 0, w, h);
  bg.endFill();
  bg.beginFill(0x0a0a15, 0.6);
  bg.drawRect(0, 0, w, h);
  bg.endFill();
}
drawBg();

// Photo layer
const photoLayer = new PIXI.Container();
appPixi.stage.addChildAt(photoLayer, 0);

// Model layer
const modelContainer = new PIXI.Container();
appPixi.stage.addChild(modelContainer);

// Particle hearts
const hearts = [];
const heartTexture = PIXI.Texture.WHITE;
function spawnHeart() {
  const heart = new PIXI.Sprite(heartTexture);
  heart.anchor.set(0.5);
  heart.tint = 0xff8ac5;
  heart.alpha = 0.8;
  heart.x = appPixi.screen.width / 2 + (Math.random() - 0.5) * 120;
  heart.y = appPixi.screen.height * 0.65 + (Math.random() - 0.5) * 40;
  heart.scale.set(6 + Math.random() * 4);
  heart.vy = 1 + Math.random() * 1.5;
  heart.life = 1;
  appPixi.stage.addChild(heart);
  hearts.push(heart);
}

async function loadModel() {
  try {
    model = await PIXI.live2d.Live2DModel.from(MODEL_PATH, { autoUpdate: true });
    modelContainer.addChild(model);
    resizeModel();
    if (model.expressions && model.expressions.length) {
      try { model.expression('F08'); } catch {}
    }
    playIdle();
    setStatus('idle');
  } catch (err) {
    console.error('Failed to load Live2D model:', err);
    statusText.textContent = 'Model error';
  }
}

function resizeModel() {
  if (!model) return;
  const w = appPixi.screen.width;
  const h = appPixi.screen.height;
  const modelW = model.width || 400;
  const modelH = model.height || 600;
  const scale = Math.min(w / modelW, h / modelH) * 0.82;
  model.scale.set(scale);
  model.anchor?.set(0.5, 0.5);
  model.x = w / 2;
  baseY = h * 0.88;
  model.y = baseY + jumpOffset;
  drawBg();
  resizePhoto();
}

function playIdle() {
  if (!model) return;
  const motions = model.settings?.motions?.Idle;
  if (!motions || !motions.length) return;
  const idx = idleMotionIndex % motions.length;
  idleMotionIndex++;
  try { model.motion('Idle', idx, 1); } catch (e) { console.warn('Idle motion failed', e); }
  setTimeout(playIdle, 6000);
}

// Mouse / look tracking
let mouseTargetX = 0.5;
let mouseTargetY = 0.5;
window.addEventListener('mousemove', (e) => {
  mouseTargetX = e.clientX / window.innerWidth;
  mouseTargetY = e.clientY / window.innerHeight;
});
window.addEventListener('touchmove', (e) => {
  if (e.touches[0]) {
    mouseTargetX = e.touches[0].clientX / window.innerWidth;
    mouseTargetY = e.touches[0].clientY / window.innerHeight;
  }
});
window.addEventListener('resize', resizeModel);

// ---- Animation loop ----
let time = 0;
let blinkTimer = 0;
let nextBlink = 2 + Math.random() * 3;
appPixi.ticker.add(() => {
  time += 0.016;

  if (model) {
    // Smooth focus toward current target (mouse or command)
    currentFocus.x += (mouseTargetX - currentFocus.x) * 0.08;
    currentFocus.y += (mouseTargetY - currentFocus.y) * 0.08;
    try { model.focus(currentFocus.x, currentFocus.y); } catch {}

    // Jump animation
    if (jumpOffset !== 0) {
      jumpOffset *= 0.92;
      if (Math.abs(jumpOffset) < 0.5) jumpOffset = 0;
      model.y = baseY + jumpOffset;
    }

    // Blink fallback
    blinkTimer += 0.016;
    if (blinkTimer >= nextBlink) {
      const close = blinkTimer - nextBlink;
      try {
        const core = model.internalModel.coreModel;
        const eyeOpen = close < 0.12 ? 0 : 1;
        core.setParameterValueById('ParamEyeLOpen', eyeOpen);
        core.setParameterValueById('ParamEyeROpen', eyeOpen);
      } catch {}
      if (blinkTimer >= nextBlink + 0.15) {
        blinkTimer = 0;
        nextBlink = 2 + Math.random() * 3;
      }
    }

    // Lip-sync override (only while speaking so idle mouth motion still plays)
    mouthOpenness += (targetMouthOpenness - mouthOpenness) * 0.25;
    try {
      const core = model.internalModel.coreModel;
      if (mouthOpenness > 0.02 || state === 'speaking') {
        core.setParameterValueById('ParamMouthOpenY', mouthOpenness);
      }
    } catch {}

    // Thinking wobble
    if (state === 'thinking') {
      try {
        const core = model.internalModel.coreModel;
        core.setParameterValueById('ParamBodyAngleZ', Math.sin(time * 6) * 0.04);
      } catch {}
    }
  }

  // Hearts
  for (let i = hearts.length - 1; i >= 0; i--) {
    const h = hearts[i];
    h.y -= h.vy;
    h.life -= 0.015;
    h.alpha = Math.max(0, h.life * 0.8);
    h.scale.set((6 + (1 - h.life) * 8) * h.life);
    if (h.life <= 0) {
      appPixi.stage.removeChild(h);
      hearts.splice(i, 1);
    }
  }
});

loadModel();

// ---- UI helpers ----
function setStatus(newState) {
  state = newState;
  statusDot.className = '';
  statusDot.classList.add(newState);
  statusText.textContent = newState[0].toUpperCase() + newState.slice(1);
  if (model && model.expressions) {
    try {
      if (state === 'thinking') setExpression('F04');
      else if (state === 'speaking') setExpression('F05');
      else if (state === 'listening') setExpression('F06');
      else setExpression('F08');
    } catch {}
  }
}

function setExpression(name) {
  if (!model || !model.expression) return;
  try { model.expression(name); } catch {
    try { model.expression(0); } catch {}
  }
}

function addMessage(text, sender) {
  const msg = document.createElement('div');
  msg.className = `message ${sender}`;
  msg.textContent = text;
  chatHistory.appendChild(msg);
  chatHistory.scrollTop = chatHistory.scrollHeight;
}

// ---- Avatar actions ----
function performAction(action, detail = '') {
  if (!model) return;
  const d = detail.toLowerCase();
  switch (action) {
    case 'wave':
    case 'greet':
      try { model.motion('TapBody', 0, 2); } catch {}
      setExpression('F05');
      setTimeout(() => setStatus(state === 'idle' ? 'idle' : state), 1200);
      break;
    case 'jump':
      jumpOffset = -80;
      setExpression('F06');
      setTimeout(() => setStatus(state === 'idle' ? 'idle' : state), 800);
      break;
    case 'dance':
      try {
        model.motion('TapBody', 0, 2);
        setTimeout(() => model.motion('TapBody', 1 % (model.settings?.motions?.TapBody?.length || 1), 2), 800);
        setTimeout(() => model.motion('TapBody', 2 % (model.settings?.motions?.TapBody?.length || 1), 2), 1600);
      } catch {}
      setExpression('F05');
      setTimeout(() => setStatus(state === 'idle' ? 'idle' : state), 2500);
      break;
    case 'look':
      if (d.includes('left')) { mouseTargetX = 0.2; mouseTargetY = 0.5; }
      else if (d.includes('right')) { mouseTargetX = 0.8; mouseTargetY = 0.5; }
      else if (d.includes('up')) { mouseTargetX = 0.5; mouseTargetY = 0.2; }
      else if (d.includes('down')) { mouseTargetX = 0.5; mouseTargetY = 0.8; }
      else { mouseTargetX = 0.5; mouseTargetY = 0.5; }
      break;
    case 'expression':
      if (['happy', 'smile'].includes(d)) setExpression('F05');
      else if (['sad', 'cry'].includes(d)) setExpression('F07');
      else if (['surprised', 'shock', 'wow'].includes(d)) setExpression('F06');
      else if (['angry', 'mad'].includes(d)) setExpression('F02');
      else if (['sleepy', 'sleep', 'tired'].includes(d)) {
        try {
          const core = model.internalModel.coreModel;
          core.setParameterValueById('ParamEyeLOpen', 0.2);
          core.setParameterValueById('ParamEyeROpen', 0.2);
        } catch {}
        setExpression('F04');
      }
      else setExpression('F08');
      setTimeout(() => setStatus(state === 'idle' ? 'idle' : state), 1500);
      break;
  }
}

// ---- Command parser ----
const JOKES = [
  "Why don't scientists trust atoms? Because they make up everything!",
  "Why did the scarecrow win an award? He was outstanding in his field.",
  "I told my computer I needed a break, and now it won't stop sending me Kit-Kats.",
  "Why do programmers prefer dark mode? Because light attracts bugs.",
];

function handleCommand(text) {
  const lower = text.toLowerCase().trim();

  // Avatar actions
  if (/\b(wave|hello|hi there|hey)\b/.test(lower)) {
    performAction('wave');
    speak('Hello! *waves*');
    addMessage('👋 *waves*', 'ai');
    return true;
  }
  if (/\bjump\b/.test(lower)) {
    performAction('jump');
    speak('Boing!');
    addMessage('🦘 *jumps*', 'ai');
    return true;
  }
  if (/\bdance\b/.test(lower)) {
    performAction('dance');
    speak('La la la~');
    addMessage('💃 *dances*', 'ai');
    return true;
  }
  if (/\blook\b/.test(lower)) {
    let dir = 'center';
    if (lower.includes('left')) dir = 'left';
    else if (lower.includes('right')) dir = 'right';
    else if (lower.includes('up')) dir = 'up';
    else if (lower.includes('down')) dir = 'down';
    performAction('look', dir);
    speak(`Looking ${dir}.`);
    addMessage(`👀 Looking ${dir}`, 'ai');
    return true;
  }
  if (/\b(smile|be happy|look happy)\b/.test(lower)) {
    performAction('expression', 'happy');
    speak('I am happy!');
    addMessage('😊 *smiles*', 'ai');
    return true;
  }
  if (/\b(be sad|look sad|sad)\b/.test(lower)) {
    performAction('expression', 'sad');
    speak('Aww...');
    addMessage('😢 *looks sad*', 'ai');
    return true;
  }
  if (/\b(surprised|shock|wow)\b/.test(lower)) {
    performAction('expression', 'surprised');
    speak('Wow!');
    addMessage('😲 *surprised*', 'ai');
    return true;
  }
  if (/\b(angry|mad)\b/.test(lower)) {
    performAction('expression', 'angry');
    speak('Grrr!');
    addMessage('😠 *angry*', 'ai');
    return true;
  }
  if (/\b(sleepy|sleep|tired)\b/.test(lower)) {
    performAction('expression', 'sleepy');
    speak('So sleepy...');
    addMessage('😴 *sleepy*', 'ai');
    return true;
  }

  // Simple tasks
  if (/\btime\b/.test(lower)) {
    const now = new Date();
    const reply = `It's ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`;
    speak(reply);
    addMessage(reply, 'ai');
    return true;
  }
  if (/\b(date|day|today)\b/.test(lower)) {
    const now = new Date();
    const reply = `Today is ${now.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}.`;
    speak(reply);
    addMessage(reply, 'ai');
    return true;
  }
  if (/\bjoke\b/.test(lower)) {
    const joke = JOKES[Math.floor(Math.random() * JOKES.length)];
    speak(joke);
    addMessage(joke, 'ai');
    return true;
  }

  return false;
}

// ---- Speech synthesis ----
function loadVoices() {
  speechVoices = speechSynthesis.getVoices();
  voiceSelect.innerHTML = '';
  speechVoices.forEach((v, i) => {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = `${v.name} (${v.lang})`;
    voiceSelect.appendChild(opt);
  });
}
if (speechSynthesis.onvoiceschanged !== undefined) {
  speechSynthesis.onvoiceschanged = loadVoices;
}
loadVoices();

function speak(text) {
  if (!text) return;
  if (speechSynthesis.speaking) speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  const idx = Number(voiceSelect.value);
  if (speechVoices[idx]) utter.voice = speechVoices[idx];
  utter.rate = 1.05;
  utter.pitch = 1.05;
  utter.onstart = () => { setStatus('speaking'); targetMouthOpenness = 0.7; };
  utter.onend = () => { setStatus('idle'); targetMouthOpenness = 0; spawnHeart(); };
  utter.onerror = () => { setStatus('idle'); targetMouthOpenness = 0; };
  utter.onboundary = () => {
    targetMouthOpenness = 0.8 + Math.random() * 0.2;
    clearTimeout(expressionTimer);
    expressionTimer = setTimeout(() => { targetMouthOpenness = 0.2; }, 120);
  };
  currentUtterance = utter;
  speechSynthesis.speak(utter);
}

// ---- Speech recognition ----
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition;
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = navigator.language || 'en-US';
  recognition.onstart = () => {
    setStatus('listening');
    voiceBtn.classList.add('listening');
  };
  recognition.onend = () => {
    voiceBtn.classList.remove('listening');
    if (state === 'listening') setStatus('idle');
  };
  recognition.onresult = (event) => {
    let transcript = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    textInput.value = transcript;
    if (event.results[event.results.length - 1].isFinal) {
      handleUserMessage(transcript);
    }
  };
  recognition.onerror = () => {
    voiceBtn.classList.remove('listening');
    setStatus('idle');
  };
} else {
  voiceBtn.style.display = 'none';
}

voiceBtn.addEventListener('mousedown', () => { if (recognition) recognition.start(); });
voiceBtn.addEventListener('mouseup', () => { if (recognition) recognition.stop(); });
voiceBtn.addEventListener('mouseleave', () => { if (recognition && state === 'listening') recognition.stop(); });
voiceBtn.addEventListener('touchstart', (e) => { e.preventDefault(); if (recognition) recognition.start(); });
voiceBtn.addEventListener('touchend', (e) => { e.preventDefault(); if (recognition) recognition.stop(); });

// ---- AI chat ----
async function handleUserMessage(text) {
  if (!text.trim()) return;
  addMessage(text, 'user');
  textInput.value = '';

  if (handleCommand(text)) return;

  setStatus('thinking');
  try {
    const response = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        backend: aiBackend.value,
        apiKey: apiKeyInput.value,
        baseUrl: baseUrlInput.value,
        model: aiModel.value,
      }),
    });
    const data = await response.json();
    const reply = data.reply || 'Sorry, I could not think of a reply.';
    addMessage(reply, 'ai');
    speak(reply);
  } catch (err) {
    console.error(err);
    addMessage('Hmm, something went wrong. Is the backend running?', 'ai');
    setStatus('idle');
  }
}

sendBtn.addEventListener('click', () => handleUserMessage(textInput.value));
textInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleUserMessage(textInput.value); });

// ---- Settings visibility ----
function updateSettingsVisibility() {
  const backend = aiBackend.value;
  const needsKey = ['openai', 'anthropic', 'gemini', 'openai-compatible'].includes(backend);
  const needsUrl = backend === 'ollama' || backend === 'openai-compatible';

  apiKeyLabel.classList.toggle('hidden', !needsKey);
  baseUrlLabel.classList.toggle('hidden', !needsUrl);

  if (backend === 'openai') {
    baseUrlInput.value = 'https://api.openai.com';
    aiModel.placeholder = 'gpt-4o-mini';
  } else if (backend === 'anthropic') {
    baseUrlInput.value = 'https://api.anthropic.com';
    aiModel.placeholder = 'claude-3-haiku-20240307';
  } else if (backend === 'gemini') {
    baseUrlInput.value = 'https://generativelanguage.googleapis.com';
    aiModel.placeholder = 'gemini-1.5-flash';
  } else if (backend === 'ollama') {
    baseUrlInput.value = 'http://localhost:11434';
    aiModel.placeholder = 'llama3.2:3b';
  }
}
aiBackend.addEventListener('change', updateSettingsVisibility);
updateSettingsVisibility();

// ---- Always on top ----
alwaysOnTop.addEventListener('change', () => {
  if (window.pywebview) {
    window.pywebview.api.setAlwaysOnTop(alwaysOnTop.checked);
  }
});

// ---- Photo upload ----
async function uploadPhoto(file) {
  const form = new FormData();
  form.append('photo', file);
  try {
    const res = await fetch('/upload-photo', { method: 'POST', body: form });
    const data = await res.json();
    if (data.url) {
      localStorage.setItem('companionPhotoUrl', data.url);
      localStorage.setItem('companionPhotoMode', photoMode.value);
      applyPhoto(data.url, photoMode.value);
      photoModeRow.classList.remove('hidden');
    }
  } catch (err) {
    console.error('Photo upload failed', err);
  }
}

function applyPhoto(url, mode) {
  // Clear previous
  if (photoSprite) { photoLayer.removeChild(photoSprite); photoSprite.destroy(); photoSprite = null; }
  if (photoCompanionSprite) { modelContainer.removeChild(photoCompanionSprite); photoCompanionSprite.destroy(); photoCompanionSprite = null; }
  if (!url) return;

  const texture = PIXI.Texture.from(url);
  if (mode === 'background') {
    photoSprite = new PIXI.Sprite(texture);
    photoSprite.anchor.set(0.5);
    photoSprite.alpha = 0.35;
    photoLayer.addChild(photoSprite);
    resizePhoto();
  } else {
    photoCompanionSprite = new PIXI.Sprite(texture);
    photoCompanionSprite.anchor.set(0.5, 1);
    photoCompanionSprite.width = 180;
    photoCompanionSprite.height = 240;
    photoCompanionSprite.x = appPixi.screen.width / 2;
    photoCompanionSprite.y = appPixi.screen.height * 0.88;
    modelContainer.addChildAt(photoCompanionSprite, 0);
  }
}

function resizePhoto() {
  if (!photoSprite) return;
  const w = appPixi.screen.width;
  const h = appPixi.screen.height;
  const tex = photoSprite.texture;
  if (!tex || !tex.width) return;
  const scale = Math.max(w / tex.width, h / tex.height);
  photoSprite.scale.set(scale);
  photoSprite.x = w / 2;
  photoSprite.y = h / 2;
}

photoUpload.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) {
    uploadPhoto(e.target.files[0]);
  }
});

photoMode.addEventListener('change', () => {
  const url = localStorage.getItem('companionPhotoUrl');
  if (url) {
    localStorage.setItem('companionPhotoMode', photoMode.value);
    applyPhoto(url, photoMode.value);
  }
});

clearPhoto.addEventListener('click', () => {
  localStorage.removeItem('companionPhotoUrl');
  localStorage.removeItem('companionPhotoMode');
  applyPhoto(null, '');
  photoModeRow.classList.add('hidden');
  photoUpload.value = '';
});

// Restore photo on load
const savedPhoto = localStorage.getItem('companionPhotoUrl');
const savedMode = localStorage.getItem('companionPhotoMode') || 'background';
if (savedPhoto) {
  photoMode.value = savedMode;
  applyPhoto(savedPhoto, savedMode);
  photoModeRow.classList.remove('hidden');
}

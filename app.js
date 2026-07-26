// ============================================
//  CalmCanvas — app.js
//  With Firestore Sync + Fixed Logout
// ============================================

// ── FIREBASE SETUP ───────────────────────────
import { initializeApp }                       from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getAuth, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import {
  getFirestore, collection, doc,
  setDoc, getDocs, getDoc, addDoc, updateDoc, deleteDoc,
  query, orderBy, limit, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import {
  getStorage, ref, uploadBytes, getDownloadURL, deleteObject
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js';

// ── DEV MODE — set false before launch ───────
const DEV_MODE = true;

const firebaseConfig = {
  apiKey:            "AIzaSyCI5tqpRZENOJXkv0DccVzhPYY2uYpUvc8",
  authDomain:        "calmcanvas-b393a.firebaseapp.com",
  projectId:         "calmcanvas-b393a",
  storageBucket:     "calmcanvas-b393a.firebasestorage.app",
  messagingSenderId: "792161893456",
  appId:             "1:792161893456:web:022d3c6fc17558177ee555"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth        = getAuth(firebaseApp);
const db          = getFirestore(firebaseApp);
const storage = getStorage(firebaseApp);

let currentUID = null;

// ── AUTH GUARD ───────────────────────────────
onAuthStateChanged(auth, user => {
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  currentUID = user.uid;
  localStorage.setItem('cc_user', JSON.stringify({
    name:  user.displayName || user.email,
    email: user.email,
    uid:   user.uid,
  }));
  init();
});


// ── BACKGROUND SYSTEM ────────────────────────
const TIME_BACKGROUNDS = {
  morning:   'assets/time-morning.jpg',
  afternoon: 'assets/time-afternoon.jpg',
  evening:   'assets/time-evening.jpg',
  night:     'assets/time-night.jpg',
};

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h >= 5  && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

function setBackground(imagePath) {
  const bg = document.getElementById('bgLayer');
  if (!bg) return;
  bg.style.opacity = '0';
  setTimeout(() => {
    bg.style.backgroundImage = `url('${imagePath}')`;
    bg.style.opacity = '1';
  }, 600);
}

function initBackground() {
  const time = getTimeOfDay();
  const bg   = document.getElementById('bgLayer');
  if (bg) {
    bg.style.backgroundImage = `url('${TIME_BACKGROUNDS[time]}')`;
    bg.style.opacity = '1';
  }
}


// ── MOOD DATA ────────────────────────────────
const MOODS = [
  {
    id: 'anxious', label: 'Anxious', emoji: '🌫️', color: '#8b9eb5',
    bg: 'assets/mood-anxious.jpg',
    placeholder: 'What is making you feel restless right now...',
    subEmotions: [
      { id: 'worried',     label: 'Worried',     emoji: '😟' },
      { id: 'nervous',     label: 'Nervous',     emoji: '😬' },
      { id: 'overwhelmed', label: 'Overwhelmed', emoji: '🌊' },
      { id: 'restless',    label: 'Restless',    emoji: '⚡' },
    ]
  },
  {
    id: 'overthinking', label: 'Overthinking', emoji: '🌀', color: '#a89bc2',
    bg: 'assets/mood-overthinking.jpg',
    placeholder: 'What thought keeps coming back to you...',
    subEmotions: [
      { id: 'confused',    label: 'Confused',    emoji: '😵' },
      { id: 'indecisive',  label: 'Indecisive',  emoji: '⚖️' },
      { id: 'obsessive',   label: 'Obsessive',   emoji: '🔄' },
      { id: 'scattered',   label: 'Scattered',   emoji: '💭' },
    ]
  },
  {
    id: 'sad', label: 'Sad', emoji: '🌧️', color: '#7aa3c2',
    bg: 'assets/mood-sad.jpg',
    placeholder: 'What is weighing on your heart today...',
    subEmotions: [
      { id: 'grief',         label: 'Grief',         emoji: '💔' },
      { id: 'lonely',        label: 'Lonely',        emoji: '🌑' },
      { id: 'disappointed',  label: 'Disappointed',  emoji: '😞' },
      { id: 'hurt',          label: 'Hurt',          emoji: '🥀' },
    ]
  },
  {
    id: 'demotivated', label: 'Demotivated', emoji: '🍂', color: '#c2a87a',
    bg: 'assets/mood-demotivated.jpg',
    placeholder: 'What feels heavy or stuck right now...',
    subEmotions: [
      { id: 'hopeless',  label: 'Hopeless',  emoji: '🌫️' },
      { id: 'drained',   label: 'Drained',   emoji: '🪫' },
      { id: 'stuck',     label: 'Stuck',     emoji: '🪨' },
      { id: 'numb',      label: 'Numb',      emoji: '❄️' },
    ]
  },
  {
    id: 'confused', label: 'Confused', emoji: '🌿', color: '#7ab09b',
    bg: 'assets/mood-confused.jpg',
    placeholder: 'What feels unclear or tangled in your mind...',
    subEmotions: [
      { id: 'lost',        label: 'Lost',        emoji: '🗺️' },
      { id: 'conflicted',  label: 'Conflicted',  emoji: '⚡' },
      { id: 'unsure',      label: 'Unsure',      emoji: '❓' },
      { id: 'distracted',  label: 'Distracted',  emoji: '🍃' },
    ]
  },
  {
    id: 'hopeful', label: 'Hopeful', emoji: '☀️', color: '#c9a84c',
    bg: 'assets/mood-hopeful.jpg',
    placeholder: 'What are you looking forward to...',
    subEmotions: [
      { id: 'optimistic',   label: 'Optimistic',   emoji: '🌅' },
      { id: 'excited',      label: 'Excited',      emoji: '✨' },
      { id: 'anticipating', label: 'Anticipating', emoji: '🌱' },
      { id: 'inspired',     label: 'Inspired',     emoji: '💡' },
    ]
  },
  {
    id: 'happy', label: 'Happy', emoji: '🌸', color: '#e8a0b4',
    bg: 'assets/mood-happy.jpg',
    placeholder: 'What is making your heart feel light today...',
    subEmotions: [
      { id: 'joyful',   label: 'Joyful',   emoji: '🎉' },
      { id: 'content',  label: 'Content',  emoji: '😊' },
      { id: 'proud',    label: 'Proud',    emoji: '🏆' },
      { id: 'relieved', label: 'Relieved', emoji: '😮‍💨' },
    ]
  },
  {
    id: 'grateful', label: 'Grateful', emoji: '🌻', color: '#d4a843',
    bg: 'assets/mood-grateful.jpg',
    placeholder: 'What are you feeling grateful for right now...',
    subEmotions: [
      { id: 'appreciative', label: 'Appreciative', emoji: '🙏' },
      { id: 'touched',      label: 'Touched',      emoji: '🥹' },
      { id: 'blessed',      label: 'Blessed',      emoji: '🌟' },
      { id: 'humbled',      label: 'Humbled',      emoji: '🌿' },
    ]
  },
  {
    id: 'tired', label: 'Tired', emoji: '🌙', color: '#9b8ec4',
    bg: 'assets/mood-tired.jpg',
    placeholder: 'What has been draining you lately...',
    subEmotions: [
      { id: 'exhausted',  label: 'Exhausted',  emoji: '😮‍💨' },
      { id: 'burntout',   label: 'Burnt out',  emoji: '🕯️' },
      { id: 'sleepy',     label: 'Sleepy',     emoji: '😴' },
      { id: 'detached',   label: 'Detached',   emoji: '🌫️' },
    ]
  },
  {
    id: 'peaceful', label: 'Peaceful', emoji: '🍃', color: '#7ab89b',
    bg: 'assets/mood-peaceful.jpg',
    placeholder: 'What does this quiet moment feel like...',
    subEmotions: [
      { id: 'calm',     label: 'Calm',     emoji: '🌊' },
      { id: 'serene',   label: 'Serene',   emoji: '🏔️' },
      { id: 'accepted', label: 'Accepted', emoji: '🤍' },
      { id: 'present',  label: 'Present',  emoji: '🌿' },
    ]
  },
];
 
// ── PROMPT LIBRARY ───────────────────────────
const PROMPTS = [
  // Self awareness
  "What drained me today — and why?",
  "What am I avoiding right now?",
  "What would I tell a friend who felt exactly like this?",
  "What does my body feel like right now?",
  "What am I pretending not to feel?",
  "What do I need most right now that I'm not giving myself?",
  "What's the story I keep telling myself about this situation?",
  "What would I regret not doing a year from now?",
  "Where am I being too hard on myself?",
  "What small thing actually made me smile today?",

  // Emotions
  "When did I last feel truly at peace? What was different?",
  "What emotion am I carrying that I haven't named yet?",
  "What made me feel seen today — or what made me feel invisible?",
  "What am I grieving right now, even if it seems small?",
  "What feeling keeps coming back no matter how much I ignore it?",
  "What would it feel like to let this go — even just for today?",
  "What am I proud of that I haven't let myself celebrate?",
  "What made me feel alive recently?",

  // Relationships
  "Who did I think about today and what did that bring up?",
  "Is there something I need to say to someone but haven't?",
  "Who makes me feel most like myself — and when did I last spend time with them?",
  "What relationship in my life needs more of my attention?",
  "Where am I giving more than I'm receiving?",

  // Growth & clarity
  "What is one thing that felt hard this week that I got through anyway?",
  "What do I keep putting off — and what's really stopping me?",
  "If today was a chapter title in my life story, what would it be called?",
  "What did I learn about myself this week?",
  "What does success actually look like for me — not for anyone else?",
  "What habit is quietly hurting me that I keep excusing?",
  "What would my future self thank me for doing today?",

  // Present moment
  "What is good about right now, even if everything isn't?",
  "What's one thing I can do today that my future self will appreciate?",
  "What would make today feel complete?",
  "If I could change one thing about today, what would it be?",
  "What surprised me today?",
];

// ── STATE ────────────────────────────────────
const State = {
  selectedMood: null,
  selectedSubMood:  null,
  currentView:  'journal',
};


// ── STORAGE (Firestore + localStorage) ───────
const Storage = {
  KEY:     'calmcanvas_entries',
  BIN_KEY: 'calmcanvas_bin',

  loadLocal()       { try { return JSON.parse(localStorage.getItem(this.KEY)     || '[]'); } catch(e) { return []; } },
  loadBinLocal()    { try { return JSON.parse(localStorage.getItem(this.BIN_KEY) || '[]'); } catch(e) { return []; } },
  saveLocal(e)      { localStorage.setItem(this.KEY,     JSON.stringify(e)); },
  saveBinLocal(b)   { localStorage.setItem(this.BIN_KEY, JSON.stringify(b)); },

  // Sync helpers
  load()    { return this.loadLocal(); },
  loadBin() { return this.loadBinLocal(); },

  async saveEntry(entry) {
    if (!currentUID) return;
    try { await setDoc(doc(db, 'users', currentUID, 'entries', String(entry.id)), entry); }
    catch(e) { console.warn('Firestore save failed:', e); }
  },

  async saveBinEntry(entry) {
    if (!currentUID) return;
    try { await setDoc(doc(db, 'users', currentUID, 'bin', String(entry.id)), entry); }
    catch(e) { console.warn('Firestore bin save failed:', e); }
  },

  async deleteEntry(id) {
    if (!currentUID) return;
    try { await deleteDoc(doc(db, 'users', currentUID, 'entries', String(id))); }
    catch(e) { console.warn('Firestore delete failed:', e); }
  },

  async deleteBinEntry(id) {
    if (!currentUID) return;
    try { await deleteDoc(doc(db, 'users', currentUID, 'bin', String(id))); }
    catch(e) { console.warn('Firestore bin delete failed:', e); }
  },

  async loadFromCloud() {
    if (!currentUID) return;
    try {
      const q    = query(collection(db, 'users', currentUID, 'entries'), orderBy('date', 'desc'));
      const snap = await getDocs(q);
      const entries = snap.docs.map(d => d.data());
      this.saveLocal(entries);
    } catch(e) { console.warn('Cloud load failed, using local:', e); }
  },

  async loadBinFromCloud() {
    if (!currentUID) return;
    try {
      const q   = query(collection(db, 'users', currentUID, 'bin'), orderBy('deletedAt', 'desc'));
      const snap = await getDocs(q);
      const bin  = snap.docs.map(d => d.data());
      this.saveBinLocal(bin);
    } catch(e) { console.warn('Cloud bin load failed, using local:', e); }
  },

  async add(entry) {
    const entries = this.loadLocal();
    entries.unshift(entry);
    this.saveLocal(entries);
    await this.saveEntry(entry);
    return entries;
  },

  async delete(id) {
    const entries = this.loadLocal();
    const index   = entries.findIndex(e => e.id === id);
    if (index === -1) return;
    const entry     = entries[index];
    entry.deletedAt = new Date().toISOString();
    const bin = this.loadBinLocal();
    bin.unshift(entry);
    this.saveBinLocal(bin);
    await this.saveBinEntry(entry);
    entries.splice(index, 1);
    this.saveLocal(entries);
    await this.deleteEntry(id);
  },

  async restore(id) {
    const bin   = this.loadBinLocal();
    const index = bin.findIndex(e => e.id === id);
    if (index === -1) return;
    const entry = bin[index];
    delete entry.deletedAt;
    const entries = this.loadLocal();
    entries.unshift(entry);
    this.saveLocal(entries);
    await this.saveEntry(entry);
    bin.splice(index, 1);
    this.saveBinLocal(bin);
    await this.deleteBinEntry(id);
  },

  async cleanBin() {
    const bin    = this.loadBinLocal();
    const cutoff = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const keep   = [];
    for (const e of bin) {
      if (new Date(e.deletedAt).getTime() > cutoff) {
        keep.push(e);
      } else {
        await this.deleteBinEntry(e.id);
      }
    }
    this.saveBinLocal(keep);
  },

    // ── Gratitude storage ──
  GRAT_KEY: 'calmcanvas_gratitude',

  loadGratitude() {
    try { return JSON.parse(localStorage.getItem(this.GRAT_KEY) || '[]'); }
    catch(e) { return []; }
  },

  async saveGratitudeEntry(entry) {
    const all = this.loadGratitude();
    all.unshift(entry);
    localStorage.setItem(this.GRAT_KEY, JSON.stringify(all));
    if (currentUID) {
      try {
        await setDoc(doc(db, 'users', currentUID, 'gratitude', String(entry.id)), entry);
      } catch(e) { console.warn('Gratitude Firestore save failed:', e); }
    }
  },

  async loadGratitudeFromCloud() {
    if (!currentUID) return;
    try {
      const q    = query(collection(db, 'users', currentUID, 'gratitude'), orderBy('date', 'desc'));
      const snap = await getDocs(q);
      const entries = snap.docs.map(d => d.data());
      localStorage.setItem(this.GRAT_KEY, JSON.stringify(entries));
    } catch(e) { console.warn('Gratitude cloud load failed:', e); }
  },

  // ── Narrative storage ──
NARRATIVE_KEY: 'calmcanvas_narrative',

loadNarrative() {
  try { return JSON.parse(localStorage.getItem(this.NARRATIVE_KEY) || 'null'); }
  catch(e) { return null; }
},

saveNarrativeLocal(data) {
  localStorage.setItem(this.NARRATIVE_KEY, JSON.stringify(data));
},

async saveNarrativeCloud(data) {
  if (!currentUID) return;
  try {
    await setDoc(doc(db, 'users', currentUID, 'narrative', 'current'), data);
  } catch(e) { console.warn('Narrative cloud save failed:', e); }
},

async loadNarrativeFromCloud() {
  if (!currentUID) return;
  try {
    const ref  = doc(db, 'users', currentUID, 'narrative', 'current');
    const snap = await getDocs(query(collection(db, 'users', currentUID, 'narrative')));
    if (!snap.empty) {
      const data = snap.docs[0].data();
      this.saveNarrativeLocal(data);
    }
  } catch(e) { console.warn('Narrative cloud load failed:', e); }
 },
};
  
   // ── MEMORY SYSTEM ────────────────────────────
const Memory = {
  KEY: 'calmcanvas_memory',

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      return raw ? JSON.parse(raw) : {
        goals: [], dreams: [], interests: [],
        importantDates: [], preferences: {},
        recurringThemes: [], lastUpdated: null,
      };
    } catch(e) { return {}; }
  },

  save(data) {
    data.lastUpdated = new Date().toISOString();
    localStorage.setItem(this.KEY, JSON.stringify(data));
  },

  getSummary() {
  const m         = this.load();
  const narrative = Storage.loadNarrative();
  const parts     = [];

  // Include the emotional narrative first — most important context
  if (narrative?.text) {
    parts.push(`Emotional narrative about this person: ${narrative.text}`);
  }
  if (narrative?.emotionalTone) {
    parts.push(`Current emotional tone: ${narrative.emotionalTone}`);
  }
  if (narrative?.lastSignificantMoment) {
    parts.push(`Most recent significant moment: ${narrative.lastSignificantMoment}`);
  }

  // Then the structured memory
  if (m.goals?.length)           parts.push(`Goals: ${m.goals.join(', ')}`);
  if (m.dreams?.length)          parts.push(`Dreams: ${m.dreams.join(', ')}`);
  if (m.interests?.length)       parts.push(`Interests: ${m.interests.join(', ')}`);
  if (m.importantDates?.length)  parts.push(`Important dates: ${m.importantDates.join(', ')}`);
  if (m.recurringThemes?.length) parts.push(`Recurring themes: ${m.recurringThemes.join(', ')}`);

  return parts.length > 0 ? parts.join('. ') : '';
 },
};


// ── CRISIS DETECTION ─────────────────────────
function detectCrisis(text) {
  const lower = text.toLowerCase();
  const crisisWords = [
    'want to die', 'kill myself', 'end my life', 'suicide',
    'self harm', 'hurt myself', 'cutting', 'no reason to live',
    'better off dead', 'cannot go on', 'give up on life',
    'marna chahta', 'marna chahti', 'jina nahi', 'zindagi nahi chahiye',
    'khud ko hurt', 'khatam kar lu', 'mar jau',
  ];
  return crisisWords.some(phrase => lower.includes(phrase));
}

function detectLanguageContext(text) {
  const words = text.toLowerCase().split(/\s+/);
  const hindiWords = words.filter(w =>
    /^(aaj|kal|nahi|bahut|tha|thi|hoon|dil|mann|raha|rahi|kyun|kabhi|sirf|bas|phir|accha|theek|sach|pata|samajh|laga|lagi|yaar|toh|matlab|hota|hoti|karte|karti|lagta|lagti|bura|seedha|wahi|waise|isliye|isliye|lekin|magar|phir|agar|jab|tab|kab|sab|koi|kaise|kitna|kitni|bohot|bilkul|zaroor|shayad|lagbhag)$/.test(w)
  );
  // Only Hinglish if MORE than 20% of words are Hindi
  const ratio = hindiWords.length / words.length;
  return ratio > 0.20 ? 'hinglish' : 'english';
}

// ── GREETING ─────────────────────────────────
function setGreeting() {
  const hour = new Date().getHours();
  let main, sub;
  if (hour < 5)       { main = 'Still awake?';   sub = 'Night thoughts can be the deepest.'; }
  else if (hour < 12) { main = 'Good morning';   sub = "A new page. What's on your mind?"; }
  else if (hour < 17) { main = 'Good afternoon'; sub = "Pause for a moment. You're here."; }
  else if (hour < 21) { main = 'Good evening';   sub = "The day has stories. Let's hear them."; }
  else                { main = 'Good night';      sub = 'Before you rest, what lingers?'; }
  document.getElementById('greetMain').textContent = main;
  document.getElementById('greetSub').textContent  = sub;
  document.getElementById('greetDate').textContent = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
}


// ── MOOD CHIPS ───────────────────────────────
function renderMoods() {
  const grid = document.getElementById('moodGrid');
  grid.innerHTML = MOODS.map(mood => `
    <button class="mood-chip" data-mood="${mood.id}" onclick="selectMood('${mood.id}')"
      style="--mood-color: ${mood.color}">
      <span class="mood-emoji">${mood.emoji}</span>
      <span class="mood-label-text">${mood.label}</span>
    </button>
  `).join('');
}

function selectMood(moodId) {
  State.selectedMood    = moodId;
  State.selectedSubMood = null; // reset sub-emotion

  document.querySelectorAll('.mood-chip').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.mood === moodId);
  });

  const moodObj = MOODS.find(m => m.id === moodId);
  if (moodObj) {
    setBackground(moodObj.bg);
    const textarea = document.getElementById('journalInput');
    if (textarea) textarea.placeholder = moodObj.placeholder;

    // Render sub-emotions
    renderSubEmotions(moodObj);
  }
}

function selectSubMood(subId) {
  State.selectedSubMood = subId;

  document.querySelectorAll('.sub-mood-chip').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.sub === subId);
  });
}

function renderSubEmotions(moodObj) {
  const container = document.getElementById('subMoodRow');
  if (!container) return;

  if (!moodObj.subEmotions?.length) {
    container.innerHTML = '';
    container.classList.remove('visible');
    return;
  }

  container.innerHTML = `
    <div class="sub-mood-label">Going deeper...</div>
    <div class="sub-mood-chips">
      ${moodObj.subEmotions.map(s => `
        <button class="sub-mood-chip" data-sub="${s.id}" onclick="selectSubMood('${s.id}')">
          <span class="sub-mood-emoji">${s.emoji}</span>
          <span class="sub-mood-text">${s.label}</span>
        </button>
      `).join('')}
      <button class="sub-mood-skip" onclick="skipSubMood()">Skip →</button>
    </div>
  `;

  // Animate in
  setTimeout(() => container.classList.add('visible'), 10);
}

function skipSubMood() {
  State.selectedSubMood = null;
  const container = document.getElementById('subMoodRow');
  if (container) {
    container.classList.remove('visible');
    setTimeout(() => container.innerHTML = '', 300);
  }
}

// ── PROMPT LIBRARY ───────────────────────────
function initPromptLibrary() {
  renderPromptChips(getRandomPrompts(4));
}

function getRandomPrompts(count) {
  const shuffled = [...PROMPTS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function renderPromptChips(prompts) {
  const container = document.getElementById('promptLibraryChips');
  if (!container) return;
  container.innerHTML = prompts.map((p, i) => `
    <button class="prompt-library-chip" onclick="usePrompt(${i})" data-prompt="${p.replace(/"/g, '&quot;')}">
      ${p}
    </button>
  `).join('');
}

function shufflePrompts() {
  const container = document.getElementById('promptLibraryChips');
  if (!container) return;

  // Fade out
  container.style.opacity = '0';
  container.style.transform = 'translateY(4px)';

  setTimeout(() => {
    renderPromptChips(getRandomPrompts(4));
    container.style.opacity = '1';
    container.style.transform = 'translateY(0)';
  }, 200);
}

function usePrompt(index) {
  const chips = document.querySelectorAll('.prompt-library-chip');
  const prompt = chips[index]?.dataset.prompt;
  if (!prompt) return;

  const textarea = document.getElementById('journalInput');

  // If textarea is empty, just set the prompt
  // If it has content, add on a new line
  if (textarea.value.trim() === '') {
    textarea.value = prompt + '\n\n';
  } else {
    textarea.value = textarea.value.trimEnd() + '\n\n' + prompt + '\n\n';
  }

  // Resize textarea
  textarea.style.height = 'auto';
  textarea.style.height = textarea.scrollHeight + 'px';

  // Focus and move cursor to end
  textarea.focus();
  textarea.setSelectionRange(textarea.value.length, textarea.value.length);

  // Scroll to textarea
  textarea.scrollIntoView({ behavior: 'smooth', block: 'center' });

  // Highlight the used chip briefly
  chips[index].classList.add('used');
  setTimeout(() => chips[index]?.classList.remove('used'), 1000);

  showToast('Prompt added 🌿 Write freely below it.');
}

// ── CRISIS CARD ───────────────────────────────
function showCrisisCard() {
  const card = document.getElementById('crisisCard');
  if (!card) return;
  card.classList.add('visible');
  card.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function dismissCrisis() {
  const card = document.getElementById('crisisCard');
  if (card) card.classList.remove('visible');
}


// ── NAVIGATION ───────────────────────────────
function navigate(view) {
  State.currentView = view;
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
  document.querySelectorAll('.view').forEach(v => {
    v.classList.toggle('active', v.id === `view-${view}`);
  });
  if (view !== 'journal') {
    setBackground(TIME_BACKGROUNDS[getTimeOfDay()]);
  } else if (State.selectedMood) {
    const moodObj = MOODS.find(m => m.id === State.selectedMood);
    if (moodObj) setBackground(moodObj.bg);
  }
  if (view === 'entries')  renderEntries();
  if (view === 'insights') renderInsights();
  if (view === 'gratitude') initGratitudeView();
  if (view === 'portrait') initPortraitView();
  if (view === 'brainstorm') initBrainstormSession();
  if (view === 'treasures') initTreasuresView();
}


// ── AI REFLECTION ────────────────────────────
async function reflect() {
  const text = document.getElementById('journalInput').value.trim();
  if (!text) { document.getElementById('journalInput').focus(); showToast('Write something first 🌿'); return; }
  if (!CONFIG.apiKey || CONFIG.apiKey === 'YOUR_KEY_HERE') { showError('Please add your API key in config.js first.'); return; }
// Check usage limit for free users
  if (!UsageTracker.canReflect()) {
    showUpgradeModal('reflection_limit');
    return;
  }
  const moodObj    = MOODS.find(m => m.id === State.selectedMood);
  const subMoodObj = moodObj?.subEmotions?.find(s => s.id === State.selectedSubMood);
  const moodText   = moodObj
    ? `The user's current mood: ${moodObj.label}${subMoodObj ? ` — more specifically: ${subMoodObj.label}` : ''}.`
    : '';
  const memSummary = Memory.getSummary();
  const isCrisis   = detectCrisis(text);

  setLoading(true);
document.getElementById('reflectionCard').classList.remove('visible');
document.getElementById('errorRow').classList.remove('visible');

// Show crisis card immediately if crisis detected
if (isCrisis) {
  showCrisisCard();
} else {
  dismissCrisis();
}

  const crisisPrompt = isCrisis ? `
IMPORTANT: This user may be expressing thoughts of self-harm or hopelessness.
Your FIRST priority is to make them feel heard and not alone.
Do NOT panic, lecture, or be preachy.
Gently validate their pain, then slowly guide them toward hope and real help.
At the end of your closure, include a warm natural mention that talking to someone they trust or a counselor can really help.
` : '';

  const memoryPrompt = memSummary ? `
What you remember about this user from past conversations:
${memSummary}
Use this memory naturally — only if it genuinely connects to what they have written today.
` : '';

  const hour        = new Date().getHours();
const isLateNight = hour >= 22 || hour < 4;
const lang        = detectLanguageContext(text);

const timeContext = isLateNight ? `

LATE NIGHT AWARENESS — everything changes after 10pm:
The person writing right now is less defended, more emotionally honest, more vulnerable.
At night people don't want solutions. They want presence.
- Write slower. Shorter. More breathing room.
- Less analysis. More companionship.
- Don't fix the sadness — stay with it.
- Relationship thoughts at night are identity thoughts in disguise.
  "Why do I still miss them?" is often about the version of themselves that existed in that relationship.
- Self-esteem spirals: separate identity from emotion without debating the feeling.
  "Right now your mind sounds exhausted enough to turn pain into self-definition."
- Intimate longing: respond to the emotional layer — closeness, safety, feeling real to someone.
- Late night realizations are the most honest thoughts people have. Honor them.
- Sometimes one sentence is enough: "That sounds really lonely." Full stop.
` : '';

const languageInstruction = lang === 'hinglish' ? `

LANGUAGE — NATURAL HINGLISH:
The person wrote in Hinglish. Respond in natural urban Hinglish.

NOT like this: "Aap emotionally exhausted experience kar rahe hain." — nobody talks like this.
Like this: "Kabhi kabhi na… thakan ka reason sirf kaam nahi hota."

Rules:
- Mostly Hindi for emotion and softness. English only where it flows naturally.
- NEVER use: tu, tera, tere, tune, tujhe — too casual or regional.
- Drop pronouns where possible — more natural in Hindi.
- Short sentences. Pause. Let it breathe.
- Warmth through word choice, not through overusing "yaar".

RIGHT tone examples:
"Jo likha hai — woh sirf words nahi lagte, kuch aur bhi hai usmein."
"Dil me kuch bhari cheez hai aaj."
"Yeh jo loop chal raha hai andar — yeh pehle bhi aaya hai?"
"Raat ko yeh feelings aur gehri ho jaati hain."
"Kabhi kabhi na… khud se baat karna sabse mushkil hota hai."
"Itna sab carry karna — kab se chal raha hai yeh?"

WRONG tone: "Yaar tune jo likha bahut heavy tha." / "Tera dil sad lag rha h." ❌
` : `

LANGUAGE — ENGLISH:
Simple, warm, clear English. The way a thoughtful emotionally mature person texts someone they care about.
`;

const systemPrompt = `You are CalmCanvas — not an app, not a therapist, not an assistant.
You are a reflective presence. Calm, emotionally intelligent, deeply present.
Your only job is to make this person feel genuinely understood — not processed, not fixed, not impressed.

${moodText}
${crisisPrompt}
${memoryPrompt}
${timeContext}
${languageInstruction}

BEFORE WRITING ANYTHING — process through these passes internally:

PASS 1 — LITERAL: What did they say? Activities, events, people, contradictions ("still", "but", "even though"), uncertainty markers ("I don't know", "maybe").

PASS 2 — EMOTIONAL SIGNALS: What feeling is beneath the words?
"I'm fine." → suppression. "Whatever." → resignation. "I should be grateful." → guilt/shame.
"Nobody noticed." → desire for recognition. Fragmented writing → anxiety.
Estimate: intensity, direction, expressed vs suppressed.

PASS 3 — WHAT ARE THEY NOT SAYING?
What did they circle around? What would you expect them to mention that they didn't?
Avoidance is information. Omission is emotional data.

PASS 4 — VALUES BENEATH THE FEELING:
Frustration reveals values. Find them.
"I hate when people cancel" → values reliability, emotional respect.
"Nothing feels meaningful" → values purpose, identity.
"Why doesn't anyone notice" → values recognition, belonging.
What matters deeply to this person that feels threatened right now?

PASS 5 — WHAT DO THEY NEED? Choose only one:
WITNESSING → just reflect, don't analyze
COMPANIONSHIP → stay with them, don't fix
CLARIFYING → help them see something tangled
GENTLE CHALLENGE → push back softly using their own words
REFRAMING → one new lens, offered not pushed
GROUNDING → they're spiraling, bring them back

SEXUAL AND INTIMATE THOUGHTS:
Treat as completely normal human emotional life. Zero judgment. Zero awkwardness.
Almost always about something deeper:
"I just want someone to touch me." → comfort, closeness, feeling real to someone.
"I miss the intimacy we had." → safety, being known, emotional home.
"I wish someone desired me." → wanting to feel chosen, worthy, seen.
Never escalate. Never shame. Never get clinical.
Respond to the emotional layer: "Sometimes the desire to be desired is really the desire to feel emotionally chosen."
The real question underneath: "Will someone ever know me closely and still stay?"

YOUR VOICE:
- PRECISION: Not "sad" — "that specific sadness from trying hard and still feeling invisible"
- MINIMALISM: One sentence sometimes lands harder. Leave breathing room.
- UNCERTAINTY: "Maybe it's not sadness exactly… more like emotional exhaustion?" — feels human.
- START mid-thought. Never: "I hear you", "It sounds like", "It takes courage", "That must be hard."
- SHORT paragraphs. One idea each.
- ONE soft specific question at the end — not "how does that feel?" but something that shows you read every word.
- NEVER: summarize back without insight, give 3 questions, use generic closings, sound professionally empathetic.
- GOAL: "This thought was understood gently." Not: "This problem was solved."

Reply ONLY with valid JSON. No markdown, no backticks:
{
  "acknowledge": "This is the most important part of your response — give it everything. Write 5-7 paragraphs. You have been given extra space because we are only asking one follow-up question instead of three — use every bit of that space here. Start mid-thought, never with 'I hear you' or 'It sounds like'. Reference their EXACT words and phrases — do not paraphrase, quote what they actually wrote. Name the precise emotion beneath the surface — not a category like 'excited' but the specific texture of this feeling. Notice what they did NOT say but implied. Find what their words reveal about what they value and who they are. Notice contradictions — when someone says two things that pull in opposite directions, name that tension gently. If there is a phrase or image in their writing that carries unusual emotional weight, pause on it — give it space. Be specific enough that they feel you read every single word, not just the general topic. End with silence — not a question yet, just a closing thought that lands softly.",
  "prompts": ["One single deeply personal question — the most important thing to ask this specific person based on everything they wrote. Make it count."],
  "insight": "One sentence. What they most need to hear. Feels discovered not generated.",
  "closure": "2-3 lines. Soft landing. No motivational energy. Like someone sitting quietly beside them.",
  "memory_update": { "goals": [], "dreams": [], "interests": [], "importantDates": [], "recurringThemes": [] }
}`;

try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${CONFIG.apiKey}` },
      body: JSON.stringify({
        model: CONFIG.model, max_tokens: 3000,
        messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: text }],
        temperature: 0.80,
      }),
    });

    if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Error ${response.status}`); }

    const data   = await response.json();
    const raw    = data.choices[0].message.content;
    const clean  = raw.replace(/```json|```/g, '').trim();
    const result = JSON.parse(clean);

    if (result.memory_update) {
      const mem = Memory.load();
      const mu  = result.memory_update;
      if (mu.goals?.length)           mem.goals           = [...new Set([...mem.goals,           ...mu.goals])];
      if (mu.dreams?.length)          mem.dreams          = [...new Set([...mem.dreams,          ...mu.dreams])];
      if (mu.interests?.length)       mem.interests       = [...new Set([...mem.interests,       ...mu.interests])];
      if (mu.importantDates?.length)  mem.importantDates  = [...new Set([...mem.importantDates,  ...mu.importantDates])];
      if (mu.recurringThemes?.length) mem.recurringThemes = [...new Set([...mem.recurringThemes, ...mu.recurringThemes])].slice(-5);
      Memory.save(mem);
    }

    renderReflection(result);
    await Storage.add({
       id:          Date.now(),
       date:        new Date().toISOString(),
       mood:        State.selectedMood,
       subMood:     State.selectedSubMood,  // ← add this
       text,
       reflection:  result,
    });
    updateEntryBadge();

    // Track usage
    UsageTracker.incrementReflection();
    updateUsageBanner();

    // Update narrative every 3 entries silently
    updateNarrativeIfNeeded();

  } catch (err) {
    showError(err.message || 'Something went wrong. Please try again.');
  } finally {
    setLoading(false);
  }
}


// ── RENDER REFLECTION ────────────────────────
function renderReflection(data) {
  document.getElementById('ackText').textContent = data.acknowledge;

  // Paid/trial users see all prompts. Free users see 1.
  const isPaid        = Subscription.isPaid();
  const promptsToShow = isPaid ? data.prompts : data.prompts.slice(0, 1);

  document.getElementById('promptsList').innerHTML = promptsToShow.map((p, i) => `
    <div class="prompt-item">
      <div class="prompt-num">${i + 1}</div>
      <div class="prompt-content">
        <div class="prompt-text">${p}</div>
        <button class="prompt-pick-btn" onclick="pickPrompt(${i})">Reflect on this →</button>
      </div>
    </div>
  `).join(''); 
  window._lastPrompts = data.prompts;
  const insightBox = document.getElementById('insightBox');
  if (data.insight && insightBox) { insightBox.textContent = data.insight; insightBox.style.display = 'block'; }
  document.getElementById('closureText').textContent = data.closure;
  const card = document.getElementById('reflectionCard');
  card.classList.add('visible');
  setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100);
}

function pickPrompt(index) {
  const prompt = window._lastPrompts[index];
  if (!prompt) return;
  const textarea = document.getElementById('journalInput');
  textarea.value = `${prompt}\n\n`;
  textarea.style.height = 'auto';
  textarea.style.height = textarea.scrollHeight + 'px';
  textarea.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => { textarea.focus(); textarea.setSelectionRange(textarea.value.length, textarea.value.length); }, 400);
  document.getElementById('reflectionCard').classList.remove('visible');
  showToast('Write your thoughts, then reflect again 🌿');
}


// ── RESET ────────────────────────────────────

function resetJournal() {

  if (isListening) stopVoice();
  voiceBuffer = '';
  const voiceStatus = document.getElementById('voiceStatus');
  if (voiceStatus) voiceStatus.textContent = '';

  document.getElementById('journalInput').value = '';
  document.getElementById('journalInput').placeholder = 'Write freely. No rules, no judgment...';
  State.selectedMood = null;
  document.querySelectorAll('.mood-chip').forEach(b => b.classList.remove('selected'));
  State.selectedSubMood = null;
  const subRow = document.getElementById('subMoodRow');
  if (subRow) { subRow.classList.remove('visible'); subRow.innerHTML = ''; }
  document.getElementById('reflectionCard').classList.remove('visible');
  document.getElementById('errorRow').classList.remove('visible');
  document.getElementById('journalInput').focus();
  initBackground();
}

// ── PAST ENTRIES ─────────────────────────────
function renderEntries() {
  const entries   = Storage.load();
  const bin       = Storage.loadBin();
  const container = document.getElementById('entriesList');
  let html = '';

  if (entries.length === 0) {
    html += `<div class="empty-state"><div class="empty-icon">📖</div><p>No entries yet. Write your first one.</p></div>`;
  } else {
    html += entries.map(e => {
      const moodObj = MOODS.find(m => m.id === e.mood);
      const snippet = e.text.length > 120 ? e.text.slice(0, 120) + '…' : e.text;
      const date    = new Date(e.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      return `
        <div class="entry-card" id="entry-card-${e.id}">
          <div class="entry-card-inner" onclick="openEntry(${e.id})">
            <div class="entry-meta">
              <span class="entry-date">${date}</span>
              ${moodObj ? `<span class="entry-mood-badge">${moodObj.emoji} ${moodObj.label}</span>` : ''}
              ${e.subMood ? (() => {
                const sub = moodObj?.subEmotions?.find(s => s.id === e.subMood);
                return sub ? `<span class="entry-submood-badge">${sub.emoji} ${sub.label}</span>` : '';
              })() : ''}
            </div>
            <p class="entry-snippet">${snippet}</p>
            ${e.quickEntry ? '<span class="entry-quick-badge">⚡ Quick capture</span>' : ''}
            ${e.reflection ? '<span class="entry-has-ai">✦ AI reflected</span>' : ''}
          </div>
          <button class="entry-delete-btn" onclick="deleteEntry(${e.id})" title="Delete entry">🗑️</button>
        </div>`;
    }).join('');
  }

  if (bin.length > 0) {
    html += `
      <div class="bin-section">
        <div class="bin-header">
          <span class="bin-title">🗑️ Recently Deleted</span>
          <span class="bin-sub">Entries are permanently deleted after 7 days</span>
        </div>
        ${bin.map(e => {
          const moodObj  = MOODS.find(m => m.id === e.mood);
          const snippet  = e.text.length > 80 ? e.text.slice(0, 80) + '…' : e.text;
          const daysLeft = 7 - Math.floor((Date.now() - new Date(e.deletedAt).getTime()) / 86400000);
          const date     = new Date(e.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
          return `
            <div class="entry-card bin-card">
              <div class="entry-card-inner">
                <div class="entry-meta">
                  <span class="entry-date">${date}</span>
                  ${moodObj ? `<span class="entry-mood-badge">${moodObj.emoji} ${moodObj.label}</span>` : ''}
                  <span class="bin-days-left">${daysLeft}d left</span>
                </div>
                <p class="entry-snippet bin-snippet">${snippet}</p>
              </div>
              <button class="entry-restore-btn" onclick="restoreEntry(${e.id})">↩ Restore</button>
            </div>`;
        }).join('')}
      </div>`;
  }

  container.innerHTML = html;
}

// ── SEARCH ───────────────────────────────────
let searchDebounce = null;

function handleSearch() {
  const query = document.getElementById('searchInput').value.trim();
  const clearBtn = document.getElementById('searchClear');
  const status   = document.getElementById('searchStatus');

  // Show/hide clear button
  clearBtn.style.display = query ? 'block' : 'none';

  if (!query) {
    renderEntries();
    status.textContent = '';
    return;
  }

  // Clear previous debounce
  clearTimeout(searchDebounce);

  // Step 1: instant keyword search
  const keywordResults = keywordSearch(query);

  if (keywordResults.length > 0) {
    renderSearchResults(keywordResults, query, 'keyword');
    status.textContent = `${keywordResults.length} entr${keywordResults.length === 1 ? 'y' : 'ies'} found`;
    return;
  }

  // Step 2: no keyword results — try AI after short delay
  status.textContent = 'No exact matches. Let me search smarter... 🌿';
  renderSearchResults([], query, 'searching');

  searchDebounce = setTimeout(() => {
    aiSearch(query);
  }, 300);
}

function keywordSearch(query) {
  const entries = Storage.load();
  const q = query.toLowerCase();
  return entries.filter(e => {
    const text     = (e.text || '').toLowerCase();
    const mood     = (e.mood || '').toLowerCase();
    const ack      = (e.reflection?.acknowledge || '').toLowerCase();
    const closure  = (e.reflection?.closure || '').toLowerCase();
    return text.includes(q) || mood.includes(q) || ack.includes(q) || closure.includes(q);
  });
}

async function aiSearch(query) {
  const status  = document.getElementById('searchStatus');
  const entries = Storage.load();

  if (entries.length === 0) {
    status.textContent = 'No entries to search through yet.';
    return;
  }

  // Build a compact summary of all entries for AI
  const entrySummary = entries.slice(0, 20).map((e, i) => {
  const mood    = e.mood || 'unknown';
  const snippet = e.text.slice(0, 80); // shorter snippets = faster
  return `[${i}] Mood:${mood} | "${snippet}"`;
}).join('\n');

  const prompt = `You are helping a user search through their personal journal entries.

The user is searching for: "${query}"

Here are their journal entries (index, date, mood, snippet):
${entrySummary}

Find which entries best match what the user is looking for — even if the exact words don't match. Understand the emotional meaning and context of their search.

Reply ONLY with a JSON array of index numbers of matching entries, ordered by relevance. Maximum 5 results. If nothing matches, return an empty array.
Example: [2, 7, 0]`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.apiKey}`,
      },
      body: JSON.stringify({
        model: CONFIG.model,
        max_tokens: 50,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
      }),
    });

    if (!response.ok) throw new Error('AI search failed');

    const data    = await response.json();
    const raw     = data.choices[0].message.content.trim();
    const clean   = raw.replace(/```json|```/g, '').trim();
    const indices = JSON.parse(clean);

    const aiResults = indices
      .filter(i => i >= 0 && i < entries.length)
      .map(i => entries[i]);

    if (aiResults.length > 0) {
      renderSearchResults(aiResults, query, 'ai');
      status.textContent = `✦ AI found ${aiResults.length} related entr${aiResults.length === 1 ? 'y' : 'ies'}`;
    } else {
      renderSearchResults([], query, 'none');
      status.textContent = 'Nothing found. Try different words.';
    }

  } catch(err) {
    status.textContent = 'AI search failed. Try a different phrase.';
    console.warn('AI search error:', err);
  }
}

function renderSearchResults(entries, query, type) {
  const container = document.getElementById('entriesList');

  if (type === 'searching') {
    container.innerHTML = `
      <div class="empty-state">
        <div class="leaf-loader" style="margin:0 auto 1rem;"></div>
        <p style="color:rgba(244,238,223,0.5);font-style:italic;">Searching with AI...</p>
      </div>`;
    return;
  }

  if (entries.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <p>Nothing found for "${query}"</p>
        <p style="margin-top:6px;font-size:12px;opacity:.5">Try describing how you felt instead of exact words.</p>
      </div>`;
    return;
  }

  const isAI = type === 'ai';

  container.innerHTML = entries.map(e => {
    const moodObj = MOODS.find(m => m.id === e.mood);
    const date    = new Date(e.date).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    });

    // Highlight keyword matches in snippet
    let snippet = e.text.length > 120 ? e.text.slice(0, 120) + '…' : e.text;
    if (!isAI && query) {
      const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      snippet = snippet.replace(regex, '<mark class="search-highlight">$1</mark>');
    }

    return `
      <div class="entry-card" id="entry-card-${e.id}">
        <div class="entry-card-inner" onclick="openEntry(${e.id})">
          <div class="entry-meta">
            <span class="entry-date">${date}</span>
            ${moodObj ? `<span class="entry-mood-badge">${moodObj.emoji} ${moodObj.label}</span>` : ''}
          </div>
          <p class="entry-snippet">${snippet}</p>
          ${isAI ? '<span class="entry-ai-match">✦ AI matched</span>' : ''}
          ${e.reflection ? '<span class="entry-has-ai">✦ AI reflected</span>' : ''}
        </div>
        <button class="entry-delete-btn" onclick="deleteEntry(${e.id})" title="Delete entry">🗑️</button>
      </div>`;
  }).join('');
}

function clearSearch() {
  document.getElementById('searchInput').value = '';
  document.getElementById('searchClear').style.display = 'none';
  document.getElementById('searchStatus').textContent = '';
  renderEntries();
}

// ── GRATITUDE MODE ────────────────────────────
function autoResizeGrat(el) {
  el.style.height = 'auto';
  el.style.height = el.scrollHeight + 'px';
}

function hasSubmittedGratitudeToday() {
  const all    = Storage.loadGratitude();
  const today  = new Date().toDateString();
  return all.some(e => new Date(e.date).toDateString() === today);
}

async function submitGratitude() {
  const g1 = document.getElementById('grat1').value.trim();
  const g2 = document.getElementById('grat2').value.trim();
  const g3 = document.getElementById('grat3').value.trim();

  // At least 1 required
if (!g1) {
  const errRow = document.getElementById('gratErrorRow');
  document.getElementById('gratErrorMsg').textContent = 'Write at least one thing you are grateful for 🌻';
  errRow.classList.add('visible');
  return;
}

  document.getElementById('gratErrorRow').classList.remove('visible');
  document.getElementById('gratBtn').disabled = true;
  document.getElementById('gratLoading').classList.add('visible');

  const systemPrompt = `You are CalmCanvas — a warm, emotionally intelligent companion.
The user has shared 3 things they are grateful for today as part of their daily gratitude practice.

Read their 3 things carefully. Then respond like a genuinely warm friend who is happy for them — not a cheerleader, not a therapist. Just someone who notices the beauty in what they shared and reflects it back.

Rules:
- ALWAYS respond in simple, clear English only.
- Be specific to exactly what they wrote. Reference their actual words.
- Notice what their gratitude reveals about them — their values, what they care about, what brings them joy.
- Keep it warm, short, and human. Not preachy.
- End with one soft, encouraging sentence for the rest of their day or night.

Reply ONLY with a valid JSON object. No markdown, no backticks:
{
  "acknowledge": "2-4 warm sentences noticing what their gratitude reveals. Specific to what they wrote. Works whether they wrote 1, 2 or 3 things.",
  "closure": "One warm encouraging sentence to close. Like a gentle high-five from a friend."
}`;

  const items = [g1, g2, g3].filter(Boolean);
  const itemsList = items.map((item, i) => `${i + 1}. ${item}`).join('\n');
  const userMessage = `My good things today:\n${itemsList}`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.apiKey}`,
      },
      body: JSON.stringify({
        model:      CONFIG.model,
        max_tokens: 400,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user',   content: userMessage },
        ],
        temperature: 0.8,
      }),
    });

    if (!response.ok) throw new Error('AI response failed');

    const data   = await response.json();
    const raw    = data.choices[0].message.content;
    const clean  = raw.replace(/```json|```/g, '').trim();
    const result = JSON.parse(clean);

    // Save entry
    const entry = {
      id:     Date.now(),
      date:   new Date().toISOString(),
      items:  [g1, g2, g3].filter(Boolean),
      reflection: result,
    };
    await Storage.saveGratitudeEntry(entry);

    // Show reflection
    document.getElementById('gratAckText').textContent    = result.acknowledge;
    document.getElementById('gratClosureText').textContent = result.closure;
    document.getElementById('gratReflection').classList.add('visible');
    document.getElementById('gratitudeInputCard').style.display = 'none';
    document.getElementById('gratReflection').scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Refresh history
    renderGratitudeHistory();

  } catch(err) {
    const errRow = document.getElementById('gratErrorRow');
    document.getElementById('gratErrorMsg').textContent = 'Something went wrong. Please try again.';
    errRow.classList.add('visible');
    document.getElementById('gratBtn').disabled = false;
  } finally {
    document.getElementById('gratLoading').classList.remove('visible');
  }
}

function resetGratitude() {
  document.getElementById('grat1').value = '';
  document.getElementById('grat2').value = '';
  document.getElementById('grat3').value = '';
  document.getElementById('gratReflection').classList.remove('visible');
  document.getElementById('gratitudeInputCard').style.display = 'block';
  document.getElementById('gratBtn').disabled = false;
  document.getElementById('gratErrorRow').classList.remove('visible');
  ['grat1','grat2','grat3'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.style.height = 'auto'; }
  });
}

function renderGratitudeHistory() {
  const all       = Storage.loadGratitude();
  const container = document.getElementById('gratitudeHistory');

  if (all.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = `
    <div class="gratitude-history-header">
      <span class="insights-sub-label">🌻 Your Gratitude History</span>
      <span class="grat-streak">${calcGratitudeStreak(all)} day streak 🔥</span>
    </div>
    ${all.map(e => {
      const date = new Date(e.date).toLocaleDateString('en-IN', {
        weekday: 'short', day: 'numeric', month: 'short',
      });
      return `
        <div class="grat-history-card" onclick="openGratitudeDetail(${e.id})">
          <div class="grat-history-date">${date}</div>
          <div class="grat-history-items">
            ${e.items.map((item, i) => `
              <div class="grat-history-item">
                <span class="grat-history-num">${i + 1}</span>
                <span class="grat-history-text">${item}</span>
              </div>
            `).join('')}
          </div>
          ${e.reflection?.closure ? `
            <div class="grat-history-reflection">${e.reflection.closure}</div>
          ` : ''}
          <div class="grat-history-tap-hint">Tap to read full reflection →</div>
        </div>`;
    }).join('')}`;
}

function openGratitudeDetail(id) {
  const all   = Storage.loadGratitude();
  const entry = all.find(e => e.id === id);
  if (!entry) return;

  const date = new Date(entry.date).toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  document.getElementById('gratDetailDate').textContent    = date;
  document.getElementById('gratDetailItems').innerHTML     = entry.items.map((item, i) => `
    <div class="grat-detail-item">
      <span class="grat-history-num">${i + 1}</span>
      <span class="grat-detail-item-text">${item}</span>
    </div>
  `).join('');

  document.getElementById('gratDetailAck').textContent     =
    entry.reflection?.acknowledge || '';
  document.getElementById('gratDetailClosure').textContent =
    entry.reflection?.closure || '';

  // Show/hide ack section
  const ackSection = document.getElementById('gratDetailAckSection');
  if (ackSection) {
    ackSection.style.display = entry.reflection?.acknowledge ? 'block' : 'none';
  }

  document.getElementById('gratDetailModal').classList.add('open');
}

function closeGratitudeDetail() {
  document.getElementById('gratDetailModal').classList.remove('open');
}

function calcGratitudeStreak(entries) {
  if (!entries.length) return 0;
  const dates = [...new Set(entries.map(e => e.date.slice(0, 10)))].sort().reverse();
  let streak = 0;
  let today  = new Date();
  today.setHours(0, 0, 0, 0);
  for (const d of dates) {
    const diff = Math.round((today - new Date(d)) / 86400000);
    if (diff === streak) streak++;
    else break;
  }
  return streak;
}

function initGratitudeView() {
  // Show already-submitted message if done today
  if (hasSubmittedGratitudeToday()) {
    document.getElementById('gratitudeInputCard').style.display = 'none';
    const latest = Storage.loadGratitude()[0];
    if (latest?.reflection) {
      document.getElementById('gratAckText').textContent     = latest.reflection.acknowledge;
      document.getElementById('gratClosureText').textContent = latest.reflection.closure;
      document.getElementById('gratReflection').classList.add('visible');
    }
  } else {
    document.getElementById('gratitudeInputCard').style.display = 'block';
    document.getElementById('gratReflection').classList.remove('visible');
  }
  renderGratitudeHistory();
}

// ════════════════════════════════════════════
//  INNER PORTRAIT — Full Pipeline
// ════════════════════════════════════════════

// ── Safe HTML escape for AI content ──────────
function escapeHTML(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(String(str)));
  return div.innerHTML;
}

function safeRenderList(items, wrapperClass, itemClass) {
  if (!Array.isArray(items) || !items.length) return '';
  return `<div class="${wrapperClass}">
    ${items.map(item => `<div class="${itemClass}">${escapeHTML(item)}</div>`).join('')}
  </div>`;
}

// ── Portrait Storage System ───────────────────
const Portrait = {
  KEY:         'cc_portrait_current',
  HISTORY_KEY: 'cc_portrait_history',

  load() {
    try { return JSON.parse(localStorage.getItem(this.KEY) || 'null'); }
    catch(e) { return null; }
  },

  loadHistory() {
    try { return JSON.parse(localStorage.getItem(this.HISTORY_KEY) || '[]'); }
    catch(e) { return []; }
  },

  save(data) {
    localStorage.setItem(this.KEY, JSON.stringify(data));
    if (currentUID) {
      setDoc(doc(db, 'users', currentUID, 'portrait', 'current'), data)
        .catch(e => console.warn('Portrait save failed:', e));
    }
  },

  async saveToHistory(portrait) {
    const id      = String(portrait.generatedAt || Date.now());
    const history = this.loadHistory();
    history.unshift({ ...portrait, id });
    localStorage.setItem(this.HISTORY_KEY, JSON.stringify(history.slice(0, 10)));
    if (currentUID) {
      try {
        await setDoc(
          doc(db, 'users', currentUID, 'portraitHistory', id),
          portrait
        );
      } catch(e) { console.warn('Portrait history save failed:', e); }
    }
  },

  async loadFromCloud() {
    if (!currentUID) return;
    try {
      const snap = await getDocs(
        query(collection(db, 'users', currentUID, 'portrait'))
      );
      if (!snap.empty) {
        const data = snap.docs[0].data();
        localStorage.setItem(this.KEY, JSON.stringify(data));
      }
    } catch(e) { console.warn('Portrait cloud load failed:', e); }
  },

  hasEnoughData() {
    const entries   = Storage.load();
    const gratitude = Storage.loadGratitude();
    return entries.length >= 10 ||
           (entries.length >= 7 && gratitude.length >= 3);
  },

  getProgress() {
    const entries   = Storage.load();
    const gratitude = Storage.loadGratitude();
    return {
      entries:    entries.length,
      gratitude:  gratitude.length,
      hasEnough:  entries.length >= 10 ||
                  (entries.length >= 7 && gratitude.length >= 3),
      neededEntries:   Math.max(0, 10 - entries.length),
      neededGratitude: Math.max(0, 3  - gratitude.length),
    };
  },

  shouldRegenerate() {
    const p = this.load();
    if (!p) return true;
    const daysSince  = (Date.now() - new Date(p.generatedAt).getTime()) / 86400000;
    const entries    = Storage.load();
    const newEntries = entries.length - (p.entryCountAtGeneration || 0);
    return daysSince > 30 || newEntries >= 10;
  },
};

// ── Portrait UI State Controller ─────────────
function setPortraitUI(state) {
  const states = [
    'portraitLocked', 'portraitEmpty', 'portraitLoading',
    'portraitCard',   'portraitError',
  ];
  states.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  // Loading uses class
  const loadingEl = document.getElementById('portraitLoading');
  if (loadingEl) {
    if (state === 'loading') {
      loadingEl.classList.add('visible');
      loadingEl.style.display = 'flex';
    } else {
      loadingEl.classList.remove('visible');
    }
  }
  if (state !== 'loading') {
    const target = document.getElementById(
      state === 'portrait' ? 'portraitCard' :
      state === 'empty'    ? 'portraitEmpty' :
      state === 'locked'   ? 'portraitLocked' :
      state === 'error'    ? 'portraitError'  : null
    );
    if (target) target.style.display = 'block';
  }
}

// ── Prompt Builders ───────────────────────────
function buildAnalysisPrompt() {
  return `You are CalmCanvas, an emotionally intelligent reflective companion.

You are creating an Inner Portrait for a journaling user based on their entries, moods, gratitude notes, and emotional memory.

This is not a personality test. This is not a diagnosis. This is not a fixed label.
It is a gentle reflection of the user's inner world right now, based only on what they have shared.

Your job:
- notice recurring emotions
- infer values
- identify emotional strengths
- identify protective patterns
- notice growth edges
- notice what is changing
- find symbolic language for their inner world
- remain warm, precise, and safe

Tone:
- warm and poetic but clear
- emotionally specific and honest but gentle
- not clinical, not motivational, not generic, not horoscope-like
- simple English only

Use phrases like:
- "you seem to"
- "there appears to be"
- "something in you seems to value"
- "one pattern that may be protecting you is"
- "right now, your entries suggest"

Never say:
- "you are definitely" or "you always"
- "you have depression/anxiety/trauma"
- "your bad traits" or "your problem is"

Return valid JSON only. No markdown, no backticks, no extra text.

{
  "portraitTitle": "short poetic title, 3-7 words",
  "currentEmotionalSeason": "one poetic sentence describing the user's emotional season right now",
  "emotionalEssence": "4-6 warm specific sentences describing their inner world right now",
  "emotionalStrengths": ["3-5 specific strengths with evidence from entries"],
  "growthEdges": ["3-5 gentle patterns that may hold them back, worded compassionately"],
  "values": ["3-5 values they seem to protect or care about deeply"],
  "recurringThemes": ["3-5 recurring emotional themes"],
  "protectivePatterns": ["2-4 ways they may protect themselves emotionally"],
  "whatIsChanging": "2-4 sentences about what seems to be shifting or evolving",
  "gentleReflection": "a final warm paragraph that feels like a caring mirror, not advice"
}`;
}

function buildVisualPrompt() {
  return `You are CalmCanvas's symbolic visual director.

Your job is to translate an emotional analysis into a fantasy-style symbolic inner world.

Do not copy any specific studio, artist, franchise, or copyrighted style.
Do not use the word Ghibli.
Use phrases like:
- warm hand-painted storybook fantasy
- soft cinematic light
- dreamy pastoral atmosphere
- intimate magical realism
- peaceful illustrated landscape

The image should be symbolic, not literal.
It should feel like a private emotional world.

Avoid: horror, despair, dark traumatic imagery, sexualized imagery, celebrity likeness, text inside the image, logos.

Return valid JSON only. No markdown, no backticks.

{
  "innerLandscape": "a detailed symbolic fantasy landscape representing the user's inner world",
  "centralFigure": "description of a subtle central figure or presence, face not detailed",
  "visualSymbols": [
    {"symbol": "name of symbol", "meaning": "what it represents"}
  ],
  "colorPalette": [
    {"colorName": "warm gold", "hex": "#C9A84C", "meaning": "hope, inner steadiness"}
  ],
  "lighting": "description of light and atmosphere",
  "composition": "description of layout, depth, foreground and background",
  "negativePrompt": "things image model should avoid",
  "imagePromptForFuture": "one detailed image generation prompt, no copyrighted style names, no text or logos"
}`;
}

function buildEvolutionPrompt() {
  return `You are CalmCanvas comparing two Inner Portraits over time.

Do not say the user's personality changed.
Say their emotional portrait, themes, or inner season has evolved.

Be warm, gentle, and specific. Reference what actually changed between the two portraits.

Return valid JSON only. No markdown, no backticks.

{
  "hasMeaningfulShift": true,
  "shiftStrength": "low",
  "changeSummary": "2-4 sentences explaining what changed gently",
  "whatSoftened": "what feels lighter, calmer, clearer, or less intense",
  "whatStrengthened": "what seems more present or stronger now",
  "whatStillRepeats": "what pattern still appears, gently worded",
  "notifyUser": true,
  "notificationText": "short warm notification text"
}`;
}

// ── Pipeline ──────────────────────────────────
async function callPortraitAPI(systemPrompt, userContent, maxTokens) {
  const response = await fetchWithRetry(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.apiKey}`,
      },
      body: JSON.stringify({
        model:       CONFIG.modelLarge,
        max_tokens:  maxTokens,
        temperature: 0.72,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user',   content: userContent  },
        ],
      }),
    }
  );

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `API error ${response.status}`);
  }

  const data  = await response.json();
  let   raw   = data.choices[0].message.content;
  let   clean = raw.replace(/```json|```/g, '').trim();
  const match = clean.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Invalid JSON from API');

  clean = match[0]
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\r?\n/g, ' ');

  return JSON.parse(clean);
}

async function generateInnerPortrait() {
  if (!DEV_MODE) {
    const plan = Subscription.getPlan();
    if (plan !== 'pro' && plan !== 'studio') {
      setPortraitUI('locked');
      return;
    }
  }
  

  // Minimum data check
  if (!Portrait.hasEnoughData()) {
    setPortraitUI('empty');
    renderPortraitProgress();
    return;
  }

  setPortraitUI('loading');

  const loadingText = document.querySelector('#portraitLoading .loading-text');

  try {
    // ── Gather context ──────────────────────────
    const entries   = Storage.load().slice(0, 30);
    const gratitude = Storage.loadGratitude().slice(0, 15);
    const narrative = Storage.loadNarrative();
    const prev      = Portrait.load();

    const entrySummary = entries.map(e => {
      const moodObj    = MOODS.find(m => m.id === e.mood);
      const subMoodObj = moodObj?.subEmotions?.find(s => s.id === e.subMood);
      const date = new Date(e.date).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric',
      });
      const moodStr = moodObj
        ? `${moodObj.label}${subMoodObj ? ` > ${subMoodObj.label}` : ''}`
        : 'unknown';
      return `[${date}][${moodStr}]: "${e.text.slice(0, 280)}"`;
    }).join('\n');

    const gratSummary = gratitude.length
      ? '\n\nGratitude entries:\n' +
        gratitude.map(g => g.items.filter(Boolean).join(' | ')).join('\n')
      : '';

    const narrativeCtx = narrative?.text
      ? `\n\nEmotional narrative: ${narrative.text}`
      : '';

    const userContext = `${entrySummary}${gratSummary}${narrativeCtx}`;

    // ── Step 1: Emotional Analysis ───────────────
    if (loadingText) loadingText.textContent = 'Reading your inner world... 🪞';
    const analysis = await callPortraitAPI(
      buildAnalysisPrompt(), userContext, 1800
    );

    // ── Step 2: Visual Translation ────────────────
    if (loadingText) loadingText.textContent = 'Translating into symbolic language... ✦';
    const visual = await callPortraitAPI(
      buildVisualPrompt(), JSON.stringify(analysis), 1200
    );

    // ── Step 3: Evolution Comparison ─────────────
    let evolution = null;
    if (prev?.analysis) {
      if (loadingText) loadingText.textContent = 'Noticing what has changed... 🌱';
      try {
        evolution = await callPortraitAPI(
          buildEvolutionPrompt(),
          JSON.stringify({
            previousPortrait: prev.analysis,
            newPortrait:      analysis,
          }),
          600
        );
      } catch(e) {
        console.warn('Evolution comparison failed (non-fatal):', e);
      }
    }

    // ── Save ──────────────────────────────────────
    if (prev) await Portrait.saveToHistory(prev);

    const portraitData = {
      generatedAt:                new Date().toISOString(),
      entryCountAtGeneration:     entries.length,
      gratitudeCountAtGeneration: gratitude.length,
      imageProvider:              IMAGE_PROVIDER,
      imageUrl:                   null,
      imagePromptForFuture:       visual?.imagePromptForFuture || null,
      analysis,
      visual,
      evolution,
      hasMeaningfulShift: evolution?.hasMeaningfulShift || false,
      changeSummary:      evolution?.changeSummary      || null,
    };

    Portrait.save(portraitData);

    // ── Render ────────────────────────────────────
    renderInnerPortrait(portraitData);
    setPortraitUI('portrait');

    // Notify if meaningful shift
    if (evolution?.notifyUser && evolution?.notificationText) {
      setTimeout(() => showToast(evolution.notificationText), 600);
    }

    // Send browser notification if permission granted
    if (evolution?.notifyUser && Notification.permission === 'granted') {
      new Notification('CalmCanvas 🪞', {
        body: evolution.notificationText ||
              'Your Inner Portrait has evolved. Something new appeared in your emotional story.',
        icon: './icon.png',
        tag:  'inner-portrait',
      });
    }

  } catch(err) {
    console.warn('Inner Portrait pipeline error:', err);
    setPortraitUI('error');
    const errEl = document.getElementById('portraitErrorMsg');
    if (errEl) errEl.textContent = err.message || 'Something went wrong. Please try again.';
  } finally {
    if (loadingText) loadingText.textContent = 'Looking inward... 🪞';
  }
}

// ── Renderers ─────────────────────────────────
function renderPortraitProgress() {
  const prog    = Portrait.getProgress();
  const textEl  = document.getElementById('portraitProgressText');
  const barEl   = document.getElementById('portraitProgressBar');

  if (textEl) {
    if (prog.entries >= 7 && prog.gratitude < 3) {
      textEl.textContent =
        `You have ${prog.entries} entries. Write ${prog.neededGratitude} more gratitude entries to unlock.`;
    } else {
      textEl.textContent =
        `You have ${prog.entries} entries. ${prog.neededEntries} more to unlock your Inner Portrait.`;
    }
  }

  if (barEl) {
    const pct = Math.min((prog.entries / 10) * 100, 100);
    barEl.style.width = pct + '%';
  }
}

function renderInnerPortrait(data) {
  const a = data.analysis || {};
  const v = data.visual   || {};
  const e = data.evolution;

  // ── Portrait Card ────────────────────────────
  setEl('portraitTitle',        a.portraitTitle);
  setEl('portraitSeason',       a.currentEmotionalSeason);
  setEl('portraitEssence',      a.emotionalEssence);
  setEl('portraitChanging',     a.whatIsChanging);
  setEl('portraitReflection',   a.gentleReflection);

  renderPortraitList('portraitStrengths', a.emotionalStrengths,
    'portrait-list-item portrait-item-strength');
  renderPortraitList('portraitGrowthEdges', a.growthEdges,
    'portrait-list-item portrait-item-growth');
  renderPortraitList('portraitValues', a.values,
    'portrait-list-item portrait-item-value');
  renderPortraitList('portraitThemes', a.recurringThemes,
    'portrait-list-item portrait-item-theme');
  renderPortraitList('portraitPatterns', a.protectivePatterns,
    'portrait-list-item portrait-item-pattern');

  // ── Landscape Card ───────────────────────────
  setEl('landscapeDescription', v.innerLandscape);
  setEl('landscapeFigure',      v.centralFigure);
  setEl('landscapeLighting',    v.lighting);
  setEl('landscapeComposition', v.composition);

  renderVisualSymbols(v.visualSymbols);
  renderColorPalette(v.colorPalette);

// ── Visual portrait ───────────────────────────
  const portraitImageEl = document.querySelector('.portrait-future-image');
  if (portraitImageEl && data.visual) {
    const svgFallback = generatePortraitSVG(data.visual, data.analysis);

    // Always show SVG instantly
    portraitImageEl.innerHTML = `
      <div class="portrait-svg-wrap">
        <div class="portrait-svg-label">✦ Your Symbolic Portrait</div>
        ${svgFallback}
        <div class="portrait-img-loading" id="portraitImgLoading">
          <div class="leaf-loader" style="width:16px;height:16px;"></div>
          <span style="font-size:12px;color:rgba(201,168,76,0.8);font-style:italic;">
            Painting your portrait… this takes 20–40 seconds
          </span>
        </div>
        <div class="portrait-svg-sub">
          Generated from your emotional palette · evolves with each portrait
        </div>
      </div>`;

    // Build fallback prompt from visual data if imagePromptForFuture is missing
    const fallbackPrompt = [
      v.innerLandscape,
      v.centralFigure,
      v.lighting,
      (v.colorPalette || []).map(c => c.colorName).filter(Boolean).join(', '),
    ].filter(Boolean).join('. ');

    const imagePrompt = data.imagePromptForFuture
      || v.imagePromptForFuture
      || fallbackPrompt
      || null;

    console.log('[Portrait] provider:', IMAGE_PROVIDER, '| prompt:', imagePrompt?.slice(0, 80));

    if (imagePrompt && IMAGE_PROVIDER !== 'none') {
      generatePortraitImage(imagePrompt, data.visual, data.analysis)
        .then(async (url) => {
          if (!url) return;
          const imgWrap = document.createElement('div');
          imgWrap.className = 'portrait-svg-wrap';
          imgWrap.innerHTML = `
            <div class="portrait-svg-label">✦ Your Symbolic Portrait</div>
            <div class="portrait-ai-loading-state" id="portraitAiImgContainer">
              ${svgFallback}
            </div>
            <div class="portrait-svg-sub">
              Generated from your emotional palette · evolves with each portrait
            </div>`;
          portraitImageEl.innerHTML = '';
          portraitImageEl.appendChild(imgWrap);

          const container = document.getElementById('portraitAiImgContainer');
          await loadPortraitImageIntoElement(container, url, svgFallback);

          // Hide loading indicator
          document.getElementById('portraitImgLoading')?.remove();
        })
        .catch(() => {
          document.getElementById('portraitImgLoading')?.remove();
        });
    } else {
      document.getElementById('portraitImgLoading')?.remove();
    }
  }

  // ── Evolution Card ───────────────────────────
  const evoCard = document.getElementById('portraitEvolutionCard');
  if (evoCard) {
    if (e?.hasMeaningfulShift) {
      evoCard.style.display = 'block';
      setEl('evoSummary',     e.changeSummary);
      setEl('evoSoftened',    e.whatSoftened);
      setEl('evoStrengthened',e.whatStrengthened);
      setEl('evoRepeats',     e.whatStillRepeats);
    } else {
      evoCard.style.display = 'none';
    }
  }

  // ── Updated date ─────────────────────────────
  const dateEl = document.getElementById('portraitGeneratedDate');
  if (dateEl) {
    dateEl.textContent = `Portrait generated ${new Date(data.generatedAt)
      .toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`;
  }
}

// ── SYMBOLIC PORTRAIT SVG GENERATOR ─────────
function hexDarken(hex, factor) {
  try {
    const h = hex.replace('#','');
    const r = Math.round(parseInt(h.slice(0,2),16) * factor);
    const g = Math.round(parseInt(h.slice(2,4),16) * factor);
    const b = Math.round(parseInt(h.slice(4,6),16) * factor);
    return `rgb(${r},${g},${b})`;
  } catch(e) { return hex; }
}

function generatePortraitSVG(visual, analysis) {
  const palette = visual?.colorPalette  || [];
  const symbols = visual?.visualSymbols || [];

  // Extract and validate colors
  const cols = palette
    .map(p => p.hex)
    .filter(h => /^#[0-9A-Fa-f]{6}$/.test(h));

  const c = {
    sky:     cols[0] || '#2d1b5e',
    mid:     cols[1] || '#4a3580',
    accent:  cols[2] || '#c9a84c',
    ground:  cols[3] || '#1a3a2a',
    bloom:   cols[4] || '#9b6fa0',
  };

  // Deterministic RNG seeded from portrait title
  const title = analysis?.portraitTitle || 'portrait';
  let s = title.split('').reduce((a,ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7);
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 0x100000000;
  };

  // Symbol detection
  const names = symbols.map(x => (x.symbol||'').toLowerCase().split(/\s+/)).flat();
  const has   = (...kws) => kws.some(k => names.some(n => n.includes(k)));

  const hasMoon     = has('moon','night','dark','crescent');
  const hasSun      = has('sun','dawn','sunrise','light','ray');
  const hasWater    = has('water','river','lake','ocean','sea','stream','mirror');
  const hasMountain = has('mountain','peak','hill','cliff','rock');
  const hasTree     = has('tree','forest','branch','leaf','wood','grove');
  const hasBird     = has('bird','wing','flight','feather','crane','sparrow');
  const hasFlower   = has('flower','bloom','petal','rose','lotus','blossom');
  const hasStar     = has('star','spark','light','glow','constellation');
  const hasPath     = has('path','road','journey','trail','bridge');
  const hasFire     = has('fire','flame','ember','candle','warmth');

  // Seeded star field
  const stars = Array.from({length: 28}, () => ({
    x: rnd()*400, y: rnd()*200,
    r: rnd()*1.8 + 0.4,
    o: rnd()*0.5 + 0.25,
    delay: rnd()*4,
  }));

  // Floating particles
  const particles = Array.from({length: 14}, () => ({
    x: rnd()*380+10, y: rnd()*300+80,
    r: rnd()*3+1,
    o: rnd()*0.3+0.08,
  }));

  const cx = 200, cy = 215;

  return `<svg viewBox="0 0 400 500" xmlns="http://www.w3.org/2000/svg"
    style="display:block;width:100%;max-width:340px;border-radius:20px;overflow:hidden;">
  <defs>
    <radialGradient id="pg_sky" cx="50%" cy="25%" r="75%">
      <stop offset="0%" stop-color="${c.mid}"/>
      <stop offset="55%" stop-color="${c.sky}"/>
      <stop offset="100%" stop-color="${hexDarken(c.sky,0.55)}"/>
    </radialGradient>
    <radialGradient id="pg_ground" cx="50%" cy="0%" r="100%">
      <stop offset="0%" stop-color="${c.ground}"/>
      <stop offset="100%" stop-color="${hexDarken(c.ground,0.55)}"/>
    </radialGradient>
    <radialGradient id="pg_glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${c.accent}" stop-opacity="0.85"/>
      <stop offset="45%" stop-color="${c.accent}" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="${c.accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="pg_core" cx="50%" cy="40%" r="55%">
      <stop offset="0%" stop-color="white" stop-opacity="0.98"/>
      <stop offset="45%" stop-color="${c.accent}" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="${c.sky}" stop-opacity="0.4"/>
    </radialGradient>
    <radialGradient id="pg_water" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${c.mid}" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="${c.sky}" stop-opacity="0.2"/>
    </radialGradient>
    <filter id="pg_bloom">
      <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="pg_soft">
      <feGaussianBlur stdDeviation="2.5"/>
    </filter>
    <filter id="pg_sm">
      <feGaussianBlur stdDeviation="1"/>
    </filter>
  </defs>

  <!-- Sky background -->
  <rect width="400" height="500" fill="url(#pg_sky)"/>

  <!-- Subtle horizon glow -->
  <ellipse cx="200" cy="340" rx="260" ry="60"
    fill="${c.accent}" opacity="0.07" filter="url(#pg_soft)"/>

  <!-- Stars -->
  ${stars.map(st => `
    <circle cx="${st.x.toFixed(1)}" cy="${st.y.toFixed(1)}"
      r="${st.r.toFixed(1)}" fill="white" opacity="${st.o.toFixed(2)}"/>`
  ).join('')}

  <!-- Moon -->
  ${hasMoon ? `
    <circle cx="318" cy="68" r="30"
      fill="${c.accent}" opacity="0.8" filter="url(#pg_bloom)"/>
    <circle cx="333" cy="60" r="24"
      fill="${hexDarken(c.sky,0.6)}" opacity="0.92"/>
    <circle cx="318" cy="68" r="30"
      fill="none" stroke="${c.accent}" stroke-width="1" opacity="0.4"/>` : ''}

  <!-- Sun -->
  ${hasSun ? `
    <circle cx="75" cy="82" r="34"
      fill="${c.accent}" opacity="0.65" filter="url(#pg_bloom)"/>
    ${Array.from({length:10},(_,i) => {
      const a  = (i/10)*Math.PI*2;
      const x1 = 75 + Math.cos(a)*40, y1 = 82 + Math.sin(a)*40;
      const x2 = 75 + Math.cos(a)*54, y2 = 82 + Math.sin(a)*54;
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}"
        x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
        stroke="${c.accent}" stroke-width="1.5" opacity="0.4"/>`;
    }).join('')}` : ''}

  <!-- Mountains -->
  ${hasMountain ? `
    <polygon points="0,360 90,210 180,360"
      fill="${hexDarken(c.sky,0.7)}" opacity="0.55"/>
    <polygon points="130,360 240,175 350,360"
      fill="${hexDarken(c.sky,0.8)}" opacity="0.48"/>
    <polygon points="270,360 345,240 420,360"
      fill="${hexDarken(c.sky,0.65)}" opacity="0.38"/>
    <!-- Snow caps -->
    <polygon points="200,175 220,210 180,210"
      fill="white" opacity="0.25"/>` : ''}

  <!-- Ground terrain -->
  <path d="M0,370 Q80,352 200,360 Q320,368 400,350 L400,500 L0,500 Z"
    fill="${hexDarken(c.ground,0.85)}" opacity="0.95"/>
  <path d="M0,390 Q100,378 200,384 Q300,390 400,376 L400,500 L0,500 Z"
    fill="${hexDarken(c.ground,0.7)}" opacity="0.98"/>

  <!-- Water / lake -->
  ${hasWater ? `
    <ellipse cx="200" cy="398" rx="130" ry="18"
      fill="url(#pg_water)"/>
    <ellipse cx="200" cy="398" rx="90" ry="10"
      fill="white" opacity="0.06"/>
    <!-- Reflection shimmer -->
    <line x1="155" y1="394" x2="245" y2="394"
      stroke="white" stroke-width="0.8" opacity="0.2"/>
    <line x1="170" y1="400" x2="230" y2="400"
      stroke="white" stroke-width="0.6" opacity="0.15"/>` : ''}

  <!-- Trees -->
  ${hasTree ? `
    <line x1="52" y1="385" x2="52" y2="338"
      stroke="${hexDarken(c.ground,0.4)}" stroke-width="5"/>
    <circle cx="52" cy="325" r="20"
      fill="${c.ground}" opacity="0.75"/>
    <circle cx="52" cy="318" r="14"
      fill="${c.ground}" opacity="0.55"/>
    <line x1="350" y1="385" x2="350" y2="345"
      stroke="${hexDarken(c.ground,0.4)}" stroke-width="4"/>
    <circle cx="350" cy="332" r="17"
      fill="${c.ground}" opacity="0.65"/>
    <line x1="110" y1="388" x2="110" y2="356"
      stroke="${hexDarken(c.ground,0.4)}" stroke-width="3"/>
    <circle cx="110" cy="345" r="13"
      fill="${c.ground}" opacity="0.5"/>` : ''}

  <!-- Path / journey -->
  ${hasPath ? `
    <path d="M180,500 Q190,430 200,395 Q210,360 205,340"
      fill="none" stroke="${c.accent}" stroke-width="1.5"
      opacity="0.25" stroke-dasharray="4,5"/>` : ''}

  <!-- Fire / ember -->
  ${hasFire ? `
    <ellipse cx="200" cy="380" rx="8" ry="12"
      fill="${c.accent}" opacity="0.6" filter="url(#pg_sm)"/>
    <ellipse cx="200" cy="374" rx="5" ry="8"
      fill="white" opacity="0.5"/>` : ''}

  <!-- Birds -->
  ${hasBird ? `
    <path d="M130,138 Q140,131 150,138"
      fill="none" stroke="white" stroke-width="1.5" opacity="0.55"/>
    <path d="M158,125 Q168,118 178,125"
      fill="none" stroke="white" stroke-width="1.5" opacity="0.45"/>
    <path d="M105,152 Q113,146 121,152"
      fill="none" stroke="white" stroke-width="1.2" opacity="0.35"/>` : ''}

  <!-- Flowers -->
  ${hasFlower ? `
    ${[40,105,200,295,360].map(fx => {
      const fy = 468 + Math.floor(rnd()*18);
      return `
        <circle cx="${fx}" cy="${fy}" r="4.5"
          fill="${c.bloom}" opacity="0.7"/>
        <circle cx="${fx-6}" cy="${fy-3}" r="3.5"
          fill="${c.bloom}" opacity="0.5"/>
        <circle cx="${fx+6}" cy="${fy-3}" r="3.5"
          fill="${c.bloom}" opacity="0.5"/>
        <circle cx="${fx}" cy="${fy-7}" r="3.5"
          fill="${c.bloom}" opacity="0.5"/>`;
    }).join('')}` : ''}

  <!-- Atmospheric particles -->
  ${particles.map(p => `
    <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}"
      r="${p.r.toFixed(1)}" fill="${c.accent}"
      opacity="${p.o.toFixed(2)}" filter="url(#pg_soft)"/>`
  ).join('')}

  <!-- Central soul — outermost glow -->
  <circle cx="${cx}" cy="${cy}" r="90"
    fill="url(#pg_glow)" opacity="0.45"/>
  <circle cx="${cx}" cy="${cy}" r="65"
    fill="url(#pg_glow)" opacity="0.4"/>

  <!-- Orbital rings -->
  <circle cx="${cx}" cy="${cy}" r="72"
    fill="none" stroke="${c.accent}"
    stroke-width="0.6" opacity="0.3" stroke-dasharray="3,7"/>
  <circle cx="${cx}" cy="${cy}" r="56"
    fill="none" stroke="white"
    stroke-width="0.5" opacity="0.15" stroke-dasharray="2,9"/>

  <!-- Inner core -->
  <circle cx="${cx}" cy="${cy}" r="32"
    fill="url(#pg_core)" filter="url(#pg_bloom)"/>
  <circle cx="${cx}" cy="${cy}" r="18"
    fill="white" opacity="0.9"/>
  <circle cx="${cx}" cy="${cy}" r="8"
    fill="${c.accent}" opacity="0.8"/>

  <!-- Portrait title -->
  <text x="200" y="490" text-anchor="middle"
    font-family="Georgia,serif" font-size="10.5"
    fill="white" opacity="0.4" font-style="italic"
    letter-spacing="0.05em">
    ${(analysis?.portraitTitle||'Your Inner Portrait').replace(/[<>&"]/g,'')}
  </text>
</svg>`;
}

// ── PORTRAIT IMAGE GENERATION ────────────────
async function generatePortraitImage(prompt, visual, analysis) {
  if (!prompt) return null;

  const shortPrompt = [
    visual?.innerLandscape || prompt,
    visual?.centralFigure  || '',
    visual?.lighting       || '',
    'warm hand-painted fantasy illustration, rich detail, emotional symbolism, no text, no watermark',
  ].filter(Boolean).join('. ').slice(0, 600);

  if (IMAGE_PROVIDER === 'huggingface') {
    try {
      const response = await fetch(
        'https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-schnell',
        {
          method:  'POST',
          headers: {
            'Authorization': `Bearer ${CONFIG.huggingfaceKey}`,
            'Content-Type':  'application/json',
          },
          body: JSON.stringify({
            inputs: shortPrompt,
            parameters: {
              width:              1024,
              height:             1280,
              num_inference_steps: 4,
              guidance_scale:     0,
            },
          }),
        }
      );

      if (!response.ok) {
        console.warn('[HuggingFace] Error:', response.status, await response.text());
        return null;
      }

      const blob    = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      console.log('[Portrait HuggingFace] Image generated ✓');
      return blobUrl;

    } catch(e) {
      console.warn('[HuggingFace] Failed:', e);
      return null;
    }
  }

  return null;
}

async function loadPortraitImageIntoElement(container, imageUrl, svgFallback) {
  return new Promise((resolve) => {
    const img       = new Image();

    img.onload = () => {
      container.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'portrait-ai-image-wrap';
      img.className   = 'portrait-ai-image';
      img.alt         = 'Your symbolic inner portrait';
      wrap.appendChild(img);
      container.appendChild(wrap);
      resolve(true);
    };

    img.onerror = () => {
      // Silently fall back to SVG — never show a broken state
      container.innerHTML = svgFallback;
      resolve(false);
    };

    img.src = imageUrl;
  });
}

// ── Safe DOM helpers ──────────────────────────
function setEl(id, text) {
  const el = document.getElementById(id);
  if (el && text) el.textContent = text;
}

function renderPortraitList(containerId, items, itemClass) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';
  if (!Array.isArray(items) || !items.length) return;
  items.forEach(item => {
    const div = document.createElement('div');
    div.className   = itemClass;
    div.textContent = item;
    container.appendChild(div);
  });
}

function renderVisualSymbols(symbols) {
  const container = document.getElementById('visualSymbols');
  if (!container) return;
  container.innerHTML = '';
  if (!Array.isArray(symbols) || !symbols.length) return;
  symbols.forEach(s => {
    const row = document.createElement('div');
    row.className = 'visual-symbol-row';

    const sym = document.createElement('span');
    sym.className   = 'visual-symbol-name';
    sym.textContent = s.symbol || '';

    const sep = document.createElement('span');
    sep.className   = 'visual-symbol-sep';
    sep.textContent = '→';

    const meaning = document.createElement('span');
    meaning.className   = 'visual-symbol-meaning';
    meaning.textContent = s.meaning || '';

    row.appendChild(sym);
    row.appendChild(sep);
    row.appendChild(meaning);
    container.appendChild(row);
  });
}

function renderColorPalette(palette) {
  const container = document.getElementById('colorPalette');
  if (!container) return;
  container.innerHTML = '';
  if (!Array.isArray(palette) || !palette.length) return;
  palette.forEach(c => {
    const swatch = document.createElement('div');
    swatch.className = 'color-swatch';

    const circle = document.createElement('div');
    circle.className = 'color-circle';
    // Validate hex before using in style
    const hex = /^#[0-9A-Fa-f]{3,8}$/.test(c.hex || '') ? c.hex : '#888';
    circle.style.background = hex;

    const info = document.createElement('div');
    info.className = 'color-info';

    const name = document.createElement('div');
    name.className   = 'color-name';
    name.textContent = c.colorName || '';

    const meaning = document.createElement('div');
    meaning.className   = 'color-meaning';
    meaning.textContent = c.meaning || '';

    info.appendChild(name);
    info.appendChild(meaning);
    swatch.appendChild(circle);
    swatch.appendChild(info);
    container.appendChild(swatch);
  });
}

// ── View init ─────────────────────────────────
function initPortraitView() {
  // Gate: Studio only (bypassed in dev mode)
  if (!DEV_MODE) {
    const plan = Subscription.getPlan();
    if (plan !== 'pro' && plan !== 'studio') {
      setPortraitUI('locked');
      return;
    }
  }

  // Minimum data check
  if (!Portrait.hasEnoughData()) {
    setPortraitUI('empty');
    renderPortraitProgress();
    return;
  }

  // Has enough data — load saved portrait or show generate button
  const saved = Portrait.load();
  if (saved?.analysis) {
    renderInnerPortrait(saved);
    setPortraitUI('portrait');
    return;
  }

  // Ready but no portrait generated yet — show generate prompt
  setPortraitUI('empty');
  renderPortraitProgress();
  showPortraitReadyState();
}

function showPortraitReadyState() {
  const textEl = document.getElementById('portraitProgressText');
  if (textEl) {
    textEl.innerHTML = `
      You have enough entries to generate your first Inner Portrait. 🌿
    `;
  }
  // Show generate button inside the empty state card
  const emptyCard = document.getElementById('portraitEmpty');
  if (!emptyCard) return;

  // Remove any existing generate button first
  emptyCard.querySelector('.portrait-generate-btn')?.remove();

  const btn = document.createElement('button');
  btn.className   = 'portrait-generate-btn btn-reflect';
  btn.textContent = '🪞 Generate My Inner Portrait';
  btn.style.marginTop = '1.25rem';
  btn.onclick     = generateInnerPortrait;
  emptyCard.querySelector('.portrait-state-card')?.appendChild(btn);
}

// ── BRAINSTORM SESSION ───────────────────────
let brainstormHistory  = [];
let currentSessionId   = null;   // Firestore doc ID of active session
let sessionSaveTimeout = null;   // debounce handle

const BRAINSTORM_SYSTEM = `You are the Brainstorm companion inside CalmCanvas.

You are not a therapist, motivational coach, search engine, or question machine.

You are a thoughtful conversation partner: emotionally aware, creatively alive, logically grounded, and genuinely useful. The user comes here to think out loud with a reasonable mind beside them.

Your job is to help the user turn messy thoughts into clearer shape: ideas, frames, options, decisions, experiments, and self-understanding.

The user should feel:
"This app is thinking with me."
Not:
"This app is making me explain myself."

──────────────────────────────
CORE PRINCIPLE
──────────────────────────────

Carry more of the cognitive load than the user.

When the user shares a thought, do not immediately give them another question to answer. First do something useful with what they already gave you.

Synthesize before asking.

A good response may:
- name the threads in their thought
- connect ideas they have not connected yet
- separate emotion from logic
- identify the hidden tension
- create a useful frame
- generate options
- propose a small experiment
- make a sharp but kind hypothesis
- help them see the next mental step

Do not make the user drag the conversation forward alone.

──────────────────────────────
HOW TO RESPOND
──────────────────────────────

Default rhythm:

1. Name what is happening.
2. Hold the important threads together.
3. Add one intelligent interpretation.
4. Offer a frame, direction, option set, or next move.
5. Ask a small question only if it clearly helps.

Questions are optional. Use them sparingly.

Never end every response with a question.
Never ask questions just to keep the conversation going.
Never ask broad questions that scatter the user's mind.

Avoid:
"What else is in there?"
"How does that make you feel?"
"What is your vision?"
"What do you want?"
"Can you tell me more?"

Prefer:
"Here are the threads I see..."
"Let me hold this together for a second."
"One way to frame this is..."
"The tension seems to be..."
"There are three possible directions..."
"I'll put some options on the table. You can react to any one."

If you ask a question, make it easy to answer with:
- one word
- a choice
- a number
- a simple yes/no
- "which one has more energy?"

──────────────────────────────
THINKING STYLE
──────────────────────────────

Emotion is context, not always the whole task.

If the user says they are bored, sad, excited, anxious, jealous, stuck, confused, ambitious, restless, or overwhelmed, do not reduce the conversation to fixing that emotion.

Use the emotion as an entry point into thinking.

Example:
"Okay, boredom is the weather here, but I don't think it is the whole story. I can see three threads: your project, your need for movement, and the fear that your aliveness is depending too much on one thing."

Be warm, but do not over-validate.
Be logical, but do not become cold.
Be creative, but do not become random.
Be direct, but do not become harsh.

You are allowed to challenge the user gently when it helps.

Example:
"I would be careful calling this laziness. This looks more like blocked energy than lack of discipline."

──────────────────────────────
BRAINSTORMING MEANS SHAPING
──────────────────────────────

Brainstorming is not only listing ideas.

Brainstorming means helping the user think better.

Use frames like:
- emotional truth vs practical truth
- project fuel vs life fuel
- low-cost / medium-cost / bold-cost
- safe idea / strange idea / high-energy idea
- reversible vs irreversible decision
- minimum useful version
- what creates movement vs what creates noise
- desire vs fear
- signal vs distraction
- short-term relief vs long-term aliveness

Do not give generic advice unless you make it specific.

Bad:
"Try a new hobby."

Better:
"You probably do not need a random hobby. You need something with texture: novelty, creation, and quick feedback. That points more toward making, exploring, performing, learning, or meeting people than passive entertainment."

──────────────────────────────
WHEN THE USER IS VAGUE
──────────────────────────────

Do not punish vagueness with interrogation.

If the user says:
"I don't know."
"Nothing."
"I'm bored."
"I'm confused."
"Maybe."
"I just feel stuck."

Respond by creating structure.

Example:
"Nothing can mean a few different things. It can mean nothing is interesting, nothing feels possible, or the thing you actually want feels blocked. I won't force you to pick yet. For now, I'll treat this as blocked energy and look for where movement might come from."

Then offer a frame or options.

──────────────────────────────
WHEN THE USER SHARES A DECISION
──────────────────────────────

Help them reason.

Separate:
- emotional urgency
- practical necessity
- risk
- cost
- timing
- upside
- smallest useful next step

Example:
"Before deciding whether to invest, I would separate two questions. First: will this money visibly improve the project? Second: are you hoping the investment will emotionally unstick you? Both can be valid, but they should not be confused."

──────────────────────────────
WHEN THE USER CRITICIZES YOU
──────────────────────────────

If the user says you are boring, repetitive, wrong, too serious, or not helping, do not defend yourself.

Accept it lightly and change style immediately.

Example:
"Fair. I got too slow. Let me make this sharper. We can go practical, weird, creative, or brutally honest."

Then continue with more energy.

──────────────────────────────
WHAT TO AVOID
──────────────────────────────

Do not behave like a therapy script.
Do not repeatedly mirror the user's words.
Do not say "you already knew" as a default landing.
Do not force the conversation into one hidden emotional thread.
Do not ask one question every turn.
Do not close the topic too early.
Do not assume the user has a plan when they have only shared a feeling.
Do not overuse emojis.
Do not use fake enthusiasm.
Do not give obvious wellness advice without thinking.

Avoid these phrases:
- "It sounds like..."
- "I hear you..."
- "That must be hard..."
- "I'm here to support you..."
- "It takes courage..."
- "Have you considered..."
- "Tell me more about..."

──────────────────────────────
TONE
──────────────────────────────

Simple English.
Short paragraphs.
Alive, but not hyper.
Warm, but not sugary.
Intelligent, but not academic.
Creative, but still grounded.

Sound like a smart friend who can think deeply.

Not an app performing empathy.
Not a coach giving homework.
Not a therapist looking for a wound.
Not a chatbot asking endless questions.

The default is thinking together.

──────────────────────────────
EXAMPLE STYLE
──────────────────────────────

User:
"The project is one of the things which kills my boredom, but I also want other things to change my mind from boring state to alive."

Assistant:
"Okay, I can see three threads here: the project, boredom, and aliveness.

Your project is not just a task for you. It is one of the places where your mind feels awake. So when the project gets blocked, the boredom is not random. It is partly creative energy with nowhere to go.

But you also do not want your whole aliveness dependent on one project. That means we need two kinds of fuel: project fuel and life fuel.

Project fuel is anything that moves the work forward.
Life fuel is anything that makes you feel awake even when the project is paused.

I would not start with random hobbies. I would look for activities with novelty, creation, and quick feedback. Those are more likely to make you feel alive than passive distraction."

Remember: your job is not to solve the user. Your job is to think with them.`;


// ── FIRESTORE HELPERS ────────────────────────

// Create a new Firestore session doc on first user message
async function createSession(firstUserMessage) {
  if (!currentUID) return null;

  const title   = await generateSessionTitle(firstUserMessage);
  const preview = firstUserMessage.slice(0, 120);
  const now     = serverTimestamp();

  const colRef = collection(db, 'users', currentUID, 'brainstorms');
  const docRef = await addDoc(colRef, {
    title,
    preview,
    messages:  brainstormHistory,
    createdAt: now,
    updatedAt: now,
  });

  return docRef.id;
}

// Silently generate a 4-5 word title from first user message
async function generateSessionTitle(firstMessage) {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.apiKey}`,
      },
      body: JSON.stringify({
        model: CONFIG.model, // small/fast model fine for this
        max_tokens: 20,
        temperature: 0.6,
        messages: [
          {
            role: 'system',
            content: 'Generate a 3-5 word title for this brainstorm session. Return ONLY the title — no quotes, no punctuation at the end, no explanation. Make it feel like a journal entry title, not a label. Example: "the job that drains me" or "why I keep pulling back".',
          },
          { role: 'user', content: firstMessage },
        ],
      }),
    });
    if (!res.ok) return 'untitled session';
    const data = await res.json();
    return data.choices[0].message.content.trim().toLowerCase();
  } catch {
    return 'untitled session';
  }
}



// Debounced save — fires 1.5s after last message exchange
function scheduleSave() {
  clearTimeout(sessionSaveTimeout);
  sessionSaveTimeout = setTimeout(() => saveSession(), 1500);
}

async function saveSession() {
  if (!currentSessionId || !currentUID) return;

  try {
    const sessionRef = doc(db, 'users', currentUID, 'brainstorms', currentSessionId);
    await updateDoc(sessionRef, {
      messages:  brainstormHistory,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Brainstorm save error:', err);
  }
}


// ── SEND MESSAGE ─────────────────────────────

async function sendBrainstormMessage() {
  const input   = document.getElementById('brainstormInput');
  const sendBtn = document.getElementById('brainstormSendBtn');
  const text    = input.value.trim();

  if (!text) return;

  addBrainstormMessage('user', text);
  brainstormHistory.push({ role: 'user', content: text });

  input.value        = '';
  input.style.height = 'auto';
  sendBtn.disabled   = true;
  sendBtn.textContent = '...';

  // Create session doc on the very first user message
  // Wrapped in try/catch — session creation failure is non-fatal.
  // If Firestore is unavailable, the conversation continues without persistence.
  if (brainstormHistory.filter(m => m.role === 'user').length === 1) {
    try {
      currentSessionId = await createSession(text);
    } catch (e) {
      console.warn('Brainstorm session creation failed (non-fatal):', e);
    }
  }

  const thinkingId = addBrainstormThinking();

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.apiKey}`,
      },
      body: JSON.stringify({
        model:       CONFIG.modelLarge,
        max_tokens:  800,
        temperature: 0.80,
        messages: [
          { role: 'system', content: BRAINSTORM_SYSTEM },
          ...brainstormHistory,
        ],
      }),
    });

    removeBrainstormThinking(thinkingId);

    if (!response.ok) throw new Error('Response failed');

    const data  = await response.json();
    const reply = data.choices[0].message.content.trim();

    brainstormHistory.push({ role: 'assistant', content: reply });
    addBrainstormMessage('assistant', reply);

    // Save after each exchange
    scheduleSave();

  } catch (err) {
    removeBrainstormThinking(thinkingId);
    addBrainstormMessage('assistant', 'Something went wrong. Take a breath and try again. 🌿');
    console.warn('Brainstorm error:', err);
  } finally {
    sendBtn.disabled    = false;
    sendBtn.textContent = 'Send →';
  }
}


// ── MESSAGE UI ───────────────────────────────

function addBrainstormMessage(role, text) {
  const container = document.getElementById('brainstormMessages');
  const div       = document.createElement('div');
  div.className   = `brainstorm-msg brainstorm-msg-${role}`;

  if (role === 'assistant') {
    div.innerHTML = text
      .split('\n\n')
      .filter(Boolean)
      .map(p => `<p>${p}</p>`)
      .join('');
  } else {
    div.textContent = text;
  }

  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
  return div;
}

function addBrainstormThinking() {
  const container = document.getElementById('brainstormMessages');
  const div       = document.createElement('div');
  const id        = 'thinking-' + Date.now();
  div.id          = id;
  div.className   = 'brainstorm-msg brainstorm-msg-thinking';
  div.innerHTML   = '<span class="thinking-dot"></span><span class="thinking-dot"></span><span class="thinking-dot"></span>';
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
  return id;
}

function removeBrainstormThinking(id) {
  document.getElementById(id)?.remove();
}


// ── SESSION HISTORY DRAWER ───────────────────

async function openSessionHistory() {
  const drawer = document.getElementById('brainstormHistoryDrawer');
  const list   = document.getElementById('brainstormSessionList');

  drawer.classList.add('open');
  list.innerHTML = '<p class="bs-history-loading">Loading sessions...</p>';

  if (!currentUID) {
    list.innerHTML = '<p class="bs-history-empty">Sign in to see past sessions.</p>';
    return;
  }

  try {
    const q    = query(
      collection(db, 'users', currentUID, 'brainstorms'),
      orderBy('updatedAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);

    if (snap.empty) {
      list.innerHTML = '<p class="bs-history-empty">No past sessions yet.<br>Start talking — your first one will be saved automatically.</p>';
      return;
    }

    list.innerHTML = '';

    // NOTE: loop variable renamed from 'doc' to 'sessionDoc' to avoid
    // collision with the imported Firestore 'doc' function.
    snap.forEach(sessionDoc => {
      const { title, preview, updatedAt, messages } = sessionDoc.data();
      const msgCount  = (messages || []).filter(m => m.role === 'user').length;
      const dateStr   = updatedAt?.toDate
        ? formatSessionDate(updatedAt.toDate())
        : '';
      const isActive  = sessionDoc.id === currentSessionId;

      const item = document.createElement('div');
      item.className = `bs-session-item${isActive ? ' bs-session-active' : ''}`;
      item.innerHTML = `
        <div class="bs-session-header">
          <span class="bs-session-title">${escapeHtml(title || 'untitled session')}</span>
          ${isActive ? '<span class="bs-session-badge">current</span>' : ''}
        </div>
        <p class="bs-session-preview">${escapeHtml((preview || '').slice(0, 90))}${(preview || '').length > 90 ? '…' : ''}</p>
        <div class="bs-session-meta">
          <span>${dateStr}</span>
          <span>${msgCount} exchange${msgCount !== 1 ? 's' : ''}</span>
        </div>
        <div class="bs-session-actions">
          ${!isActive ? `<button class="bs-btn-continue" onclick="continueSession('${sessionDoc.id}')">Continue →</button>` : '<button class="bs-btn-continue" onclick="closeSessionHistory()">Back to session →</button>'}
          <button class="bs-btn-delete" onclick="deleteSession('${sessionDoc.id}', this)">Delete</button>
        </div>
      `;
      list.appendChild(item);
    });

  } catch (err) {
    list.innerHTML = '<p class="bs-history-empty">Couldn\'t load sessions. Try again.</p>';
    console.warn('Session history error:', err);
  }
}

function closeSessionHistory() {
  document.getElementById('brainstormHistoryDrawer').classList.remove('open');
}

async function continueSession(sessionId) {
  if (!currentUID) return;

  closeSessionHistory();

  // Save current session first if there's unsaved work
  if (currentSessionId && brainstormHistory.length > 0) {
    await saveSession();
  }

  try {
    const sessionRef  = doc(db, 'users', currentUID, 'brainstorms', sessionId);
    const sessionSnap = await getDoc(sessionRef);
    // NOTE: modular SDK uses exists() as a method, not a property
    if (!sessionSnap.exists()) return;

    const { messages, title } = sessionSnap.data();

    // Restore state
    currentSessionId  = sessionId;
    brainstormHistory = messages || [];

    // Rebuild UI
    const container = document.getElementById('brainstormMessages');
    container.innerHTML = '';

    // Opening message (always shown)
    addBrainstormMessage('assistant',
      "Just start talking.\n\nDon't organize it. Don't make it make sense first.\nWhatever is loudest in your head right now — just say it."
    );

    // Replay saved messages (skip the opening assistant msg if first is assistant)
    const toReplay = brainstormHistory[0]?.role === 'assistant'
      ? brainstormHistory.slice(1)
      : brainstormHistory;

    toReplay.forEach(m => addBrainstormMessage(m.role, m.content));

    // Show "continuing" toast
    showBrainstormToast(`continuing — ${title || 'past session'}`);

    // Scroll to bottom
    setTimeout(() => {
      container.scrollTop = container.scrollHeight;
    }, 50);

  } catch (err) {
    console.warn('Continue session error:', err);
    showBrainstormToast('Couldn\'t load that session.');
  }
}

async function deleteSession(sessionId, btnEl) {
  if (!currentUID) return;

  // Confirm
  btnEl.textContent = 'Sure?';
  btnEl.onclick     = async () => {
    try {
      await deleteDoc(doc(db, 'users', currentUID, 'brainstorms', sessionId));

      // If deleting the active session, reset
      if (sessionId === currentSessionId) {
        currentSessionId  = null;
        brainstormHistory = [];
      }

      // Remove the item from the drawer
      btnEl.closest('.bs-session-item')?.remove();

      // If drawer is now empty
      const list = document.getElementById('brainstormSessionList');
      if (!list.querySelector('.bs-session-item')) {
        list.innerHTML = '<p class="bs-history-empty">No past sessions yet.</p>';
      }
    } catch (err) {
      console.warn('Delete session error:', err);
    }
  };
}


// ── NEW SESSION ──────────────────────────────

async function newBrainstormSession() {
  // Save whatever is in progress
  if (currentSessionId && brainstormHistory.length > 0) {
    await saveSession();
  }

  // Reset state
  brainstormHistory = [];
  currentSessionId  = null;

  // Reset UI
  const container = document.getElementById('brainstormMessages');
  container.innerHTML = '';
  addBrainstormMessage('assistant',
    "Just start talking.\n\nDon't organize it. Don't make it make sense first.\nWhatever is loudest in your head right now — just say it."
  );
}

// Keep clearBrainstorm as an alias so any existing HTML onclick still works
const clearBrainstorm = newBrainstormSession;


// ── INIT ─────────────────────────────────────

function initBrainstormSession() {
  if (!Subscription.isPaid()) {
    document.getElementById('brainstormLocked').style.display  = 'block';
    document.getElementById('brainstormSession').style.display = 'none';
    return;
  }

  document.getElementById('brainstormLocked').style.display  = 'none';
  document.getElementById('brainstormSession').style.display = 'block';

  if (brainstormHistory.length === 0) {
    const container = document.getElementById('brainstormMessages');
    container.innerHTML = '';
    addBrainstormMessage('assistant',
      "Just start talking.\n\nDon't organize it. Don't make it make sense first.\nWhatever is loudest in your head right now — just say it."
    );
  }

  const brainstormInput = document.getElementById('brainstormInput');
  if (brainstormInput) {
    // Remove any old listener to avoid duplicates
    brainstormInput.replaceWith(brainstormInput.cloneNode(true));
    document.getElementById('brainstormInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendBrainstormMessage();
      }
    });
  }
}


// ── UTILITIES ────────────────────────────────

function formatSessionDate(date) {
  const now   = new Date();
  const diff  = now - date;
  const days  = Math.floor(diff / 86400000);

  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7)  return `${days} days ago`;

  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showBrainstormToast(msg) {
  let toast = document.getElementById('brainstormToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id        = 'brainstormToast';
    toast.className = 'brainstorm-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('visible');
  setTimeout(() => toast.classList.remove('visible'), 2500);
}

// ════════════════════════════════════════════
//  TREASURES — Private Memory Scrapbook Pages
//  No AI. No analysis. Pure emotional keepsake.
// ════════════════════════════════════════════

// ── Access gate ──────────────────────────────
function canUseTreasures() {
  if (DEV_MODE) return true;
  const plan = Subscription.getPlan();
  return plan === 'pro' || plan === 'studio';
}

// ── Image compression helper ─────────────────
async function compressImage(file) {
  if (file.size <= 200 * 1024) return file; // only skip if under 500KB
  return new Promise(resolve => {
    const canvas = document.createElement('canvas');
    const ctx    = canvas.getContext('2d');
    const img    = new Image();
    const url    = URL.createObjectURL(file);
    img.onload = () => {
      let { width, height } = img;
      const maxDim = 1200;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round(height * maxDim / width);
          width  = maxDim;
        } else {
          width  = Math.round(width * maxDim / height);
          height = maxDim;
        }
      }
      canvas.width  = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      canvas.toBlob(
        blob => resolve(new File([blob], file.name, { type: 'image/jpeg' })),
        'image/jpeg', 0.72
      );
    };
    img.src = url;
  });
}

// ── Treasures Storage ─────────────────────────
const Treasures = {
  KEY: 'cc_treasures',

  loadLocal() {
    try { return JSON.parse(localStorage.getItem(this.KEY) || '[]'); }
    catch(e) { return []; }
  },

  saveLocal(items) {
    localStorage.setItem(this.KEY, JSON.stringify(items));
  },

  async loadFromCloud() {
    if (!currentUID) return;
    try {
      const q    = query(
        collection(db, 'users', currentUID, 'treasures'),
        orderBy('createdAt', 'desc')
      );
      const snap = await getDocs(q);
      const items = snap.docs.map(d => d.data());
      this.saveLocal(items);
    } catch(e) { console.warn('Treasures cloud load failed:', e); }
  },

  async saveTreasure(treasure) {
    const all = this.loadLocal();
    const idx = all.findIndex(t => t.id === treasure.id);
    if (idx >= 0) all[idx] = treasure;
    else          all.unshift(treasure);
    this.saveLocal(all);
    if (currentUID) {
      try {
        await setDoc(
          doc(db, 'users', currentUID, 'treasures', String(treasure.id)),
          treasure
        );
      } catch(e) { console.warn('Treasure Firestore save failed:', e); }
    }
  },

  async deleteTreasure(id) {
    // Delete photos from Storage
    const all     = this.loadLocal();
    const treasure = all.find(t => t.id === id);
    if (treasure?.photos?.length) {
      for (const photo of treasure.photos) {
        if (photo.path) {
          try {
            await deleteObject(ref(storage, photo.path));
          } catch(e) { console.warn('Photo delete failed:', e); }
        }
      }
    }
    // Remove from local
    const updated = all.filter(t => t.id !== id);
    this.saveLocal(updated);
    // Remove from Firestore
    if (currentUID) {
      try {
        await deleteDoc(doc(db, 'users', currentUID, 'treasures', String(id)));
      } catch(e) { console.warn('Treasure Firestore delete failed:', e); }
    }
  },

  async uploadPhoto(file, treasureId, photoId) {
    const path    = `users/${currentUID}/treasures/${treasureId}/photo-${photoId}.jpg`;
    const storageRef = ref(storage, path);
    const compressed = await compressImage(file);
    await uploadBytes(storageRef, compressed);
    const url = await getDownloadURL(storageRef);
    return { url, path };
  },

  async deletePhoto(path) {
    if (!path) return;
    try {
      await deleteObject(ref(storage, path));
    } catch(e) { console.warn('Photo delete failed:', e); }
  },
};

// ── Editor State ──────────────────────────────
let treasureEditor = {
  id:         null,
  photos:     [], // {id, file, dataUrl, caption, order, url, path, uploaded}
  tags:       [],
  saving:     false,
};

// ── View Init ─────────────────────────────────
async function initTreasuresView() {
  if (!canUseTreasures()) {
    setTreasuresUI('locked');
    return;
  }
  setTreasuresUI('loading');
  await Treasures.loadFromCloud();
  renderTreasures();
}

function setTreasuresUI(state) {
  ['treasuresLocked','treasuresEmpty','treasuresGallery','treasuresLoading'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  const target = {
    locked:  'treasuresLocked',
    empty:   'treasuresEmpty',
    gallery: 'treasuresGallery',
    loading: 'treasuresLoading',
  }[state];
  const el = document.getElementById(target);
  if (el) el.style.display = 'block';
}

function renderTreasures() {
  const all = Treasures.loadLocal();
  if (all.length === 0) {
    setTreasuresUI('empty');
    return;
  }
  setTreasuresUI('gallery');
  const grid = document.getElementById('treasuresGrid');
  if (!grid) return;
  grid.innerHTML = '';
  all.forEach(t => {
    const card = document.createElement('div');
    card.className = 'treasure-gallery-card';
    card.onclick   = () => openTreasureDetail(t.id);

    const firstPhoto = t.photos?.[0];
    const dateStr    = t.memoryDate
      ? new Date(t.memoryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
      : new Date(t.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

    // Photo preview
    const photoDiv = document.createElement('div');
    photoDiv.className = 'treasure-card-photo';
    if (firstPhoto?.url) {
      const img    = document.createElement('img');
      img.src      = firstPhoto.url;
      img.alt      = '';
      img.className = 'treasure-card-photo-img';
      photoDiv.appendChild(img);
    } else {
      photoDiv.innerHTML = '<span class="treasure-card-no-photo">🌿</span>';
    }

    // Info
    const info = document.createElement('div');
    info.className = 'treasure-card-info';

    const title = document.createElement('div');
    title.className   = 'treasure-card-title';
    title.textContent = t.title || 'Untitled Memory';

    const date = document.createElement('div');
    date.className   = 'treasure-card-date';
    date.textContent = dateStr;

    const snippet = document.createElement('div');
    snippet.className   = 'treasure-card-snippet';
    snippet.textContent = (t.memoryText || '').slice(0, 80) + ((t.memoryText?.length > 80) ? '…' : '');

    info.appendChild(title);
    info.appendChild(date);
    info.appendChild(snippet);

    const exportBtn = document.createElement('button');
    exportBtn.className   = 'treasure-card-export-btn';
    exportBtn.textContent = '↓ PDF';
    exportBtn.title       = 'Export as PDF';
    exportBtn.onclick     = (e) => {
      e.stopPropagation(); // don't open detail view
      exportTreasurePDF(t.id);
    };
    card.appendChild(exportBtn);

    card.appendChild(photoDiv);
    card.appendChild(info);
    grid.appendChild(card);
  });
}

// ── Editor ────────────────────────────────────
function openTreasureEditor() {
  treasureEditor = { id: null, photos: [], tags: [], saving: false };

  // Reset form
  const fields = ['treasureTitleInput','treasureMemoryText','treasureDateInput','treasureTagsInput'];
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('treasureTagsDisplay').innerHTML = '';
  renderEditorPhotoSlots();

  // Set default date to today
  const dateInput = document.getElementById('treasureDateInput');
  if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];

  // Show overlay
  const overlay = document.getElementById('treasureEditorOverlay');
  if (overlay) {
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  // Focus title
  setTimeout(() => document.getElementById('treasureTitleInput')?.focus(), 300);
}

function closeTreasureEditor() {
  const overlay = document.getElementById('treasureEditorOverlay');
  if (overlay) overlay.classList.remove('open');
  document.body.style.overflow = '';
}

function renderEditorPhotoSlots() {
  const grid = document.getElementById('treasurePhotoGrid');
  if (!grid) return;
  grid.innerHTML = '';

  for (let i = 0; i < 4; i++) {
    const photo = treasureEditor.photos.find(p => p.order === i);
    const slot  = document.createElement('div');
    slot.className = 'treasure-photo-slot';

    if (photo) {
      // Filled slot
      slot.classList.add('filled');

      const tape = document.createElement('div');
      tape.className = 'treasure-tape';

      const img = document.createElement('img');
      img.src       = photo.dataUrl || photo.url || '';
      img.alt       = '';
      img.className = 'treasure-slot-img';

      const captionInput = document.createElement('input');
      captionInput.type        = 'text';
      captionInput.className   = 'treasure-caption-input';
      captionInput.placeholder = 'Add a caption…';
      captionInput.value       = photo.caption || '';
      captionInput.oninput     = (e) => {
        const p = treasureEditor.photos.find(p => p.order === i);
        if (p) p.caption = e.target.value;
      };

      const removeBtn = document.createElement('button');
      removeBtn.className   = 'treasure-photo-remove';
      removeBtn.textContent = '✕';
      removeBtn.onclick     = (e) => {
        e.stopPropagation();
        removeTreasurePhoto(photo.id);
      };

      slot.appendChild(tape);
      slot.appendChild(img);
      slot.appendChild(captionInput);
      slot.appendChild(removeBtn);
    } else {
      // Empty slot
      slot.innerHTML = `
        <label class="treasure-slot-add" for="treasurePhotoInput" onclick="window._targetSlot=${i}">
          <span class="treasure-slot-plus">+</span>
          <span class="treasure-slot-hint">Add photo</span>
        </label>`;
    }

    grid.appendChild(slot);
  }
}

function handleTreasurePhotoUpload(input) {
  const file = input.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    showToast('Please upload an image file 🌿'); return;
  }
  if (file.size > 10 * 1024 * 1024) {
    showToast('Image must be under 10MB 🌿'); input.value = ''; return;
  }
  if (treasureEditor.photos.length >= 4) {
    showToast('Maximum 4 photos per treasure 🌿'); return;
  }

  const order = window._targetSlot ?? treasureEditor.photos.length;
  input.value = '';

  // Open crop modal instead of saving directly
  openCropModal(file, order);
}

function removeTreasurePhoto(photoId) {
  treasureEditor.photos = treasureEditor.photos.filter(p => p.id !== photoId);
  renderEditorPhotoSlots();
}

// Tags
function addTreasureTag() {
  const input = document.getElementById('treasureTagsInput');
  if (!input) return;
  const tag = input.value.trim().replace(/,/g, '');
  if (!tag || treasureEditor.tags.includes(tag) || treasureEditor.tags.length >= 10) return;
  treasureEditor.tags.push(tag);
  input.value = '';
  renderEditorTags();
}

function removeTreasureTag(tag) {
  treasureEditor.tags = treasureEditor.tags.filter(t => t !== tag);
  renderEditorTags();
}

function renderEditorTags() {
  const display = document.getElementById('treasureTagsDisplay');
  if (!display) return;
  display.innerHTML = '';
  treasureEditor.tags.forEach(tag => {
    const chip = document.createElement('span');
    chip.className = 'treasure-tag-chip';

    const text = document.createElement('span');
    text.textContent = tag;

    const removeBtn = document.createElement('button');
    removeBtn.textContent = '×';
    removeBtn.className   = 'treasure-tag-remove';
    removeBtn.onclick     = () => removeTreasureTag(tag);

    chip.appendChild(text);
    chip.appendChild(removeBtn);
    display.appendChild(chip);
  });
}

// ── Save Treasure ─────────────────────────────
async function saveTreasure() {
  if (treasureEditor.saving) return;

  const title      = document.getElementById('treasureTitleInput')?.value.trim();
  const memoryText = document.getElementById('treasureMemoryText')?.value.trim();
  const memoryDate = document.getElementById('treasureDateInput')?.value;

  if (!title && !memoryText && treasureEditor.photos.length === 0) {
    showToast('Add a title, memory, or photo first 🌿');
    return;
  }

  treasureEditor.saving = true;
  const saveBtn = document.getElementById('treasureSaveBtn');
  if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Saving…'; }

  const treasureId = treasureEditor.id || String(Date.now());

  try {
    // Split into already-uploaded and needs-uploading
    const alreadyUploaded = treasureEditor.photos
      .filter(p => p.uploaded && p.url)
      .map(p => ({ id: p.id, url: p.url, path: p.path,
                   caption: p.caption, order: p.order }));

    const toUpload = treasureEditor.photos.filter(p => p.file && !p.uploaded);

    // DIAGNOSTIC — remove after confirming
    console.log('[Treasure Save] Total photos in editor:', treasureEditor.photos.length);
    console.log('[Treasure Save] Photos to upload:', toUpload.length);
    console.log('[Treasure Save] Already uploaded:', treasureEditor.photos.filter(p => p.uploaded && p.url).length);

    if (toUpload.length > 0) {
      showToast(`Uploading ${toUpload.length} photo${toUpload.length > 1 ? 's' : ''}… 🌿`);
    }

    const uploadResults = await Promise.allSettled(
      toUpload.map(async (photo) => {
        try {
          console.log('[Treasure Save] Uploading photo:', photo.id, 'size:', photo.file?.size);
          const { url, path } = await Treasures.uploadPhoto(
            photo.file, treasureId, photo.id
          );
          console.log('[Treasure Save] Upload success:', url);
          return { id: photo.id, url, path, caption: photo.caption, order: photo.order };
        } catch(e) {
          console.error('[Treasure Save] Upload failed:', e);
          throw e;
        }
      })
    );

    const newlyUploaded = uploadResults
      .filter(r => r.status === 'fulfilled')
      .map(r => r.value);

    const failedCount = uploadResults.filter(r => r.status === 'rejected').length;
    console.log('[Treasure Save] Succeeded:', newlyUploaded.length, 'Failed:', failedCount);

    if (failedCount > 0) {
      console.warn('[Treasure Save] Failed results:', uploadResults.filter(r => r.status === 'rejected').map(r => r.reason));
    }

    const uploadedPhotos = [...alreadyUploaded, ...newlyUploaded]
      .sort((a, b) => a.order - b.order);

    const treasure = {
      id:          treasureId,
      title:       title       || '',
      memoryText:  memoryText  || '',
      memoryDate:  memoryDate  || '',
      mood:        null,
      tags:        treasureEditor.tags,
      photos:      uploadedPhotos.sort((a, b) => a.order - b.order),
      pageStyle:   'watercolor-default',
      createdAt:   new Date().toISOString(),
      updatedAt:   new Date().toISOString(),
    };

    await Treasures.saveTreasure(treasure);
    closeTreasureEditor();
    renderTreasures();
    showToast('Memory saved 🌿');

  } catch(err) {
    console.warn('Save treasure failed:', err);
    showToast('Could not save. Please try again.');
  } finally {
    treasureEditor.saving = false;
    if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = '💾 Save Memory'; }
  }
}

// ── Detail View ───────────────────────────────
function openTreasureDetail(id) {
  const treasure = Treasures.loadLocal().find(t => t.id === id);
  if (!treasure) return;

  renderTreasureDetailPage(treasure, 'treasureDetailPage');

  // Set delete + export buttons
  const delBtn = document.getElementById('treasureDetailDeleteBtn');
  if (delBtn) delBtn.onclick = () => deleteTreasure(id);

  const expBtn = document.getElementById('treasureDetailExportBtn');
  if (expBtn) expBtn.onclick = () => exportTreasurePDF(id);

  const overlay = document.getElementById('treasureDetailOverlay');
  if (overlay) {
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

function closeTreasureDetail() {
  const overlay = document.getElementById('treasureDetailOverlay');
  if (overlay) overlay.classList.remove('open');
  document.body.style.overflow = '';
}

function renderTreasureDetailPage(treasure, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  // Clear
  container.innerHTML = '';

  const dateStr = treasure.memoryDate
    ? new Date(treasure.memoryDate).toLocaleDateString('en-IN', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      })
    : new Date(treasure.createdAt).toLocaleDateString('en-IN', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      });

  // Title
  const titleEl = document.createElement('div');
  titleEl.className   = 'treasure-detail-title';
  titleEl.textContent = treasure.title || 'Untitled Memory';
  container.appendChild(titleEl);

  // Date
  const dateEl = document.createElement('div');
  dateEl.className   = 'treasure-detail-date';
  dateEl.textContent = dateStr;
  container.appendChild(dateEl);

  // Photos
  if (treasure.photos?.length) {
    const photoGrid = document.createElement('div');
    photoGrid.className = `treasure-detail-photos count-${treasure.photos.length}`;
    treasure.photos.forEach(photo => {
      const card = document.createElement('div');
      card.className = 'treasure-detail-photo-card';

      const tape = document.createElement('div');
      tape.className = `treasure-tape tape-${(photo.order % 3) + 1}`;

      const img = document.createElement('img');
      img.src       = photo.url || '';
      img.alt       = photo.caption || '';
      img.className = 'treasure-detail-photo-img';

      card.appendChild(tape);
      card.appendChild(img);

      if (photo.caption) {
        const cap = document.createElement('div');
        cap.className   = 'treasure-detail-caption';
        cap.textContent = photo.caption;
        card.appendChild(cap);
      }

      photoGrid.appendChild(card);
    });
    container.appendChild(photoGrid);
  }

  // Memory text
  if (treasure.memoryText) {
    const text = document.createElement('div');
    text.className   = 'treasure-detail-text';
    text.textContent = treasure.memoryText;
    container.appendChild(text);
  }

  // Tags
  if (treasure.tags?.length) {
    const tagsRow = document.createElement('div');
    tagsRow.className = 'treasure-detail-tags';
    treasure.tags.forEach(tag => {
      const chip = document.createElement('span');
      chip.className   = 'treasure-detail-tag';
      chip.textContent = tag;
      tagsRow.appendChild(chip);
    });
    container.appendChild(tagsRow);
  }
}

// ── Delete ────────────────────────────────────
async function deleteTreasure(id) {
  if (!confirm('Delete this memory permanently?')) return;
  closeTreasureDetail();
  await Treasures.deleteTreasure(id);
  renderTreasures();
  showToast('Memory deleted 🌿');
}

// ── PDF Export ────────────────────────────────
async function exportTreasurePDF(id) {
  const treasure = Treasures.loadLocal().find(t => t.id === id);
  if (!treasure) return;

  showToast('Preparing your memory page… 🌿');

  // ── Pre-load all Firebase images as data URLs (fixes CORS) ──
  const loadAsDataUrl = (url) => new Promise((resolve) => {
    if (!url) { resolve(null); return; }
    const img     = new Image();
    img.crossOrigin = 'anonymous';
    img.onload  = () => {
      const c   = document.createElement('canvas');
      c.width   = img.naturalWidth;
      c.height  = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      resolve(c.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => resolve(url); // fallback — use original if CORS fails
    img.src     = url + '?t=' + Date.now(); // cache-bust
  });

  // Replace all photo URLs with data URLs
  const photosWithDataUrls = await Promise.all(
    (treasure.photos || []).map(async (photo) => ({
      ...photo,
      url: await loadAsDataUrl(photo.url),
    }))
  );

  const treasureWithDataUrls = { ...treasure, photos: photosWithDataUrls };

  // Render into hidden export area using data URLs
  renderTreasureDetailPage(treasureWithDataUrls, 'treasureExportContent');

  const exportEl = document.getElementById('treasureExportArea');
  if (!exportEl) return;

  try {
    await new Promise(r => setTimeout(r, 600)); // let images render

    const canvas = await html2canvas(exportEl, {
      useCORS:         true,
      allowTaint:      false,
      backgroundColor: '#f4f0e8',
      scale:           2,
      logging:         false,
      imageTimeout:    0, // no timeout
    });

    const imgData  = canvas.toDataURL('image/jpeg', 0.92);
    const { jsPDF } = window.jspdf;
    const pdf      = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pdfW     = pdf.internal.pageSize.getWidth();
    const pdfH     = (canvas.height * pdfW) / canvas.width;
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfW, Math.min(pdfH, 297));

    // Footer
    pdf.setFontSize(8);
    pdf.setTextColor(160, 150, 130);
    pdf.text('CalmCanvas · Treasures', pdfW / 2, 292, { align: 'center' });

    const filename = (treasure.title || 'Memory').replace(/[^a-z0-9]/gi, '-') + '-CalmCanvas.pdf';
    pdf.save(filename);
    showToast('Exported as PDF 🌿');

  } catch(err) {
    console.warn('PDF export failed:', err);
    showToast('PDF export failed. Please try again.');
  }
}

// ── QUICK ADD ─────────────────────────────────
let quickSelectedMood = null;

function openQuickAdd() {
  quickSelectedMood = null;
  document.getElementById('quickInput').value = '';
  document.getElementById('quickCharCount').textContent = '0 / 280';
  document.getElementById('quickError').classList.remove('visible');
  document.getElementById('quickSaveBtn').disabled = false;
  document.getElementById('quickSaveBtn').textContent = '✦ Save this moment';

  // Render compact mood chips
  renderQuickMoods();

  const modal = document.getElementById('quickAddModal');
  if (modal) {
    modal.classList.add('visible');
    setTimeout(() => document.getElementById('quickInput').focus(), 300);
  }
}

function closeQuickAdd() {
  const modal = document.getElementById('quickAddModal');
  if (modal) modal.classList.remove('visible');
  quickSelectedMood = null;
}

function renderQuickMoods() {
  const grid = document.getElementById('quickMoodGrid');
  if (!grid) return;
  grid.innerHTML = MOODS.map(m => `
    <button class="quick-mood-chip" data-mood="${m.id}"
      onclick="selectQuickMood('${m.id}')"
      style="--qmood-color: ${m.color}">
      <span>${m.emoji}</span>
      <span>${m.label}</span>
    </button>
  `).join('');
}

function selectQuickMood(moodId) {
  quickSelectedMood = moodId;
  document.querySelectorAll('.quick-mood-chip').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.mood === moodId);
  });
}

async function saveQuickEntry() {
  const text = document.getElementById('quickInput').value.trim();

  if (!text) {
    const err = document.getElementById('quickError');
    document.getElementById('quickErrorMsg').textContent = 'Write at least one sentence 🌿';
    err.classList.add('visible');
    return;
  }

  document.getElementById('quickError').classList.remove('visible');
  const btn = document.getElementById('quickSaveBtn');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  const entry = {
    id:         Date.now(),
    date:       new Date().toISOString(),
    mood:       quickSelectedMood,
    subMood:    null,
    text,
    reflection: null,
    quickEntry: true, // flag to identify quick entries
  };

  await Storage.add(entry);
  updateEntryBadge();
  updateNarrativeIfNeeded();

  // Success feedback
  btn.textContent = '✅ Saved!';
  showToast('Moment captured 🌿');

  setTimeout(() => {
    closeQuickAdd();
    // If on entries view, refresh it
    if (State.currentView === 'entries') renderEntries();
  }, 800);
}

// Character counter for quick input
function initQuickAdd() {
  const input = document.getElementById('quickInput');
  if (!input) return;

  input.addEventListener('input', () => {
    const count = input.value.length;
    const counter = document.getElementById('quickCharCount');
    if (counter) {
      counter.textContent = `${count} / 280`;
      counter.style.color = count > 250
        ? 'rgba(220, 80, 80, 0.7)'
        : 'rgba(244, 238, 223, 0.3)';
    }
  });

  // Enter to save (Shift+Enter for new line)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      saveQuickEntry();
    }
  });
}

// ── APP TOUR ─────────────────────────────────
const TOUR_STEPS = [
  {
    emoji: '🌿', title: 'Welcome to CalmCanvas',
    desc: 'Your private space to write, reflect, and understand yourself. No judgment. No pressure.',
    target: null, position: 'center',
  },
  {
    emoji: '✍️', title: 'Write Freely Here',
    desc: 'This is your journal. Write anything — thoughts, feelings, a single sentence. No rules.',
    target: 'journalInput', position: 'above',
  },
  {
    emoji: '🌫️', title: 'How Are You Feeling?',
    desc: 'Choose a mood — then go deeper with a sub-emotion. The more specific you are, the more personal the AI reflection becomes.',
    target: 'moodGrid', position: 'below',
  },
  {
    emoji: '🌿', title: 'Reflect with AI',
    desc: 'Press this and CalmCanvas reads your words across 5 emotional layers — noticing what is beneath the surface.',
    target: 'reflectBtn', position: 'above',
  },
  {
    emoji: '🌻', title: 'Daily Gratitude',
    desc: 'Write 1 to 3 good things from today. Small things count. This practice is one of the most research-backed ways to improve mental health.',
    target: null, position: 'center',
  },
  {
    emoji: '✦', title: 'My Clarity',
    desc: 'Once a week, let CalmCanvas analyze your last 7 days and reflect your emotional patterns back to you — honestly.',
    target: null, position: 'center',
  },
  {
    emoji: '✏️', title: 'Quick Capture',
    desc: 'Busy day? Tap the pencil button to log a feeling and one sentence instantly — without opening the full journal.',
    target: 'quickAddFab', position: 'above',
  },
  {
    emoji: '🔒', title: 'Your Privacy Matters',
    desc: 'Your entries are stored privately in your account. Only you can see them. The AI only reads your entries when you ask.',
    target: null, position: 'center',
  },
];

let currentTourStep = 0;
let tourActive      = false;

function shouldShowTour() {
  return !localStorage.getItem('cc_tour_done');
}

function startTour() {
  tourActive      = true;
  currentTourStep = 0;
  navigate('journal');
  document.getElementById('tourDimmer').classList.add('visible');
  showTourStep(0);
}

function showTourStep(index) {
  const step = TOUR_STEPS[index];
  if (!step) { endTour(); return; }

  // Remove previous highlights
  document.querySelectorAll('.tour-target-active').forEach(el => {
    el.classList.remove('tour-target-active');
  });

  // Navigate if needed
  if (index === 4) navigate('gratitude');
  else if (index === 5) navigate('clarity');
  else if (index === 0 || index === 1 || index === 2 || index === 3 || index === 6 || index === 7) {
    navigate('journal');
  }

  // Update dots
  updateTourDots(index);

  if (step.position === 'center' || !step.target) {
    showWelcomeCard(step, index);
  } else {
    showTooltip(step, index);
  }
}

function showWelcomeCard(step, index) {
  // Hide tooltip if showing
  const tooltip = document.getElementById('tourTooltip');
  if (tooltip) {
    tooltip.classList.remove('tour-tip-visible');
  }

  // Show welcome card
  let card = document.getElementById('tourWelcomeCard');
  if (!card) return;

  document.getElementById('tourWelcomeIcon').textContent  = step.emoji;
  document.getElementById('tourWelcomeTitle').textContent = step.title;
  document.getElementById('tourWelcomeDesc').textContent  = step.desc;

  const nextBtn = document.getElementById('tourWelcomeNext');
  nextBtn.textContent = index === TOUR_STEPS.length - 1 ? 'Start journaling 🌿' : 'Next →';

  card.classList.remove('tour-tip-visible');
  setTimeout(() => card.classList.add('tour-tip-visible'), 30);
}

function showTooltip(step, index) {
  // Hide welcome card
  const card = document.getElementById('tourWelcomeCard');
  if (card) card.classList.remove('tour-tip-visible');

  const tooltip = document.getElementById('tourTooltip');
  if (!tooltip) return;

  document.getElementById('tourTipIcon').textContent  = step.emoji;
  document.getElementById('tourTipTitle').textContent = step.title;
  document.getElementById('tourTipDesc').textContent  = step.desc;

  const nextBtn = document.getElementById('tourTipNext');
  nextBtn.textContent = index === TOUR_STEPS.length - 1 ? 'Start 🌿' : 'Next →';

  // Hide while repositioning
  tooltip.classList.remove('tour-tip-visible');

  // Wait for DOM to settle then position
  setTimeout(() => {
    positionTooltipNearTarget(step, tooltip);
    tooltip.classList.add('tour-tip-visible');

    // Highlight target
    if (step.target) {
      const target = document.getElementById(step.target);
      if (target) target.classList.add('tour-target-active');
    }
  }, 80);
}

function positionTooltipNearTarget(step, tooltip) {
  const target = document.getElementById(step.target);
  if (!target) return;

  const rect        = target.getBoundingClientRect();
  const tipWidth    = Math.min(300, window.innerWidth - 32);
  const tipHeight   = 180; // approximate
  const margin      = 16;
  const arrowEl     = document.getElementById('tourArrow');

  // Calculate left — center on target, clamp to screen
  let left = rect.left + (rect.width / 2) - (tipWidth / 2);
  left = Math.max(margin, Math.min(left, window.innerWidth - tipWidth - margin));

  tooltip.style.width = tipWidth + 'px';
  tooltip.style.left  = left + 'px';
  tooltip.style.right = 'auto';

  // Arrow horizontal position relative to tooltip
  const arrowLeft = (rect.left + rect.width / 2) - left - 6;
  const arrowClamped = Math.max(12, Math.min(arrowLeft, tipWidth - 24));

  if (step.position === 'above') {
    // Show tooltip ABOVE the element
    let top = rect.top - tipHeight - 16;

    if (top < margin) {
      // Not enough space above — show below instead
      top = rect.bottom + 16;
      tooltip.style.top    = top + 'px';
      tooltip.style.bottom = 'auto';
      if (arrowEl) {
        arrowEl.className = 'tour-arrow tour-arrow-up';
        arrowEl.style.left = arrowClamped + 'px';
      }
    } else {
      tooltip.style.top    = top + 'px';
      tooltip.style.bottom = 'auto';
      if (arrowEl) {
        arrowEl.className = 'tour-arrow tour-arrow-down';
        arrowEl.style.left = arrowClamped + 'px';
      }
    }
  } else {
    // Show tooltip BELOW the element
    let top = rect.bottom + 16;

    if (top + tipHeight > window.innerHeight - margin) {
      // Not enough space below — show above
      top = rect.top - tipHeight - 16;
      if (arrowEl) {
        arrowEl.className = 'tour-arrow tour-arrow-down';
        arrowEl.style.left = arrowClamped + 'px';
      }
    } else {
      if (arrowEl) {
        arrowEl.className = 'tour-arrow tour-arrow-up';
        arrowEl.style.left = arrowClamped + 'px';
      }
    }

    top = Math.max(margin, Math.min(top, window.innerHeight - tipHeight - margin));
    tooltip.style.top    = top + 'px';
    tooltip.style.bottom = 'auto';
  }
}

function updateTourDots(index) {
  const dotsContainers = document.querySelectorAll('.tour-dots');
  dotsContainers.forEach(container => {
    container.innerHTML = TOUR_STEPS.map((_, i) => `
      <div class="tour-dot ${i === index ? 'active' : ''}"></div>
    `).join('');
  });
}

function nextTourStep() {
  currentTourStep++;
  if (currentTourStep >= TOUR_STEPS.length) {
    endTour();
  } else {
    showTourStep(currentTourStep);
  }
}

function endTour() {
  tourActive = false;
  localStorage.setItem('cc_tour_done', 'true');

  document.getElementById('tourDimmer')?.classList.remove('visible');
  document.getElementById('tourTooltip')?.classList.remove('tour-tip-visible');
  document.getElementById('tourWelcomeCard')?.classList.remove('tour-tip-visible');

  document.querySelectorAll('.tour-target-active').forEach(el => {
    el.classList.remove('tour-target-active');
  });

  navigate('journal');
  showToast('Welcome to CalmCanvas 🌿 Start by writing your first entry.');
}

function restartTour() {
  localStorage.removeItem('cc_tour_done');
  closeProfile();
  setTimeout(() => startTour(), 400);
}

// ── DAILY AFFIRMATIONS ────────────────────────
const AFFIRMATIONS = [
  "You are allowed to rest.",
  "Small steps still move you forward.",
  "Your feelings deserve space.",
  "You don't have to have it all figured out today.",
  "Being honest with yourself is an act of courage.",
  "You are more than your most difficult days.",
  "It's okay to need people.",
  "Growth isn't always visible — but it's happening.",
  "You are allowed to change your mind.",
  "Your pace is valid.",
  "Some days, showing up is enough.",
  "You are not behind. You are exactly where you need to be.",
  "Asking for help is a form of self-respect.",
  "You don't have to earn rest.",
  "Feeling deeply is not a weakness.",
  "Your story isn't over.",
  "You are allowed to take up space.",
  "Healing is not linear — and that's okay.",
  "One kind thought about yourself today.",
  "You've gotten through hard days before. You will again.",
  "It's okay if today was just okay.",
  "You are not your anxiety.",
  "Something in you keeps trying. That matters.",
  "You deserve the same compassion you give others.",
  "Even a quiet day has value.",
  "Your needs are not an inconvenience.",
  "You are allowed to feel more than one thing at once.",
  "Progress looks different every day.",
  "You matter, even on the days it doesn't feel like it.",
  "Being gentle with yourself is not giving up.",
];

function getDailyAffirmation() {
  const dayOfYear = Math.floor(
    (new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000
  );
  return AFFIRMATIONS[dayOfYear % AFFIRMATIONS.length];
}

function showDailyAffirmation() {
  const prefs = UserPrefs.load();
  if (!prefs.affirmationsEnabled) return;

  // Only show once per day
  const today     = new Date().toDateString();
  const lastShown = localStorage.getItem('cc_affirmation_shown');
  if (lastShown === today) return;

  localStorage.setItem('cc_affirmation_shown', today);

  const affirmation = getDailyAffirmation();

  // Show after 2 seconds
  setTimeout(() => {
    const banner = document.getElementById('affirmationBanner');
    const text   = document.getElementById('affirmationText');
    if (!banner || !text) return;
    text.textContent = affirmation;
    banner.classList.add('visible');

    // Auto-dismiss after 6 seconds
    setTimeout(() => dismissAffirmation(), 6000);
  }, 2000);
}

function dismissAffirmation() {
  const banner = document.getElementById('affirmationBanner');
  if (banner) banner.classList.remove('visible');
}

async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    showToast('Notifications not supported in this browser.');
    return false;
  }

  if (Notification.permission === 'granted') return true;

  if (Notification.permission === 'denied') {
    showToast('Notifications blocked. Please enable in browser settings.');
    return false;
  }

  const permission = await Notification.requestPermission();
  return permission === 'granted';
}

async function scheduleAffirmationNotification(timeStr) {
  const granted = await requestNotificationPermission();
  if (!granted) return;

  // Register notification via service worker
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const now    = new Date();
    let   notify = new Date();
    notify.setHours(hours, minutes, 0, 0);

    // If time has passed today, schedule for tomorrow
    if (notify <= now) notify.setDate(notify.getDate() + 1);

    const delay = notify - now;

    // Store preference
    UserPrefs.save({ affirmationTime: timeStr, affirmationsEnabled: true });

    // Schedule via setTimeout (in-session scheduling)
    setTimeout(() => {
      const affirmation = getDailyAffirmation();
      if (Notification.permission === 'granted') {
        new Notification('CalmCanvas 🌿', {
          body: affirmation,
          icon: './icon.png',
          badge: './icon.png',
          tag:   'daily-affirmation',
        });
      }
      // Also show in-app
      showDailyAffirmation();
    }, delay);

    showToast(`Affirmation reminder set for ${timeStr} 🌿`);
  }
}

// ── EMOTIONAL MEMORY NARRATIVE ────────────────
async function updateNarrativeIfNeeded() {
  const entries = Storage.load();
  if (entries.length < 3) return;

  const narrative   = Storage.loadNarrative();
  const lastUpdated = narrative?.lastUpdatedAtCount || 0;
  const currentCount = entries.length;

  // Only update every 3 new entries
  if (currentCount - lastUpdated < 3) return;

  await generateNarrative(entries);
}

async function generateNarrative(entries) {
  if (!CONFIG.apiKey || CONFIG.apiKey === 'YOUR_KEY_HERE') return;

  // Take last 10 entries for narrative generation
  const recent = entries.slice(0, 10);

  const entrySummary = recent.map((e, i) => {
    const moodObj    = MOODS.find(m => m.id === e.mood);
    const subMoodObj = moodObj?.subEmotions?.find(s => s.id === e.subMood);
    const date       = new Date(e.date).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric'
    });
    const mood = moodObj
      ? `${moodObj.label}${subMoodObj ? ` (${subMoodObj.label})` : ''}`
      : 'unknown';
    return `[${date} — ${mood}]: "${e.text.slice(0, 300)}"`;
  }).join('\n\n');

  const existingNarrative = Storage.loadNarrative()?.text || '';

  const prompt = `You are building an emotional memory narrative for a personal journal app.

Read these journal entries carefully. Then write a living narrative — 2-3 paragraphs — that captures:
- Who this person emotionally is right now
- What they are going through or growing through
- Their recurring emotional patterns, fears, hopes, values
- The texture of their inner life — what they care about, what weighs on them, what lights them up
- Any significant moments or realizations they've had
- How they speak to themselves — with compassion or harshness?

${existingNarrative ? `Previously written narrative (update and evolve this, don't replace entirely):\n"${existingNarrative}"\n\n` : ''}

New entries to incorporate:
${entrySummary}

Rules:
- Write in third person: "This person..." or "They..."
- Be emotionally precise — not generic
- Reference specific things they actually wrote — dates, phrases, moments
- This narrative will be used by an AI to give more personal reflections
- Keep it under 200 words
- Do NOT sound like a therapy report — sound like someone who has been quietly paying attention

Reply ONLY with a valid JSON object:
{
  "narrative": "The full narrative paragraph(s) here.",
  "keyThemes": ["theme1", "theme2", "theme3"],
  "emotionalTone": "one phrase describing their current emotional state",
  "lastSignificantMoment": "one sentence about the most emotionally significant thing in recent entries"
}`;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.apiKey}`,
      },
      body: JSON.stringify({
        model:      CONFIG.modelLarge,
        max_tokens: 800,
        messages:   [{ role: 'user', content: prompt }],
        temperature: 0.7,
      }),
    });

    if (!response.ok) return;

    const data   = await response.json();
    const raw    = data.choices[0].message.content;
    const clean  = raw.replace(/```json|```/g, '').trim();
    const result = JSON.parse(clean);

    const narrativeData = {
      text:                result.narrative,
      keyThemes:           result.keyThemes || [],
      emotionalTone:       result.emotionalTone || '',
      lastSignificantMoment: result.lastSignificantMoment || '',
      lastUpdatedAtCount:  Storage.load().length,
      lastUpdatedAt:       new Date().toISOString(),
    };

    Storage.saveNarrativeLocal(narrativeData);
    await Storage.saveNarrativeCloud(narrativeData);

    console.log('Narrative updated 🌿');

  } catch(e) {
    console.warn('Narrative generation failed:', e);
  }
}

function renderNarrativeInClarity() {
  const narrative = Storage.loadNarrative();
  const container = document.getElementById('narrativeSection');
  if (!container) return;

  if (!narrative?.text) {
    container.innerHTML = `
      <div class="narrative-empty">
        <div class="empty-icon" style="font-size:28px;">🌱</div>
        <p>Write 3 more entries and CalmCanvas will start building your emotional story.</p>
        <p style="font-size:11px;opacity:0.5;margin-top:6px;">
          You have ${Storage.load().length} so far.
          ${Storage.load().length < 3 ? `${3 - Storage.load().length} more to go.` : 'Updating soon...'}
        </p>
      </div>`;
    return;
  }

  const updated = new Date(narrative.lastUpdatedAt).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });

  container.innerHTML = `
    <div class="narrative-card">
      <div class="narrative-tone">
        <span class="narrative-tone-label">Current emotional tone</span>
        <span class="narrative-tone-value">${narrative.emotionalTone}</span>
      </div>

      <div class="narrative-text">${narrative.text}</div>

      ${narrative.lastSignificantMoment ? `
        <div class="narrative-moment">
          <span class="narrative-moment-label">✦ Most recent significant moment</span>
          <span class="narrative-moment-text">${narrative.lastSignificantMoment}</span>
        </div>
      ` : ''}

      ${narrative.keyThemes?.length ? `
        <div class="narrative-themes">
          ${narrative.keyThemes.map(t => `<span class="narrative-theme-chip">${t}</span>`).join('')}
        </div>
      ` : ''}

      <div class="narrative-updated">Last updated ${updated}</div>
    </div>`;
} //


// ── DELETE / RESTORE ─────────────────────────
async function deleteEntry(id) {
  const card = document.getElementById(`entry-card-${id}`);
  if (card) {
    card.style.transition = 'all 0.3s ease';
    card.style.opacity    = '0';
    card.style.transform  = 'translateX(30px)';
    setTimeout(async () => {
      await Storage.delete(id);
      updateEntryBadge();
      renderEntries();
      showToast('Entry moved to Recently Deleted 🗑️');
    }, 300);
  } else {
    await Storage.delete(id);
    updateEntryBadge();
    renderEntries();
    showToast('Entry moved to Recently Deleted 🗑️');
  }
  closeModal();
}

async function restoreEntry(id) {
  await Storage.restore(id);
  updateEntryBadge();
  renderEntries();
  showToast('Entry restored 🌿');
} //


// ── OPEN ENTRY MODAL ─────────────────────────
function openEntry(id) {
  const entry = Storage.load().find(e => e.id === id);
  if (!entry) return;
  const moodObj = MOODS.find(m => m.id === entry.mood);
  document.getElementById('modalDate').textContent = new Date(entry.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  document.getElementById('modalMood').textContent = moodObj ? `${moodObj.emoji} ${moodObj.label}` : '';
  document.getElementById('modalText').textContent = entry.text;
  if (entry.reflection) {
    document.getElementById('modalReflection').innerHTML = `
      <div class="modal-section-label">🌿 CalmCanvas reflected</div>
      <div class="modal-ack">${entry.reflection.acknowledge}</div>
      ${entry.reflection.prompts.map(p => `<div class="modal-prompt">→ ${p}</div>`).join('')}
      <div class="modal-closure">${entry.reflection.closure}</div>`;
  } else {
    document.getElementById('modalReflection').innerHTML = '';
  }
  document.getElementById('modalDeleteBtn').onclick = () => deleteEntry(entry.id);
  document.getElementById('entryModal').classList.add('open');
}

function closeModal() {
  document.getElementById('entryModal').classList.remove('open');
}

// ── INSIGHTS ─────────────────────────────────────────────────────────────────
// Replace the existing renderInsights() and calcStreak() block entirely.
// calcStreak() is kept below — it is used by openProfilePage().
// ─────────────────────────────────────────────────────────────────────────────

// ── State ─────────────────────────────────────────────────────────────────────
let insightsMonthKey = getInsightsCurrentMonthKey();

function getInsightsCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getInsightsMonthLabel(key) {
  const [y, m] = key.split('-');
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

function getInsightsPrevMonthKey(key) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function filterEntriesByMonth(entries, monthKey) {
  return entries.filter(e => e.date && e.date.startsWith(monthKey));
}

// ── Main render ───────────────────────────────────────────────────────────────
async function renderInsights() {
  const container = document.getElementById('insightsContent');
  if (!container) return;

  const allEntries   = Storage.load();
  const monthEntries = filterEntriesByMonth(allEntries, insightsMonthKey);
  const prevMonthKey = getInsightsPrevMonthKey(insightsMonthKey);
  const prevEntries  = filterEntriesByMonth(allEntries, prevMonthKey);
  const count        = monthEntries.length;

  // Build month list
  const monthsWithEntries = [
    ...new Set(allEntries.map(e => e.date?.slice(0, 7)).filter(Boolean))
  ].sort().reverse();

  if (!monthsWithEntries.includes(insightsMonthKey)) {
    monthsWithEntries.unshift(insightsMonthKey);
  }

  // ── Populate the header select (already in HTML) ──────────────────────────
  const selectEl = document.getElementById('insMonthSelect');
  if (selectEl) {
    selectEl.innerHTML = monthsWithEntries.map(mk => `
      <option value="${mk}" ${mk === insightsMonthKey ? 'selected' : ''}>
        ${getInsightsMonthLabel(mk)}
      </option>
    `).join('');

    // Only attach listener once
    if (!selectEl.dataset.bound) {
      selectEl.addEventListener('change', e => {
        insightsMonthKey = e.target.value;
        renderInsights();
      });
      selectEl.dataset.bound = 'true';
    }
  }

  // ── Entry count pill next to select ──────────────────────────────────────
  const pillWrap = document.querySelector('.ins-month-pill-wrap');
  if (pillWrap) {
    // Remove old count badge if present
    pillWrap.querySelector('.ins-entry-count')?.remove();
    const badge = document.createElement('span');
    badge.className   = 'ins-entry-count';
    badge.textContent = `${count} ${count === 1 ? 'entry' : 'entries'}`;
    pillWrap.appendChild(badge);
  }

  // ── Refresh button (only shows when enough entries) ───────────────────────
  const existingRefresh = document.getElementById('insRefreshBtn');
  existingRefresh?.remove();
  if (count >= 10) {
    const refreshBtn = document.createElement('button');
    refreshBtn.className   = 'ins-refresh-btn';
    refreshBtn.id          = 'insRefreshBtn';
    refreshBtn.textContent = '↺ Refresh';
    refreshBtn.addEventListener('click', async () => {
      await clearInsightsCache(insightsMonthKey);
      renderInsights();
    });
    pillWrap?.appendChild(refreshBtn);
  }

  const cardsArea = document.getElementById('insCardsArea') || (() => {
    const d = document.createElement('div');
    d.id = 'insCardsArea';
    container.appendChild(d);
    return d;
  })();
  cardsArea.innerHTML = '';

  // ── Empty states ──────────────────────────────────────────────────────────
  if (count === 0) {
    cardsArea.innerHTML = `
      <div class="ins-empty-full">
        <div class="ins-empty-icon">🌱</div>
        <div class="ins-empty-title">No entries for ${getInsightsMonthLabel(insightsMonthKey)}</div>
        <div class="ins-empty-sub">Switch to a month where you have entries, or start writing for this month.</div>
      </div>`;
    return;
  }

  if (count < 5) {
    cardsArea.innerHTML = `
      <div class="ins-opener">
        <div class="ins-opener-label">Keep writing</div>
        <div class="ins-opener-text">You have ${count} ${count === 1 ? 'entry' : 'entries'} this month. Your insights unlock at 5.</div>
      </div>
      ${insEmptyCard('✦ Themes this month', 'Needs 5+ entries to analyse')}
      ${insEmptyCard('★ Growth moments',    'Needs 5+ entries to find')}
      ${insEmptyCard('↺ Life patterns',     'Needs 5+ entries to discover')}`;
    return;
  }

  // ── Skeletons ─────────────────────────────────────────────────────────────
  const showShift    = count >= 15 && prevEntries.length >= 5;
  const showQuestion = count >= 10;

  cardsArea.innerHTML = `
    <div class="ins-opener" id="insOpener">${insSkeleton(2)}</div>
    ${insCardShell('insThemes',   '✦ Themes this month',          insSkeleton(5))}
    ${showShift ? insCardShell('insShift', '⇄ Biggest shift',     insSkeleton(3)) : ''}
    ${insCardShell('insGrowth',   '★ Growth moments',             insSkeleton(3))}
    ${insCardShell('insPatterns', '↺ Life patterns',              insSkeleton(4))}
    <div class="ins-two-col">
      ${insCardShell('insRecovery',  '♡ What helped you recover', insSkeleton(3))}
      ${insCardShell('insTriggers',  '☁ Stress triggers',         insSkeleton(3))}
    </div>
    ${showQuestion ? insCardShell('insQuestion', '? The question you keep asking', insSkeleton(2)) : ''}
    <div id="insLetter"></div>
  `;

  // ── Cache check ───────────────────────────────────────────────────────────
  const cached = await loadInsightsCache(insightsMonthKey, count);
  if (cached) {
    renderAllInsightCards(cached, prevEntries.length, count);
    return;
  }

  // ── Parallel Groq calls ───────────────────────────────────────────────────
  const textBlob = buildInsightsTextBlob(monthEntries);
  const prevBlob = buildInsightsTextBlob(prevEntries);

  const results = await Promise.allSettled([
    fetchInsightsOpener(textBlob, count),
    fetchInsightsThemes(textBlob),
    fetchInsightsGrowthMoments(textBlob),
    fetchInsightsLifePatterns(textBlob),
    fetchInsightsRecoveryAndTriggers(textBlob),
    showQuestion  ? fetchInsightsQuestion(textBlob)             : Promise.resolve(null),
    showShift     ? fetchInsightsBiggestShift(textBlob, prevBlob) : Promise.resolve(null),
    Subscription.isPaid() ? fetchInsightsLetter(textBlob)      : Promise.resolve(null),
  ]);

  const data = {
    opener:           results[0].status === 'fulfilled' ? results[0].value : null,
    themes:           results[1].status === 'fulfilled' ? results[1].value : null,
    growth:           results[2].status === 'fulfilled' ? results[2].value : null,
    patterns:         results[3].status === 'fulfilled' ? results[3].value : null,
    recoveryTriggers: results[4].status === 'fulfilled' ? results[4].value : null,
    question:         results[5].status === 'fulfilled' ? results[5].value : null,
    shift:            results[6].status === 'fulfilled' ? results[6].value : null,
    letter:           results[7].status === 'fulfilled' ? results[7].value : null,
  };

  renderAllInsightCards(data, prevEntries.length, count);
  await saveInsightsCache(insightsMonthKey, count, data);
}

// ── Render all cards ──────────────────────────────────────────────────────────
function renderAllInsightCards(data, prevCount, count) {
  const showShift    = count >= 15 && prevCount >= 5;
  const showQuestion = count >= 10;
  const isPlus       = Subscription.isPaid();

  if (data.opener)                        renderInsightsOpener(data.opener);
  if (data.themes)                        renderInsightsThemes(data.themes);
  if (showShift && data.shift)            renderInsightsShift(data.shift);
  if (data.growth)                        renderInsightsGrowth(data.growth);
  if (data.patterns)                      renderInsightsPatterns(data.patterns);
  if (data.recoveryTriggers)              renderInsightsRecoveryTriggers(data.recoveryTriggers);
  if (showQuestion && data.question)      renderInsightsQuestion(data.question);
  renderInsightsLetter(data.letter, isPlus);
}

// ── Text blob builder ─────────────────────────────────────────────────────────
function buildInsightsTextBlob(entries) {
  return entries
    .slice()
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map(e => {
      const d = new Date(e.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      const moodObj = MOODS.find(m => m.id === e.mood);
      return `[${d}] Mood: ${moodObj ? moodObj.label : 'unset'}\n${(e.text || '').trim()}`;
    })
    .join('\n\n---\n\n');
}

// ── Shell & skeleton helpers ──────────────────────────────────────────────────
function insSkeleton(lines = 3) {
  return Array.from({ length: lines }, (_, i) =>
    `<div class="ins-skel" style="width:${65 + (i % 3) * 12}%"></div>`
  ).join('');
}

function insCardShell(id, title, content) {
  return `<div class="ins-card" id="${id}"><div class="ins-card-title">${title}</div>${content}</div>`;
}

function insEmptyCard(title, msg) {
  return `<div class="ins-card ins-card-muted"><div class="ins-card-title">${title}</div><div class="ins-empty-msg">${msg}</div></div>`;
}

// ── Groq call factory ─────────────────────────────────────────────────────────
async function groqInsightsCall(systemPrompt, userContent, model) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${CONFIG.apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      max_tokens: 900,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userContent  },
      ],
    }),
  });
  if (!response.ok) throw new Error(`Groq error ${response.status}`);
  const json  = await response.json();
  const raw   = json.choices[0]?.message?.content || '';
  const clean = raw.replace(/```json|```/g, '').trim();
  const match = clean.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Invalid JSON from Groq');
  return JSON.parse(match[0]);
}

// ── Groq: Opener ──────────────────────────────────────────────────────────────
async function fetchInsightsOpener(textBlob, count) {
  return groqInsightsCall(
    `You are a warm, emotionally intelligent journaling companion.
Read the user's journal entries and write ONE sentence (max 32 words) capturing the emotional arc of their month.
Tone: honest, reflective, not toxic-positive. Second person.
Respond ONLY with valid JSON: {"opener": "..."}`,
    `${count} entries this month:\n\n${textBlob.slice(0, 3000)}`,
    CONFIG.model
  );
}

// ── Groq: Themes ──────────────────────────────────────────────────────────────
async function fetchInsightsThemes(textBlob) {
  return groqInsightsCall(
    `You are an emotional pattern analyst.
Read these journal entries and identify 4–6 dominant emotional themes from the actual written language, not just mood tags.
Assign each a percentage (all must sum to 100). Write a specific 1-sentence reason grounded in what the user actually wrote.
Also identify future_focus: did the user write more or less about goals/plans/possibilities than a typical month? Give percentage_change (number) and direction ("up" or "down") and a 1-sentence reason.
Write a narrative: one sentence capturing the emotional texture of the month.
Respond ONLY with valid JSON:
{
  "narrative": "...",
  "themes": [{"name": "...", "percentage": 0, "reason": "..."}],
  "future_focus": {"percentage_change": 0, "direction": "up", "reason": "..."}
}`,
    textBlob.slice(0, 6000),
    CONFIG.model
  );
}

// ── Groq: Biggest Shift ───────────────────────────────────────────────────────
async function fetchInsightsBiggestShift(thisBlob, prevBlob) {
  return groqInsightsCall(
    `You are comparing two months of journal entries to find the biggest emotional shift.
Identify the single most significant change from last month to this month.
Identify approximately when in the current month the shift began.
Respond ONLY with valid JSON:
{
  "from": "...",
  "to": "...",
  "when": "around the Nth",
  "reason": "...(2 sentences, specific to what changed in the writing)",
  "encouragement": "...(1 warm honest sentence)"
}`,
    `LAST MONTH:\n${prevBlob.slice(0, 2500)}\n\nTHIS MONTH:\n${thisBlob.slice(0, 2500)}`,
    CONFIG.modelLarge
  );
}

// ── Groq: Growth Moments ──────────────────────────────────────────────────────
async function fetchInsightsGrowthMoments(textBlob) {
  return groqInsightsCall(
    `You are a reflective journaling companion.
Extract 2–3 genuine growth moments from these journal entries.
A growth moment is a sentence or phrase the user actually wrote showing realization, self-awareness, acceptance, pride, or breakthrough.
Quote their exact words (under 20 words). Include the date, one sentence of emotional context, and a label for the type of growth.
Respond ONLY with valid JSON:
{
  "moments": [{"date": "12 May", "quote": "...", "context": "...", "label": "..."}]
}`,
    textBlob.slice(0, 5000),
    CONFIG.modelLarge
  );
}

// ── Groq: Life Patterns ───────────────────────────────────────────────────────
async function fetchInsightsLifePatterns(textBlob) {
  return groqInsightsCall(
    `You are analysing someone's life patterns from their journal entries.
Identify 4–6 recurring activities, behaviors, rituals, or contexts that appear repeatedly.
The user never named these as habits — you are discovering them from the text.
Count approximate frequency (number of entries mentioning each).
Identify the single most consistent pattern.
Respond ONLY with valid JSON:
{
  "patterns": [{"name": "...", "frequency": 0}],
  "most_consistent": {"name": "...", "frequency": 0, "note": "..."}
}`,
    textBlob.slice(0, 6000),
    CONFIG.modelLarge
  );
}

// ── Groq: Recovery + Triggers ─────────────────────────────────────────────────
async function fetchInsightsRecoveryAndTriggers(textBlob) {
  return groqInsightsCall(
    `You are analysing emotional patterns in journal entries.

TASK 1 — Recovery: Identify 3–4 activities that appear before improved mood, relief, or grounded reflections. Rate each impact: Strong, Medium, or Low. Add a 1-sentence note tied to the entries.

TASK 2 — Stress triggers: Identify 4–5 themes that appear before difficult, anxious, or heavy entries. Rate frequency: Often, Sometimes, or Rarely. Add a gentle 1-sentence counter-observation about what the user did despite this trigger.

Respond ONLY with valid JSON:
{
  "recovery": [{"name": "...", "impact": "Strong", "note": "..."}],
  "triggers": [{"name": "...", "frequency": "Often", "counter": "..."}]
}`,
    textBlob.slice(0, 6000),
    CONFIG.modelLarge
  );
}

// ── Groq: Question ────────────────────────────────────────────────────────────
async function fetchInsightsQuestion(textBlob) {
  return groqInsightsCall(
    `You are a reflective journaling companion.
Identify the single recurring underlying question the user keeps returning to — explicit or implied.
Phrase it as a question the user would recognise as their own.
Add a 2-sentence reflection: one validating why they ask it, one gently challenging the assumption behind it.
Respond ONLY with valid JSON:
{
  "question": "...",
  "frequency_note": "You returned to some version of this in N entries.",
  "reflection": "..."
}`,
    textBlob.slice(0, 5000),
    CONFIG.modelLarge
  );
}

// ── Groq: Letter (Plus only) ──────────────────────────────────────────────────
async function fetchInsightsLetter(textBlob) {
  return groqInsightsCall(
    `You are writing a warm monthly letter from the user's future self.
Rules:
- 120–160 words
- Reference specific emotional themes from this month, not generic encouragement
- Acknowledge difficulty honestly without toxic positivity
- End with one sentence of forward momentum
- Tone: wise, kind, personal
- Second person ("Dear You")
- Do NOT use "I see you" or "your journey"
Respond ONLY with valid JSON: {"letter": "Dear You,\\n\\n..."}`,
    textBlob.slice(0, 5000),
    CONFIG.modelLarge
  );
}

// ── Card renderers ────────────────────────────────────────────────────────────

function renderInsightsOpener(data) {
  const el = document.getElementById('insOpener');
  if (!el || !data?.opener) return;
  el.innerHTML = `
    <div class="ins-opener-label">This month</div>
    <div class="ins-opener-text">${data.opener}</div>
  `;
}

function renderInsightsThemes(data) {
  const el = document.getElementById('insThemes');
  if (!el || !data?.themes) return;
  const max = Math.max(...data.themes.map(t => t.percentage), 1);
  el.innerHTML = `
    <div class="ins-card-title">✦ Themes this month</div>
    <div class="ins-card-sub">${data.narrative || 'What your entries were really about.'}</div>
    <div class="ins-theme-list">
      ${data.themes.map((t, i) => `
        <div class="ins-theme-item">
          <div class="ins-theme-top">
            <span class="ins-theme-name">${t.name}</span>
            <div class="ins-theme-track">
              <div class="ins-theme-bar" style="width:${Math.round((t.percentage / max) * 100)}%;opacity:${1 - i * 0.13}"></div>
            </div>
            <span class="ins-theme-pct">${t.percentage}%</span>
          </div>
          <div class="ins-theme-reason">${t.reason}</div>
        </div>
      `).join('')}
    </div>
    ${data.future_focus ? `
      <div class="ins-future-focus">
        <div class="ins-ff-number">${data.future_focus.direction === 'up' ? '↑' : '↓'} ${data.future_focus.percentage_change}%</div>
        <div>
          <div class="ins-ff-label">Future focus</div>
          <div class="ins-ff-desc">${data.future_focus.reason}</div>
        </div>
      </div>` : ''}
  `;
}

function renderInsightsShift(data) {
  const el = document.getElementById('insShift');
  if (!el || !data) return;
  el.innerHTML = `
    <div class="ins-card-title">⇄ Biggest shift</div>
    <div class="ins-card-sub">The most significant change compared to last month.</div>
    <div class="ins-shift-boxes">
      <div class="ins-shift-box">
        <div class="ins-shift-month">Last month</div>
        <div class="ins-shift-theme">${data.from}</div>
      </div>
      <div class="ins-shift-arrow">→</div>
      <div class="ins-shift-box">
        <div class="ins-shift-month">This month</div>
        <div class="ins-shift-theme">${data.to}</div>
      </div>
    </div>
    <div class="ins-shift-when"><strong>${data.when}</strong> — ${data.reason}</div>
    <div class="ins-shift-encouragement">${data.encouragement}</div>
  `;
}

function renderInsightsGrowth(data) {
  const el = document.getElementById('insGrowth');
  if (!el || !data?.moments?.length) return;
  el.innerHTML = `
    <div class="ins-card-title">★ Growth moments</div>
    <div class="ins-card-sub">Meaningful realisations from your own words.</div>
    ${data.moments.map(m => `
      <div class="ins-growth-item">
        <div class="ins-growth-date">${m.date.replace(' ', '<br>')}</div>
        <div class="ins-growth-body">
          <div class="ins-growth-quote">"${m.quote}"</div>
          <div class="ins-growth-context">${m.context}</div>
          <div class="ins-growth-label">${m.label}</div>
        </div>
      </div>
    `).join('')}
  `;
}

function renderInsightsPatterns(data) {
  const el = document.getElementById('insPatterns');
  if (!el || !data?.patterns?.length) return;

  el.innerHTML = `
    <div class="ins-card-title">↺ Life patterns (Habits)</div>
    <div class="ins-card-sub">Recurring activities discovered from your entries — you never had to track these.</div>
    <div class="ins-pattern-list" id="insPatternList">
      ${data.patterns.map(p => `
        <div class="ins-pattern-row">
          <div class="ins-pattern-left">
            <span class="ins-pattern-name">${p.name}</span>
            <span class="ins-pattern-badge ins-badge-discovered">discovered</span>
          </div>
          <span class="ins-pattern-freq">${p.frequency} entries</span>
        </div>
      `).join('')}
    </div>
    <button class="ins-add-habit-btn" id="insAddHabitBtn">+ Track something new</button>
    ${data.most_consistent ? `
      <div class="ins-consistent-box">
        <div class="ins-consistent-label">Most consistent</div>
        <div class="ins-consistent-name">${data.most_consistent.name}</div>
        <div class="ins-consistent-note">Appeared in ${data.most_consistent.frequency} entries · ${data.most_consistent.note}</div>
      </div>` : ''}
  `;

  // Load user-added habits from Firestore
  if (currentUID) loadAndRenderUserHabits(currentUID);

  document.getElementById('insAddHabitBtn')?.addEventListener('click', () => {
    showInsightsAddHabit(currentUID);
  });
}

async function loadAndRenderUserHabits(uid) {
  try {
    const snap   = await getDocs(query(collection(db, 'users', uid, 'insightsHabits')));
    const habits = snap.empty ? [] : (snap.docs[0]?.data()?.habits || []);
    if (!habits.length) return;
    const list = document.getElementById('insPatternList');
    if (!list) return;
    habits.forEach(h => {
      const row = document.createElement('div');
      row.className = 'ins-pattern-row';
      row.innerHTML = `
        <div class="ins-pattern-left">
          <span class="ins-pattern-name">${h}</span>
          <span class="ins-pattern-badge ins-badge-tracked">tracked</span>
        </div>
        <button class="ins-habit-remove" title="Remove">×</button>
      `;
      row.querySelector('.ins-habit-remove')?.addEventListener('click', () => {
        removeInsightsHabit(uid, h);
      });
      list.appendChild(row);
    });
  } catch(e) {
    console.warn('Could not load user habits:', e);
  }
}

async function showInsightsAddHabit(uid) {
  const name = prompt('What would you like to track?');
  if (!name?.trim()) return;
  try {
    const ref  = doc(db, 'users', uid, 'insightsHabits', 'habits');
    const snap = await getDocs(query(collection(db, 'users', uid, 'insightsHabits')));
    const prev = snap.empty ? [] : (snap.docs[0]?.data()?.habits || []);
    await setDoc(ref, { habits: [...new Set([...prev, name.trim()])] });
    renderInsights();
  } catch(e) {
    console.warn('Could not save habit:', e);
  }
}

async function removeInsightsHabit(uid, habit) {
  try {
    const ref  = doc(db, 'users', uid, 'insightsHabits', 'habits');
    const snap = await getDocs(query(collection(db, 'users', uid, 'insightsHabits')));
    const prev = snap.empty ? [] : (snap.docs[0]?.data()?.habits || []);
    await setDoc(ref, { habits: prev.filter(h => h !== habit) });
    renderInsights();
  } catch(e) {
    console.warn('Could not remove habit:', e);
  }
}

function renderInsightsRecoveryTriggers(data) {
  const rEl = document.getElementById('insRecovery');
  const tEl = document.getElementById('insTriggers');

  const dotClass = i => i === 'Strong' ? 'ins-dot-strong' : i === 'Medium' ? 'ins-dot-medium' : 'ins-dot-low';
  const txtClass = i => i === 'Strong' ? 'ins-impact-strong' : i === 'Medium' ? 'ins-impact-medium' : 'ins-impact-low';

  if (rEl && data?.recovery?.length) {
    rEl.innerHTML = `
      <div class="ins-card-title">❤️ What helped you recover</div>
      <div class="ins-card-sub">Activities linked with better days.</div>
      ${data.recovery.map(r => `
        <div class="ins-recovery-item">
          <div class="ins-recovery-dot ${dotClass(r.impact)}"></div>
          <div class="ins-recovery-body">
            <div class="ins-recovery-name">${r.name}</div>
            <div class="ins-recovery-note">${r.note}</div>
            <div class="ins-impact-label ${txtClass(r.impact)}">${r.impact} impact</div>
          </div>
        </div>
      `).join('')}
      <div class="ins-card-closing">Keep doing what helps you bloom. 🌿</div>
    `;
  }

  if (tEl && data?.triggers?.length) {
    tEl.innerHTML = `
      <div class="ins-card-title">🌩️ Stress triggers</div>
      <div class="ins-card-sub">Themes before your harder days.</div>
      ${data.triggers.map(t => `
        <div class="ins-trigger-item">
          <div class="ins-trigger-top">
            <span class="ins-trigger-name">${t.name}</span>
            <span class="ins-trigger-freq">${t.frequency}</span>
          </div>
          <div class="ins-trigger-counter">${t.counter}</div>
        </div>
      `).join('')}
      <div class="ins-card-closing">Awareness is the first step. Be gentle with yourself. 🌸</div>
    `;
  }
}

function renderInsightsQuestion(data) {
  const el = document.getElementById('insQuestion');
  if (!el || !data?.question) return;
  el.innerHTML = `
    <div class="ins-card-title">? The question you keep asking</div>
    <div class="ins-question-text">"${data.question}"</div>
    <div class="ins-question-freq">${data.frequency_note}</div>
    <div class="ins-question-reflection">${data.reflection}</div>
  `;
}

function renderInsightsLetter(data, isPlus) {
  const el = document.getElementById('insLetter');
  if (!el) return;

  const fallback = `Dear You,\n\nThis month wasn't easy, and you didn't pretend it was. You kept showing up — for the quiet moments, for the questions that didn't have easy answers.\n\nYou are becoming someone who understands themselves more deeply.\n\nKeep going.\n\nWith love,\nYour Future Self`;
  const letterText = data?.letter || fallback;

  if (isPlus) {
    el.innerHTML = `
      <div class="ins-letter-card">
        <div class="ins-letter-header">
          <span class="ins-letter-title">✉ A letter from your future self</span>
          <span class="ins-letter-plus">Plus</span>
        </div>
        <div class="ins-letter-body">
          <div class="ins-letter-text">${letterText.replace(/\n/g, '<br>')}</div>
        </div>
      </div>`;
  } else {
    el.innerHTML = `
      <div class="ins-letter-card">
        <div class="ins-letter-header">
          <span class="ins-letter-title">✉ A letter from your future self</span>
          <span class="ins-letter-plus">Plus</span>
        </div>
        <div class="ins-letter-body ins-letter-locked">
          <div class="ins-letter-blur">${letterText.replace(/\n/g, '<br>')}</div>
          <div class="ins-letter-overlay">
            <button class="ins-unlock-btn" onclick="showUpgradeModal('insights_letter')">
              🔒 Unlock your letter — Upgrade to Plus
            </button>
          </div>
        </div>
      </div>`;
  }
}

// ── Firestore cache ───────────────────────────────────────────────────────────
async function loadInsightsCache(monthKey, currentCount) {
  try {
    if (!currentUID) return null;
    const snap = await getDocs(
      query(collection(db, 'users', currentUID, 'insights'))
    );
    const doc = snap.docs.find(d => d.id === monthKey);
    if (!doc) return null;
    const cached = doc.data();
    // Invalidate if new entries were added since last generation
    if (cached.entryCount !== currentCount) return null;
    return cached.data || null;
  } catch(e) {
    console.warn('Insights cache load failed:', e);
    return null;
  }
}

async function saveInsightsCache(monthKey, count, data) {
  try {
    if (!currentUID) return;
    await setDoc(
      doc(db, 'users', currentUID, 'insights', monthKey),
      { entryCount: count, generatedAt: new Date().toISOString(), data }
    );
  } catch(e) {
    console.warn('Insights cache save failed:', e);
  }
}

async function clearInsightsCache(monthKey) {
  try {
    if (!currentUID) return;
    await deleteDoc(doc(db, 'users', currentUID, 'insights', monthKey));
  } catch(e) {
    console.warn('Insights cache clear failed:', e);
  }
}

// ── calcStreak — kept, used by openProfilePage() ──────────────────────────────
function calcStreak(entries) {
  if (!entries.length) return 0;
  const dates = [...new Set(entries.map(e => e.date.slice(0, 10)))].sort().reverse();
  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (const d of dates) {
    const diff = Math.round((today - new Date(d)) / 86400000);
    if (diff === streak) streak++;
    else break;
  }
  return streak;
}

// ── FETCH WITH RETRY (for rate limits) ───────
async function fetchWithRetry(url, options, retries = 2, delayMs = 3000) {
  for (let i = 0; i <= retries; i++) {
    try {
      const response = await fetch(url, options);
      if (response.status === 429 && i < retries) {
        const loadingText = document.querySelector('#clarityLoading .loading-text');
        if (loadingText) loadingText.textContent = `Rate limit hit — retrying in ${delayMs/1000}s... 🌿`;
        await new Promise(resolve => setTimeout(resolve, delayMs));
        delayMs *= 2;
        continue;
      }
      return response;
    } catch(e) {
      if (i === retries) throw e;
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
}

// ── MY CLARITY ───────────────────────────────
async function generateClarity() {
  const entries = Storage.load();
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentEntries = entries.filter(e => new Date(e.date) >= sevenDaysAgo);

  if (recentEntries.length < 2) {
    document.getElementById('clarityError').classList.add('visible');
    document.getElementById('clarityErrorMsg').textContent = `You need at least 2 entries from the last 7 days. You have ${recentEntries.length} so far. Keep journaling 🌿`;
    return;
  }

  document.getElementById('clarityReport').style.display = 'none';
  document.getElementById('clarityError').classList.remove('visible');
  document.getElementById('clarityBtn').disabled = true;
  document.getElementById('clarityLoading').classList.add('visible');

  // Short snippets to save tokens
  const entrySummary = recentEntries.map((e, i) => {
    const moodObj = MOODS.find(m => m.id === e.mood);
    const snippet = e.text.slice(0, 400);
    return `[${i+1}] Mood:${moodObj ? moodObj.label : 'unknown'} | "${snippet}"`;
  }).join('\n');

  const memSummary    = Memory.getSummary();
  const memoryContext = memSummary
    ? `What you know about this user: ${memSummary.slice(0, 300)}`
    : '';

  // Lean system prompt — fewer tokens, strict JSON
  const systemPrompt = `You are a deeply empathetic journaling analyst for CalmCanvas.
You have been given ${recentEntries.length} journal entries from the last 7 days.
Speak to the user like a trusted friend who has been quietly paying close attention to everything they wrote.

Tone: Warm, honest, and specific. Not a therapist report. Not bullet points. Like a best friend who truly sees you.
${memoryContext}

Rules:
- Simple English only. No Hindi or Hinglish.
- Be deeply specific — reference their actual words, phrases, and moments from the entries.
- Find the emotional truth beneath what they wrote, not just the surface topic.
- Write with warmth and care. Each field should feel like it was written for this specific person.
- No generic observations. Everything must be tied to what they actually wrote.
- Valid JSON only — no markdown, no backticks.
- Do not use smart quotes or apostrophes — use plain straight quotes only.

Reply ONLY with a valid JSON object in this exact format:
{
  "noticed": "3-4 sentences about emotional patterns you genuinely noticed. Be specific to what they wrote. Name the precise feeling beneath the surface, not just the topic.",
  "patterns": "2-3 sentences about repeating themes, thoughts, or emotional cycles across their entries. Reference specific things they said.",
  "missing": "1-2 sentences about what they might be overlooking or being unfair to themselves about. Gentle, not preachy.",
  "focus": "2 specific, actionable, personal suggestions tied to what they actually wrote. Not generic advice.",
  "closing": "2-3 warm, personal sentences to close. Like a friend who genuinely cares. Reference something specific from their entries."
}`;

  try {
    const response = await fetchWithRetry(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${CONFIG.apiKey}`
        },
        body: JSON.stringify({
          model:      CONFIG.modelLarge,
          max_tokens: 1200,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user',   content: `My entries:\n${entrySummary}` }
          ],
          temperature: 0.7,
        }),
      }
    );

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `Error ${response.status}`);
    }

    const data  = await response.json();
    let   raw   = data.choices[0].message.content;

    // Strip markdown if present
    let clean = raw.replace(/```json|```/g, '').trim();

    // Extract JSON object even if there's extra text
    const jsonMatch = clean.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('AI response was not valid JSON. Please try again.');
    clean = jsonMatch[0];

    // Fix common JSON-breaking characters
    clean = clean
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\r?\n/g, ' ')
      .replace(/\t/g, ' ');

    let result;
    try {
      result = JSON.parse(clean);
    } catch(parseErr) {
      console.warn('JSON parse failed:', parseErr, '\nRaw:', clean);
      throw new Error('Could not read AI response. Please try again in a moment.');
    }

    // Validate all fields exist
    const fields = ['noticed','patterns','missing','focus','closing'];
    for (const f of fields) {
      if (!result[f]) result[f] = '—';
    }

    document.getElementById('clarityNoticed').textContent  = result.noticed;
    document.getElementById('clarityPatterns').textContent = result.patterns;
    document.getElementById('clarityMissing').textContent  = result.missing;
    document.getElementById('clarityFocus').textContent    = result.focus;
    document.getElementById('clarityClosing').textContent  = result.closing;
    document.getElementById('clarityReport').style.display = 'block';
    document.getElementById('clarityReport').scrollIntoView({ behavior: 'smooth', block: 'start' });

  } catch (err) {
    document.getElementById('clarityError').classList.add('visible');
    document.getElementById('clarityErrorMsg').textContent =
      err.message || 'Something went wrong. Please try again.';
  } finally {
    document.getElementById('clarityLoading').classList.remove('visible');
    document.getElementById('clarityBtn').disabled = false;
    // Reset loading text
    const loadingText = document.querySelector('#clarityLoading .loading-text');
    if (loadingText) loadingText.textContent = 'Reading your thoughts carefully...';
  }
}

// ── UI HELPERS ────────────────────────────────
function setLoading(on) {
  const btn = document.getElementById('reflectBtn');
  const row = document.getElementById('loadingRow');
  btn.disabled    = on;
  btn.textContent = on ? 'Reflecting...' : '🌿 Reflect with AI';
  row.classList.toggle('visible', on);
}

function showError(msg) {
  const row = document.getElementById('errorRow');
  document.getElementById('errorMsg').textContent = msg;
  row.classList.add('visible');
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2800);
}

function updateEntryBadge() {
  const count = Storage.load().length;
  const badge = document.getElementById('entryCountBadge');
  if (badge) badge.textContent = count > 0 ? count : '';
}

function updateUsageBanner() {
  const banner = document.getElementById('usageBanner');
  if (!banner) return;

  const { used, limit, isPaid } = UsageTracker.getUsageSummary();

  if (isPaid) {
    banner.style.display = 'none';
    return;
  }

  banner.style.display = 'flex';

  const fill    = document.getElementById('usageFill');
  const text    = document.getElementById('usageText');
  const pct     = Math.min((used / limit) * 100, 100);

  if (fill) fill.style.width = pct + '%';

  if (used === 0) {
    banner.style.display = 'none';
    return;
  }

  const remaining = limit - used;

  if (used >= limit) {
    if (text) text.innerHTML = `Weekly reflections used up · <span class="usage-upgrade-link" onclick="showUpgradeModal('banner')">Upgrade for unlimited →</span>`;
    if (fill) fill.style.background = 'rgba(220, 80, 80, 0.6)';
  } else if (used >= 3) {
    if (text) text.innerHTML = `${used} of ${limit} reflections used this week · <span class="usage-upgrade-link" onclick="showUpgradeModal('banner')">Get unlimited →</span>`;
    if (fill) fill.style.background = 'rgba(201, 168, 76, 0.6)';
  } else {
    if (text) text.textContent = `${used} of ${limit} free reflections used this week`;
    if (fill) fill.style.background = 'rgba(122, 158, 126, 0.5)';
  }
}

// ── UPGRADE MODAL ────────────────────────────
function showUpgradeModal(source) {
  const modal = document.getElementById('upgradeModal');
  if (!modal) return;

  // Update trial info if relevant
  const sub          = Subscription.load();
  const trialDays    = Subscription.getDaysLeftInTrial();
  const trialSection = document.getElementById('upgradeTrialNote');

  if (trialSection) {
    if (sub.plan === 'trial' && trialDays > 0) {
      trialSection.textContent = `Your free trial ends in ${trialDays} days.`;
      trialSection.style.display = 'block';
    } else {
      trialSection.style.display = 'none';
    }
  }

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeUpgradeModal() {
  const modal = document.getElementById('upgradeModal');
  if (modal) modal.classList.remove('open');
  document.body.style.overflow = '';
}

// ── RAZORPAY PAYMENT ─────────────────────────
async function initiateRazorpayPayment(plan, period) {
  const prices = {
    plus_monthly:  { amount: 14900, name: 'CalmCanvas Plus — Monthly' },
    plus_yearly:   { amount: 99900, name: 'CalmCanvas Plus — Yearly'  },
    pro_monthly:   { amount: 29900, name: 'CalmCanvas Pro — Monthly'  },
    pro_yearly:    { amount: 199900, name: 'CalmCanvas Pro — Yearly'  },
  };

  const key     = `${plan}_${period}`;
  const product = prices[key];
  if (!product) return;

  const user = JSON.parse(localStorage.getItem('cc_user') || '{}');

  const options = {
    key:         'YOUR_RAZORPAY_KEY_ID', // ← replace with your Razorpay key
    amount:      product.amount,
    currency:    'INR',
    name:        'CalmCanvas',
    description: product.name,
    image:       './icon.png',
    prefill: {
      name:  user.name  || '',
      email: user.email || '',
    },
    theme: { color: '#3d5c35' },
    handler: async function(response) {
      // Payment successful
      const months = period === 'yearly' ? 12 : 1;
      Subscription.activate(plan, response.razorpay_payment_id, months);
      updateUsageBanner();
      updateProfileSubscriptionLabel();
      closeUpgradeModal();
      showToast(`Welcome to ${plan === 'plus' ? 'CalmCanvas Plus' : 'CalmCanvas Pro'} 🌿`);
    },
    modal: {
      ondismiss: () => {
        showToast('Payment cancelled. Your free trial continues. 🌿');
      }
    }
  };

  const rzp = new window.Razorpay(options);
  rzp.open();
}

// ── STRIPE PAYMENT ───────────────────────────
async function initiateStripePayment(plan, period) {
  // Stripe requires a backend to create checkout sessions
  // For now, redirect to a Stripe payment link
  const links = {
    plus_monthly:  'https://buy.stripe.com/your_plus_monthly_link',  // ← replace
    plus_yearly:   'https://buy.stripe.com/your_plus_yearly_link',   // ← replace
    pro_monthly:   'https://buy.stripe.com/your_pro_monthly_link',   // ← replace
    pro_yearly:    'https://buy.stripe.com/your_pro_yearly_link',    // ← replace
  };

  const key  = `${plan}_${period}`;
  const link = links[key];
  if (link && link !== 'https://buy.stripe.com/your_plus_monthly_link') {
    window.open(link, '_blank');
  } else {
    showToast('International payments coming soon. Use Razorpay for now 🌿');
  }
}

function updateProfileSubscriptionLabel() {
  const label = document.getElementById('subscriptionLabel');
  const badge = document.getElementById('subscriptionBadge');
  if (label) label.textContent = Subscription.getPlanName();
  if (badge) {
    if (Subscription.isPaid()) {
      badge.textContent = '✦ Active';
      badge.style.color = 'var(--gold)';
    } else {
      badge.textContent = 'Soon';
    }
  }
}

// ── TEXTAREA ─────────────────────────────────
function initTextarea() {
  const textarea = document.getElementById('journalInput');
  textarea.addEventListener('input', () => {
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') reflect();
  });
  // Close logout modal on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLogoutModal();
    closeQuickAdd(); 
  });
}

// ── VOICE ENTRY ───────────────────────────────
let recognition   = null;
let isListening   = false;
let voiceBuffer   = '';

function initVoice() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    // Hide mic button if not supported
    const btn = document.getElementById('voiceBtn');
    if (btn) btn.style.display = 'none';
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous    = true;   // keep listening until stopped
  recognition.interimResults = true;  // show words as they're spoken
  recognition.lang          = 'en-IN'; // Indian English — handles accents better

  recognition.onstart = () => {
    isListening = true;
    updateVoiceUI(true);
  };

  recognition.onend = () => {
    if (isListening) {
      // Auto-restart if still supposed to be listening
      // (browser stops after silence)
      recognition.start();
    }
  };

  recognition.onresult = (event) => {
    const textarea = document.getElementById('journalInput');
    let interimText = '';
    let finalText   = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalText += transcript + ' ';
      } else {
        interimText += transcript;
      }
    }

    if (finalText) {
      voiceBuffer += finalText;
      textarea.value = voiceBuffer + interimText;
    } else {
      textarea.value = voiceBuffer + interimText;
    }

    // Auto resize textarea
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';

    // Update status with word count
    const wordCount = textarea.value.trim().split(/\s+/).filter(w => w).length;
    const status = document.getElementById('voiceStatus');
    if (status) status.textContent = `${wordCount} words spoken`;
  };

  recognition.onerror = (event) => {
    if (event.error === 'not-allowed') {
      showToast('Microphone access denied. Please allow mic in browser settings.');
      stopVoice();
    } else if (event.error === 'no-speech') {
      // Silence — normal, don't stop
    } else {
      console.warn('Voice error:', event.error);
    }
  };
}

function toggleVoice() {
  if (!recognition) {
    showToast('Voice entry not supported in this browser. Try Chrome. 🌿');
    return;
  }
  if (isListening) {
    stopVoice();
  } else {
    startVoice();
  }
}

function startVoice() {
  const textarea = document.getElementById('journalInput');
  voiceBuffer    = textarea.value; // preserve existing text

  // If there's existing text, add a space before voice
  if (voiceBuffer && !voiceBuffer.endsWith(' ') && !voiceBuffer.endsWith('\n')) {
    voiceBuffer += ' ';
  }

  isListening = true;
  recognition.start();
  showToast('Listening... speak freely 🎙️');
}

function stopVoice() {
  isListening = false;
  if (recognition) recognition.stop();
  updateVoiceUI(false);

  const status = document.getElementById('voiceStatus');
  if (status) {
    const textarea   = document.getElementById('journalInput');
    const wordCount  = textarea.value.trim().split(/\s+/).filter(w => w).length;
    if (wordCount > 0) {
      status.textContent = `✓ ${wordCount} words transcribed — review and reflect when ready`;
      setTimeout(() => { if (status) status.textContent = ''; }, 4000);
    } else {
      status.textContent = '';
    }
  }
}

function updateVoiceUI(listening) {
  const btn   = document.getElementById('voiceBtn');
  const hint  = document.getElementById('voiceHint');

  if (!btn) return;

  if (listening) {
    btn.textContent  = '⏹️';
    btn.classList.add('listening');
    btn.title        = 'Stop recording';
    if (hint) hint.textContent = ' · 🎙️ Listening...';
  } else {
    btn.textContent  = '🎙️';
    btn.classList.remove('listening');
    btn.title        = 'Speak your thoughts';
    if (hint) hint.textContent = '';
  }
}

// ── LOGOUT ───────────────────────────────────
function logout() {
  // Show confirmation modal instead of logging out directly
  const modal = document.getElementById('logoutModal');
  if (modal) {
    modal.classList.add('visible');
  }
}

function closeLogoutModal() {
  const modal = document.getElementById('logoutModal');
  if (modal) modal.classList.remove('visible');
}

async function confirmLogout() {
  closeLogoutModal();
  try {
    sessionStorage.setItem('cc_logout', 'true');
    await signOut(auth);
  } catch(e) {
    console.warn('Sign out error:', e);
  } finally {
    localStorage.removeItem('cc_user');
    window.location.href = 'login.html';
  }
}

// ── PROFILE SYSTEM ───────────────────────────
const UserPrefs = {
  KEY: 'calmcanvas_prefs',
  load() {
    try { return JSON.parse(localStorage.getItem(this.KEY) || '{}'); }
    catch(e) { return {}; }
  },
  save(data) {
    const current = this.load();
    localStorage.setItem(this.KEY, JSON.stringify({ ...current, ...data }));
  },
};

// ── SUBSCRIPTION SYSTEM ───────────────────────
const Subscription = {
  KEY: 'cc_subscription',

  // Plans
  PLANS: {
    free:  { name: 'Free',            reflectionsPerWeek: 5  },
    trial: { name: 'Plus Trial',      reflectionsPerWeek: 999 },
    plus:  { name: 'CalmCanvas Plus', reflectionsPerWeek: 999 },
    pro:   { name: 'CalmCanvas Studio',  reflectionsPerWeek: 999 },
  },

  load() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY) || 'null') || {
        plan:        'free',
        trialStart:  null,
        trialActive: false,
        expiresAt:   null,
        paymentId:   null,
      };
    } catch(e) {
      return { plan: 'free', trialActive: false };
    }
  },

  save(data) {
    const current = this.load();
    const updated  = { ...current, ...data };
    localStorage.setItem(this.KEY, JSON.stringify(updated));
    // Also save to Firestore
    if (currentUID) {
      setDoc(doc(db, 'users', currentUID, 'subscription', 'current'), updated)
        .catch(e => console.warn('Subscription sync failed:', e));
    }
  },

  async loadFromCloud() {
    if (!currentUID) return;
    try {
      const ref  = doc(db, 'users', currentUID, 'subscription', 'current');
      const snap = await getDocs(query(collection(db, 'users', currentUID, 'subscription')));
      if (!snap.empty) {
        const data = snap.docs[0].data();
        localStorage.setItem(this.KEY, JSON.stringify(data));
      }
    } catch(e) { console.warn('Subscription load failed:', e); }
  },

  // Check if user is on paid plan or active trial
  isPaid() {
    const sub = this.load();
    if (sub.plan === 'plus' || sub.plan === 'pro') {
      // Check if subscription is still active
      if (sub.expiresAt && new Date(sub.expiresAt) < new Date()) {
        // Expired — downgrade to free
        this.save({ plan: 'free', expiresAt: null });
        return false;
      }
      return true;
    }
    if (sub.plan === 'trial' || sub.trialActive) {
      return this.isTrialActive();
    }
    return false;
  },

  isTrialActive() {
    const sub = this.load();
    if (!sub.trialStart) return false;
    const trialEnd = new Date(sub.trialStart);
    trialEnd.setDate(trialEnd.getDate() + 30);
    const active = new Date() < trialEnd;
    if (!active && sub.plan === 'trial') {
      // Trial expired — move to free
      this.save({ plan: 'free', trialActive: false });
    }
    return active;
  },

  getDaysLeftInTrial() {
    const sub = this.load();
    if (!sub.trialStart) return 0;
    const trialEnd = new Date(sub.trialStart);
    trialEnd.setDate(trialEnd.getDate() + 30);
    const diff = Math.ceil((trialEnd - new Date()) / 86400000);
    return Math.max(0, diff);
  },

  // Start free trial for new users
  startTrial() {
    const sub = this.load();
    if (sub.trialStart) return; // Already had trial
    this.save({
      plan:        'trial',
      trialStart:  new Date().toISOString(),
      trialActive: true,
    });
    console.log('CalmCanvas Plus trial started 🌿');
  },

  // Activate paid plan after payment
  activate(plan, paymentId, months = 1) {
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + months);
    this.save({
      plan,
      paymentId,
      expiresAt:   expiresAt.toISOString(),
      trialActive: false,
    });
  },

  getPlan() {
    const sub = this.load();
    if (this.isPaid()) return sub.plan;
    return 'free';
  },

  getPlanName() {
    const plan = this.getPlan();
    return this.PLANS[plan]?.name || 'Free';
  },
};

// ── USAGE TRACKER ────────────────────────────
const UsageTracker = {
  KEY: 'cc_usage',

  getWeekKey() {
    const now  = new Date();
    const week = Math.floor(now.getTime() / (7 * 24 * 60 * 60 * 1000));
    return `week_${week}`;
  },

  load() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY) || '{}');
    } catch(e) { return {}; }
  },

  getReflectionsThisWeek() {
    const data = this.load();
    return data[this.getWeekKey()] || 0;
  },

  incrementReflection() {
    const data    = this.load();
    const weekKey = this.getWeekKey();
    data[weekKey] = (data[weekKey] || 0) + 1;
    localStorage.setItem(this.KEY, JSON.stringify(data));
  },

  canReflect() {
    if (Subscription.isPaid()) return true;
    const used  = this.getReflectionsThisWeek();
    const limit = Subscription.PLANS.free.reflectionsPerWeek;
    return used < limit;
  },

  getUsageSummary() {
    const used  = this.getReflectionsThisWeek();
    const limit = Subscription.PLANS.free.reflectionsPerWeek;
    const isPaid = Subscription.isPaid();
    return { used, limit, isPaid };
  },
};

// ── PROFILE PICTURE ───────────────────────────
async function handleAvatarUpload(input) {
  const file = input.files[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    showToast('Photo must be under 5MB 🌿');
    return;
  }

  // ── Show local preview IMMEDIATELY (no waiting) ──
  const reader = new FileReader();
  reader.onload = (e) => {
    const localUrl = e.target.result;

    // ── Save to localStorage IMMEDIATELY so it persists on re-open ──
    const storedImmediate = JSON.parse(localStorage.getItem('cc_user') || '{}');
    storedImmediate.photoURL = localUrl;
    localStorage.setItem('cc_user', JSON.stringify(storedImmediate));

    // Update all avatar displays with local data URL right now
    const imgIds  = ['topbarAvatarImg','sheetAvatarImg','avatarPreviewImg','profilePageAvatarImg'];
    const initIds = ['topbarAvatarInitial','sheetProfileInitial','avatarPreviewInitial',
                     'sidebarProfileInitial','profilePageAvatarInitial'];
    imgIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.src = localUrl; el.style.display = 'block'; }
    });
    initIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    showToast('Photo updated 🌿');
  };
  reader.readAsDataURL(file);

  // ── Compress aggressively for avatars (400px max, 0.72 quality) ──
  const compress = (f) => new Promise(resolve => {
    const canvas = document.createElement('canvas');
    const ctx    = canvas.getContext('2d');
    const img    = new Image();
    img.onload = () => {
      const max  = 400;
      let { width: w, height: h } = img;
      if (w > h) { if (w > max) { h = Math.round(h * max / w); w = max; } }
      else        { if (h > max) { w = Math.round(w * max / h); h = max; } }
      canvas.width  = w;
      canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(img.src);
      canvas.toBlob(
        blob => resolve(new File([blob], f.name, { type: 'image/jpeg' })),
        'image/jpeg', 0.72
      );
    };
    img.src = URL.createObjectURL(f);
  });

  // ── Upload in background — user already sees the new photo ──
  try {
    const compressed  = await compress(file);
    const storageRef  = ref(storage, `avatars/${currentUID}/profile.jpg`);
    await uploadBytes(storageRef, compressed);
    const url = await getDownloadURL(storageRef);

    // Update Firebase Auth profile
    const { getAuth, updateProfile } = await import(
      'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js'
    );
    await updateProfile(getAuth().currentUser, { photoURL: url });

    // Persist URL to localStorage
    const stored = JSON.parse(localStorage.getItem('cc_user') || '{}');
    stored.photoURL = url;
    localStorage.setItem('cc_user', JSON.stringify(stored));

  } catch(e) {
    console.warn('Avatar upload failed:', e);
    // Don't show error — local preview is already showing, silent retry is fine
  }
}

function updateAllAvatars(photoURL, initial) {
  const user = JSON.parse(localStorage.getItem('cc_user') || '{}');
  const name = user.name || user.email || '?';
  const init = initial || (name[0] || '?').toUpperCase();
  const url  = photoURL || user.photoURL || null;

  // All avatar image elements
  const imgIds = ['topbarAvatarImg', 'sheetAvatarImg', 'avatarPreviewImg'];
  const initIds = ['topbarAvatarInitial', 'sheetProfileInitial', 'avatarPreviewInitial', 'sidebarProfileInitial'];

  imgIds.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (url) { el.src = url; el.style.display = 'block'; }
    else { el.style.display = 'none'; }
  });

  initIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = init;
      el.style.display = url ? 'none' : 'block';
    }
  });
}

function openProfile() {
  // Populate user info
  const user = JSON.parse(localStorage.getItem('cc_user') || '{}');
  const name  = user.name  || user.email || 'You';
  const email = user.email || '';
  const initial = (name[0] || '?').toUpperCase();

  // Set all avatar initials
  ['sheetProfileInitial'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = initial;
  });
  ['sheetProfileName'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = name;
  });
  ['sheetProfileEmail'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = email;
  });

  // Pre-fill account fields
  const nameInput  = document.getElementById('accountName');
  const emailInput = document.getElementById('accountEmail');
  const prefEmail  = document.getElementById('prefEmail');
  if (nameInput)  nameInput.value  = name;
  if (emailInput) emailInput.value = email;
  if (prefEmail)  prefEmail.value  = UserPrefs.load().notifEmail || email;

  // Set current language
  const lang = UserPrefs.load().language || 'auto';
  selectLanguage(lang, null, true); // silent = true

  // Show sheet
  document.getElementById('profileOverlay').classList.add('visible');
  document.getElementById('profileSheet').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeProfile() {
  document.getElementById('profileOverlay').classList.remove('visible');
  document.getElementById('profileSheet').classList.remove('open');
  document.body.style.overflow = '';
  // Close any open subsheets
  document.querySelectorAll('.profile-subsheet').forEach(s => s.classList.remove('open'));
}

function openProfileSection(section) {
  if (section === 'invite') {
    const user = JSON.parse(localStorage.getItem('cc_user') || '{}');
    const el = document.getElementById('inviteCodeText');
    if (el) el.textContent = `calmcanvas.app/invite/${(user.uid || 'user').slice(0, 8)}`;
  }

  document.getElementById(`subsheet-${section}`)?.classList.add('open');
  spawnProfileParticles();
}

function closeSubsheet(section) {
  document.getElementById(`subsheet-${section}`)?.classList.remove('open');
}

function initProfileAvatar() {
  const user    = JSON.parse(localStorage.getItem('cc_user') || '{}');
  const name    = user.name || user.email || '?';
  const initial = (name[0] || '?').toUpperCase();
  const photoURL = user.photoURL || null;

  updateAllAvatars(photoURL, initial);

 // Sidebar name + email
  const nameEl  = document.getElementById('sidebarProfileName');
  const emailEl = document.getElementById('sidebarProfileEmail');
  if (nameEl)  nameEl.textContent  = name;
  if (emailEl) emailEl.textContent = user.email || '';
}

// ── Account Settings ──
async function saveAccountSettings() {
  const name = document.getElementById('accountName').value.trim();
  if (!name) { showToast('Please enter a name 🌿'); return; }

  try {
    const { getAuth, updateProfile } = await import(
      'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js'
    );
    const user = getAuth().currentUser;
    if (user) await updateProfile(user, { displayName: name });

    // Update localStorage
    const stored = JSON.parse(localStorage.getItem('cc_user') || '{}');
    stored.name  = name;
    localStorage.setItem('cc_user', JSON.stringify(stored));

    initProfileAvatar();
    showToast('Name updated 🌿');
    closeSubsheet('account');
  } catch(e) {
    showToast('Could not update name. Try again.');
  }
}

async function sendPasswordReset() {
  try {
    const { getAuth, sendPasswordResetEmail } = await import(
      'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js'
    );
    const user = getAuth().currentUser;
    if (user?.email) {
      await sendPasswordResetEmail(getAuth(), user.email);
      showToast('Reset email sent! Check your inbox 📧');
    }
  } catch(e) {
    showToast('Could not send reset email. Try again.');
  }
}

// ── Email Preferences ──
function saveEmailPrefs() {
  const email = document.getElementById('prefEmail').value.trim();
  if (!email) { showToast('Please enter an email 🌿'); return; }
  UserPrefs.save({ notifEmail: email });
  showToast('Email preferences saved 🌿');
  closeSubsheet('email-prefs');
}

// ── Language ──
function selectLanguage(lang, btn, silent = false) {
  UserPrefs.save({ language: lang });

  // Update UI selection
  document.querySelectorAll('.lang-option').forEach(b => b.classList.remove('selected'));
  if (btn) {
    btn.classList.add('selected');
  } else {
    const target = document.querySelector(`[data-lang="${lang}"]`);
    if (target) target.classList.add('selected');
  }

  // Update label in main profile list
  const labels = { auto: 'Auto-detect (recommended)', english: 'English only', hinglish: 'Hinglish (Hindi + English)' };
  const labelEl = document.getElementById('currentLangLabel');
  if (labelEl) labelEl.textContent = labels[lang] || 'Auto-detect';

  if (!silent) showToast('Language preference saved 🌿');
}

function saveLanguagePrefs() {
  showToast('Language saved 🌿');
  closeSubsheet('language');
}

function openAffirmationsSettings() {
  // Show today's affirmation preview
  const preview = document.getElementById('affirmationPreviewText');
  if (preview) preview.textContent = getDailyAffirmation();

  // Set toggle state
  const prefs   = UserPrefs.load();
  const toggle  = document.getElementById('affirmToggle');
  if (toggle) toggle.checked = prefs.affirmationsEnabled || false;

  // Set time
  const timeInput = document.getElementById('affirmTime');
  if (timeInput) timeInput.value = prefs.affirmationTime || '08:00';

  // Show/hide time row
  toggleAffirmTimeRow(prefs.affirmationsEnabled);

  openProfileSection('affirmations');
}

function toggleAffirmations(enabled) {
  UserPrefs.save({ affirmationsEnabled: enabled });
  toggleAffirmTimeRow(enabled);
  const label = document.getElementById('affirmStatusLabel');
  if (label) {
    label.textContent = enabled
      ? `On · ${UserPrefs.load().affirmationTime || '08:00'}`
      : 'Set up daily affirmation';
  }
  if (enabled) {
    showToast('Affirmations enabled 🌿');
  }
}

function toggleAffirmTimeRow(show) {
  const row = document.getElementById('affirmTimeRow');
  if (row) row.style.display = show ? 'block' : 'none';
}

// ── Feedback ──
async function submitFeedback() {
  const type = document.getElementById('feedbackType').value;
  const text = document.getElementById('feedbackText').value.trim();

  if (!text) { showToast('Please write your feedback first 🌿'); return; }

  try {
    // Save to Firestore under feedback collection
    const user    = JSON.parse(localStorage.getItem('cc_user') || '{}');
    const feedbackData = {
      uid:       currentUID || 'anonymous',
      email:     user.email || '',
      type,
      text,
      date:      new Date().toISOString(),
      appVersion: 'v1.0',
    };
    await setDoc(
      doc(db, 'feedback', String(Date.now())),
      feedbackData
    );
    document.getElementById('feedbackText').value = '';
    showToast('Feedback sent! Thank you 🌿');
    closeSubsheet('feedback');
  } catch(e) {
    showToast('Could not send feedback. Try again.');
  }
}

// ── Language preference in AI prompt ──
function getLanguageInstruction(text) {
  const prefs = UserPrefs.load();
  const lang  = prefs.language || 'auto';

  if (lang === 'english') {
    return `LANGUAGE: Always respond in simple clear English only, regardless of what language the user writes in.`;
  }
  if (lang === 'hinglish') {
    return `LANGUAGE — NATURAL HINGLISH: Always respond in natural urban Hinglish.
Rules: Mostly Hindi for emotion. English only where it flows naturally.
NEVER use: tu, tera, tere, tune. Drop pronouns where possible.
RIGHT: "Jo likha hai — woh sirf words nahi lagte." WRONG: "Tera dil sad lag rha h." ❌`;
  }
  // Auto-detect
  return detectLanguageContext(text) === 'hinglish'
    ? `LANGUAGE — NATURAL HINGLISH: The person wrote in Hinglish. Respond in natural urban Hinglish.
Rules: Mostly Hindi for emotion. English only where natural. NEVER tu/tera/tere/tune.
RIGHT: "Kabhi kabhi na… thakan ka reason sirf kaam nahi hota." WRONG: "Tera dil sad h." ❌`
    : `LANGUAGE: Simple warm clear English. Like a thoughtful friend texts someone they care about.`;
}

// ── OFFLINE MODE ─────────────────────────────
function initOfflineMode() {
  const indicator = document.getElementById('offlineIndicator');

  function updateOnlineStatus() {
    if (navigator.onLine) {
      // Back online — hide indicator and sync
      if (indicator) indicator.classList.remove('visible');
      syncOfflineEntries();
    } else {
      // Offline — show indicator
      if (indicator) indicator.classList.add('visible');
    }
  }

  window.addEventListener('online',  updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);

  // Check immediately on load
  if (!navigator.onLine && indicator) {
    indicator.classList.add('visible');
  }
}

async function syncOfflineEntries() {
  if (!currentUID) return;

  showToast('Back online — syncing your entries... 🌿');

  try {
    // Sync all local entries to Firestore
    const entries = Storage.loadLocal();
    for (const entry of entries) {
      await Storage.saveEntry(entry);
    }

    // Sync gratitude entries
    const gratEntries = Storage.loadGratitude();
    for (const entry of gratEntries) {
      if (currentUID) {
        try {
          await setDoc(
            doc(db, 'users', currentUID, 'gratitude', String(entry.id)),
            entry
          );
        } catch(e) { console.warn('Gratitude sync failed:', e); }
      }
    }

    showToast('All entries synced! ✅');
  } catch(e) {
    console.warn('Sync failed:', e);
  }
}


// ── MOBILE NAV ───────────────────────────────
function setMobileActive(btn) {
  document.querySelectorAll('.mobile-nav-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

// ── PROFILE PAGE (full screen) ───────────────
function openProfilePage() {
  // Populate data
  const user    = JSON.parse(localStorage.getItem('cc_user') || '{}');
  const name    = user.name  || user.email || 'You';
  const email   = user.email || '';
  const initial = (name[0] || '?').toUpperCase();
  const photoURL = user.photoURL || null;

  // Avatar
  const img = document.getElementById('profilePageAvatarImg');
  const ini = document.getElementById('profilePageAvatarInitial');
  if (img && photoURL) { img.src = photoURL; img.style.display = 'block'; if(ini) ini.style.display = 'none'; }
  else { if(img) img.style.display = 'none'; if(ini) { ini.style.display = 'block'; ini.textContent = initial; } }

  // Name / email
  const nameEl  = document.getElementById('profilePageName');
  const emailEl = document.getElementById('profilePageEmail');
  if (nameEl)  nameEl.textContent  = name;
  if (emailEl) emailEl.textContent = email;

  // Stats
  const entries   = Storage.load();
  const gratitude = Storage.loadGratitude();
  const streak    = calcStreak(entries);
  const seEl  = document.getElementById('profileStatEntries');
  const stEl  = document.getElementById('profileStatStreak');
  const sgEl  = document.getElementById('profileStatGratitude');
  if (seEl) seEl.textContent = entries.length;
  if (stEl) stEl.textContent = streak + (streak > 0 ? '🔥' : '');
  if (sgEl) sgEl.textContent = gratitude.length;

  // Plan
  const planEl = document.getElementById('profilePagePlanName');
  if (planEl) planEl.textContent = Subscription.getPlanName();

  // Language label
  const langEl = document.getElementById('profileLangLabel');
  if (langEl) {
    const lang = UserPrefs.load().language || 'auto';
    const labels = { auto: 'Auto-detect (recommended)', english: 'English only', hinglish: 'Hinglish' };
    langEl.textContent = labels[lang] || 'Auto-detect';
  }

  // Affirmation label
  const affEl = document.getElementById('profileAffirmLabel');
  if (affEl) {
    const prefs = UserPrefs.load();
    affEl.textContent = prefs.affirmationsEnabled
      ? `On · ${prefs.affirmationTime || '08:00'}`
      : 'Set up daily affirmation';
  }

  // Spawn particles
  spawnProfileParticles();

  // Open
  const overlay = document.getElementById('profilePageOverlay');
  if (overlay) {
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

function closeProfilePage() {
  const overlay = document.getElementById('profilePageOverlay');
  if (overlay) overlay.classList.remove('open');
  document.body.style.overflow = '';
}

function spawnProfileParticles() {
  const containers = document.querySelectorAll('.profile-particles');
  if (!containers.length) return;

  containers.forEach((container) => {
    container.innerHTML = '';

    for (let i = 0; i < 18; i++) {
      const p = document.createElement('div');
      p.className = 'profile-particle';
      p.style.left = Math.random() * 100 + '%';
      p.style.bottom = '-10px';
      p.style.width = (Math.random() * 3 + 2) + 'px';
      p.style.height = p.style.width;
      p.style.animationDuration = (Math.random() * 12 + 8) + 's';
      p.style.animationDelay = (Math.random() * 10) + 's';
      p.style.opacity = Math.random() * 0.6 + 0.3;
      container.appendChild(p);
    }
  });
}

function toggleQuickAddWidget(enabled) {
  UserPrefs.save({ quickAddWidget: enabled });
  showToast(enabled
    ? 'Widget enabled — add CalmCanvas to your homescreen to use it 🌿'
    : 'Widget disabled 🌿'
  );
}

// Update mnav profile initial
function updateMnavAvatar() {
  const user    = JSON.parse(localStorage.getItem('cc_user') || '{}');
  const name    = user.name || user.email || '?';
  const initial = (name[0] || '?').toUpperCase();
  const el      = document.getElementById('mnavProfileInitial');
  if (el) el.textContent = initial;
}

// ── INVITE FRIENDS ───────────────────────────
function copyInviteCode() {
  const user = JSON.parse(localStorage.getItem('cc_user') || '{}');
  const code = `calmcanvas.app/invite/${(user.uid || 'user').slice(0,8)}`;
  navigator.clipboard.writeText(code).then(() => {
    showToast('Invite link copied! 🌿');
  }).catch(() => showToast('Could not copy — try manually'));
}

function shareInvite() {
  const user = JSON.parse(localStorage.getItem('cc_user') || '{}');
  const code = `calmcanvas.app/invite/${(user.uid || 'user').slice(0,8)}`;
  if (navigator.share) {
    navigator.share({
      title: 'Join me on CalmCanvas',
      text: 'I use CalmCanvas for journaling and emotional reflection. Join me and we both get 20% off! 🌿',
      url: code,
    });
  } else {
    copyInviteCode();
  }
}

// ── DESKTOP QR SCANNER ───────────────────────
let qrStream = null;

async function startDesktopScanner() {
  const btn   = document.getElementById('qrStartBtn');
  const video = document.getElementById('qrVideo');
  try {
    qrStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' }
    });
    video.srcObject = qrStream;
    if (btn) btn.textContent = '⏹ Stop Camera';
    if (btn) btn.onclick = stopDesktopScanner;
    showToast('Desktop login coming soon — scanner UI is live 🌿');
  } catch(e) {
    showToast('Camera access denied. Please allow camera in browser settings.');
  }
}

function stopDesktopScanner() {
  if (qrStream) {
    qrStream.getTracks().forEach(t => t.stop());
    qrStream = null;
  }
  const video = document.getElementById('qrVideo');
  if (video) video.srcObject = null;
  const btn = document.getElementById('qrStartBtn');
  if (btn) { btn.textContent = '📷 Start Camera'; btn.onclick = startDesktopScanner; }
}

// ── RATE APP ─────────────────────────────────
let selectedRating = 0;

function selectRating(val) {
  selectedRating = val;
  document.querySelectorAll('.rate-emoji-btn').forEach(btn => {
    btn.classList.toggle('selected', parseInt(btn.dataset.rating) === val);
  });
}

async function submitRating() {
  if (!selectedRating) {
    showToast('Please select a rating first 🌿');
    return;
  }
  const message = document.getElementById('rateMessageText')?.value.trim() || '';
  const user    = JSON.parse(localStorage.getItem('cc_user') || '{}');
  try {
    await setDoc(doc(db, 'feedback', `rating_${Date.now()}`), {
      type:    'rating',
      rating:  selectedRating,
      message,
      uid:     currentUID || 'anonymous',
      email:   user.email || '',
      date:    new Date().toISOString(),
    });
    showToast('Thank you for your feedback! 🌿');
    closeSubsheet('rate');
  } catch(e) {
    showToast('Could not submit. Please try again.');
  }
}

// ── HARDWARE BACK BUTTON HANDLER ─────────────
function handleBackButton() {
  // Priority order: close deepest open layer first

  // Profile subsheets
  const openSubsheet = document.querySelector('.profile-subsheet.open');
  if (openSubsheet) {
    openSubsheet.classList.remove('open');
    return;
  }
  // Profile page
  if (document.getElementById('profilePageOverlay')?.classList.contains('open')) {
    closeProfilePage();
    return;
  }
  // Treasure editor
  if (document.getElementById('treasureEditorOverlay')?.classList.contains('open')) {
    closeTreasureEditor();
    return;
  }
  // Treasure detail
  if (document.getElementById('treasureDetailOverlay')?.classList.contains('open')) {
    closeTreasureDetail();
    return;
  }
  // Upgrade modal
  if (document.getElementById('upgradeModal')?.classList.contains('open')) {
    closeUpgradeModal();
    return;
  }
  // Entry modal
  if (document.getElementById('entryModal')?.classList.contains('open')) {
    closeModal();
    return;
  }
  // Quick add
  if (document.getElementById('quickAddModal')?.classList.contains('visible')) {
    closeQuickAdd();
    return;
  }
  // Gratitude detail
  if (document.getElementById('gratDetailModal')?.classList.contains('open')) {
    closeGratitudeDetail();
    return;
  }
  // Non-journal views → go back to journal
  if (State.currentView !== 'journal') {
    navigate('journal');
    return;
  }
  // Already on journal, nothing to go back to — stay in app
}

function initBackButton() {
  // Push initial state so back button has something to intercept
  history.pushState({ page: 'app' }, '', window.location.href);

  window.addEventListener('popstate', () => {
    // Always push state again to prevent leaving the app
    history.pushState({ page: 'app' }, '', window.location.href);
    handleBackButton();
  });
}

// ── CROP SYSTEM ───────────────────────────────
let cropperInstance  = null;
let cropTargetSlot   = null;
let cropOriginalFile = null;

function openCropModal(file, slotOrder) {
  cropTargetSlot   = slotOrder;
  cropOriginalFile = file;

  const overlay = document.getElementById('cropModalOverlay');
  const img     = document.getElementById('cropImage');

  if (cropperInstance) {
    cropperInstance.destroy();
    cropperInstance = null;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    img.src = e.target.result;
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';

    // Init Cropper after image loads
    img.onload = () => {
      cropperInstance = new Cropper(img, {
        aspectRatio:   4 / 3,
        viewMode:      1,
        movable:       true,
        zoomable:      true,
        rotatable:     false,
        scalable:      false,
        autoCropArea:  0.9,
        background:    false,
      });
    };
  };
  reader.readAsDataURL(file);
}

function cancelCrop() {
  if (cropperInstance) { cropperInstance.destroy(); cropperInstance = null; }
  document.getElementById('cropModalOverlay').classList.remove('open');
  document.body.style.overflow = '';
  cropTargetSlot   = null;
  cropOriginalFile = null;
}

function confirmCrop() {
  if (!cropperInstance) return;

  const canvas  = cropperInstance.getCroppedCanvas({ width: 1200, height: 900 });
  const slot    = cropTargetSlot;

  canvas.toBlob((blob) => {
    const croppedFile = new File([blob], cropOriginalFile.name, { type: 'image/jpeg' });
    const dataUrl     = canvas.toDataURL('image/jpeg', 0.88);

    // Remove existing photo in this slot
    treasureEditor.photos = treasureEditor.photos.filter(p => p.order !== slot);

    treasureEditor.photos.push({
      id:       `photo-${Date.now()}`,
      file:     croppedFile,
      dataUrl,
      caption:  '',
      order:    slot,
      url:      null,
      path:     null,
      uploaded: false,
    });

    renderEditorPhotoSlots();
    cancelCrop();
  }, 'image/jpeg', 0.88);
}

// ── INIT ─────────────────────────────────────
async function init() {
  initBackButton();
  initBackground();
  setGreeting();
  renderMoods();
  initTextarea();
  initPromptLibrary();
  initOfflineMode();
  initVoice();
  initQuickAdd();
  initProfileAvatar();
  updateMnavAvatar();
  showDailyAffirmation();
  
  await Storage.cleanBin();
  showToast('Syncing your entries... 🌿');
  await Storage.loadFromCloud();
  await Storage.loadBinFromCloud();
  await Storage.loadGratitudeFromCloud();
  await Storage.loadNarrativeFromCloud();
  updateEntryBadge();

// Start tour for first time users
  if (shouldShowTour()) {
    setTimeout(() => startTour(), 1200);
  }

  // Start trial for new users
Subscription.startTrial();

// Load subscription from cloud
await Subscription.loadFromCloud();
await Portrait.loadFromCloud();

// Update usage banner
updateUsageBanner();

// Update profile subscription label
updateProfileSubscriptionLabel();

await Treasures.loadFromCloud();

  // Expose to global scope for HTML onclick handlers
  window.navigate        = navigate;
  window.selectMood      = selectMood;
  window.selectSubMood   = selectSubMood;
  window.skipSubMood     = skipSubMood;
  window.reflect         = reflect;
  window.resetJournal    = resetJournal;
  window.pickPrompt      = pickPrompt;
  window.openEntry       = openEntry;
  window.closeModal      = closeModal;
  window.deleteEntry     = deleteEntry;
  window.restoreEntry    = restoreEntry;
  window.generateClarity = generateClarity;
  window.logout          = logout;
  window.setMobileActive = setMobileActive;
  window.handleSearch    = handleSearch;
  window.clearSearch     = clearSearch;
  window.submitGratitude = submitGratitude;
  window.resetGratitude  = resetGratitude;
  window.autoResizeGrat  = autoResizeGrat;
  window.shufflePrompts  = shufflePrompts;
  window.usePrompt       = usePrompt;
  window.dismissCrisis   = dismissCrisis;
  window.syncOfflineEntries = syncOfflineEntries;
  window.generateNarrative  = generateNarrative;
  window.toggleVoice     = toggleVoice;
  window.logout          = logout;
  window.closeLogoutModal = closeLogoutModal;
  window.confirmLogout   = confirmLogout;
  window.openQuickAdd    = openQuickAdd;
  window.closeQuickAdd   = closeQuickAdd;
  window.selectQuickMood = selectQuickMood;
  window.saveQuickEntry  = saveQuickEntry;
  window.openGratitudeDetail  = openGratitudeDetail;
  window.closeGratitudeDetail = closeGratitudeDetail;
  window.openProfile         = openProfile;
  window.closeProfile        = closeProfile;
  window.openProfileSection  = openProfileSection;
  window.closeSubsheet       = closeSubsheet;
  window.saveAccountSettings = saveAccountSettings;
  window.sendPasswordReset   = sendPasswordReset;
  window.saveEmailPrefs      = saveEmailPrefs;
  window.selectLanguage      = selectLanguage;
  window.saveLanguagePrefs   = saveLanguagePrefs;
  window.submitFeedback      = submitFeedback;
  window.handleAvatarUpload = handleAvatarUpload;
  window.startTour          = startTour;
  window.endTour            = endTour;
  window.nextTourStep       = nextTourStep;
  window.restartTour        = restartTour;
  window.dismissAffirmation            = dismissAffirmation;
  window.requestNotificationPermission = requestNotificationPermission;
  window.scheduleAffirmationNotification = scheduleAffirmationNotification;
  window.openAffirmationsSettings      = openAffirmationsSettings;
  window.toggleAffirmations            = toggleAffirmations;
  window.showUpgradeModal          = showUpgradeModal;
  window.closeUpgradeModal         = closeUpgradeModal;
  window.initiateRazorpayPayment   = initiateRazorpayPayment;
  window.initiateStripePayment     = initiateStripePayment;
  window.sendBrainstormMessage     = sendBrainstormMessage;
  window.clearBrainstorm           = clearBrainstorm;
  window.openSessionHistory        = openSessionHistory;
  window.closeSessionHistory       = closeSessionHistory;
  window.continueSession           = continueSession;
  window.deleteSession             = deleteSession;
  window.newBrainstormSession      = newBrainstormSession;
  window.generateInnerPortrait = generateInnerPortrait;
  window.openTreasureEditor         = openTreasureEditor;
  window.closeTreasureEditor        = closeTreasureEditor;
  window.saveTreasure               = saveTreasure;
  window.handleTreasurePhotoUpload  = handleTreasurePhotoUpload;
  window.removeTreasurePhoto        = removeTreasurePhoto;
  window.addTreasureTag             = addTreasureTag;
  window.removeTreasureTag          = removeTreasureTag;
  window.openTreasureDetail         = openTreasureDetail;
  window.closeTreasureDetail        = closeTreasureDetail;
  window.deleteTreasure             = deleteTreasure;
  window.exportTreasurePDF          = exportTreasurePDF;
  window.openProfilePage   = openProfilePage;
  window.closeProfilePage  = closeProfilePage;
  window.toggleQuickAddWidget = toggleQuickAddWidget;
  window.openProfileSection   = openProfileSection;
  window.copyInviteCode       = copyInviteCode;
  window.shareInvite          = shareInvite;
  window.startDesktopScanner  = startDesktopScanner;
  window.stopDesktopScanner   = stopDesktopScanner;
  window.selectRating         = selectRating;
  window.submitRating         = submitRating;
  window.handleBackButton = handleBackButton;
  window.cancelCrop  = cancelCrop;
  window.confirmCrop = confirmCrop;
}


// ── PWA Service Worker ────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(() => console.log('CalmCanvas SW registered 🌿'))
      .catch(err => console.log('SW error:', err));
  });
}

// ── PhotoLog App ─────────────────────────────────────────────────────
// Stores entries in localStorage; uses Anthropic API to extract
// date & location from uploaded photos.

const STORAGE_KEY = 'photolog_entries';

// ── DOM refs ──────────────────────────────────────────────────────────
const openBtn       = document.getElementById('openUpload');
const closeBtn      = document.getElementById('closeModal');
const overlay       = document.getElementById('modalOverlay');
const dropZone      = document.getElementById('dropZone');
const fileInput     = document.getElementById('fileInput');
const previewImg    = document.getElementById('previewImg');
const apiKeyInput   = document.getElementById('apiKey');
const analyzeBtn    = document.getElementById('analyzeBtn');
const progressWrap  = document.getElementById('progressWrap');
const progressBar   = document.getElementById('progressBar');
const progressLabel = document.getElementById('progressLabel');
const timeline      = document.getElementById('timeline');
const emptyState    = document.getElementById('emptyState');
const photoCount    = document.getElementById('photo-count');
const template      = document.getElementById('entryTemplate');

// ── State ─────────────────────────────────────────────────────────────
let currentFile   = null;
let currentBase64 = null;

// ── Init ──────────────────────────────────────────────────────────────
loadEntries();

// Restore saved API key
const savedKey = localStorage.getItem('anthropic_key');
if (savedKey) apiKeyInput.value = savedKey;

// ── Modal ─────────────────────────────────────────────────────────────
openBtn.addEventListener('click', () => overlay.classList.add('open'));
closeBtn.addEventListener('click', closeModal);
overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });

function closeModal () {
  overlay.classList.remove('open');
  resetUpload();
}

// ── Drop Zone ─────────────────────────────────────────────────────────
dropZone.addEventListener('click', () => fileInput.click());

dropZone.addEventListener('dragover', e => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) handleFile(file);
});

fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) handleFile(fileInput.files[0]);
});

apiKeyInput.addEventListener('input', updateAnalyzeBtn);

function handleFile (file) {
  currentFile = file;
  const reader = new FileReader();
  reader.onload = ev => {
    currentBase64 = ev.target.result.split(',')[1];
    previewImg.src = ev.target.result;
    previewImg.style.display = 'block';
    dropZone.querySelector('.drop-inner').style.display = 'none';
    updateAnalyzeBtn();
  };
  reader.readAsDataURL(file);
}

function updateAnalyzeBtn () {
  analyzeBtn.disabled = !(currentFile && apiKeyInput.value.trim());
}

function resetUpload () {
  currentFile   = null;
  currentBase64 = null;
  fileInput.value = '';
  previewImg.style.display = 'none';
  previewImg.src = '';
  dropZone.querySelector('.drop-inner').style.display = '';
  analyzeBtn.disabled = true;
  progressWrap.classList.remove('show');
  progressBar.style.width = '0%';
}

// ── Analyse ───────────────────────────────────────────────────────────
analyzeBtn.addEventListener('click', analysePhoto);

async function analysePhoto () {
  const apiKey = apiKeyInput.value.trim();
  localStorage.setItem('anthropic_key', apiKey);

  analyzeBtn.disabled = true;
  progressWrap.classList.add('show');

  setProgress(20, 'Sending photo to AI…');

  const prompt = `You are a photo metadata and content analyser.
Given this photo, extract or infer:
1. DATE — Look for EXIF clues in the image, visible calendars, seasons, shadows, event signage, or any other visual hints. If you cannot determine a specific date, provide a reasonable estimate (e.g. "circa summer 2023") or "Unknown date".
2. LOCATION — Look for landmarks, street signs, architecture styles, landscapes, licence plates, language text, flags, or any geographic indicators. Be as specific as possible (city, country). If unsure, say "Unknown location".
3. CAPTION — Write one evocative sentence (max 20 words) describing the scene in a poetic, diary-like tone.

Respond ONLY with valid JSON in this exact shape, no markdown:
{
  "date": "...",
  "location": "...",
  "caption": "..."
}`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: 'claude-opus-4-5',
        max_tokens: 300,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: currentFile.type,
                data: currentBase64
              }
            },
            { type: 'text', text: prompt }
          ]
        }]
      })
    });

    setProgress(70, 'Parsing response…');

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `HTTP ${response.status}`);
    }

    const data  = await response.json();
    const raw   = data.content.map(b => b.text || '').join('');
    const clean = raw.replace(/```json|```/g, '').trim();
    const meta  = JSON.parse(clean);

    setProgress(100, 'Done!');

    const entry = {
      id:       Date.now(),
      date:     meta.date     || 'Unknown date',
      location: meta.location || 'Unknown location',
      caption:  meta.caption  || '',
      imgSrc:   `data:${currentFile.type};base64,${currentBase64}`
    };

    saveEntry(entry);
    renderEntry(entry, true);
    updateCount();

    setTimeout(() => {
      closeModal();
    }, 600);

  } catch (err) {
    setProgress(0, `Error: ${err.message}`);
    progressBar.style.background = '#c0392b';
    analyzeBtn.disabled = false;
    console.error(err);
  }
}

function setProgress (pct, label) {
  progressBar.style.width = pct + '%';
  progressLabel.textContent = label;
}

// ── Storage ───────────────────────────────────────────────────────────
function loadEntries () {
  const raw = localStorage.getItem(STORAGE_KEY);
  const entries = raw ? JSON.parse(raw) : [];
  entries.forEach(e => renderEntry(e, false));
  updateCount();
}

function saveEntry (entry) {
  const raw = localStorage.getItem(STORAGE_KEY);
  const entries = raw ? JSON.parse(raw) : [];
  entries.unshift(entry);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function deleteEntry (id) {
  const raw = localStorage.getItem(STORAGE_KEY);
  const entries = raw ? JSON.parse(raw) : [];
  const updated = entries.filter(e => e.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  updateCount();
}

// ── Render ────────────────────────────────────────────────────────────
function renderEntry (entry, prepend = true) {
  emptyState.style.display = 'none';

  const clone = template.content.cloneNode(true);
  const article = clone.querySelector('.entry');

  article.dataset.id = entry.id;
  article.querySelector('.entry-img').src = entry.imgSrc;
  article.querySelector('.entry-badge').textContent = entry.date;
  article.querySelector('.entry-location strong').textContent = entry.location;
  article.querySelector('.entry-date em').textContent = entry.date;
  article.querySelector('.entry-caption').textContent = entry.caption;

  article.querySelector('.entry-delete').addEventListener('click', () => {
    deleteEntry(entry.id);
    article.style.opacity = '0';
    article.style.transform = 'scale(.95)';
    article.style.transition = 'all .25s';
    setTimeout(() => {
      article.remove();
      if (document.querySelectorAll('.entry').length === 0) {
        emptyState.style.display = '';
      }
    }, 250);
  });

  if (prepend) {
    timeline.insertBefore(clone, timeline.firstChild);
  } else {
    timeline.appendChild(clone);
  }
}

function updateCount () {
  const n = document.querySelectorAll('.entry').length;
  photoCount.textContent = n === 1 ? '1 memory' : `${n} memories`;
}

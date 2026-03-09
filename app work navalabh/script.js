// App State
let appData = null;
let currentLang = 'en';
let currentCategory = null;

// DOM Elements
const screens = {
    welcome: document.getElementById('welcome-screen'),
    language: document.getElementById('language-screen'),
    category: document.getElementById('category-screen'),
    scheme: document.getElementById('scheme-screen')
};

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch('schemes.json');
        appData = await response.json();

        setupLanguageScreen();
        setupCategoryScreen();
        setupEventListeners();

        // Initial translation (English)
        applyTranslations('en');
    } catch (error) {
        console.error("Error loading app data:", error);
        alert("Failed to load app data. Please try again later.");
    }
});

function setupEventListeners() {
    // Welcome to Language
    document.getElementById('btn-enter').addEventListener('click', () => {
        navigateTo('language-screen');
    });

    // Language to Category
    const btnLangContinue = document.getElementById('btn-language-continue');
    btnLangContinue.addEventListener('click', () => {
        if (!btnLangContinue.classList.contains('disabled')) {
            applyTranslations(currentLang);
            navigateTo('category-screen');
        }
    });

    // Search functionality
    document.getElementById('scheme-search').addEventListener('input', (e) => {
        renderSchemes(currentCategory, e.target.value);
    });

    // Audio Stop
    document.getElementById('btn-stop-audio').addEventListener('click', stopAudio);
}

// --- Navigation ---
function navigateTo(screenId) {
    // Hide all
    Object.values(screens).forEach(screen => {
        screen.classList.remove('active');
    });

    // Show target
    document.getElementById(screenId).classList.add('active');
}

function goBack(screenId) {
    stopAudio();
    navigateTo(screenId);
}

// --- Setup Screens ---
function setupLanguageScreen() {
    const grid = document.getElementById('language-grid');
    grid.innerHTML = '';

    appData.languages.forEach(lang => {
        const card = document.createElement('div');
        card.className = 'lang-card';
        card.innerHTML = `
            <h3>${lang.nativeName}</h3>
            <span>${lang.name}</span>
        `;

        card.addEventListener('click', () => {
            // Remove selected from all
            document.querySelectorAll('.lang-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');

            // Update state
            currentLang = lang.code;

            // Enable continue
            document.getElementById('btn-language-continue').classList.remove('disabled');
        });

        grid.appendChild(card);
    });
}

function setupCategoryScreen() {
    const grid = document.getElementById('category-grid');
    grid.innerHTML = '';

    appData.categories.forEach(cat => {
        const card = document.createElement('div');
        card.className = 'category-card';
        card.innerHTML = `
            <div class="cat-icon-wrapper" style="background-color: ${cat.color}">
                <span>${cat.image}</span>
            </div>
            <h3 data-category-id="${cat.id}">Category Name</h3>
        `;

        card.addEventListener('click', () => {
            currentCategory = cat.id;

            // Set header title
            const t = appData.translations[currentLang];
            document.getElementById('scheme-category-title').textContent = t.categories[cat.id];

            // Render schemes and navigate
            document.getElementById('scheme-search').value = '';
            renderSchemes(cat.id);
            navigateTo('scheme-screen');
        });

        grid.appendChild(card);
    });
}

// --- Rendering Schemes ---
function renderSchemes(categoryId, searchQuery = '') {
    const list = document.getElementById('scheme-list');
    list.innerHTML = '';

    const t = appData.translations[currentLang];

    const filteredSchemes = appData.schemes.filter(s => {
        // Filter by category
        if (s.category !== categoryId) return false;

        // Get content in current lang
        const content = s.content[currentLang];

        // Filter by search
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            return content.name.toLowerCase().includes(query) ||
                content.description.toLowerCase().includes(query);
        }

        return true;
    });

    if (filteredSchemes.length === 0) {
        list.innerHTML = `<p style="text-align:center; color: var(--text-muted); margin-top: 2rem;">No schemes found.</p>`;
        return;
    }

    filteredSchemes.forEach(scheme => {
        const content = scheme.content[currentLang];

        const card = document.createElement('div');
        card.className = 'scheme-card';

        // Prepare text to read aloud
        const textToRead = `${content.name}. ${content.description}. ${t.benefits}: ${content.benefits}. ${t.eligibility}: ${content.eligibility}. ${t.stepsToApply}: ${content.stepsToApply}.`;

        card.innerHTML = `
            <div class="scheme-content">
                <h3 class="scheme-title">${content.name}</h3>
                <p class="scheme-desc">${content.description}</p>
                
                <div class="scheme-details">
                    <div class="detail-item">
                        <h4><i class="fa-solid fa-gift"></i> ${t.benefits}</h4>
                        <p>${content.benefits}</p>
                    </div>
                    <div class="detail-item">
                        <h4><i class="fa-solid fa-users"></i> ${t.eligibility}</h4>
                        <p>${content.eligibility}</p>
                    </div>
                    <div class="detail-item">
                        <h4><i class="fa-solid fa-list-check"></i> ${t.stepsToApply}</h4>
                        <p>${content.stepsToApply}</p>
                    </div>
                </div>
                
                <button class="listen-btn" onclick="playAudio('${escapeHtml(textToRead)}', '${currentLang}')">
                    <i class="fa-solid fa-volume-high"></i> ${t.listen}
                </button>
            </div>
        `;

        list.appendChild(card);
    });
}

// --- Localization ---
function applyTranslations(langCode) {
    const t = appData.translations[langCode];

    // Static attributes
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (t[key]) el.textContent = t[key];
    });

    document.querySelectorAll('[data-i18n-attr]').forEach(el => {
        const [attr, key] = el.getAttribute('data-i18n-attr').split(',');
        if (t[key]) el.setAttribute(attr, t[key]);
    });

    // Category titles
    document.querySelectorAll('[data-category-id]').forEach(el => {
        const catId = el.getAttribute('data-category-id');
        if (t.categories && t.categories[catId]) {
            el.textContent = t.categories[catId];
        }
    });

    // Update document language
    document.documentElement.lang = langCode;
}

// --- Audio Functionality ---
let currentUtterance = null;

function playAudio(text, langCode) {
    if (!('speechSynthesis' in window)) {
        const t = appData.translations[langCode];
        alert(t.alertTtsFail || "Text-to-speech is not supported in this browser.");
        return;
    }

    stopAudio();

    const bcp47Map = {
        'en': 'en-IN',
        'hi': 'hi-IN',
        'te': 'te-IN',
        'ta': 'ta-IN',
        'kn': 'kn-IN',
        'ml': 'ml-IN',
        'bn': 'bn-IN',
        'mr': 'mr-IN'
    };

    const voiceLang = bcp47Map[langCode] || langCode;

    currentUtterance = new SpeechSynthesisUtterance(text);
    currentUtterance.lang = voiceLang;
    currentUtterance.rate = 0.9; // Slightly slower for readability

    currentUtterance.onstart = () => {
        document.getElementById('audio-player').classList.remove('hidden');
    };

    currentUtterance.onend = () => {
        document.getElementById('audio-player').classList.add('hidden');
    };

    currentUtterance.onerror = (e) => {
        console.error('Speech synthesis error', e);
        document.getElementById('audio-player').classList.add('hidden');
    };

    window.speechSynthesis.speak(currentUtterance);
}

function stopAudio() {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
    }
    document.getElementById('audio-player').classList.add('hidden');
}

// --- Utils ---
function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

import { calculateAstroData } from './src/AstroLogic.js';
import { initPalmScanner } from './src/PalmScanner.js';
import { generateReading } from './src/ReadingGenerator.js';
import { translations, dailyContent } from './src/translations.js';

document.addEventListener('DOMContentLoaded', () => {
    const screens = {
        home: document.getElementById('home-screen'),
        form: document.getElementById('form-screen'),
        reader: document.getElementById('reader-screen'),
        palm: document.getElementById('palm-screen'),
        result: document.getElementById('result-screen')
    };

    const state = {
        lang: localStorage.getItem('app-lang') || 'tr',
        birthData: null,
        palmImageData: null,
        astroResults: null,
        selectedReader: 'r1'
    };

    // DEBUG: Global error handler displayed on screen
    window.onerror = function(msg, url, line, col, error) {
        showValidationError(`ERROR: ${msg} [Line: ${line}]`);
        console.error(error);
        return false;
    };

    const langSelect = document.getElementById('lang-select');
    langSelect.value = state.lang;

    // Helper to switch screens
    function showScreen(screenId) {
        Object.values(screens).forEach(s => s.classList.remove('active'));
        screens[screenId].classList.add('active');
        window.scrollTo(0, 0);
    }

    function updateUI() {
        const t = translations[state.lang];
        if (!t) return;

        // Header
        document.getElementById('ui-title').textContent = t.title;
        document.getElementById('ui-tagline').textContent = t.tagline;

        // Home
        document.getElementById('home-title').textContent = t.home_title || (state.lang === 'tr' ? "Kaderinizi Keşfedin" : "Discover Your Destiny");
        document.getElementById('home-desc').textContent = t.home_desc || (state.lang === 'tr' ? "El falınız ve yıldız haritanızın eşsiz uyumuyla geleceğinize ışık tutun." : "Light up your future with the unique harmony of your palmistry and birth chart.");
        document.getElementById('start-btn').textContent = t.start_btn;

        // Form
        document.getElementById('birth-header').textContent = t.birth_header;
        document.getElementById('birth-tagline').textContent = t.birth_tagline;
        document.getElementById('label-date').textContent = t.date_label;
        document.getElementById('label-time').textContent = t.time_label;
        document.getElementById('label-place').textContent = t.place_label;
        document.getElementById('birth-place').placeholder = t.place_placeholder;
        document.getElementById('calc-btn').textContent = t.calc_btn;

        // Palm
        document.getElementById('palm-header').textContent = t.palm_header;
        document.getElementById('palm-tagline').textContent = t.palm_tagline;
        document.getElementById('upload-text').textContent = t.upload_text;
        document.getElementById('open-camera-btn').textContent = t.open_camera;
        document.getElementById('capture-btn').textContent = t.capture_btn;
        document.getElementById('scan-btn').textContent = t.scan_btn;

        // Result
        document.getElementById('result-badge').textContent = t.result_badge;
        document.getElementById('restart-btn').textContent = t.restart_btn;
        
        // If results are already showing, regenerate them in the new language
        if (state.astroResults && state.palmImageData) {
            displayResult(generateReading(state.astroResults, state.palmImageData, state.lang, state.selectedReader));
        }

        // Daily Insight
        document.getElementById('daily-title').textContent = t.daily_title;
        document.getElementById('daily-affirmation-label').textContent = t.daily_affirmation_label;
        document.getElementById('daily-horoscope_label').textContent = t.daily_horoscope_label;
        document.getElementById('share-btn').textContent = t.share_btn;

        // Reader Selection (Dynamic Update)
        if (t.readers) {
            document.getElementById('reader-header').textContent = t.reader_header;
            document.getElementById('reader-tagline').textContent = t.reader_tagline;
            
            // Update individual reader cards
            Object.keys(t.readers).forEach(key => {
                const card = document.querySelector(`.reader-card[data-reader="${key}"]`);
                if (card) {
                    card.querySelector('.reader-name').textContent = t.readers[key].name;
                    card.querySelector('.reader-desc').textContent = t.readers[key].desc;
                    card.querySelector('.reader-select-btn').textContent = t.select_reader;
                }
            });
        }
    }

    langSelect.addEventListener('change', (e) => {
        state.lang = e.target.value;
        localStorage.setItem('app-lang', state.lang);
        updateUI();
    });

    // Initial UI Update
    updateUI();
    showDailyInsight();

    function showDailyInsight() {
        const t = translations[state.lang];
        const affirmations = dailyContent.affirmations[state.lang] || dailyContent.affirmations['en'];
        const randomAff = affirmations[Math.floor(Math.random() * affirmations.length)];
        
        document.getElementById('daily-affirmation').textContent = `"${randomAff}"`;
        
        if (state.astroResults && state.astroResults.sunSign) {
            const horescopes = dailyContent.horoscopes[state.lang] || dailyContent.horoscopes['en'];
            const signReading = horescopes[state.astroResults.sunSign] || "";
            document.getElementById('daily-horoscope').textContent = signReading;
            document.getElementById('daily-insight').classList.remove('hidden');
        } else {
            // Show generic horoscope or just affirmation if sign unknown
            document.getElementById('daily-horoscope').textContent = state.lang === 'tr' ? "Burç yorumunuzu görmek için yıldız haritanızı hesaplayın." : "Calculate your birth chart to see your horoscope.";
            document.getElementById('daily-insight').classList.remove('hidden');
        }
    }

    // --- Home Screen ---
    document.getElementById('start-btn').addEventListener('click', () => {
        showScreen('form');
    });

    // --- Form Screen ---
    const detailsForm = document.getElementById('details-form');
    const birthDateInput = document.getElementById('birth-date');
    const birthPlaceInput = document.getElementById('birth-place');
    
    // Set max date to today
    const todayStr = new Date().toISOString().split('T')[0];
    if (birthDateInput) {
        birthDateInput.setAttribute('max', todayStr);
    }

    function showValidationError(msg) {
        let container = document.querySelector('.toast-container');
        if (!container) {
            container = document.createElement('div');
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
        
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = msg;
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.5s ease';
            setTimeout(() => toast.remove(), 500);
        }, 5000); // 5 seconds for debug
    }

    if (detailsForm) {
        detailsForm.addEventListener('submit', (e) => {
            e.preventDefault();
            try {
                const t = translations[state.lang] || translations['tr'];
                const formData = new FormData(detailsForm);
                const dateVal = formData.get('birth-date');
                const cityVal = (formData.get('birth-place') || "").trim();

                if (!dateVal) {
                    showValidationError(state.lang === 'tr' ? "Lütfen doğum tarihinizi seçin." : "Please select your birth date.");
                    return;
                }

                // Simplified Validation 1: Date must be before today (string compare)
                if (dateVal >= todayStr) {
                    showValidationError(t.error_invalid_date || "Geçersiz tarih.");
                    return;
                }

                // Simplified Validation 2: City validation (Min 2 chars)
                if (cityVal.length < 2) {
                    showValidationError(t.error_invalid_city || "Geçersiz şehir.");
                    return;
                }

                state.birthData = {
                    date: dateVal,
                    time: formData.get('birth-time') || "12:00",
                    place: cityVal
                };
                
                // Calculate Astro Data
                state.astroResults = calculateAstroData(state.birthData);
                
                showDailyInsight(); // Update daily insight with sign
                showScreen('reader');
            } catch (err) {
                showValidationError("Form Processing Error: " + err.message);
                showScreen('reader');
            }
        });
    }

    // --- Reader Screen ---
    document.querySelectorAll('.reader-select-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const readerId = e.target.getAttribute('data-reader');
            const t = translations[state.lang] || translations['tr'];

            if (readerId === 'r4_premium') {
                // Simulate Premium Purchase
                const confirmPurchase = confirm(t.premium_locked + (state.lang === 'tr' ? "\n\nŞimdi kilidi açmak ister misiniz? (Simülasyon)" : "\n\nWould you like to unlock it now? (Simulation)"));
                if (!confirmPurchase) return;
            }

            state.selectedReader = readerId;
            
            // Highlight selected
            document.querySelectorAll('.reader-card').forEach(c => c.classList.remove('active'));
            const selectedCard = document.querySelector(`.reader-card[data-reader="${readerId}"]`);
            if (selectedCard) selectedCard.classList.add('active');
            
            // Go to palm screen
            showScreen('palm');
        });
    });

    // --- Palm Screen ---
    const scanBtn = document.getElementById('scan-btn');
    const palmScanner = initPalmScanner({
        onImageSelection: (data) => {
            state.palmImageData = data;
            scanBtn.classList.remove('disabled');
            scanBtn.disabled = false;
        },
        onScanComplete: async () => {
            // Generate final reading with current language and selected reader
            const finalReading = generateReading(state.astroResults, state.palmImageData, state.lang, state.selectedReader);
            displayResult(finalReading);
            drawPalmOverlays();
            showScreen('result');
        }
    });

    function drawPalmOverlays() {
        const canvas = document.getElementById('palm-overlay');
        const ctx = canvas.getContext('2d');
        const preview = document.getElementById('palm-preview');
        
        // Set canvas size to match preview
        canvas.width = preview.clientWidth;
        canvas.height = preview.clientHeight;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Style for mystical lines
        ctx.strokeStyle = '#D4AF37'; // Gold
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#D4AF37';
        
        const w = canvas.width;
        const h = canvas.height;

        // Fake/Generated Palm Lines for Visual Effect
        // 1. Life Line (Curve)
        ctx.beginPath();
        ctx.moveTo(w * 0.3, h * 0.4);
        ctx.quadraticCurveTo(w * 0.4, h * 0.6, w * 0.6, h * 0.85);
        ctx.stroke();

        // 2. Head Line (Middle)
        ctx.beginPath();
        ctx.moveTo(w * 0.3, h * 0.42);
        ctx.quadraticCurveTo(w * 0.5, h * 0.45, w * 0.75, h * 0.5);
        ctx.stroke();

        // 3. Heart Line (Top)
        ctx.beginPath();
        ctx.moveTo(w * 0.35, h * 0.3);
        ctx.quadraticCurveTo(w * 0.6, h * 0.32, w * 0.85, h * 0.25);
        ctx.stroke();
    }

    // --- Share Result ---
    document.getElementById('share-btn').addEventListener('click', async () => {
        const t = translations[state.lang];
        const shareData = {
            title: t.share_title,
            text: t.share_text,
            url: window.location.href
        };

        if (navigator.share) {
            try {
                await navigator.share(shareData);
            } catch (err) {
                console.log('Share failed:', err);
            }
        } else {
            // Fallback: Copy to clipboard
            const dummy = document.createElement("input");
            document.body.appendChild(dummy);
            dummy.value = `${shareData.title}\n\n${shareData.text}\n\n${shareData.url}`;
            dummy.select();
            document.execCommand("copy");
            document.body.removeChild(dummy);
            showValidationError(state.lang === 'tr' ? "Bağlantı kopyalandı!" : "Link copied to clipboard!");
        }
    });

    scanBtn.addEventListener('click', () => {
        scanBtn.classList.add('disabled');
        scanBtn.disabled = true;
        palmScanner.startScan();
    });

    // --- Result Screen ---
    function displayResult(content) {
        const container = document.getElementById('result-content');
        container.innerHTML = content;
    }

    document.getElementById('restart-btn').addEventListener('click', () => {
        detailsForm.reset();
        state.birthData = null;
        state.palmImageData = null;
        state.astroResults = null;
        palmScanner.reset();
        scanBtn.classList.add('disabled');
        scanBtn.disabled = true;
        showScreen('home');
    });

    // Background Stars Animation (Simple Particle Effect)
    const starsContainer = document.querySelector('.stars-container');
    for (let i = 0; i < 150; i++) {
        const star = document.createElement('div');
        star.className = 'star';
        const size = Math.random() * 2;
        star.style.width = `${size}px`;
        star.style.height = `${size}px`;
        star.style.left = `${Math.random() * 100}%`;
        star.style.top = `${Math.random() * 100}%`;
        star.style.setProperty('--duration', `${Math.random() * 3 + 2}s`);
        star.style.setProperty('--delay', `${Math.random() * 5}s`);
        
        // CSS for stars
        star.style.position = 'absolute';
        star.style.backgroundColor = 'white';
        star.style.borderRadius = '50%';
        star.style.opacity = Math.random();
        star.style.animation = 'twinkle var(--duration) infinite var(--delay)';
        
        starsContainer.appendChild(star);
    }
});

// Twinkle Animation Style (Injected dynamically)
const style = document.createElement('style');
style.textContent = `
    @keyframes twinkle {
        0%, 100% { opacity: 0.3; transform: scale(1); }
        50% { opacity: 1; transform: scale(1.2); }
    }
`;
document.head.appendChild(style);

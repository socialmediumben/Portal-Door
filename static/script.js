// static/script.js - Portal Door v6.3

document.addEventListener('DOMContentLoaded', () => {
    const controlsDiv = document.querySelector('.controls');
    const contentIdInput = document.getElementById('contentIdInput');
    const fetchMediaBtn = document.getElementById('fetchMediaBtn');
    const mediaTitle = document.getElementById('mediaTitle');
    const mediaDisplay = document.getElementById('mediaDisplay');
    const transitionVideo = document.getElementById('transitionVideo');
    const soundToggleBtn = document.getElementById('soundToggleBtn');
    const soundToast = document.getElementById('soundToast');
    const devDatasetList = document.getElementById('devDatasetList');
    const devDatasetTitle = document.getElementById('devDatasetTitle');
    const photoboothToggleBtn = document.getElementById('photoboothToggleBtn');
    const photoboothCanvas = document.getElementById('photoboothCanvas');
    const webcamVideo = document.getElementById('webcamVideo');
    const bgRemovalToggleBtn = document.getElementById('bgRemovalToggleBtn');
    const hotkeyBgRemoval = document.getElementById('hotkeyBgRemoval');
    const costumeContestToggleBtn = document.getElementById('costumeContestToggleBtn');
    const hotkeyContest = document.getElementById('hotkeyContest');
    const impactToggleBtn = document.getElementById('impactToggleBtn');
    const hotkeyImpact = document.getElementById('hotkeyImpact');
    const impactModal = document.getElementById('impactModal');
    const impactCloseBtn = document.getElementById('impactCloseBtn');
    const scriptUrlInput = document.getElementById('scriptUrlInput');

    // Capture Modal Elements
    const captureModal = document.getElementById('captureModal');
    const captureCountdown = document.getElementById('captureCountdown');
    const captureFlash = document.getElementById('captureFlash');
    const captureCanvas = document.getElementById('captureCanvas');
    const captureSpinner = document.getElementById('captureSpinner');
    const captureQrOverlay = document.getElementById('captureQrOverlay');
    const captureQrImg = document.getElementById('captureQrImg');
    const captureDirectLink = document.getElementById('captureDirectLink');
    const qrDoneBtn = document.getElementById('qrDoneBtn');
    const backdropSelectorBar = document.getElementById('backdropSelectorBar');
    const captureConfirmHint = document.getElementById('captureConfirmHint');
    const contestActionRow = document.getElementById('contestActionRow');
    const contestUploadBtn = document.getElementById('contestUploadBtn');
    const contestHotkeyHint = document.getElementById('contestHotkeyHint');
    const captureInactivityBadge = document.getElementById('captureInactivityBadge');
    const captureTimerText = document.getElementById('captureTimerText');
    const captureLinkedBandsList = document.getElementById('captureLinkedBandsList');
    const tapbandHeaderHint = document.getElementById('tapbandHeaderHint');

    // Photobooth Media Gallery Modal Elements
    const photoboothGalleryModal = document.getElementById('photoboothGalleryModal');
    const galleryCardsGrid = document.getElementById('galleryCardsGrid');
    const galleryInactivityBadge = document.getElementById('galleryInactivityBadge');
    const galleryTimerText = document.getElementById('galleryTimerText');

    // Delete Confirmation Modal Elements
    const deleteModal = document.getElementById('deleteModal');
    const deleteCard = document.getElementById('deleteCard');
    const deleteItemTitle = document.getElementById('deleteItemTitle');
    const deleteItemId = document.getElementById('deleteItemId');
    const deleteItemSource = document.getElementById('deleteItemSource');
    const deleteStatusSpinner = document.getElementById('deleteStatusSpinner');
    const deleteConfirmHint = document.getElementById('deleteConfirmHint');
    const deleteInactivityBadge = document.getElementById('deleteInactivityBadge');
    const deleteTimerText = document.getElementById('deleteTimerText');

    // Neon One CRM Backend Proxy & Social Medium App
    const NEON_PROXY_URL = "https://neon-kiosk.onrender.com";
    const COMPANION_APP_PORTAL_URL = "https://app.socialmedium.space/portal-media";

    // --- Helper: Universal NFC / RFID Tap Card UID Normalization ---
    // Unifies 8-hex ("54dae65a"), 7-byte ("5A:E6:DA:54:25:41:89"), and decimal ("1423631962") to canonical decimal ID
    function normalizeNfcTapCard(raw) {
        if (!raw) return '';
        const clean = String(raw).trim();

        // 0. Support Demo / Sandbox keywords
        if (['DEMO', 'SANDBOX', 'TEST', 'DEMO-2026', 'DEMO2026'].includes(clean.toUpperCase())) {
            return 'DEMO-2026';
        }

        // 1. If it's already an 8-10 digit decimal number, return as-is
        if (/^\d{8,10}$/.test(clean)) {
            return clean;
        }

        // 2. 7-byte (or 4-byte) UID separated by colons, hyphens, or spaces (e.g. from phone "5A:E6:DA:54:25:41:89")
        const byteParts = clean.split(/[:\-\s]+/);
        if (byteParts.length >= 4 && byteParts.every(p => /^[0-9a-fA-F]{1,2}$/.test(p))) {
            const hex4Reverse = byteParts.slice(0, 4).reverse().map(p => p.padStart(2, '0')).join('');
            const dec = parseInt(hex4Reverse, 16);
            if (!isNaN(dec)) return dec.toString();
        }

        // 3. 14-hex character unspaced string (7 bytes from phone, e.g. "5AE6DA54254189")
        if (/^[0-9a-fA-F]{14}$/.test(clean)) {
            const b0 = clean.substring(0, 2);
            const b1 = clean.substring(2, 4);
            const b2 = clean.substring(4, 6);
            const b3 = clean.substring(6, 8);
            const dec = parseInt(b3 + b2 + b1 + b0, 16);
            if (!isNaN(dec)) return dec.toString();
        }

        // 4. 7 or 8-hex character string (e.g. Portal Door reader "544ca65a" or "54dae65a")
        if (/^[0-9a-fA-F]{7,8}$/.test(clean)) {
            const dec = parseInt(clean, 16);
            if (!isNaN(dec)) return dec.toString();
        }

        // 5. Generic hex string up to 16 characters
        if (/^[0-9a-fA-F]{6,16}$/.test(clean)) {
            try {
                const dec = parseInt(clean, 16);
                if (!isNaN(dec)) return dec.toString();
            } catch (_) {}
        }

        return clean;
    }

    // Returns all viable cross-representation candidate IDs (raw, decimal, hex, reversed-byte endianness) for CRM search
    function getCandidateTapCardIds(raw) {
        if (!raw) return [];
        const clean = String(raw).trim();
        if (!clean) return [];

        const candidates = new Set();

        // 1. Prioritize canonical decimal representations first for fast CRM matching
        const norm = normalizeNfcTapCard(clean);
        if (norm) {
            candidates.add(norm);
        }

        // If it's hexadecimal (e.g. 544ca65a), derive decimal immediately
        if (/^[0-9a-fA-F]{6,16}$/.test(clean)) {
            try {
                const dec = parseInt(clean, 16);
                if (!isNaN(dec)) candidates.add(dec.toString());
            } catch (_) {}

            if (/^[0-9a-fA-F]{7,8}$/.test(clean)) {
                try {
                    const pad = clean.padStart(8, '0');
                    const b0 = pad.substring(0, 2);
                    const b1 = pad.substring(2, 4);
                    const b2 = pad.substring(4, 6);
                    const b3 = pad.substring(6, 8);
                    const rev = parseInt(b3 + b2 + b1 + b0, 16);
                    if (!isNaN(rev)) candidates.add(rev.toString());
                } catch (_) {}
            }

            if (/^[0-9a-fA-F]{14}$/.test(clean)) {
                try {
                    const b0 = clean.substring(0, 2);
                    const b1 = clean.substring(2, 4);
                    const b2 = clean.substring(4, 6);
                    const b3 = clean.substring(6, 8);
                    const decRev = parseInt(b3 + b2 + b1 + b0, 16);
                    if (!isNaN(decRev)) candidates.add(decRev.toString());
                    const decDir = parseInt(b0 + b1 + b2 + b3, 16);
                    if (!isNaN(decDir)) candidates.add(decDir.toString());
                    const fullBigInt = BigInt('0x' + clean).toString();
                    candidates.add(fullBigInt);
                } catch (_) {}
            }
        }

        // 2. Also test raw input and case variants
        candidates.add(clean);
        candidates.add(clean.toLowerCase());
        candidates.add(clean.toUpperCase());

        // If it's a decimal number (e.g. 1414309466)
        if (/^\d+$/.test(clean)) {
            try {
                const num = Number(clean);
                if (!isNaN(num) && num < 0xFFFFFFFF) {
                    const hex8 = num.toString(16).padStart(8, '0');
                    candidates.add(hex8.toLowerCase());
                    candidates.add(hex8.toUpperCase());

                    const b0 = hex8.substring(0, 2);
                    const b1 = hex8.substring(2, 4);
                    const b2 = hex8.substring(4, 6);
                    const b3 = hex8.substring(6, 8);
                    const revHex = b3 + b2 + b1 + b0;
                    candidates.add(revHex.toLowerCase());
                    candidates.add(revHex.toUpperCase());

                    const revDec = parseInt(revHex, 16);
                    if (!isNaN(revDec)) candidates.add(revDec.toString());
                }
            } catch (_) {}
        }

        return Array.from(candidates);
    }

    // Google Sheet CSV export base URL (spreadsheets/d/1vwXuw-TBYxUXKXUSipa2drArRNXZuKNwbXFhxcVbIc0)
    const GOOGLE_SHEET_BASE = "https://docs.google.com/spreadsheets/d/1vwXuw-TBYxUXKXUSipa2drArRNXZuKNwbXFhxcVbIc0/gviz/tq?tqx=out:csv";
    
    // Google Form configuration for legacy fallback
    const GOOGLE_FORM_BASE_URL = "https://docs.google.com/forms/d/e/1FAIpQLScFQcRKtZrXRn6aq8VsziutGSDhlWCKP0TImaFJ1df7h8w3ew/viewform";
    const GOOGLE_FORM_ID_ENTRY = "entry.1513595288"; // Field ID for pre-filling card ID
    const GOOGLE_FORM_SHORT_URL = "https://forms.gle/GBZC6SYXSZS1ZFjM8";

    // Transition animations (relative paths for GitHub Pages)
    const doorCloseVideoUrl = "static/videos/Door Close.webm";
    const doorOpenVideoUrl = "static/videos/Door Open.webm";
    const defaultClosedDoorUrl = "static/images/Door Closed.png";

    // Datasets & Portal State
    let developerDatabase = {};
    let userDatabase = {};
    let photoboothDatabase = {};
    let photoboothBackdrops = [];

    // Helper: Identify if an item or ID belongs to non-user media (Developer or Photobooth tabs)
    function isNonUserData(id, data) {
        if (data && (data.source === 'Developer' || data.source === 'Photobooth' || data.isSceneBackdrop)) {
            return true;
        }
        const sId = String(id || '').trim();
        if (!sId) return false;
        if (photoboothDatabase[sId] || developerDatabase[sId]) {
            return true;
        }
        const norm = normalizeNfcTapCard(sId);
        if (norm && (photoboothDatabase[norm] || developerDatabase[norm])) {
            return true;
        }
        return false;
    }
    let isTransitioning = false;
    let isAtHomeScreen = true;
    let isShowingRegistration = false;
    let isShowingCertifications = false;
    let isMuted = false; // Default sound ON as requested
    let soundToastTimeout = null;

    // --- Central Buddy Mascot Catalog & Layer Order ---
    const BUDDY_COLOR_MAP = {
        cyan: '#3bc0cd',
        orange: '#f16622',
        navy: '#344ea2',
        'dark-blue': '#344ea2',
        white: '#ffffff',
        green: '#8a9280',
        purple: '#8b5cf6',
        yellow: '#fbbf24',
        pink: '#f43f5e',
        slate: '#64748b',
        emerald: '#10b981',
        lavender: '#c084fc',
        ruby: '#dc2626',
        amber: '#f59e0b',
        teal: '#0d9488',
        charcoal: '#334155',
        bubblegum: '#f472b6',
        lime: '#84cc16',
        indigo: '#6366f1'
    };

    const DEFAULT_BUDDY_CATEGORY_LAYER_ORDER = {
        tails: 15,
        back: 20,
        capes: 20,
        base_body: 30,
        mouth: 40,
        expression: 45,
        tops: 60,
        bottoms: 65,
        shoes: 70,
        face_accessory: 80,
        headwear: 90,
        hair: 95,
        righthand: 100,
        props: 110
    };

    let BUDDY_CATEGORY_LAYER_ORDER = { ...DEFAULT_BUDDY_CATEGORY_LAYER_ORDER };

    function normalizeBuddyCategory(category) {
        return String(category || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    }

    function getBuddyCategoryZIndex(category, fallback = 50) {
        const cat = normalizeBuddyCategory(category);
        if (cat && BUDDY_CATEGORY_LAYER_ORDER[cat] !== undefined) {
            const parsed = Number(BUDDY_CATEGORY_LAYER_ORDER[cat]);
            if (!isNaN(parsed)) return parsed;
        }
        return typeof fallback === 'number' && !isNaN(fallback) ? fallback : 50;
    }

    function applyBuddyLayerOrder(customOrder) {
        if (!customOrder || typeof customOrder !== 'object') return;
        const merged = { ...DEFAULT_BUDDY_CATEGORY_LAYER_ORDER };
        Object.entries(customOrder).forEach(([rawCat, zVal]) => {
            const cat = normalizeBuddyCategory(rawCat);
            const num = Number(zVal);
            if (cat && !isNaN(num)) {
                merged[cat] = num;
            }
        });
        BUDDY_CATEGORY_LAYER_ORDER = merged;
        Object.values(buddyDatabase).forEach(item => {
            if (item && item.category) {
                item.zIndex = getBuddyCategoryZIndex(item.category, item.zIndex);
            }
        });
    }

    let MAKER_XP_LEVEL_TIERS = [
        { level: 1, title: 'Level 1', minXp: 0, badgeEmoji: '🌱' },
        { level: 2, title: 'Level 2', minXp: 50, badgeEmoji: '🔨' },
        { level: 3, title: 'Level 3', minXp: 250, badgeEmoji: '⚙️' },
        { level: 4, title: 'Level 4', minXp: 500, badgeEmoji: '🧰' },
        { level: 5, title: 'Level 5', minXp: 1000, badgeEmoji: '🎨' },
        { level: 6, title: 'Level 6', minXp: 1500, badgeEmoji: '🚀' },
        { level: 7, title: 'Level 7', minXp: 2000, badgeEmoji: '⚡' },
        { level: 8, title: 'Level 8', minXp: 5000, badgeEmoji: '💡' },
        { level: 9, title: 'Level 9', minXp: 10000, badgeEmoji: '🔮' },
        { level: 10, title: 'Level 10', minXp: 25000, badgeEmoji: '👑' }
    ];

    let isImpactMode = localStorage.getItem('portal_impact_mode') === 'true';
    let isImpactModalOpen = false;
    let currentImpactSettings = null;

    function updateImpactModeUI() {
        if (impactToggleBtn) {
            if (isImpactMode) {
                impactToggleBtn.textContent = '❤️ Impact: ON';
                impactToggleBtn.classList.add('contest-active');
            } else {
                impactToggleBtn.textContent = '❤️ Impact: OFF';
                impactToggleBtn.classList.remove('contest-active');
            }
        }
    }

    function toggleImpactMode(forceVal) {
        if (typeof forceVal === 'boolean') {
            isImpactMode = forceVal;
        } else {
            isImpactMode = !isImpactMode;
        }
        localStorage.setItem('portal_impact_mode', isImpactMode ? 'true' : 'false');
        console.log(`[Portal Door] Impact Mode set to: ${isImpactMode}`);
        updateImpactModeUI();
        if (isAtHomeScreen) {
            if (isImpactMode) {
                openImpactOverlay();
            } else {
                closeImpactOverlay();
                showHomeScreen();
            }
        }
    }

    function openImpactOverlay() {
        if (!impactModal) return;
        isImpactModalOpen = true;
        impactModal.style.display = 'flex';
        updateImpactModeUI();
    }

    function closeImpactOverlay() {
        if (!impactModal) return;
        isImpactModalOpen = false;
        impactModal.style.display = 'none';
        updateImpactModeUI();
    }

    function toggleImpactOverlay() {
        toggleImpactMode();
    }

    function updatePortalImpactUI(settings) {
        if (!settings) return;
        currentImpactSettings = settings;

        const goal = Math.max(1, Number(settings.goalAmount) || 5000);
        const raised = Math.max(0, Number(settings.raisedAmount !== undefined ? settings.raisedAmount : (settings.currentAmount || 0)));
        const pct = Math.min(100, Math.round((raised / goal) * 100));
        const formattedRaised = (raised % 1 !== 0)
            ? `$${raised.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            : `$${raised.toLocaleString()}`;

        const headline = settings.headline || 'Support Social Medium Makerspace';
        const desc = settings.description || 'Help us expand tool access, support community workshops, and keep creativity thriving for all!';
        const formUrl = settings.donationFormUrl || 'https://socialmedium.app.neoncrm.com/forms/give';

        const hEl = document.getElementById('portalImpactHeadline');
        const dEl = document.getElementById('portalImpactDesc');
        const rEl = document.getElementById('portalImpactRaised');
        const gEl = document.getElementById('portalImpactGoal');
        const bEl = document.getElementById('portalImpactBar');
        const pEl = document.getElementById('portalImpactPct');
        const donEl = document.getElementById('portalImpactDonors');
        const qrEl = document.getElementById('portalImpactQr');
        const urlTextEl = document.getElementById('portalImpactUrlText');

        if (hEl) hEl.textContent = headline;
        if (dEl) dEl.textContent = desc;
        if (rEl) rEl.textContent = formattedRaised;
        if (gEl) gEl.textContent = `$${goal.toLocaleString()}`;
        if (bEl) bEl.style.width = `${pct}%`;
        if (pEl) pEl.textContent = `${pct}% of Goal Reached`;
        if (donEl) donEl.textContent = `${settings.donorCount || 0} Community Supporters`;
        if (qrEl) qrEl.src = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(formUrl)}`;
        if (urlTextEl) urlTextEl.textContent = formUrl;
    }

    async function loadGlobalLevelTiers() {
        try {
            const res = await fetch(`${NEON_PROXY_URL}/api/app-settings?_t=${Date.now()}`, { cache: 'no-store' });
            if (!res.ok) return;
            const data = await res.json();
            if (data.settings && Array.isArray(data.settings.levelTiers) && data.settings.levelTiers.length > 0) {
                MAKER_XP_LEVEL_TIERS = data.settings.levelTiers.map(t => ({
                    level: t.level,
                    title: t.title || `Level ${t.level}`,
                    minXp: Number(t.minXp) || 0,
                    badgeEmoji: t.badgeEmoji || '🌱'
                })).sort((a, b) => a.minXp - b.minXp);
            }
            if (data.settings && data.settings.impactSettings) {
                updatePortalImpactUI(data.settings.impactSettings);
            }
            if (data.settings && data.settings.buddyLayerOrder && typeof data.settings.buddyLayerOrder === 'object') {
                applyBuddyLayerOrder(data.settings.buddyLayerOrder);
            }
        } catch (e) {
            console.warn("[Portal Door] Could not load global level tiers:", e);
        }
    }

    let buddyDatabase = {
        'sheet_1_basic_buddy': { id: 'sheet_1_basic_buddy', name: 'Basic Buddy', category: 'base_body', assetUrl: 'static/buddies/basic_buddy.png', zIndex: 30 },
        'sheet_21_closed_smile': { id: 'sheet_21_closed_smile', name: 'Closed Smile', category: 'mouth', assetUrl: 'static/buddies/closed_smile.png', zIndex: 40 },
        'sheet_4_closed_smile': { id: 'sheet_4_closed_smile', name: 'Closed Smile', category: 'mouth', assetUrl: 'static/buddies/closed_smile.png', zIndex: 40 },
        'sheet_13_open_mouth': { id: 'sheet_13_open_mouth', name: 'Open Mouth', category: 'mouth', assetUrl: 'static/buddies/open_mouth.png', zIndex: 40 },
        'sheet_2_flower': { id: 'sheet_2_flower', name: 'Blossom Flower', category: 'headwear', assetUrl: 'static/buddies/flower.png', zIndex: 90 },
        'sheet_3_cat_ears': { id: 'sheet_3_cat_ears', name: 'Cat Ears Headband', category: 'headwear', assetUrl: 'static/buddies/cat_ears.png', zIndex: 90 },
        'sheet_5_cyborg_face': { id: 'sheet_5_cyborg_face', name: 'Cyborg Visor', category: 'headwear', assetUrl: 'static/buddies/cyborg_face.png', zIndex: 90 },
        'sheet_6_bow_tie': { id: 'sheet_6_bow_tie', name: 'Dapper Bow Tie', category: 'tops', assetUrl: 'static/buddies/bow_tie.png', zIndex: 60 },
        'sheet_7_dragon': { id: 'sheet_7_dragon', name: 'Dragon Companion', category: 'props', assetUrl: 'static/buddies/dragon.png', zIndex: 110 },
        'sheet_8_game_controller': { id: 'sheet_8_game_controller', name: 'Game Controller', category: 'props', assetUrl: 'static/buddies/game_controller.png', zIndex: 110 },
        'sheet_9_laser_pointer': { id: 'sheet_9_laser_pointer', name: 'Laser Pointer', category: 'props', assetUrl: 'static/buddies/laser_pointer.png', zIndex: 110 },
        'sheet_10_magical_girl_hair': { id: 'sheet_10_magical_girl_hair', name: 'Magical Girl Hair', category: 'headwear', assetUrl: 'static/buddies/magical_girl_hair.png', zIndex: 90 },
        'sheet_11_witch_hat': { id: 'sheet_11_witch_hat', name: 'Magical Hat', category: 'headwear', assetUrl: 'static/buddies/witch_hat.png', zIndex: 90 },
        'sheet_12_mic_stand': { id: 'sheet_12_mic_stand', name: 'Microphone', category: 'props', assetUrl: 'static/buddies/mic_stand.png', zIndex: 110 },
        'sheet_14_robot': { id: 'sheet_14_robot', name: 'Robot Companion', category: 'props', assetUrl: 'static/buddies/robot.png', zIndex: 110 },
        'sheet_15_robot_arm': { id: 'sheet_15_robot_arm', name: 'Robotic Arm', category: 'props', assetUrl: 'static/buddies/robot_arm.png', zIndex: 110 },
        'sheet_16_screwdriver': { id: 'sheet_16_screwdriver', name: 'Screwdriver', category: 'props', assetUrl: 'static/buddies/screwdriver.png', zIndex: 110 },
        'sheet_17_soda_can': { id: 'sheet_17_soda_can', name: 'Soda Can', category: 'props', assetUrl: 'static/buddies/soda_can.png', zIndex: 110 },
        'sheet_18_headphones': { id: 'sheet_18_headphones', name: 'Studio Headphones', category: 'headwear', assetUrl: 'static/buddies/headphones.png', zIndex: 90 },
        'sheet_19_sword': { id: 'sheet_19_sword', name: 'Sword', category: 'props', assetUrl: 'static/buddies/sword.png', zIndex: 110 },
        'sheet_20_test_tube': { id: 'sheet_20_test_tube', name: 'Test Tube', category: 'props', assetUrl: 'static/buddies/test_tube.png', zIndex: 110 },
        'sheet_21_wizard_staff': { id: 'sheet_21_wizard_staff', name: 'Wizard Staff', category: 'props', assetUrl: 'static/buddies/wizard_staff.png', zIndex: 110 },
        'sheet_22_apron': { id: 'sheet_22_apron', name: 'Workshop Apron', category: 'tops', assetUrl: 'static/buddies/apron.png', zIndex: 60 },
    };

    function resolveBuddyAssetUrl(url) {
        if (!url) return '';
        const clean = String(url).trim();
        const driveMatch = clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) ||
                           clean.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/) ||
                           clean.match(/drive\.google\.com\/uc\?id=([a-zA-Z0-9_-]+)/);
        if (driveMatch && driveMatch[1]) {
            return `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
        }
        if (clean.startsWith('http://') || clean.startsWith('https://')) {
            return clean;
        }
        const rel = clean.replace(/^\/?(static\/)?/, '');
        return `static/${rel}`;
    }

    function hexToRgbNormalized(hex) {
        let clean = String(hex || '#3bc0cd').replace(/[^0-9a-fA-F]/g, '');
        if (clean.length === 3) {
            clean = clean.split('').map(c => c + c).join('');
        }
        const num = parseInt(clean, 16);
        if (isNaN(num)) return { r: 0.231, g: 0.753, b: 0.804 }; // #3bc0cd default
        return {
            r: ((num >> 16) & 255) / 255,
            g: ((num >> 8) & 255) / 255,
            b: (num & 255) / 255
        };
    }

    function getMakerLevelFromXp(rawXp) {
        const xp = Math.max(0, Math.min(Number(rawXp) >= 1000000 ? 0 : Number(rawXp) || 0, 999999));
        let tier = MAKER_XP_LEVEL_TIERS[0];
        for (let i = 0; i < MAKER_XP_LEVEL_TIERS.length; i++) {
            if (xp >= MAKER_XP_LEVEL_TIERS[i].minXp) {
                tier = MAKER_XP_LEVEL_TIERS[i];
            } else {
                break;
            }
        }
        return tier;
    }

    async function loadBuddyDatabase() {
        try {
            console.log("[Buddy] Fetching 'Buddy_Items' wardrobe tab from Google Sheets...");
            const res = await fetch(`${GOOGLE_SHEET_BASE}&sheet=Buddy_Items&t=${Date.now()}`);
            if (!res.ok) return;
            const text = await res.text();
            const rows = parseCSV(text);
            if (!rows || rows.length < 2) return;

            const header = rows[0].map(h => String(h || '').trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
            let nameIdx = -1, catIdx = -1, urlIdx = -1, activeIdx = -1, artistIdx = -1, colorPickerIdx = -1;
            for (let i = 0; i < header.length; i++) {
                const col = header[i];
                if (col.includes('name') || col.includes('item') || col.includes('title')) nameIdx = i;
                else if (col.includes('cat') || col.includes('layer') || col.includes('type')) catIdx = i;
                else if (col.includes('url') || col.includes('asset') || col.includes('image') || col.includes('link') || col.includes('file')) urlIdx = i;
                else if (col.includes('active') || col.includes('status') || col.includes('enable')) activeIdx = i;
                else if (col.includes('artist') || col.includes('creator') || col.includes('author') || col.includes('by')) artistIdx = i;
                else if (col.includes('colorpick') || col.includes('tintable') || col === 'picker' || col === 'tint') colorPickerIdx = i;
            }

            if (nameIdx === -1 || urlIdx === -1) return;

            for (let r = 1; r < rows.length; r++) {
                const row = rows[r];
                if (!row || row.length === 0) continue;
                const name = String(row[nameIdx] || '').trim();
                if (!name) continue;

                if (activeIdx !== -1) {
                    const act = String(row[activeIdx] || '').trim().toLowerCase();
                    if (['pending', 'false', 'no', '0', 'inactive', 'archived'].includes(act)) continue;
                }

                const cat = catIdx !== -1 ? String(row[catIdx] || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '') : 'other';
                let assetUrl = String(row[urlIdx] || '').trim();
                if (!assetUrl) continue;

                let colorPicker = false;
                if (colorPickerIdx !== -1) {
                    const cpVal = String(row[colorPickerIdx] || '').trim().toLowerCase();
                    colorPicker = ['true', '1', 'yes', 'y'].includes(cpVal);
                }

                const resolvedUrl = resolveBuddyAssetUrl(assetUrl);
                const zIndex = getBuddyCategoryZIndex(cat, 50);
                const id = `sheet_${r}_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

                buddyDatabase[id] = {
                    id: id,
                    name: name,
                    category: cat,
                    assetUrl: resolvedUrl,
                    zIndex: zIndex,
                    colorPicker: colorPicker,
                    artist: artistIdx !== -1 ? String(row[artistIdx] || '').trim() : ''
                };
            }
            console.log(`[Buddy] Successfully loaded ${Object.keys(buddyDatabase).length} items into Portal Door mascot catalog.`);
        } catch (err) {
            console.warn("[Buddy] Notice loading Buddy_Items tab:", err);
        }
    }

    function renderBuddyAvatarHtml(buddyAvatar, xp = 0, buddyBucks = 0) {
        let config = buddyAvatar;
        if (typeof config === 'string') {
            try { config = JSON.parse(config); } catch (_) { config = {}; }
        }
        if (!config || typeof config !== 'object') config = {};

        const rawColor = String(config.baseColor || 'cyan').toLowerCase();
        const baseColorHex = rawColor.startsWith('#') ? rawColor : (BUDDY_COLOR_MAP[rawColor] || '#3bc0cd');
        const equipped = config.equipped || {};

        const layers = [];
        const baseBodyUrl = 'static/buddies/basic_buddy.png';
        const baseBodyId = equipped.base_body || 'sheet_1_basic_buddy';
        const baseItem = buddyDatabase[baseBodyId] || {
            id: 'sheet_1_basic_buddy',
            name: 'Basic Buddy',
            category: 'base_body',
            assetUrl: baseBodyUrl,
            zIndex: getBuddyCategoryZIndex('base_body', 30)
        };

        layers.push({
            ...baseItem,
            category: baseItem.category || 'base_body',
            zIndex: getBuddyCategoryZIndex(baseItem.category || 'base_body', 30),
            isBaseBody: true
        });

        const allItems = Object.values(buddyDatabase);

        Object.entries(equipped).forEach(([category, itemId]) => {
            if (!itemId || category === 'base_body') return;
            let item = buddyDatabase[itemId];
            if (!item) {
                const slug = String(itemId).replace(/^sheet_\d+_/, '').toLowerCase();
                item = allItems.find(b => b.id.replace(/^sheet_\d+_/, '').toLowerCase() === slug || b.name.toLowerCase().replace(/[^a-z0-9]/g, '_') === slug);
            }
            if (item && item.assetUrl) {
                layers.push({
                    ...item,
                    zIndex: getBuddyCategoryZIndex(item.category || category, item.zIndex)
                });
            } else if (String(itemId).startsWith('http') || String(itemId).startsWith('/')) {
                layers.push({
                    id: String(itemId),
                    name: category,
                    category: category,
                    assetUrl: resolveBuddyAssetUrl(itemId),
                    zIndex: getBuddyCategoryZIndex(category, 50)
                });
            }
        });

        layers.sort((a, b) => (a.zIndex ?? 50) - (b.zIndex ?? 50));

        const levelTier = getMakerLevelFromXp(xp);
        const rgb = hexToRgbNormalized(baseColorHex);
        const filterId = 'buddy-tint-' + Math.random().toString(36).substring(2, 9);

        const layersHtml = layers.map(l => {
            const z = typeof l.zIndex === 'number' && !isNaN(l.zIndex) ? l.zIndex : 50;
            if (l.isBaseBody) {
                return `
                    <div class="profile-buddy-layer buddy-base-layer" style="z-index: ${z}; isolation: isolate;">
                        <div class="profile-buddy-color-mask" style="background-color: ${baseColorHex}; -webkit-mask: url('${l.assetUrl}') center/contain no-repeat; mask: url('${l.assetUrl}') center/contain no-repeat;"></div>
                        <img class="profile-buddy-img profile-buddy-base-img" style="filter: url(#${filterId}); mix-blend-mode: multiply;" src="${l.assetUrl}" alt="Buddy Mascot" onerror="this.src='https://app.socialmedium.space/buddies/basic_buddy.png';" />
                    </div>
                `;
            }
            const isTinted = l.colorPicker || (config.equippedColors && (config.equippedColors[l.category] || config.equippedColors[l.id]));
            const layerColorHex = (config.equippedColors && (config.equippedColors[l.category] || config.equippedColors[l.id])) || (l.colorPicker ? '#ffffff' : null);
            if (isTinted && layerColorHex) {
                return `
                    <div class="profile-buddy-layer" style="z-index: ${z}; isolation: isolate;">
                        <div class="profile-buddy-color-mask" style="background-color: ${layerColorHex}; -webkit-mask: url('${l.assetUrl}') center/contain no-repeat; mask: url('${l.assetUrl}') center/contain no-repeat;"></div>
                        <img class="profile-buddy-img" style="mix-blend-mode: multiply;" src="${l.assetUrl}" alt="${escapeHtml(l.name || 'Accessory')}" onerror="this.style.display='none';" />
                    </div>
                `;
            }
            return `
                <div class="profile-buddy-layer" style="z-index: ${z};">
                    <img class="profile-buddy-img" src="${l.assetUrl}" alt="${escapeHtml(l.name || 'Accessory')}" onerror="this.style.display='none';" />
                </div>
            `;
        }).join('');

        return `
            <div class="profile-buddy-showcase">
                <svg width="0" height="0" style="position: absolute; width: 0; height: 0; overflow: hidden; pointer-events: none;" aria-hidden="true">
                    <filter id="${filterId}" color-interpolation-filters="sRGB">
                        <feColorMatrix type="matrix" values="
                            ${rgb.r.toFixed(3)} 0 0 0 0
                            0 ${rgb.g.toFixed(3)} 0 0 0
                            0 0 ${rgb.b.toFixed(3)} 0 0
                            0 0 0 1 0" />
                    </filter>
                </svg>
                <div class="profile-buddy-stage-wrapper">
                    <div class="profile-buddy-stage">
                        <div class="profile-buddy-shadow"></div>
                        ${layersHtml}
                    </div>
                </div>
                <div class="profile-buddy-info">
                    <div class="profile-buddy-level-badge">
                        <span class="buddy-badge-icon">${levelTier.badgeEmoji}</span>
                        <span class="buddy-badge-lvl">Lv. ${levelTier.level}</span>
                        <span class="buddy-badge-title">${escapeHtml(levelTier.title)}</span>
                    </div>
                    <div class="profile-buddy-stats-row">
                        <span class="buddy-stat-pill xp-pill" title="Experience Points">
                            <span class="stat-icon">⭐</span>
                            <span class="stat-val">${xp} XP</span>
                        </span>
                        <span class="buddy-stat-pill bucks-pill" title="Buddy Bucks Balance">
                            <span class="stat-icon">🪙</span>
                            <span class="stat-val">${buddyBucks} Bucks</span>
                        </span>
                    </div>
                </div>
            </div>
        `;
    }

    // Photobooth Mode State
    let isPhotoboothActive = false;
    let isTogglingPhotobooth = false;
    let webcamStream = null;
    let multiPersonSegmenter = null;
    let isProcessingFrame = false;
    let photoboothAnimationId = null;
    localStorage.removeItem('portal_ai_model'); // Clean up any previous model selection so full body is always default
    localStorage.removeItem('portal_camera_fit'); // Clean up legacy camera fit mode setting
    let isAiBgRemovalEnabled = localStorage.getItem('portal_ai_bg_removal') !== 'false'; // default true, false = physical backdrop / costumes
    const cameraFitMode = 'cover'; // Always fit to fill screen vertically and horizontally
    let isCostumeContestMode = localStorage.getItem('portal_costume_contest') === 'true';
    let isContestPhotoSubmitted = false;
    let lastUploadedPhotoUrl = '';
    let lastUploadedFileId = '';
    let lastActiveMember = null; // { id: string, displayName: string }
    let lastCapturedDataUrl = null; // In-memory dataUrl of the most recent capture
    let autoSaveDebounceTimer = null;
    const captureSaveBtn = document.getElementById('captureSaveBtn');
    const captureProfileBtn = document.getElementById('captureProfileBtn');

    // Save photo record to localStorage history
    function savePhotoToLocalHistory(photoRecord) {
        if (!photoRecord || !photoRecord.url) return;
        try {
            const raw = localStorage.getItem('portal_recent_photos');
            let list = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(list)) list = [];
            // Remove duplicates by url or fileId
            list = list.filter(p => p.url !== photoRecord.url && (photoRecord.fileId ? p.fileId !== photoRecord.fileId : true));
            list.unshift(photoRecord);
            if (list.length > 80) list.splice(80);
            localStorage.setItem('portal_recent_photos', JSON.stringify(list));

            // Also save under specific cardId if present
            const cleanCard = photoRecord.cardId ? String(photoRecord.cardId).trim().toLowerCase() : '';
            if (cleanCard) {
                const memberKey = `sm_portal_photos_${cleanCard}`;
                const mRaw = localStorage.getItem(memberKey);
                let mList = mRaw ? JSON.parse(mRaw) : [];
                if (!Array.isArray(mList)) mList = [];
                mList = mList.filter(p => p.url !== photoRecord.url && (photoRecord.fileId ? p.fileId !== photoRecord.fileId : true));
                mList.unshift(photoRecord);
                if (mList.length > 50) mList.splice(50);
                localStorage.setItem(memberKey, JSON.stringify(mList));

                // Mirror for portal_photos_ key as well
                localStorage.setItem(`portal_photos_${cleanCard}`, JSON.stringify(mList));
            }
        } catch (e) {
            console.warn("[Local History] Error saving photo to localStorage:", e);
        }
    }

    // Retrieve local photo history strictly for a card (or unlinked guest photos if cardId is empty)
    function getLocalPhotosForCard(cardId) {
        try {
            const raw = localStorage.getItem('portal_recent_photos');
            const all = raw ? JSON.parse(raw) : [];
            const safeAll = Array.isArray(all) ? all : [];

            const cleanCard = cardId ? String(cardId).trim().toLowerCase() : '';
            if (!cleanCard) {
                // Return only unlinked / guest session photos when NO user card is provided
                return safeAll.filter(p => !p.cardId || p.cardId === 'Session' || p.cardId === 'guest');
            }

            const candidateIds = new Set();
            const allCands = getCandidateTapCardIds(cleanCard);
            allCands.forEach(c => candidateIds.add(String(c).trim().toLowerCase()));

            const map = new Map();

            // 1. Check candidate-specific localStorage keys
            candidateIds.forEach(k => {
                const mRaw = localStorage.getItem(`sm_portal_photos_${k}`) || localStorage.getItem(`portal_photos_${k}`);
                if (mRaw) {
                    try {
                        const mList = JSON.parse(mRaw);
                        if (Array.isArray(mList)) {
                            mList.forEach(p => {
                                if (p && p.url) {
                                    map.set(p.url, p);
                                }
                            });
                        }
                    } catch (_) {}
                }
            });

            // 2. Match strictly from global recent photos where cardId explicitly matches one of the candidate IDs
            safeAll.forEach(p => {
                if (!p || !p.url || !p.cardId) return; // Do NOT match photos without a cardId to a specific user!
                const rawCards = String(p.cardId).split(/[,;\s]+/).map(t => t.trim().toLowerCase()).filter(Boolean);
                const hasMatch = rawCards.some(t => {
                    const tNorm = normalizeNfcTapCard(t).toLowerCase();
                    let tHex = '';
                    let tDec = '';
                    if (/^\d+$/.test(t)) {
                        try { tHex = Number(t).toString(16).toLowerCase(); } catch (_) {}
                        tDec = t;
                    } else if (/^[0-9a-fA-F]+$/.test(t)) {
                        tHex = t;
                        try {
                            const parsed = parseInt(t, 16);
                            if (!isNaN(parsed)) tDec = parsed.toString();
                        } catch (_) {}
                    }
                    return candidateIds.has(t) || candidateIds.has(tNorm) || (tHex && candidateIds.has(tHex)) || (tDec && candidateIds.has(tDec));
                });

                if (hasMatch && !map.has(p.url)) {
                    map.set(p.url, p);
                }
            });

            // Never fallback to safeAll! If user has no photos, return empty array so UI shows 0 photos
            return Array.from(map.values());
        } catch (e) {
            return [];
        }
    }

    // Fetch photos directly from Google Sheet "Photobooth_Photos" tab (permanent 24/7 database)
    async function fetchPhotoboothPhotosFromSheet(cardId) {
        try {
            const res = await fetch(`${GOOGLE_SHEET_BASE}&sheet=Photobooth_Photos&t=${Date.now()}`);
            if (!res.ok) return [];
            const text = await res.text();
            const rows = parseCSV(text);
            if (!rows || rows.length < 2) return [];

            // Detect column indices
            let timeIdx = 0, cardIdx = 1, titleIdx = 2, urlIdx = 4, fileIdx = 5;
            let isPhotoboothSheet = false;
            for (let i = 0; i < rows[0].length; i++) {
                const norm = String(rows[0][i] || '').toLowerCase().replace(/[^a-z0-9]/g, '');
                if (norm.includes('time') || norm.includes('date')) timeIdx = i;
                else if (norm.includes('card') || norm === 'id') cardIdx = i;
                else if (norm.includes('title') || norm.includes('name')) titleIdx = i;
                else if (norm.includes('url') || norm.includes('image') || norm.includes('link')) {
                    urlIdx = i;
                    isPhotoboothSheet = true;
                } else if (norm.includes('file')) {
                    fileIdx = i;
                    isPhotoboothSheet = true;
                }
            }

            if (!isPhotoboothSheet && !rows[0].some(h => String(h).toLowerCase().includes('card'))) {
                return [];
            }

            const candidateIds = new Set();
            if (cardId) {
                const clean = String(cardId).trim().toLowerCase();
                const allCands = getCandidateTapCardIds(clean);
                allCands.forEach(c => candidateIds.add(String(c).trim().toLowerCase()));
            }

            const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
            const now = Date.now();
            const photos = [];

            for (let r = 1; r < rows.length; r++) {
                const row = rows[r];
                let rawUrl = String(row[urlIdx] || '').trim();
                if (!rawUrl || !rawUrl.startsWith('http')) continue;

                let fileId = String(row[fileIdx] || '').trim();
                const driveMatch = rawUrl.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([a-zA-Z0-9_-]+)/);
                if (driveMatch && driveMatch[1]) {
                    if (!fileId) fileId = driveMatch[1];
                    rawUrl = `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
                }

                const rawCardField = String(row[cardIdx] || '').trim();
                const cardTokens = rawCardField.split(/[,;\s]+/).filter(Boolean);

                if (candidateIds.size > 0) {
                    let match = false;
                    for (const token of cardTokens) {
                        const tClean = token.toLowerCase();
                        const tNorm = normalizeNfcTapCard(tClean).toLowerCase();
                        let tHex = '';
                        let tDec = '';
                        if (/^\d+$/.test(tClean)) {
                            try { tHex = Number(tClean).toString(16).toLowerCase(); } catch (_) {}
                            tDec = tClean;
                        } else if (/^[0-9a-fA-F]+$/.test(tClean)) {
                            tHex = tClean;
                            try {
                                const parsed = parseInt(tClean, 16);
                                if (!isNaN(parsed)) tDec = parsed.toString();
                            } catch (_) {}
                        }
                        if (candidateIds.has(tClean) || candidateIds.has(tNorm) || (tHex && candidateIds.has(tHex)) || (tDec && candidateIds.has(tDec))) {
                            match = true;
                            break;
                        }
                    }
                    if (!match) continue;
                }

                const rawTime = row[timeIdx];
                const timeMs = rawTime ? new Date(rawTime).getTime() : now;
                if (!isNaN(timeMs) && (now - timeMs > THIRTY_DAYS_MS)) {
                    continue; // 30-day filter
                }

                photos.push({
                    id: fileId || ('sheet_' + r),
                    fileId: fileId,
                    cardId: rawCardField,
                    name: String(row[titleIdx] || 'Portal Photo').trim(),
                    url: rawUrl,
                    downloadUrl: fileId ? `https://drive.google.com/uc?export=download&id=${fileId}` : rawUrl,
                    timestamp: !isNaN(timeMs) ? new Date(timeMs).toISOString() : new Date().toISOString()
                });
            }

            return photos;
        } catch (err) {
            console.warn("[Photobooth] Could not fetch photos directly from Google Sheet:", err);
            return [];
        }
    }

    // Capture State
    let isCountingDown = false;
    let isCaptureModalOpen = false;
    let isUploadingPhoto = false;
    let isPhotoUploaded = false;
    let capturedPersonCanvas = document.createElement('canvas');
    let selectedBackdropIndex = 0;
    let loadedBackdropImages = {};
    let activeSceneBackdrop = null; // Option "0 (Your Backdrop)" if not blocked by CORS
    let currentBackdropsList = []; // Merged list of available backdrops
    let captureInactivityInterval = null;
    let captureRemainingSeconds = 90; // 90 seconds timeout returning to home screen

    // Multi-member Tap Band Tagging State for Photobooth
    let taggedTapBands = []; // Array of { cardId: string, displayName: string }
    let captureNfcBuffer = '';
    let lastCaptureKeyTime = 0;
    let backdropDebounceTimer = null;

    // Photobooth Media Gallery State
    let isPhotoboothGalleryOpen = false;
    let galleryInactivityInterval = null;
    let galleryRemainingSeconds = 90; // 90 seconds timeout for backdrop gallery picker

    // Currently Active Media & Delete Confirmation State
    let currentPlayingMedia = null;
    let isDeleteConfirmOpen = false;
    let isDeletingMedia = false;
    let deleteInactivityInterval = null;
    let deleteRemainingSeconds = 30; // 30 seconds timeout for delete confirmation

    // Google Drive Web App Script URL (default configured from user deployment, overridable in Developer Mode)
    const DEFAULT_DRIVE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbw8sI54Tsza9NwwLd-Id3DgGBg69L4N0VxwSp9d3_dryLdSB5CvmPGtPpzt2uymKRjwcQ/exec";
    let driveScriptUrl = localStorage.getItem('portal_drive_script_url') || DEFAULT_DRIVE_SCRIPT_URL;
    if (scriptUrlInput) {
        scriptUrlInput.value = driveScriptUrl;
        scriptUrlInput.addEventListener('change', () => {
            driveScriptUrl = scriptUrlInput.value.trim() || DEFAULT_DRIVE_SCRIPT_URL;
            localStorage.setItem('portal_drive_script_url', driveScriptUrl);
            showToast("💾 Drive Script URL Saved!");
            console.log("[v5.1] Drive Script URL updated:", driveScriptUrl);
        });
    }

    // Audio tone generator for countdown beeps (loud and clear)
    function playBeep(frequency = 880, duration = 0.18, volume = 0.95, type = 'triangle') {
        if (isMuted) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();
            if (ctx.state === 'suspended') {
                ctx.resume();
            }
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(frequency, ctx.currentTime);
            gain.gain.setValueAtTime(volume, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + duration);
        } catch (_) {}
    }

    // --- On-screen Toast Notification ---
    function showToast(message) {
        if (!soundToast) return;
        soundToast.textContent = message;
        soundToast.classList.add('visible');
        clearTimeout(soundToastTimeout);
        soundToastTimeout = setTimeout(() => {
            soundToast.classList.remove('visible');
        }, 1800);
    }

        // --- Remote Settings 2-Way Synchronization with Neon Kiosk & Social Medium App ---
    let isApplyingRemotePortalSettings = false;
    let lastPortalSettingsHash = "";

    async function pushPortalDoorSettingsToBackend() {
        if (isApplyingRemotePortalSettings) return;
        try {
            const payload = {
                contestMode: Boolean(isCostumeContestMode),
                impactMode: Boolean(isImpactMode),
                digitalBackground: Boolean(isAiBgRemovalEnabled),
                sound: !Boolean(isMuted),
                photoboothMode: Boolean(isPhotoboothActive),
                updatedBy: "door"
            };
            lastPortalSettingsHash = JSON.stringify(payload);
            await fetch(NEON_PROXY_URL + "/api/portal-door/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            console.log("[Portal-Door] Pushed live door settings to cloud proxy:", payload);
        } catch (err) {
            console.warn("[Portal-Door] Failed to push settings to backend:", err.message);
        }
    }

    async function syncPortalDoorSettingsFromBackend() {
        try {
            const res = await fetch(NEON_PROXY_URL + "/api/portal-door/settings?_t=" + Date.now());
            if (!res.ok) return;
            const data = await res.json();
            const settings = data.settings;
            if (!settings) return;

            const newHash = JSON.stringify({
                contestMode: settings.contestMode,
                impactMode: settings.impactMode,
                digitalBackground: settings.digitalBackground,
                sound: settings.sound,
                photoboothMode: settings.photoboothMode
            });

            if (newHash === lastPortalSettingsHash) return;
            lastPortalSettingsHash = newHash;

            isApplyingRemotePortalSettings = true;

            // 1. Contest Mode
            if (typeof settings.contestMode === "boolean" && settings.contestMode !== isCostumeContestMode) {
                toggleCostumeContest(settings.contestMode);
            }

            // 1B. Impact Mode
            if (typeof settings.impactMode === "boolean" && settings.impactMode !== isImpactMode) {
                toggleImpactMode(settings.impactMode);
            }

            // 2. Digital Background vs Physical Background
            if (typeof settings.digitalBackground === "boolean" && settings.digitalBackground !== isAiBgRemovalEnabled) {
                toggleBgRemoval(settings.digitalBackground);
            }

            // 3. Sound (sound: true -> isMuted: false)
            if (typeof settings.sound === "boolean") {
                const targetMuted = !settings.sound;
                if (targetMuted !== isMuted) {
                    toggleSound(targetMuted);
                }
            }

            // 4. Photobooth Mode
            if (typeof settings.photoboothMode === "boolean" && settings.photoboothMode !== isPhotoboothActive) {
                togglePhotobooth(settings.photoboothMode);
            }

            console.log("[Portal-Door] Synchronized remote developer settings from cloud proxy:", settings);
        } catch (_) {
        } finally {
            isApplyingRemotePortalSettings = false;
        }
    }

    // --- Digital Background vs Physical Background Management ---
    function updateBgRemovalUI() {
        if (!bgRemovalToggleBtn) return;
        if (isAiBgRemovalEnabled) {
            bgRemovalToggleBtn.textContent = '🎭 Digital Background';
            bgRemovalToggleBtn.title = 'Digital Background active (AI removal)';
            bgRemovalToggleBtn.classList.remove('physical-mode');
        } else {
            bgRemovalToggleBtn.textContent = '🎃 Physical Background';
            bgRemovalToggleBtn.title = 'Physical Background active (raw camera)';
            bgRemovalToggleBtn.classList.add('physical-mode');
        }
    }

    function toggleBgRemoval(forcedState) {
        if (typeof forcedState === 'boolean') {
            isAiBgRemovalEnabled = forcedState;
        } else {
            isAiBgRemovalEnabled = !isAiBgRemovalEnabled;
        }
        localStorage.setItem('portal_ai_bg_removal', isAiBgRemovalEnabled);
        updateBgRemovalUI();
        isProcessingFrame = false;
        if (isAiBgRemovalEnabled) {
            initMultiPersonSegmentation();
            showToast('🎭 Digital Background');
        } else {
            // Physical Background Mode activated:
            // 1. Clear any active personal media / closed door image
            pauseActiveMedia();
            mediaDisplay.innerHTML = '';
            isAtHomeScreen = false;
            // 2. Automatically engage photobooth live camera if not active
            if (!isPhotoboothActive) {
                togglePhotobooth(true);
            }
            updatePhotoboothVisibility();
            showToast('🎃 Physical Background (Party Mode)');
        }
        console.log(`[v8.0] Background mode toggled: ${isAiBgRemovalEnabled ? 'DIGITAL_BACKGROUND' : 'PHYSICAL_BACKGROUND'}`);
        if (!isApplyingRemotePortalSettings) { pushPortalDoorSettingsToBackend(); }
    }

    if (bgRemovalToggleBtn) {
        updateBgRemovalUI();
        bgRemovalToggleBtn.addEventListener('click', () => {
            toggleBgRemoval();
        });
    }

    if (hotkeyBgRemoval) {
        hotkeyBgRemoval.addEventListener('click', () => {
            toggleBgRemoval();
        });
    }

    // --- Costume Contest Mode Management ---
    function updateCostumeContestUI() {
        if (costumeContestToggleBtn) {
            if (isCostumeContestMode) {
                costumeContestToggleBtn.textContent = '🏆 Contest: ON';
                costumeContestToggleBtn.classList.add('contest-active');
            } else {
                costumeContestToggleBtn.textContent = '🏆 Contest: OFF';
                costumeContestToggleBtn.classList.remove('contest-active');
            }
        }
        if (contestActionRow) {
            contestActionRow.style.display = (isCostumeContestMode && isCaptureModalOpen) ? 'flex' : 'none';
        }
        if (contestHotkeyHint) {
            contestHotkeyHint.style.display = (isCostumeContestMode && isCaptureModalOpen) ? 'inline-block' : 'none';
        }
    }

    function toggleCostumeContest(forcedState) {
        if (typeof forcedState === 'boolean') {
            isCostumeContestMode = forcedState;
        } else {
            isCostumeContestMode = !isCostumeContestMode;
        }
        localStorage.setItem('portal_costume_contest', isCostumeContestMode);
        updateCostumeContestUI();
        showToast(isCostumeContestMode ? '🏆 Costume Contest Mode: ON' : '🏆 Costume Contest Mode: OFF');
        console.log(`[v7.8] Costume Contest Mode set to: ${isCostumeContestMode}`);
        if (!isApplyingRemotePortalSettings) { pushPortalDoorSettingsToBackend(); }
    }

    if (costumeContestToggleBtn) {
        updateCostumeContestUI();
        costumeContestToggleBtn.addEventListener('click', () => {
            toggleCostumeContest();
        });
    }

    if (impactToggleBtn) {
        updateImpactModeUI();
        impactToggleBtn.addEventListener('click', () => {
            toggleImpactMode();
        });
    }

    if (impactCloseBtn) {
        impactCloseBtn.addEventListener('click', () => {
            closeImpactOverlay();
        });
    }

    if (impactModal) {
        impactModal.addEventListener('click', (e) => {
            if (e.target === impactModal) closeImpactOverlay();
        });
    }

    if (contestUploadBtn) {
        contestUploadBtn.addEventListener('click', () => {
            uploadPhotoToCostumeContest();
        });
    }

    if (qrDoneBtn) {
        qrDoneBtn.addEventListener('click', () => {
            closeCaptureModal();
        });
    }

    // --- Update Photobooth Canvas Visibility ---
    function updatePhotoboothVisibility() {
        if (!photoboothCanvas) return;
        const shouldBeVisible = !isAiBgRemovalEnabled
            ? (isPhotoboothActive && !isCaptureModalOpen)
            : (isPhotoboothActive && !isAtHomeScreen && !isShowingRegistration && !isShowingCertifications && !isCaptureModalOpen);
        if (shouldBeVisible) {
            photoboothCanvas.classList.add('visible');
        } else {
            photoboothCanvas.classList.remove('visible');
            const ctx = photoboothCanvas.getContext('2d');
            ctx.clearRect(0, 0, photoboothCanvas.width, photoboothCanvas.height);
        }
    }

    // --- Sound Management ---
    function updateSoundUI() {
        if (soundToggleBtn) {
            soundToggleBtn.textContent = isMuted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
            soundToggleBtn.classList.toggle('muted', isMuted);
        }
    }

    function toggleSound(forcedState) {
        if (typeof forcedState === 'boolean') {
            isMuted = forcedState;
        } else {
            isMuted = !isMuted;
        }

        updateSoundUI();

        const activeVideo = mediaDisplay.querySelector('video');
        if (activeVideo) {
            activeVideo.muted = isMuted;
        }

        const activeIframe = mediaDisplay.querySelector('iframe');
        if (activeIframe && activeIframe.contentWindow) {
            const ytCommand = isMuted ? 'mute' : 'unMute';
            activeIframe.contentWindow.postMessage(JSON.stringify({
                event: 'command',
                func: ytCommand,
                args: []
            }), '*');
        }

        showToast(isMuted ? '🔇 Sound: OFF' : '🔊 Sound: ON');
        console.log(`[v5.1] Audio toggled: ${isMuted ? 'MUTED' : 'UNMUTED'}`);
        if (!isApplyingRemotePortalSettings) { pushPortalDoorSettingsToBackend(); }
    }

    // --- Fullscreen Toggle ---
    function toggleFullscreen() {
        const doc = document;
        const docEl = document.documentElement;
        const isFullscreen = doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement;

        if (!isFullscreen) {
            const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen;
            if (req) {
                req.call(docEl).then(() => {
                    showToast('⛶ Fullscreen ON');
                }).catch(err => {
                    console.warn(`Fullscreen error: ${err.message}`);
                });
            }
        } else {
            const exit = doc.exitFullscreen || doc.webkitExitFullscreen || doc.mozCancelFullScreen || doc.msExitFullscreen;
            if (exit) {
                exit.call(doc).then(() => {
                    showToast('⛶ Fullscreen OFF');
                }).catch(err => {
                    console.warn(`Exit fullscreen error: ${err.message}`);
                });
            }
        }
    }

    // --- MediaPipe Multi-Person Background Segmentation Setup (Groups & Solo) ---
    function initMultiPersonSegmentation() {
        if (typeof SelfieSegmentation === 'undefined') {
            console.warn("[v7.4] MediaPipe SelfieSegmentation library not loaded yet.");
            return null;
        }
        if (multiPersonSegmenter) return multiPersonSegmenter;

        try {
            multiPersonSegmenter = new SelfieSegmentation({
                locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`
            });
            multiPersonSegmenter.setOptions({
                modelSelection: 0, // 0 = General 256x256 model (segments all people in frame simultaneously, including groups)
                selfieMode: true   // Automatically flips video for natural mirror reflection
            });
            multiPersonSegmenter.onResults(onSegmentationResults);
            console.log("[v7.4] MediaPipe Multi-Person Segmentation initialized successfully (General Multi-Person Model 0).");
            return multiPersonSegmenter;
        } catch (err) {
            console.error("[v7.4] Error initializing MultiPerson segmenter:", err);
            return null;
        }
    }

    // --- Multi-Person Frame Segmentation Handler (Groups & Solo) ---
    function onSegmentationResults(results) {
        try {
            if (!photoboothCanvas || !isPhotoboothActive) return;
            if (isAtHomeScreen || isShowingRegistration || isCaptureModalOpen) return;
            if (!results.segmentationMask) {
                return;
            }

            const ctx = photoboothCanvas.getContext('2d');
            const targetW = (results.image && results.image.width) || webcamVideo.videoWidth || 1080;
            const targetH = (results.image && results.image.height) || webcamVideo.videoHeight || 1920;

            if (photoboothCanvas.width !== targetW || photoboothCanvas.height !== targetH) {
                photoboothCanvas.width = targetW;
                photoboothCanvas.height = targetH;
            }

            ctx.save();
            ctx.clearRect(0, 0, photoboothCanvas.width, photoboothCanvas.height);
            // 1. Draw the multi-person segmentation mask (captures all people in the frame simultaneously)
            ctx.drawImage(results.segmentationMask, 0, 0, photoboothCanvas.width, photoboothCanvas.height);
            // 2. Composite camera image into the mask
            ctx.globalCompositeOperation = 'source-in';
            if (results.image) {
                ctx.drawImage(results.image, 0, 0, photoboothCanvas.width, photoboothCanvas.height);
            } else {
                // If webcamVideo fallback is used, flip horizontally to match mirrored selfieMode mask
                ctx.translate(photoboothCanvas.width, 0);
                ctx.scale(-1, 1);
                ctx.drawImage(webcamVideo, 0, 0, photoboothCanvas.width, photoboothCanvas.height);
            }
            ctx.restore();
        } catch (renderErr) {
            console.error("[v7.4] onSegmentationResults render error:", renderErr);
        } finally {
            isProcessingFrame = false;
        }
    }

    async function renderPhotoboothLoop() {
        if (!isPhotoboothActive) return;

        if (!isAtHomeScreen && !isShowingRegistration && !isCaptureModalOpen) {
            if (webcamVideo && webcamVideo.readyState >= 2) {
                if (!isAiBgRemovalEnabled) {
                    // Physical Backdrop Mode: Direct raw camera mirror rendering (0 AI lag, flawless for costumes)
                    const targetW = webcamVideo.videoWidth || 1080;
                    const targetH = webcamVideo.videoHeight || 1920;
                    if (photoboothCanvas.width !== targetW || photoboothCanvas.height !== targetH) {
                        photoboothCanvas.width = targetW;
                        photoboothCanvas.height = targetH;
                    }
                    const ctx = photoboothCanvas.getContext('2d');
                    ctx.save();
                    ctx.clearRect(0, 0, photoboothCanvas.width, photoboothCanvas.height);
                    // Mirror video horizontally for natural mirror photobooth reflection
                    ctx.translate(photoboothCanvas.width, 0);
                    ctx.scale(-1, 1);
                    ctx.drawImage(webcamVideo, 0, 0, photoboothCanvas.width, photoboothCanvas.height);
                    ctx.restore();
                } else if (!isProcessingFrame) {
                    const detector = multiPersonSegmenter || initMultiPersonSegmentation();
                    if (detector) {
                        isProcessingFrame = true;
                        try {
                            await detector.send({ image: webcamVideo });
                        } catch (err) {
                            console.warn("[v7.5] Frame segmentation send error:", err);
                            isProcessingFrame = false;
                        }
                    }
                }
            }
        }

        photoboothAnimationId = requestAnimationFrame(renderPhotoboothLoop);
    }

    // --- Robust Webcam Stream Acquisition Preserving Camera's Native Framing & Resolution ---
    async function getWebcamMediaStream() {
        const constraintOptions = [
            // 1. Portrait native high resolution (matching 9:16 vertical portal door display & physical camera)
            { video: { width: { ideal: 1080, max: 2160 }, height: { ideal: 1920, max: 3840 } }, audio: false },
            // 2. Square/flexible ideal resolution (allows camera driver's native framing without forced 16:9 crop)
            { video: { width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: false },
            // 3. Fallback unconstrained video stream (preserves camera's own native settings)
            { video: true, audio: false }
        ];

        let lastErr = null;
        for (let attempt = 0; attempt < constraintOptions.length; attempt++) {
            try {
                // Ensure any previous tracks are completely released before requesting
                if (webcamStream) {
                    try { webcamStream.getTracks().forEach(t => t.stop()); } catch (_) {}
                    webcamStream = null;
                }

                const stream = await navigator.mediaDevices.getUserMedia(constraintOptions[attempt]);
                console.log(`[v5.8] Webcam stream acquired on attempt #${attempt + 1}.`);
                return stream;
            } catch (err) {
                lastErr = err;
                console.warn(`[v5.8] Webcam attempt #${attempt + 1} failed (${err.name}: ${err.message}). Retrying...`);

                // If user explicitly denied permissions, stop immediately
                if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                    throw err;
                }

                // If Windows camera driver lock (NotReadableError) or device busy, wait 350ms before next try
                await new Promise(res => setTimeout(res, 350));
            }
        }
        throw lastErr;
    }

    // --- Photobooth Mode Toggle ---
    async function togglePhotobooth(forcedState) {
        if (isTogglingPhotobooth) {
            console.log("[v5.8] Photobooth toggle already in progress. Ignoring overlapping call.");
            return;
        }

        const targetState = (typeof forcedState === 'boolean') ? forcedState : !isPhotoboothActive;
        if (targetState === isPhotoboothActive) return;

        isTogglingPhotobooth = true;

        try {
            if (targetState) {
                initMultiPersonSegmentation();

                // Acquire webcam stream with automatic retries for NotReadableError
                webcamStream = await getWebcamMediaStream();
                webcamVideo.srcObject = webcamStream;

                await new Promise((resolve) => {
                    webcamVideo.onloadedmetadata = () => {
                        webcamVideo.play().then(resolve).catch(resolve);
                    };
                    setTimeout(() => {
                        webcamVideo.play().then(resolve).catch(resolve);
                    }, 500);
                });

                isPhotoboothActive = true;
                updatePhotoboothVisibility();

                if (photoboothToggleBtn) {
                    photoboothToggleBtn.textContent = '📸 Photo: ON';
                    photoboothToggleBtn.classList.add('active');
                }

                isProcessingFrame = false;
                renderPhotoboothLoop();

                showToast("Photo On");
                console.log("[v5.8] Photobooth Mode activated successfully.");
            } else {
                isPhotoboothActive = false;
                updatePhotoboothVisibility();

                if (photoboothAnimationId) {
                    cancelAnimationFrame(photoboothAnimationId);
                    photoboothAnimationId = null;
                }

                if (webcamStream) {
                    try { webcamStream.getTracks().forEach(track => track.stop()); } catch (_) {}
                    webcamStream = null;
                }

                if (webcamVideo) {
                    try {
                        webcamVideo.pause();
                        webcamVideo.srcObject = null;
                    } catch (_) {}
                }

                if (photoboothToggleBtn) {
                    photoboothToggleBtn.textContent = '📸 Photo: OFF';
                    photoboothToggleBtn.classList.remove('active');
                }

                showToast("Photo Off");
                console.log("[v5.8] Photobooth Mode deactivated.");
            }
        } catch (err) {
            console.error("[v5.8] Failed to start Photobooth camera:", err);
            showToast("⚠️ Camera Error: " + (err.name || "Access Denied"));
            isPhotoboothActive = false;
            updatePhotoboothVisibility();
            if (photoboothToggleBtn) {
                photoboothToggleBtn.textContent = '📸 Photo: OFF';
                photoboothToggleBtn.classList.remove('active');
            }
        } finally {
            isTogglingPhotobooth = false;
        }
    }

    // --- Helper: Robust CSV parser ---
    function parseCSV(text) {
        const rows = [];
        let currentRow = [];
        let currentCell = '';
        let insideQuotes = false;

        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            const nextChar = text[i + 1];

            if (char === '"') {
                if (insideQuotes && nextChar === '"') {
                    currentCell += '"';
                    i++;
                } else {
                    insideQuotes = !insideQuotes;
                }
            } else if (char === ',' && !insideQuotes) {
                currentRow.push(currentCell.trim());
                currentCell = '';
            } else if ((char === '\r' || char === '\n') && !insideQuotes) {
                if (char === '\r' && nextChar === '\n') i++;
                currentRow.push(currentCell.trim());
                if (currentRow.some(c => c !== '')) rows.push(currentRow);
                currentRow = [];
                currentCell = '';
            } else {
                currentCell += char;
            }
        }
        if (currentCell || currentRow.length > 0) {
            currentRow.push(currentCell.trim());
            if (currentRow.some(c => c !== '')) rows.push(currentRow);
        }
        return rows;
    }

    // --- Helper: Extract YouTube ID ---
    function getYouTubeVideoId(url) {
        if (!url) return null;
        const clean = String(url).trim();
        if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) return clean;
        const match = clean.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([a-zA-Z0-9_-]{11})/);
        return match ? match[1] : null;
    }

    // --- Helper: Normalize Google Drive & Relative URLs ---
    function normalizeMediaUrl(url, type) {
        if (!url) return '';
        let clean = url.trim();

        const driveMatch = clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) ||
                           clean.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/) ||
                           clean.match(/drive\.google\.com\/uc\?id=([a-zA-Z0-9_-]+)/);
        if (driveMatch && driveMatch[1]) {
            if (type === 'image') {
                return `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
            }
            return `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
        }

        if (!clean.startsWith('http://') && !clean.startsWith('https://') && !clean.startsWith('static/')) {
            return `static/${clean}`;
        }
        return clean;
    }

    // --- Helper: Map CSV rows into database object ---
    function extractMediaFromRows(rows, sourceName) {
        const db = {};
        if (!rows || rows.length < 2) return db;

        let idIdx = -1, titleIdx = -1, typeIdx = -1, pathIdx = -1;
        for (let i = 0; i < rows[0].length; i++) {
            const norm = rows[0][i].toLowerCase().replace(/[^a-z0-9]/g, '');
            if (['id', 'contentid', 'cardid', 'uid'].includes(norm)) idIdx = i;
            else if (['title', 'name'].includes(norm)) titleIdx = i;
            else if (['type', 'mediatype'].includes(norm)) typeIdx = i;
            else if (norm.includes('path') || norm.includes('file') || norm.includes('url') || norm.includes('link') || norm.includes('media')) pathIdx = i;
        }

        if (idIdx === -1) {
            console.warn(`[v5.1] No ID column found in ${sourceName} sheet.`);
            return db;
        }

        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            const rawId = row[idIdx];
            if (!rawId) continue;

            const id = String(rawId).trim();
            const title = titleIdx !== -1 && row[titleIdx] ? row[titleIdx].trim() : id;
            const rawPath = pathIdx !== -1 && row[pathIdx] ? row[pathIdx].trim() : '';
            let type = typeIdx !== -1 && row[typeIdx] ? row[typeIdx].trim().toLowerCase() : '';

            if (type.includes('youtube')) type = 'youtube';
            else if (type.includes('image') || type.includes('photo')) type = 'image';
            else if (type.includes('video')) type = 'video';
            else if (!type) {
                if (getYouTubeVideoId(rawPath)) type = 'youtube';
                else if (/\.(jpe?g|png|webp|gif)($|\?)/i.test(rawPath)) type = 'image';
                else type = 'video';
            }

            db[id] = { id, title, type, file_path: rawPath, source: sourceName };
        }

        return db;
    }

    // --- Helper: Create preview row element ---
    function createDatasetRow(item, sourceTag) {
        const row = document.createElement('div');
        row.className = 'dev-dataset-item';
        row.title = `Click to test ID: ${item.id} (${item.source || sourceTag})`;

        const badgeClass = item.type === 'youtube' ? 'badge-youtube' : (item.type === 'image' ? 'badge-image' : 'badge-video');

        row.innerHTML = `
            <span class="dev-item-id">${item.id}</span>
            <span class="dev-item-name" title="${item.title || item.file_path}">${item.title || item.file_path || 'Untitled'}</span>
            <span class="dev-item-badge ${badgeClass}">${item.type || 'media'}</span>
        `;

        row.addEventListener('click', () => {
            console.log(`[v5.1] Preview item clicked: ${item.id}`);
            contentIdInput.value = item.id;
            fetchMedia(item.id);
        });

        return row;
    }

    // --- Render Dataset Preview in Developer Mode ---
    function renderDatasetPreview() {
        if (!devDatasetList) return;

        const devItems = Object.values(developerDatabase);
        const userItems = Object.values(userDatabase);

        if (devDatasetTitle) {
            devDatasetTitle.textContent = `Developer Tab (${devItems.length} items):`;
        }

        if (devItems.length === 0 && userItems.length === 0) {
            devDatasetList.innerHTML = '<div class="dev-dataset-empty">No items loaded. Check Google Sheet link or internet.</div>';
            return;
        }

        devDatasetList.innerHTML = '';

        devItems.forEach((item) => {
            devDatasetList.appendChild(createDatasetRow(item, 'Developer'));
        });

        if (userItems.length > 0) {
            const userDivider = document.createElement('div');
            userDivider.className = 'dev-dataset-header';
            userDivider.style.marginTop = '10px';
            userDivider.innerHTML = `
                <span>Users Tab (${userItems.length} submissions):</span>
                <span class="dev-dataset-subtext">From Google Form</span>
            `;
            devDatasetList.appendChild(userDivider);

            userItems.forEach((item) => {
                devDatasetList.appendChild(createDatasetRow(item, 'Users'));
            });
        }
    }

    // --- Load media database from Google Sheet tabs ---
    async function loadMediaDatabase() {
        let devLoaded = false;
        let userLoaded = false;

        // 1. Fetch Developer Tab
        try {
            console.log("[v5.1] Fetching 'Developer' tab from Google Sheets...");
            const devRes = await fetch(`${GOOGLE_SHEET_BASE}&sheet=Developer&t=${Date.now()}`);
            if (devRes.ok) {
                const text = await devRes.text();
                developerDatabase = extractMediaFromRows(parseCSV(text), 'Developer');
                devLoaded = true;
                console.log(`[v5.1] Loaded ${Object.keys(developerDatabase).length} items from Developer tab.`);
            }
        } catch (err) {
            console.warn("[v5.1] Could not load 'Developer' tab:", err);
        }

        // 2. Fetch Users Tab
        try {
            console.log("[v5.1] Fetching 'Users' tab from Google Sheets...");
            const userRes = await fetch(`${GOOGLE_SHEET_BASE}&sheet=Users&t=${Date.now()}`);
            if (userRes.ok) {
                const text = await userRes.text();
                userDatabase = extractMediaFromRows(parseCSV(text), 'Users');
                userLoaded = true;
                console.log(`[v5.1] Loaded ${Object.keys(userDatabase).length} items from Users tab.`);
            }
        } catch (err) {
            console.warn("[v5.1] Could not load 'Users' tab:", err);
        }

        // 3. Fetch Photobooth Backdrops Tab
        try {
            console.log("[v5.6] Fetching 'Photobooth' backdrops tab from Google Sheets...");
            const pbRes = await fetch(`${GOOGLE_SHEET_BASE}&sheet=Photobooth&t=${Date.now()}`);
            if (pbRes.ok) {
                const text = await pbRes.text();
                photoboothDatabase = extractMediaFromRows(parseCSV(text), 'Photobooth');
                photoboothBackdrops = Object.values(photoboothDatabase);
                console.log(`[v5.6] Loaded ${photoboothBackdrops.length} Photobooth backdrops.`);
            }
        } catch (pbErr) {
            console.warn("[v5.6] Could not load 'Photobooth' tab:", pbErr);
        }

        // 4. Fetch Photobooth Photos Central Cloud Database
        try {
            console.log("[v8.5] Fetching 'Photobooth_Photos' permanent database tab from Google Sheets...");
            const sheetPhotos = await fetchPhotoboothPhotosFromSheet();
            if (sheetPhotos.length > 0) {
                console.log(`[v8.5] Loaded ${sheetPhotos.length} recent photos from Photobooth_Photos cloud database.`);
                const existing = getLocalPhotosForCard('');
                const mergedMap = new Map();
                [...sheetPhotos, ...existing].forEach(p => { if (p && p.url) mergedMap.set(p.url, p); });
                localStorage.setItem('portal_recent_photos', JSON.stringify(Array.from(mergedMap.values())));
            }
        } catch (pbPhotosErr) {
            console.warn("[v8.5] Could not load 'Photobooth_Photos' tab:", pbPhotosErr);
        }

        // 5. Fetch Buddy_Items Tab for Mascot Wardrobe & Custom Layers
        await loadBuddyDatabase();

        // Fallback to local media_data.json if both tabs failed
        if (!devLoaded && !userLoaded) {
            try {
                console.log("[v5.1] Loading local fallback from media_data.json...");
                const response = await fetch('media_data.json');
                if (response.ok) {
                    const mediaList = await response.json();
                    developerDatabase = {};
                    mediaList.forEach(item => {
                        if (item.id) {
                            developerDatabase[String(item.id).trim()] = item;
                        }
                    });
                    console.log(`[v5.1] Loaded ${Object.keys(developerDatabase).length} items from media_data.json fallback.`);
                }
            } catch (jsonErr) {
                console.error("[v5.1] Failed to load local media_data.json fallback:", jsonErr);
            }
        }

        renderDatasetPreview();
        return devLoaded || userLoaded;
    }

    // --- Function to play transition video ---
    function playTransition(videoPath) {
        return new Promise(resolve => {
            // In Physical Background Mode (parties with physical backdrop):
            // Disable door transitions completely so the live photobooth mirror isn't obscured!
            if (!videoPath || !isAiBgRemovalEnabled) {
                resolve();
                return;
            }

            transitionVideo.src = videoPath;
            transitionVideo.currentTime = 0;
            transitionVideo.classList.add('active');

            let timeout = setTimeout(() => {
                console.warn(`Transition timed out for ${videoPath}`);
                resolve();
            }, 8000);

            transitionVideo.onended = () => {
                clearTimeout(timeout);
                transitionVideo.onended = null;
                resolve();
            };

            transitionVideo.play().catch(error => {
                clearTimeout(timeout);
                console.warn(`Transition video playback failed for ${videoPath}:`, error);
                transitionVideo.classList.remove('active');
                transitionVideo.onended = null;
                resolve();
            });
        });
    }

    // --- Home Screen: Display closed doors when nothing is active ---
    function showHomeScreen() {
        closeCaptureModal();
        closePhotoboothGalleryModal();
        closeDeleteConfirmModal();
        currentPlayingMedia = null;

        if (!isAiBgRemovalEnabled) {
            isAtHomeScreen = false;
            mediaDisplay.innerHTML = '';
            if (!isPhotoboothActive) {
                togglePhotobooth(true);
            }
            updatePhotoboothVisibility();
            if (isImpactMode) {
                openImpactOverlay();
            } else {
                closeImpactOverlay();
            }
            console.log("[v8.0] Physical Background Mode active. Live camera stream ready.");
            return;
        }

        isAtHomeScreen = true;
        isShowingRegistration = false;
        isShowingCertifications = false;
        updatePhotoboothVisibility();

        mediaDisplay.innerHTML = '';
        const img = document.createElement('img');
        img.src = defaultClosedDoorUrl;
        img.alt = "Portal Door Closed";
        mediaDisplay.appendChild(img);

        if (isImpactMode) {
            openImpactOverlay();
        } else {
            closeImpactOverlay();
        }
        console.log("[v6.0] Home Screen active (doors closed). System ready.");
    }

    // --- Return to Home Screen (triggered by Backspace / Home key) ---
    async function returnToHomeScreen() {
        if (isTransitioning) return;

        closeCaptureModal();
        closePhotoboothGalleryModal();
        closeDeleteConfirmModal();
        currentPlayingMedia = null;

        if (controlsDiv.classList.contains('visible')) {
            controlsDiv.classList.remove('visible');
        }

        if (!isAiBgRemovalEnabled) {
            // Physical Background Mode: Live photobooth camera remains active (no closed doors!)
            contentIdInput.value = '';
            mediaTitle.classList.remove('visible');
            mediaDisplay.innerHTML = '';
            isAtHomeScreen = false;
            if (!isPhotoboothActive) {
                togglePhotobooth(true);
            }
            updatePhotoboothVisibility();
            if (isImpactMode) {
                openImpactOverlay();
            } else {
                closeImpactOverlay();
            }
            return;
        }

        if (isAtHomeScreen) {
            console.log("[v6.0] Already at Home Screen.");
            if (isImpactMode) {
                openImpactOverlay();
            }
            return;
        }

        if (photoboothCanvas) {
            photoboothCanvas.classList.remove('visible');
            const ctx = photoboothCanvas.getContext('2d');
            ctx.clearRect(0, 0, photoboothCanvas.width, photoboothCanvas.height);
        }

        isTransitioning = true;
        contentIdInput.value = '';
        mediaTitle.classList.remove('visible');

        try {
            console.log("[v5.1] Returning to Home Screen (closing doors)...");
            await playTransition(doorCloseVideoUrl);
            showHomeScreen();
        } catch (err) {
            console.error("[v5.1] Error returning to home screen:", err);
            showHomeScreen();
        } finally {
            transitionVideo.classList.remove('active');
            transitionVideo.pause();
            transitionVideo.currentTime = 0;
            isTransitioning = false;
        }
    }

    // --- Helper: Fetch Full Member Record from Neon One (CRM Single Source of Truth) ---
    const neonMemberCache = new Map(); // Key: ID/Card -> { member, timestamp }

    async function fetchNeonOneMember(tapCard, forceFresh = false) {
        try {
            const cleanCard = String(tapCard).trim();
            if (!cleanCard) return null;
            const normalized = normalizeNfcTapCard(cleanCard);

            // Instant resolution for Sandbox / Demo account
            const cleanLower = cleanCard.toLowerCase().replace(/[^a-z0-9]/g, '');
            if (['demo', 'sandbox', 'test', 'demo2026', 'sandboxdemo'].includes(cleanLower)) {
                return {
                    id: "DEMO-2026",
                    accountId: "sandbox-demo",
                    firstName: "Jordan",
                    lastName: "Taylor",
                    preferredName: "Jordan",
                    displayName: "Jordan Taylor",
                    file_path: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80",
                    type: "image",
                    certs: ["Laser Cutter (CO2 80W)", "3D Printing (FDM / Bambu Lab)", "Woodshop Safety & Table Saw", "Electronics & Soldering Bench", "Vinyl Cutter & Heat Press"],
                    buddyAvatar: {
                        bodyColor: "#3bc0cd",
                        eyeStyle: "happy",
                        mouthStyle: "smile",
                        clothes: "apron",
                        hat: "goggles",
                        shoes: "sneakers",
                        accessory: "wrench"
                    },
                    buddyBucks: 175,
                    xp: 420,
                    level: 3,
                    levelTitle: "Apprentice Tinkerer",
                    levelBadge: "⚙️",
                    isSceneBackdrop: false
                };
            }

            // Check in-memory cache (valid for 3s to debounce duplicate scanner events, bypassed when forceFresh is true)
            if (!forceFresh) {
                const cachedEntry = neonMemberCache.get(cleanCard) || neonMemberCache.get(normalized);
                if (cachedEntry && (Date.now() - cachedEntry.timestamp < 3000)) {
                    return cachedEntry.member;
                }
            }

            console.log(`[Neon One] Looking up full constituent record for Tap Card "${normalized}" (raw: "${cleanCard}", forceFresh: ${forceFresh})...`);
            const candidates = getCandidateTapCardIds(cleanCard);
            console.log(`[Neon One] Looking up full constituent record for Tap Card candidates:`, candidates);

            let accountId = null;
            let matchedCard = null;
            let accData = null;

            for (const cand of candidates) {
                try {
                    const searchRes = await fetch(`${NEON_PROXY_URL}/api/v2/accounts/search?_t=${Date.now()}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        cache: 'no-store',
                        body: JSON.stringify({
                            searchFields: [{ field: 'Tap Card', operator: 'EQUAL', value: cand }],
                            outputFields: ['Account ID'],
                            pagination: { currentPage: 0, pageSize: 1 }
                        })
                    });
                    if (searchRes.ok) {
                        const searchData = await searchRes.json();
                        const foundId = searchData?.searchResults?.[0]?.['Account ID'];
                        if (foundId) {
                            accountId = foundId;
                            matchedCard = cand;
                            console.log(`[Neon One] Found Account #${accountId} matching Tap Card candidate "${cand}"!`);
                            break;
                        }
                    }
                } catch (_) {}
            }

            // Direct Account ID fallback if numeric and not found by tap card
            if (!accountId && /^\d+$/.test(cleanCard)) {
                try {
                    const directRes = await fetch(`${NEON_PROXY_URL}/api/v2/accounts/${cleanCard}?_t=${Date.now()}`, { cache: 'no-store' });
                    if (directRes.ok) {
                        const directData = await directRes.json();
                        if (directData && directData.individualAccount) {
                            accountId = cleanCard;
                            accData = directData;
                            console.log(`[Neon One] Found Account #${accountId} directly by Account ID!`);
                        }
                    }
                } catch (_) {}
            }

            if (!accountId) return null;

            if (!accData) {
                const accRes = await fetch(`${NEON_PROXY_URL}/api/v2/accounts/${accountId}?_t=${Date.now()}`, { cache: 'no-store' });
                if (!accRes.ok) return null;
                accData = await accRes.json();
            }

            const ind = accData.individualAccount;
            if (!ind) return null;

            const customFields = ind.accountCustomFields || [];
            const portalField = customFields.find(f => String(f.id) === "117" || (f.name || '').toLowerCase() === "portal media");
            const mediaUrl = (portalField?.value || '').trim();

            const contact = ind.primaryContact || {};
            const displayName = contact.preferredName || contact.firstName || `${contact.firstName || ''} ${contact.lastName || ''}`.trim() || 'Member';

            // Extract Certifications (Field 116)
            let certsList = [];
            const certField = customFields.find(f => String(f.id) === "116" || (f.name || '').toLowerCase() === "certifications");
            if (certField) {
                if (Array.isArray(certField.optionValues)) {
                    certsList = certField.optionValues.map(opt => opt.name || String(opt));
                } else if (certField.value) {
                    certsList = [String(certField.value)];
                }
            }

            let mediaType = 'video';
            if (getYouTubeVideoId(mediaUrl)) {
                mediaType = 'youtube';
            } else if (/\.(jpe?g|png|webp|gif)($|\?)/i.test(mediaUrl)) {
                mediaType = 'image';
            }

            // Extract Buddy Avatar (Field 120)
            const avatarField = customFields.find(f => String(f.id) === "120" || (f.name || '').toLowerCase().includes("buddy avatar") || (f.name || '').toLowerCase() === "avatar");
            let buddyAvatar = null;
            if (avatarField && avatarField.value) {
                const rawVal = String(avatarField.value).trim();
                if (rawVal.startsWith('{')) {
                    try {
                        buddyAvatar = JSON.parse(rawVal);
                    } catch (_) {}
                }
            }
            if (!buddyAvatar) {
                try {
                    const localCfg = localStorage.getItem(`sm_buddy_avatar_${accountId}`) || localStorage.getItem(`sm_buddy_config_${accountId}`) || localStorage.getItem(`sm_buddy_avatar_${normalized}`) || localStorage.getItem(`sm_buddy_config_${normalized}`) || localStorage.getItem(`sm_buddy_avatar_${cleanCard}`) || localStorage.getItem(`sm_buddy_config_${cleanCard}`);
                    if (localCfg) {
                        buddyAvatar = JSON.parse(localCfg);
                    }
                } catch (_) {}
            }

            // Extract Buddy Bucks (Field 121)
            const bbField = customFields.find(f => String(f.id) === "121" || (f.name || '').toLowerCase().includes("buddy buck"));
            let buddyBucks = undefined;
            if (bbField && bbField.value !== undefined && bbField.value !== null) {
                const rawBb = String(bbField.value).trim();
                if (rawBb !== '' && rawBb !== '-') {
                    const num = parseInt(rawBb.replace(/[^0-9]/g, ''), 10);
                    if (!isNaN(num) && num >= 0 && num < 1000000) buddyBucks = num;
                }
            }
            if (buddyBucks === undefined) {
                try {
                    const localBucks = localStorage.getItem(`sm_buddy_bucks_${accountId}`) || localStorage.getItem(`sm_buddy_bucks_${normalized}`) || localStorage.getItem(`sm_buddy_bucks_${cleanCard}`);
                    if (localBucks !== null) {
                        const num = parseInt(localBucks, 10);
                        if (!isNaN(num) && num >= 0 && num < 1000000) buddyBucks = num;
                    }
                } catch (_) {}
            }
            // Standard starter grant matching companion app
            if (buddyBucks === undefined || isNaN(buddyBucks)) {
                buddyBucks = 50;
            }

            // Extract XP (Field 122)
            const xpField = customFields.find(f => String(f.id) === "122" || (f.name || '').toLowerCase().includes("experience points") || (f.name || '').toLowerCase() === "xp");
            let xp = undefined;
            if (xpField && xpField.value !== undefined && xpField.value !== null) {
                const rawXp = String(xpField.value).trim();
                if (rawXp !== '' && rawXp !== '-' && !rawXp.startsWith('{') && !rawXp.includes('"')) {
                    const num = parseInt(rawXp.replace(/[^0-9]/g, ''), 10);
                    if (!isNaN(num) && num >= 0 && num < 1000000) xp = num;
                }
            }
            if (xp === undefined) {
                try {
                    const localXp = localStorage.getItem(`sm_xp_${accountId}`) || localStorage.getItem(`sm_xp_${normalized}`) || localStorage.getItem(`sm_xp_${cleanCard}`);
                    if (localXp !== null) {
                        const num = parseInt(localXp, 10);
                        if (!isNaN(num) && num >= 0 && num < 1000000) xp = num;
                    }
                } catch (_) {}
            }
            // Fallback: derive starting XP from certifications (25 XP per cert) or 10 starter XP (matching companion app)
            if (xp === undefined || isNaN(xp)) {
                const certCount = certsList.length;
                xp = certCount > 0 ? certCount * 25 : 10;
            }

            // Extract Tap Card (Field 114) to preserve official CRM serial number
            const tapCardField = customFields.find(f => String(f.id) === "114" || (f.name || '').toLowerCase() === "tap card");
            const officialCardId = tapCardField?.value ? String(tapCardField.value).trim() : (matchedCard || normalized || cleanCard);

            const memberRecord = {
                id: officialCardId,
                accountId: accountId,
                title: `${displayName}'s Portal`,
                type: mediaType,
                file_path: mediaUrl,
                source: 'Neon One',
                displayName: displayName,
                certifications: certsList,
                membershipStatus: ind.accountCurrentMembershipStatus ? `${ind.accountCurrentMembershipStatus} Member` : 'Active Member',
                buddyAvatar: buddyAvatar,
                buddyBucks: buddyBucks,
                xp: xp
            };

            console.log(`[Neon One] Profile parsed for ${displayName} (Card: ${officialCardId}, Account: #${accountId}): XP = ${xp}, Buddy Bucks = ${buddyBucks}`);

            // Cache member record across aliases
            const cacheObj = { member: memberRecord, timestamp: Date.now() };
            if (cleanCard) neonMemberCache.set(cleanCard, cacheObj);
            if (normalized) neonMemberCache.set(normalized, cacheObj);
            if (officialCardId) neonMemberCache.set(officialCardId, cacheObj);
            if (accountId) neonMemberCache.set(String(accountId), cacheObj);

            return memberRecord;
        } catch (err) {
            console.warn('[Portal-Door] Neon One lookup error:', err);
            return null;
        }
    }

    // --- Helper: Fetch Portal Media from Neon One (CRM Single Source of Truth) ---
    async function fetchNeonOnePortalMedia(tapCard) {
        const member = await fetchNeonOneMember(tapCard, true);
        if (member && member.file_path) {
            console.log(`[Neon One] Found active Portal Media for ${member.displayName} (Tap Card "${tapCard}"): ${member.file_path}`);
            return member;
        }
        return null;
    }

    // --- Render Registration Screen (QR code to Companion App with pre-filled ID) ---
    function renderRegistrationScreen(unregisteredId) {
        isShowingRegistration = true;
        isShowingCertifications = false;
        updatePhotoboothVisibility();

        const companionUrl = `${COMPANION_APP_PORTAL_URL}?card=${encodeURIComponent(unregisteredId)}`;
        const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(companionUrl)}`;

        mediaDisplay.innerHTML = `
            <div class="registration-container">
                <span class="reg-badge">PORTAL MEDIA SETUP</span>
                <h2 class="reg-title">Set Up Your Portal Media</h2>
                <div class="reg-id-box">Tap Card: <span class="reg-id-val">${unregisteredId}</span></div>
                <div class="reg-qr-wrapper">
                    <img src="${qrApiUrl}" alt="Scan to set up key ${unregisteredId}" />
                </div>
                <div class="reg-instructions">
                    <div class="reg-step"><span class="reg-step-num">1.</span><span>Scan QR code with your phone camera</span></div>
                    <div class="reg-step"><span class="reg-step-num">2.</span><span>Paste a YouTube loop or image link</span></div>
                    <div class="reg-step"><span class="reg-step-num">3.</span><span>Tap Save in the app, then tap your card again!</span></div>
                </div>
                <a class="reg-direct-link" href="${companionUrl}" target="_blank" rel="noopener">Open Companion App</a>
                <div class="reg-hint">Press Backspace on keypad to return home</div>
            </div>
        `;
    }

    // --- Render User Profile Module (Certifications & Recent Photos within 30 days) (triggered by '/' key) ---
    function renderCertificationsScreen(memberData, recentPhotos = []) {
        isShowingCertifications = true;
        isShowingRegistration = false;
        updatePhotoboothVisibility();

        const certs = memberData.certifications || [];
        const displayName = memberData.displayName || memberData.title?.replace("'s Portal", '') || 'Member';
        const cardId = memberData.id || 'Unknown';
        const status = memberData.membershipStatus || 'Active Member';

        let certsListHtml = '';
        let deduplicatedCount = certs.length;
        if (typeof SMCertifications !== 'undefined' && typeof SMCertifications.renderColorBadges === 'function') {
            certsListHtml = SMCertifications.renderColorBadges(certs);
            const grouped = SMCertifications.dedupeAndGroup(certs);
            deduplicatedCount = grouped.length;
        } else if (certs.length > 0) {
            certsListHtml = certs.map(c => `
                <div class="cert-item">
                    <span class="cert-check">✓</span>
                    <span class="cert-name">${c}</span>
                    <span class="cert-tag">Authorized</span>
                </div>
            `).join('');
        } else {
            certsListHtml = `<div class="cert-empty">No tool certifications recorded yet.<br>Attend an equipment safety walkthrough to get certified!</div>`;
        }

        let photosHtml = '';
        if (recentPhotos && recentPhotos.length > 0) {
            photosHtml = `
                <div class="profile-photos-grid">
                    ${recentPhotos.map(p => {
                        const dateLabel = p.timestamp ? new Date(p.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Recent';
                        return `
                            <div class="profile-photo-card" data-url="${p.url}" title="Captured ${dateLabel}">
                                <img src="${p.url}" alt="Capture" class="profile-photo-img" loading="lazy" onerror="this.closest('.profile-photo-card').style.display='none';" />
                                <span class="profile-photo-date">${dateLabel}</span>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        } else {
            photosHtml = `
                <div class="cert-empty profile-photos-empty">
                    <span>📸 No photos snapped in the last 30 days.</span>
                    <span style="font-size: 0.85em; opacity: 0.8; margin-top: 2px;">Press <kbd>+</kbd> on the keypad to snap a photobooth picture!</span>
                </div>
            `;
        }

        const buddyHtml = renderBuddyAvatarHtml(memberData.buddyAvatar, memberData.xp, memberData.buddyBucks);

        mediaDisplay.innerHTML = `
            <div class="certifications-container">
                <span class="cert-badge">USER PROFILE • MEMBER PASSPORT</span>
                <h2 class="cert-title">${displayName}</h2>
                <div class="cert-meta-row">
                    <span class="cert-tier">${status}</span>
                    <span class="cert-card-id">Card #${cardId}</span>
                </div>
                ${buddyHtml}
                <div class="cert-section-label">Authorized Tool Certifications (${deduplicatedCount})</div>
                <div class="cert-list-box">
                    ${certsListHtml}
                </div>
                <div class="cert-section-label">Recent Photos (Last 30 Days) (${recentPhotos.length})</div>
                ${photosHtml}
                <div class="cert-footer-guide">
                    <span>Press <kbd>/</kbd> to resume Media</span>
                    <span>•</span>
                    <span>Press <kbd>Backspace</kbd> for Home</span>
                </div>
            </div>
        `;

        // Click handler to view photo QR overlay or full-size
        const photoCards = mediaDisplay.querySelectorAll('.profile-photo-card');
        photoCards.forEach(card => {
            card.addEventListener('click', () => {
                const photoUrl = card.getAttribute('data-url');
                if (photoUrl) {
                    showQrCodeForPhoto(photoUrl, [cardId]);
                    if (captureModal) captureModal.classList.add('active');
                    isCaptureModalOpen = true;
                }
            });
        });
    }

    // --- Open User Profile Screen (Certifications + Recent Photos with offline/instant merge) ---
    function openUserProfileScreen(cardIdToUse) {
        closeImpactOverlay();
        // If already viewing profile and no new specific card requested, toggle back to playing media or home
        if (isShowingCertifications && !cardIdToUse) {
            isShowingCertifications = false;
            if (currentPlayingMedia && currentPlayingMedia.file_path) {
                renderAndDisplayMedia(currentPlayingMedia, currentPlayingMedia.id);
            } else {
                returnToHomeScreen();
            }
            return;
        }

        const rawTargetId = cardIdToUse
            || (!isNonUserData(currentPlayingMedia?.id, currentPlayingMedia) && !currentPlayingMedia?.isSceneBackdrop ? currentPlayingMedia?.id : '')
            || (lastActiveMember && !isNonUserData(lastActiveMember.id, lastActiveMember) ? lastActiveMember.id : '')
            || (taggedTapBands.find(b => !isNonUserData(b.cardId))?.cardId)
            || '';
        const targetCardId = isNonUserData(rawTargetId) ? '' : rawTargetId;

        // If no user is tapped in, do not enter Profile Mode at all (ignore '/' button)
        if (!targetCardId) {
            return;
        }

        isShowingCertifications = true;
        isShowingRegistration = false;
        updatePhotoboothVisibility();

        mediaDisplay.innerHTML = `
            <div class="certifications-container">
                <span class="cert-badge">USER PROFILE • MEMBER PASSPORT</span>
                <h2 class="cert-title">Loading User Profile...</h2>
                <div class="reg-id-box">Card #${escapeHtml(targetCardId)}</div>
                <div class="capture-spinner" style="margin: 20px auto;"></div>
            </div>
        `;

            const memberPromise = fetchNeonOneMember(targetCardId, true);

            const fetchPhotosWithFallback = async () => {
                const map = new Map();

                // 1. Fetch from Google Sheet permanent cloud storage (guaranteed 24/7)
                try {
                    const sheetPhotos = await fetchPhotoboothPhotosFromSheet(targetCardId);
                    sheetPhotos.forEach(p => { if (p && p.url) map.set(p.url, p); });
                } catch (_) {}

                // 2. Fetch from Render proxy / in-memory cache
                try {
                    let res = await fetch(`${NEON_PROXY_URL}/api/portal-photos?cardId=${encodeURIComponent(targetCardId)}`).then(r => r.json()).catch(() => null);
                    let photos = Array.isArray(res?.photos) ? res.photos : [];
                    if (photos.length === 0) {
                        const norm = normalizeNfcTapCard(targetCardId);
                        if (norm && norm !== targetCardId) {
                            res = await fetch(`${NEON_PROXY_URL}/api/portal-photos?cardId=${encodeURIComponent(norm)}`).then(r => r.json()).catch(() => null);
                            if (Array.isArray(res?.photos) && res.photos.length > 0) {
                                photos = res.photos;
                            }
                        }
                    }
                    if (photos.length === 0 && /^\d+$/.test(targetCardId)) {
                        const hex = Number(targetCardId).toString(16);
                        res = await fetch(`${NEON_PROXY_URL}/api/portal-photos?cardId=${encodeURIComponent(hex)}`).then(r => r.json()).catch(() => null);
                        if (Array.isArray(res?.photos) && res.photos.length > 0) {
                            photos = res.photos;
                        }
                    }
                    photos.forEach(p => { if (p && p.url && !map.has(p.url)) map.set(p.url, p); });
                } catch (_) {}

                // Include sample photo for Sandbox Demo account
                if (['DEMO-2026', 'DEMO', 'SANDBOX', 'TEST', 'sandbox-demo'].includes(String(targetCardId).toUpperCase())) {
                    const samplePhoto = {
                        id: 'sandbox_demo_photo_1',
                        cardId: 'DEMO-2026',
                        url: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80',
                        timestamp: '2026-11-15T19:30:00Z',
                        caption: 'Makerspace Showcase Photo'
                    };
                    if (!map.has(samplePhoto.url)) map.set(samplePhoto.url, samplePhoto);
                }

                return Array.from(map.values());
            };

            Promise.all([memberPromise, fetchPhotosWithFallback()]).then(([member, apiPhotos]) => {
                const memberData = member || (currentPlayingMedia && currentPlayingMedia.id === targetCardId ? currentPlayingMedia : {
                    id: targetCardId,
                    displayName: lastActiveMember?.displayName || `Member #${targetCardId}`,
                    certifications: [],
                    membershipStatus: 'Active Member'
                });

                if (!memberData.buddyAvatar) {
                    try {
                        const localCfg = localStorage.getItem(`sm_buddy_avatar_${targetCardId}`) || localStorage.getItem(`sm_buddy_config_${targetCardId}`);
                        if (localCfg) memberData.buddyAvatar = JSON.parse(localCfg);
                    } catch (_) {}
                }

                if (memberData.buddyBucks === undefined || isNaN(memberData.buddyBucks)) {
                    try {
                        const localBucks = localStorage.getItem(`sm_buddy_bucks_${targetCardId}`);
                        if (localBucks !== null) memberData.buddyBucks = parseInt(localBucks, 10);
                    } catch (_) {}
                    if (memberData.buddyBucks === undefined || isNaN(memberData.buddyBucks)) {
                        memberData.buddyBucks = 50;
                    }
                }

                if (memberData.xp === undefined || isNaN(memberData.xp)) {
                    try {
                        const localXp = localStorage.getItem(`sm_xp_${targetCardId}`);
                        if (localXp !== null) memberData.xp = parseInt(localXp, 10);
                    } catch (_) {}
                    if (memberData.xp === undefined || isNaN(memberData.xp)) {
                        const certs = memberData.certifications || [];
                        memberData.xp = certs.length > 0 ? certs.length * 25 : 10;
                    }
                }

                // Combine backend photos with local cached photos and session captures
                const localPhotos = getLocalPhotosForCard(targetCardId);

                // Deduplicate photos by url / fileId
                const photoMap = new Map();
                [...localPhotos, ...apiPhotos].forEach(p => {
                    if (p && p.url && !photoMap.has(p.url)) {
                        photoMap.set(p.url, p);
                    }
                });

                const allPhotos = Array.from(photoMap.values());
                const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
                const now = Date.now();
                const recentPhotos = allPhotos.filter(p => {
                    if (!p.timestamp) return true;
                    const t = new Date(p.timestamp).getTime();
                    return !isNaN(t) && (now - t <= THIRTY_DAYS_MS);
                });

                recentPhotos.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());

                renderCertificationsScreen(memberData, recentPhotos);
            }).catch(err => {
                console.error("[User Profile] Error loading profile:", err);
                const localPhotos = getLocalPhotosForCard(targetCardId);
                let fallbackAvatar = null;
                try {
                    const localCfg = localStorage.getItem(`sm_buddy_config_${targetCardId}`);
                    if (localCfg) fallbackAvatar = JSON.parse(localCfg);
                } catch (_) {}
                let fallbackBucks = 50;
                try {
                    const localBucks = localStorage.getItem(`sm_buddy_bucks_${targetCardId}`);
                    if (localBucks !== null) fallbackBucks = parseInt(localBucks, 10) || 50;
                } catch (_) {}
                let fallbackXp = 10;
                try {
                    const localXp = localStorage.getItem(`sm_xp_${targetCardId}`);
                    if (localXp !== null) fallbackXp = parseInt(localXp, 10) || 10;
                } catch (_) {}

                renderCertificationsScreen({
                    id: targetCardId,
                    displayName: lastActiveMember?.displayName || `Member #${targetCardId}`,
                    certifications: [],
                    membershipStatus: 'Active Member',
                    buddyAvatar: fallbackAvatar,
                    buddyBucks: fallbackBucks,
                    xp: fallbackXp
                }, localPhotos);
            });
    }

    // --- PHOTOBOOTH MEDIA OPTIONS GALLERY MODAL ---

    function updateGalleryInactivityUI() {
        if (galleryTimerText) {
            galleryTimerText.textContent = `${galleryRemainingSeconds}s`;
        }
        if (galleryInactivityBadge) {
            if (galleryRemainingSeconds <= 15) {
                galleryInactivityBadge.classList.add('urgent');
            } else {
                galleryInactivityBadge.classList.remove('urgent');
            }
        }
    }

    function startGalleryInactivityTimer() {
        clearGalleryInactivityTimer();
        galleryRemainingSeconds = 90;
        updateGalleryInactivityUI();

        galleryInactivityInterval = setInterval(async () => {
            galleryRemainingSeconds--;
            updateGalleryInactivityUI();

            if (galleryRemainingSeconds <= 0) {
                clearGalleryInactivityTimer();
                if (isPhotoboothGalleryOpen) {
                    console.log("[v5.6] 90s Photobooth gallery inactivity timeout reached.");
                    closePhotoboothGalleryModal();
                    if (!isAtHomeScreen) {
                        showToast("Returning Home");
                        await returnToHomeScreen();
                    }
                }
            }
        }, 1000);
    }

    function resetGalleryInactivityTimer() {
        if (isPhotoboothGalleryOpen) {
            startGalleryInactivityTimer();
        }
    }

    function clearGalleryInactivityTimer() {
        if (galleryInactivityInterval) {
            clearInterval(galleryInactivityInterval);
            galleryInactivityInterval = null;
        }
        if (galleryInactivityBadge) {
            galleryInactivityBadge.classList.remove('urgent');
        }
    }

    function openPhotoboothPickerModal() {
        if (isTransitioning || isCaptureModalOpen) return;
        closeImpactOverlay();
        isPhotoboothGalleryOpen = true;
        renderPhotoboothGalleryCards();
        if (photoboothGalleryModal) {
            photoboothGalleryModal.classList.add('active');
        }
        startGalleryInactivityTimer();
        console.log(`[v5.6] Photobooth Media Options modal opened (${photoboothBackdrops.length} options).`);
    }

    function closePhotoboothGalleryModal() {
        isPhotoboothGalleryOpen = false;
        clearGalleryInactivityTimer();
        if (photoboothGalleryModal) {
            photoboothGalleryModal.classList.remove('active');
        }
    }

    function renderPhotoboothGalleryCards() {
        if (!galleryCardsGrid) return;
        galleryCardsGrid.innerHTML = '';

        if (!photoboothBackdrops || photoboothBackdrops.length === 0) {
            galleryCardsGrid.innerHTML = '<div class="gallery-empty-state">No Photobooth backdrops loaded from Google Sheet yet.</div>';
            return;
        }

        photoboothBackdrops.forEach((item, index) => {
            const card = document.createElement('div');
            card.className = 'gallery-card';
            const numKey = item.id || String(index + 1);
            card.title = `Press ${numKey} to choose "${item.title}"`;
            const resolvedUrl = normalizeMediaUrl(item.file_path, item.type);

            card.innerHTML = `
                <div class="gallery-thumb-wrapper">
                    <img class="gallery-thumb-img" src="${resolvedUrl}" alt="${item.title}" loading="lazy" onerror="this.src='static/images/Door Closed.png'" />
                    <div class="gallery-num-badge"><kbd>${numKey}</kbd></div>
                </div>
                <div class="gallery-info">
                    <span class="gallery-title">${item.title}</span>
                    <span class="gallery-num-tag">#${numKey}</span>
                </div>
            `;

            card.addEventListener('click', () => {
                selectPhotoboothGalleryItem(item);
            });

            galleryCardsGrid.appendChild(card);
        });
    }

    async function selectPhotoboothGalleryItem(item) {
        closePhotoboothGalleryModal();
        showToast(`Backdrop: ${item.title}`);

        // Automatically activate Photobooth webcam mode so visitor is overlaid in portal
        if (!isPhotoboothActive) {
            await togglePhotobooth(true);
        }

        await playMediaData(item, item.id);
    }

    // --- DELETE CURRENT MEDIA CONFIRMATION MODAL (-) ---

    function updateDeleteInactivityUI() {
        if (deleteTimerText) {
            deleteTimerText.textContent = `${deleteRemainingSeconds}s`;
        }
        if (deleteInactivityBadge) {
            if (deleteRemainingSeconds <= 10) {
                deleteInactivityBadge.classList.add('urgent');
            } else {
                deleteInactivityBadge.classList.remove('urgent');
            }
        }
    }

    function clearDeleteInactivityTimer() {
        if (deleteInactivityInterval) {
            clearInterval(deleteInactivityInterval);
            deleteInactivityInterval = null;
        }
        if (deleteInactivityBadge) {
            deleteInactivityBadge.classList.remove('urgent');
        }
    }

    function startDeleteInactivityTimer() {
        clearDeleteInactivityTimer();
        deleteRemainingSeconds = 30;
        updateDeleteInactivityUI();

        deleteInactivityInterval = setInterval(() => {
            deleteRemainingSeconds--;
            updateDeleteInactivityUI();

            if (deleteRemainingSeconds <= 0) {
                clearDeleteInactivityTimer();
                if (isDeleteConfirmOpen) {
                    console.log("[v6.0] 30s Delete confirmation inactivity timeout reached. Canceling.");
                    closeDeleteConfirmModal();
                }
            }
        }, 1000);
    }

    function resetDeleteInactivityTimer() {
        if (isDeleteConfirmOpen && !isDeletingMedia) {
            deleteRemainingSeconds = 30;
            updateDeleteInactivityUI();
        }
    }

    function openDeleteConfirmModal() {
        if (isTransitioning || isCaptureModalOpen || isPhotoboothGalleryOpen || !currentPlayingMedia) return;

        pauseActiveMedia();

        isDeleteConfirmOpen = true;
        isDeletingMedia = false;

        if (deleteItemTitle) {
            deleteItemTitle.textContent = currentPlayingMedia.title || currentPlayingMedia.id;
        }
        if (deleteItemId) {
            deleteItemId.textContent = currentPlayingMedia.id;
        }
        if (deleteItemSource) {
            deleteItemSource.textContent = currentPlayingMedia.source ? `${currentPlayingMedia.source} Tab` : 'Spreadsheet';
        }
        if (deleteStatusSpinner) {
            deleteStatusSpinner.style.display = 'none';
        }
        if (deleteConfirmHint) {
            deleteConfirmHint.style.display = 'inline-flex';
        }

        if (deleteModal) {
            deleteModal.classList.add('active');
        }

        startDeleteInactivityTimer();
        console.log(`[v6.0] Delete confirmation prompt opened for item ID "${currentPlayingMedia.id}".`);
    }

    function closeDeleteConfirmModal() {
        isDeleteConfirmOpen = false;
        isDeletingMedia = false;
        clearDeleteInactivityTimer();

        if (deleteModal) {
            deleteModal.classList.remove('active');
        }

        if (!isAtHomeScreen && !isShowingRegistration) {
            resumeActiveMedia();
        }
    }

    async function confirmDeleteCurrentMedia() {
        if (!currentPlayingMedia || isDeletingMedia) return;
        isDeletingMedia = true;

        clearDeleteInactivityTimer();

        const mediaToDelete = { ...currentPlayingMedia };
        console.log(`[v6.0] Deleting media ID "${mediaToDelete.id}" (${mediaToDelete.title}) from spreadsheet...`);

        if (deleteStatusSpinner) {
            deleteStatusSpinner.style.display = 'flex';
        }
        if (deleteConfirmHint) {
            deleteConfirmHint.style.display = 'none';
        }

        // 1. Remove from local in-memory caches immediately
        if (developerDatabase[mediaToDelete.id]) {
            delete developerDatabase[mediaToDelete.id];
        }
        if (userDatabase[mediaToDelete.id]) {
            delete userDatabase[mediaToDelete.id];
        }
        if (photoboothDatabase[mediaToDelete.id]) {
            delete photoboothDatabase[mediaToDelete.id];
            photoboothBackdrops = Object.values(photoboothDatabase);
        }
        renderDatasetPreview();

        // 2. Send delete command to Google Apps Script Web App
        let deletedOnSheet = false;
        if (driveScriptUrl) {
            try {
                const response = await fetch(driveScriptUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain' },
                    body: JSON.stringify({
                        action: 'delete',
                        id: mediaToDelete.id,
                        source: mediaToDelete.source || '',
                        timestamp: new Date().toISOString()
                    })
                });
                const result = await response.json();
                console.log("[v6.2] Google Apps Script delete response:", result);
                if (result && result.status === 'success') {
                    deletedOnSheet = true;
                } else if (result && result.status === 'error') {
                    console.error("[v6.2] Google Apps Script error:", result.message);
                    if (String(result.message).includes("permission") || String(result.message).includes("SpreadsheetApp")) {
                        showToast("⚠️ Needs Permission! Open Apps Script & click Run on testAuthorization");
                    } else {
                        showToast(`⚠️ Delete failed: ${result.message}`);
                    }
                }
            } catch (err) {
                console.warn("[v6.2] Error sending delete request to Google Apps Script:", err);
                showToast("⚠️ Could not reach Apps Script endpoint.");
            }
        } else {
            console.warn("[v6.2] No driveScriptUrl configured. Deleted from local cache only.");
        }

        isDeletingMedia = false;
        closeDeleteConfirmModal();

        if (deletedOnSheet) {
            showToast(`🗑️ Deleted "${mediaToDelete.title || mediaToDelete.id}" from Sheet!`);
        }

        // Return to Home Screen (doors close)
        await returnToHomeScreen();
    }

    // --- Shared Core Media Rendering & Display Helper ---
    async function renderAndDisplayMedia(data, cleanId) {
        const isBackdropOrDev = isNonUserData(cleanId, data);
        currentPlayingMedia = { ...data, id: cleanId, isSceneBackdrop: isBackdropOrDev };
        if (!isBackdropOrDev) {
            lastActiveMember = { id: cleanId, displayName: data.displayName || data.title?.replace("'s Portal", '') || 'Member' };
        }
        isShowingRegistration = false;
        isShowingCertifications = false;
        const rawPath = data.file_path || '';
        const ytId = getYouTubeVideoId(rawPath);
        const resolvedPath = normalizeMediaUrl(rawPath, data.type);
        console.log(`[v5.6] Playing item ID: ${cleanId} from [${data.source}], title: "${data.title}", type: "${data.type}", resolvedPath: "${resolvedPath}"`);

        await new Promise((resolve, reject) => {
            // CASE A: YouTube Video
            if (data.type === 'youtube' || ytId) {
                const videoId = ytId || rawPath.trim();
                console.log(`[v5.6] Embedding YouTube video ID: ${videoId} (Muted: ${isMuted})`);
                const iframe = document.createElement('iframe');
                iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=${isMuted ? 1 : 0}&controls=0&loop=1&playlist=${videoId}&enablejsapi=1`;
                iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
                iframe.allowFullscreen = true;
                iframe.title = data.title || "YouTube scene";

                iframe.onload = () => {
                    console.log(`[v5.6] YouTube iframe loaded successfully.`);
                    setTimeout(resolve, 800);
                };
                iframe.onerror = (err) => {
                    console.error(`[v5.6] YouTube iframe error:`, err);
                    reject(new Error("Failed to load YouTube player"));
                };
                mediaDisplay.appendChild(iframe);

                setTimeout(() => {
                    console.log(`[v5.6] Safety timeout reached, opening door.`);
                    resolve();
                }, 3500);

            // CASE B: Image
            } else if (data.type === 'image') {
                const img = document.createElement('img');
                img.crossOrigin = "anonymous";
                img.alt = data.title;
                img.onload = () => {
                    mediaDisplay.appendChild(img);
                    resolve();
                };
                img.onerror = () => {
                    console.warn("[v5.6] Image failed with CORS, falling back without CORS for display:", resolvedPath);
                    const fallback = document.createElement('img');
                    fallback.src = resolvedPath;
                    fallback.alt = data.title;
                    fallback.onload = () => {
                        mediaDisplay.appendChild(fallback);
                        resolve();
                    };
                    fallback.onerror = () => reject(new Error(`Failed to load image: ${data.title}`));
                };
                img.src = resolvedPath;

            // CASE C: Standard Video (MP4 / WebM / Google Drive stream)
            } else {
                const video = document.createElement('video');
                video.crossOrigin = "anonymous";
                video.src = resolvedPath;
                video.controls = false;
                video.autoplay = true;
                video.loop = true;
                video.muted = isMuted;
                video.playsInline = true;

                mediaDisplay.appendChild(video);
                video.load();

                video.play().then(() => {
                    resolve();
                }).catch(error => {
                    console.warn("[v5.6] Autoplay error:", error);
                    if (!video.muted) {
                        console.log("[v5.6] Attempting playback fallback to muted...");
                        video.muted = true;
                        video.play().then(resolve).catch(err2 => {
                            console.warn("[v5.6] Playback failed completely:", err2);
                            resolve();
                        });
                    } else {
                        resolve();
                    }
                });

                video.onerror = () => {
                    if (video.crossOrigin) {
                        console.warn("[v5.6] Video failed with CORS, retrying without CORS:", resolvedPath);
                        video.removeAttribute('crossOrigin');
                        video.load();
                        return;
                    }
                    reject(new Error(`Failed to load video: ${data.title}`));
                };
            }
        });

        // Open doors to reveal media
        isAtHomeScreen = false;
        isShowingRegistration = false;

        updatePhotoboothVisibility();

        await playTransition(doorOpenVideoUrl);
    }

    // Play a media object directly (e.g. from Photobooth gallery or Developer mode)
    async function playMediaData(data, cleanId) {
        if (!isAiBgRemovalEnabled) {
            showToast('⚠️ Personal media disabled in Physical Background Mode');
            return;
        }

        if (isTransitioning) {
            console.warn("Transition already in progress. Ignoring input.");
            return;
        }

        closeCaptureModal();
        closePhotoboothGalleryModal();

        if (photoboothCanvas) {
            photoboothCanvas.classList.remove('visible');
        }

        isTransitioning = true;
        contentIdInput.value = '';
        mediaTitle.classList.remove('visible');

        try {
            if (!isAtHomeScreen) {
                await playTransition(doorCloseVideoUrl);
            }

            mediaDisplay.innerHTML = '';
            await renderAndDisplayMedia(data, cleanId);

        } catch (error) {
            console.error('[v5.6] Error during media playback:', error);
            mediaTitle.textContent = error.message || 'Error loading media.';
            mediaTitle.classList.add('visible');
            showHomeScreen();
        } finally {
            transitionVideo.classList.remove('active');
            transitionVideo.pause();
            transitionVideo.currentTime = 0;
            isTransitioning = false;
        }
    }

    // --- Function to fetch and display media by ID ---
    async function fetchMedia(contentId) {
        if (isTransitioning) {
            console.warn("Transition already in progress. Ignoring input.");
            return;
        }

        const cleanId = String(contentId).trim();
        const normalizedId = cleanId ? normalizeNfcTapCard(cleanId) : '';

        // Register attendee identity synchronously only if this is NOT a backdrop or developer item
        if (normalizedId && !isNonUserData(cleanId) && !isNonUserData(normalizedId)) {
            lastActiveMember = { id: normalizedId, displayName: 'Member' };
            if (!taggedTapBands.some(b => b.cardId === normalizedId)) {
                taggedTapBands.push({ cardId: normalizedId, displayName: 'Member' });
            }
        }

        // If currently viewing User Profile, scanning a card immediately opens that member's profile!
        if (cleanId && isShowingCertifications && !isNonUserData(cleanId) && !isNonUserData(normalizedId)) {
            openUserProfileScreen(normalizedId);
            return;
        }

        closeCaptureModal(false);
        closePhotoboothGalleryModal();
        closeImpactOverlay();

        // Physical Background Mode: Party photobooth mirror (No personal media or door transitions)
        if (!isAiBgRemovalEnabled) {
            contentIdInput.value = '';
            if (!cleanId) {
                // If Enter is pressed while empty in Physical mode, start photo snapshot countdown
                startPhotoCountdown();
                return;
            }

            if (normalizedId && !isNonUserData(cleanId) && !isNonUserData(normalizedId)) {
                fetchNeonOneMember(normalizedId, true).then(member => {
                    const memberName = member?.preferredName || member?.firstName || member?.displayName || 'Member';
                    lastActiveMember = { id: normalizedId, displayName: memberName };
                    if (!taggedTapBands.some(b => b.cardId === normalizedId)) {
                        taggedTapBands.push({ cardId: normalizedId, displayName: memberName });
                    }
                    currentPlayingMedia = {
                        ...(member || {}),
                        id: normalizedId,
                        displayName: memberName,
                        isSceneBackdrop: false
                    };
                    const namesList = taggedTapBands.map(b => b.displayName).join(', ');
                    showToast(`👋 Linked: ${namesList}! Press + to snap.`);
                    playBeep(920, 0.15, 0.8, 'triangle');
                    resetPhysicalModeIdleTimer();

                    // If a photo was captured in this session, link it immediately!
                    const photoUrlToLink = lastUploadedPhotoUrl || lastCapturedDataUrl;
                    if (photoUrlToLink) {
                        savePhotoToLocalHistory({
                            id: 'photo_' + Date.now(),
                            cardId: normalizedId,
                            url: photoUrlToLink,
                            fileId: lastUploadedFileId,
                            timestamp: new Date().toISOString()
                        });
                        if (lastUploadedPhotoUrl) {
                            try {
                                fetch(`${NEON_PROXY_URL}/api/portal-photos`, {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                        cardId: normalizedId,
                                        url: lastUploadedPhotoUrl,
                                        fileId: lastUploadedFileId,
                                        timestamp: new Date().toISOString()
                                    })
                                }).catch(e => console.warn(`[v8.4] Error syncing photo to proxy for card ${normalizedId}:`, e));
                            } catch (_) {}
                        }

                        // Sync to Google Sheet Photobooth_Photos tab
                        if (driveScriptUrl && (lastUploadedFileId || lastUploadedPhotoUrl)) {
                            try {
                                fetch(driveScriptUrl, {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'text/plain' },
                                    body: JSON.stringify({
                                        action: 'link_card',
                                        cardId: normalizedId,
                                        fileId: lastUploadedFileId || '',
                                        url: lastUploadedPhotoUrl || '',
                                        timestamp: new Date().toISOString()
                                    })
                                }).then(r => r.json()).then(res => {
                                    console.log(`[v8.5] Linked card "${normalizedId}" in Google Sheet (physical mode):`, res);
                                }).catch(err => console.warn(`[v8.5] Google Sheet physical mode link warning:`, err));
                            } catch (_) {}
                        }
                    }
                });
            }
            return;
        }

        // If Enter is pressed when search bar is empty in Digital mode, show Photobooth Media Options!
        if (!cleanId) {
            openPhotoboothPickerModal();
            return;
        }

        if (photoboothCanvas) {
            photoboothCanvas.classList.remove('visible');
        }

        isTransitioning = true;
        contentIdInput.value = '';
        mediaTitle.classList.remove('visible');

        try {
            // 1. Check Neon One CRM first as single source of truth for Tap Card Portal Media
            let data = await fetchNeonOnePortalMedia(normalizedId);
            if (!data && normalizedId !== cleanId) {
                data = await fetchNeonOnePortalMedia(cleanId);
            }

            // 2. Fallback to developerDatabase or photoboothDatabase if not set in Neon One
            if (!data) {
                data = developerDatabase[normalizedId] || photoboothDatabase[normalizedId] || userDatabase[normalizedId]
                    || developerDatabase[cleanId] || photoboothDatabase[cleanId] || userDatabase[cleanId];
            }

            // 3. Fallback to Google Sheet Users tab if not yet found
            if (!data) {
                try {
                    console.log(`[v6.8] Card "${normalizedId}" not in Neon One. Checking legacy Users sheet...`);
                    const freshRes = await fetch(`${GOOGLE_SHEET_BASE}&sheet=Users&t=${Date.now()}`);
                    if (freshRes.ok) {
                        const text = await freshRes.text();
                        userDatabase = extractMediaFromRows(parseCSV(text), 'Users');
                        data = userDatabase[normalizedId] || userDatabase[cleanId];
                        if (data) {
                            console.log(`[v6.8] Fallback match found in Users tab for ID "${normalizedId}"!`);
                            renderDatasetPreview();
                        }
                    }
                } catch (_) {}
            }

            if (!isAtHomeScreen) {
                await playTransition(doorCloseVideoUrl);
            }

            mediaDisplay.innerHTML = '';

            // CASE: UNREGISTERED CARD OR NO PORTAL MEDIA IN NEON ONE -> Open door to QR Code Registration!
            if (!data) {
                console.log(`[v6.8] Card "${normalizedId}" has no Portal Media in Neon One. Opening door to QR Code...`);
                renderRegistrationScreen(normalizedId);
                isAtHomeScreen = false;
                await playTransition(doorOpenVideoUrl);
                return;
            }

            // CASE: REGISTERED CARD WITH MEDIA -> Play media
            await renderAndDisplayMedia(data, normalizedId);

        } catch (error) {
            console.error('[v5.6] Error during media transition:', error);
            mediaTitle.textContent = error.message || 'Error loading media.';
            mediaTitle.classList.add('visible');
            showHomeScreen();
        } finally {
            transitionVideo.classList.remove('active');
            transitionVideo.pause();
            transitionVideo.currentTime = 0;
            isTransitioning = false;
        }
    }

    // --- PHOTOBOOTH CAPTURE & BACKDROP COMPOSITING ---

    // Load an image into memory with CORS support
    function preloadImage(url) {
        return new Promise((resolve) => {
            if (!url) return resolve(null);
            if (loadedBackdropImages[url] !== undefined) {
                return resolve(loadedBackdropImages[url]);
            }

            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
                img._corsSafe = true;
                loadedBackdropImages[url] = img;
                resolve(img);
            };
            img.onerror = () => {
                console.warn("[v5.2] Backdrop image failed CORS anonymous loading:", url);
                // CRUCIAL: Do NOT load image without crossOrigin, as drawing non-CORS images
                // permanently taints the HTML5 canvas and prevents toDataURL export!
                loadedBackdropImages[url] = null;
                resolve(null);
            };
            img.src = url;
        });
    }

    // Renders the combined composite on #captureCanvas
    // --- Inactivity Timeout for Photobooth Capture Module (90 seconds live countdown) ---
    function updateInactivityBadgeUI() {
        if (captureTimerText) {
            captureTimerText.textContent = `${captureRemainingSeconds}s`;
        }
        if (captureInactivityBadge) {
            if (captureRemainingSeconds <= 15) {
                captureInactivityBadge.classList.add('urgent');
            } else {
                captureInactivityBadge.classList.remove('urgent');
            }
        }
    }

    function startCaptureInactivityTimer() {
        clearCaptureInactivityTimer();
        captureRemainingSeconds = 90;
        updateInactivityBadgeUI();

        captureInactivityInterval = setInterval(async () => {
            captureRemainingSeconds--;
            updateInactivityBadgeUI();

            if (captureRemainingSeconds <= 0) {
                clearCaptureInactivityTimer();
                if (isCaptureModalOpen) {
                    console.log("[v5.5] 90s Photobooth inactivity timeout reached. Returning to Home Screen.");
                    showToast("Returning Home");
                    closeCaptureModal();
                    await returnToHomeScreen();
                }
            }
        }, 1000);
    }

    function resetCaptureInactivityTimer() {
        if (isCaptureModalOpen) {
            startCaptureInactivityTimer();
        }
    }

    function clearCaptureInactivityTimer() {
        if (captureInactivityInterval) {
            clearInterval(captureInactivityInterval);
            captureInactivityInterval = null;
        }
        if (captureInactivityBadge) {
            captureInactivityBadge.classList.remove('urgent');
        }
    }

    // --- Media Playback Control for Photobooth Pause/Resume ---
    function pauseActiveMedia() {
        const video = mediaDisplay.querySelector('video');
        if (video && !video.paused) {
            video.pause();
            console.log("[v5.4] Paused active video playback for photo countdown.");
        }
        const iframe = mediaDisplay.querySelector('iframe');
        if (iframe && iframe.contentWindow) {
            iframe.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*');
            console.log("[v5.4] Sent pause to active YouTube video for photo countdown.");
        }
    }

    function resumeActiveMedia() {
        if (isAtHomeScreen || isShowingRegistration) return;
        const video = mediaDisplay.querySelector('video');
        if (video && video.paused) {
            video.play().catch(e => console.warn("[v5.4] Failed to resume video:", e));
        }
        const iframe = mediaDisplay.querySelector('iframe');
        if (iframe && iframe.contentWindow) {
            iframe.contentWindow.postMessage('{"event":"command","func":"playVideo","args":""}', '*');
        }
    }

    // Capture current active media as Option "0 (Your Backdrop)" if not blocked by CORS
    function getActiveSceneBackdrop() {
        if (!mediaDisplay || isAtHomeScreen || isShowingRegistration) return null;

        // 1. Try capturing current frozen frame from HTML5 <video>
        const video = mediaDisplay.querySelector('video');
        if (video && video.videoWidth > 0 && video.videoHeight > 0) {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = 1080;
                canvas.height = 1620;
                const ctx = canvas.getContext('2d');
                const ratio = Math.max(1080 / video.videoWidth, 1620 / video.videoHeight);
                const drawW = video.videoWidth * ratio;
                const drawH = video.videoHeight * ratio;
                ctx.drawImage(video, (1080 - drawW) / 2, (1620 - drawH) / 2, drawW, drawH);

                // Crucial test: verify canvas is origin-clean (not tainted by cross-origin video)
                const testDataUrl = canvas.toDataURL('image/jpeg', 0.92);
                console.log("[v5.4] Successfully captured active video frame as Option '0 (Your Backdrop)'.");
                return {
                    id: '0',
                    title: 'Your Backdrop',
                    file_path: testDataUrl,
                    type: 'image',
                    isSceneBackdrop: true,
                    _cachedCanvas: canvas
                };
            } catch (err) {
                console.warn("[v5.4] Active video blocked by CORS for backdrop:", err);
            }
        }

        // 2. Try capturing from <img>
        const img = mediaDisplay.querySelector('img');
        if (img && img.complete && img.naturalWidth > 0) {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = 1080;
                canvas.height = 1620;
                const ctx = canvas.getContext('2d');
                const ratio = Math.max(1080 / img.naturalWidth, 1620 / img.naturalHeight);
                const drawW = img.naturalWidth * ratio;
                const drawH = img.naturalHeight * ratio;
                ctx.drawImage(img, (1080 - drawW) / 2, (1620 - drawH) / 2, drawW, drawH);

                // Crucial test: verify canvas is origin-clean
                const testDataUrl = canvas.toDataURL('image/jpeg', 0.92);
                console.log("[v5.4] Successfully captured active image as Option '0 (Your Backdrop)'.");
                return {
                    id: '0',
                    title: 'Your Backdrop',
                    file_path: testDataUrl,
                    type: 'image',
                    isSceneBackdrop: true,
                    _cachedCanvas: canvas
                };
            } catch (err) {
                console.warn("[v5.4] Active image blocked by CORS for backdrop:", err);
            }
        }

        console.log("[v5.4] Active media cannot be captured as backdrop (e.g. YouTube iframe or cross-origin).");
        return null;
    }

    // Renders the combined composite on #captureCanvas
    async function renderCompositeCapture() {
        if (!captureCanvas) return;
        const ctx = captureCanvas.getContext('2d');

        const width = 1080;
        const height = 1620; // 3:2 Portrait Aspect Ratio (1080x1620)
        if (captureCanvas.width !== width || captureCanvas.height !== height) {
            captureCanvas.width = width;
            captureCanvas.height = height;
        }

        ctx.clearRect(0, 0, width, height);

        // Physical Backdrop Mode (Costumes / Raw Camera - No digital backdrop)
        if (!isAiBgRemovalEnabled) {
            if (capturedPersonCanvas && capturedPersonCanvas.width > 0) {
                const hRatio = width / capturedPersonCanvas.width;
                const vRatio = height / capturedPersonCanvas.height;
                const ratio = (cameraFitMode === 'cover') ? Math.max(hRatio, vRatio) : Math.min(hRatio, vRatio);
                const drawW = capturedPersonCanvas.width * ratio;
                const drawH = capturedPersonCanvas.height * ratio;
                const centerShiftX = (width - drawW) / 2;
                const centerShiftY = (cameraFitMode === 'cover') ? (height - drawH) / 2 : (height - drawH);
                ctx.drawImage(
                    capturedPersonCanvas,
                    0, 0, capturedPersonCanvas.width, capturedPersonCanvas.height,
                    centerShiftX, centerShiftY, drawW, drawH
                );
            }

            // Sci-Fi / Portal Watermark (omitted in Costume Contest Mode for clean contestant photos)
            if (!isCostumeContestMode) {
                ctx.save();
                ctx.font = 'bold 24px Arial, sans-serif';
                ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
                ctx.shadowColor = 'rgba(255, 107, 0, 0.9)';
                ctx.shadowBlur = 10;
                ctx.textAlign = 'center';
                ctx.fillText('@socialmedium.space', width / 2, height - 35);
                ctx.restore();
            }
            return;
        }

        // 1. Draw Backdrop
        let backdropDrawn = false;
        let backdropTitle = "Sci-Fi Portal";
        if (currentBackdropsList.length > 0 && currentBackdropsList[selectedBackdropIndex]) {
            const item = currentBackdropsList[selectedBackdropIndex];
            backdropTitle = item.title || "Portal";

            if (item.isSceneBackdrop && item._cachedCanvas) {
                // Pre-captured clean canvas frame
                ctx.drawImage(item._cachedCanvas, 0, 0, width, height);
                backdropDrawn = true;
            } else {
                const resolvedUrl = normalizeMediaUrl(item.file_path, item.type);
                const img = await preloadImage(resolvedUrl);
                if (img && img._corsSafe) {
                    // Draw image scaled to cover the portrait canvas
                    const hRatio = width / img.width;
                    const vRatio = height / img.height;
                    const ratio = Math.max(hRatio, vRatio);
                    const centerShiftX = (width - img.width * ratio) / 2;
                    const centerShiftY = (height - img.height * ratio) / 2;
                    ctx.drawImage(img, 0, 0, img.width, img.height, centerShiftX, centerShiftY, img.width * ratio, img.height * ratio);
                    backdropDrawn = true;
                } else if (img === null) {
                    console.warn(`[v5.4] Backdrop "${item.title}" blocked by host CORS policy. Using portal theme.`);
                }
            }
        }

        // Fallback backdrop gradient & sci-fi grid if image fails CORS or loading
        if (!backdropDrawn) {
            const grad = ctx.createLinearGradient(0, 0, width, height);
            grad.addColorStop(0, '#020617');
            grad.addColorStop(0.5, '#0f172a');
            grad.addColorStop(1, '#0284c7');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, width, height);

            // Cyber grid lines
            ctx.strokeStyle = 'rgba(0, 210, 255, 0.12)';
            ctx.lineWidth = 1.5;
            for (let x = 0; x < width; x += 80) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, height);
                ctx.stroke();
            }
            for (let y = 0; y < height; y += 80) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(width, y);
                ctx.stroke();
            }

            // Radial portal glow behind person (Brand colors: light blue + neon orange)
            const radial = ctx.createRadialGradient(width / 2, height / 2, 80, width / 2, height / 2, 600);
            radial.addColorStop(0, 'rgba(0, 210, 255, 0.3)');
            radial.addColorStop(0.55, 'rgba(255, 107, 0, 0.22)');
            radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = radial;
            ctx.fillRect(0, 0, width, height);

            // Watermark indicating theme (omitted in Costume Contest Mode)
            if (!isCostumeContestMode) {
                ctx.save();
                ctx.font = 'bold 36px Arial, sans-serif';
                ctx.fillStyle = 'rgba(255, 157, 66, 0.45)';
                ctx.shadowColor = 'rgba(255, 107, 0, 0.8)';
                ctx.shadowBlur = 8;
                ctx.textAlign = 'center';
                ctx.fillText(`PORTAL: ${backdropTitle.toUpperCase()}`, width / 2, height - 85);
                ctx.restore();
            }
        }

        // 2. Draw Person Cutout on top (respecting cameraFitMode: uncropped 1:1 or fill)
        if (capturedPersonCanvas && capturedPersonCanvas.width > 0) {
            const hRatio = width / capturedPersonCanvas.width;
            const vRatio = height / capturedPersonCanvas.height;
            const ratio = (cameraFitMode === 'cover') ? Math.max(hRatio, vRatio) : Math.min(hRatio, vRatio);
            const drawW = capturedPersonCanvas.width * ratio;
            const drawH = capturedPersonCanvas.height * ratio;
            const centerShiftX = (width - drawW) / 2;
            const centerShiftY = height - drawH; // Anchor person to bottom of portrait frame
            ctx.drawImage(
                capturedPersonCanvas,
                0, 0, capturedPersonCanvas.width, capturedPersonCanvas.height,
                centerShiftX, centerShiftY, drawW, drawH
            );
        }

        // 3. Sci-Fi Portal Watermark (omitted in Costume Contest Mode for clean contestant photos)
        if (!isCostumeContestMode) {
            ctx.save();
            ctx.font = 'bold 24px Arial, sans-serif';
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.shadowColor = 'rgba(0, 210, 255, 0.9)';
            ctx.shadowBlur = 10;
            ctx.textAlign = 'center';
            ctx.fillText('@socialmedium.space', width / 2, height - 35);
            ctx.restore();
        }
    }

    // Populate backdrop pills in the selector bar
    function renderBackdropSelectorPills() {
        if (!backdropSelectorBar) return;
        backdropSelectorBar.innerHTML = '';

        if (!isAiBgRemovalEnabled) {
            const pill = document.createElement('div');
            pill.className = 'backdrop-pill selected';
            pill.innerHTML = `<span>🎃 Physical Background</span>`;
            pill.title = 'Click or press - to switch to Digital Background';
            pill.addEventListener('click', () => {
                toggleBgRemoval();
                renderBackdropSelectorPills();
                renderCompositeCapture();
            });
            backdropSelectorBar.appendChild(pill);
            return;
        }

        currentBackdropsList.forEach((item, index) => {
            const pill = document.createElement('div');
            pill.className = `backdrop-pill ${index === selectedBackdropIndex ? 'selected' : ''}`;
            const keyDigit = item.id === '0' ? '0' : String(item.id || (index + (activeSceneBackdrop ? 0 : 1)));
            const resolvedUrl = normalizeMediaUrl(item.file_path, item.type);
            const isCorsBlocked = !item.isSceneBackdrop && loadedBackdropImages[resolvedUrl] === null;
            const tag = isCorsBlocked ? ' ⚠️' : '';
            pill.innerHTML = `<kbd>${keyDigit}</kbd> <span>${item.title}${tag}</span>`;
            pill.addEventListener('click', () => {
                selectBackdrop(index);
            });
            backdropSelectorBar.appendChild(pill);
        });
    }

    function selectBackdrop(index) {
        if (index < 0 || index >= currentBackdropsList.length) return;
        selectedBackdropIndex = index;
        renderBackdropSelectorPills();
        renderCompositeCapture();
        resetCaptureInactivityTimer();

        // Update local captured image data
        try {
            if (captureCanvas) {
                lastCapturedDataUrl = captureCanvas.toDataURL('image/jpeg', 0.92);
            }
        } catch (_) {}

        // Reset uploaded flag and debounce re-upload with newly selected backdrop
        isPhotoUploaded = false;
        if (captureSaveBtn) {
            captureSaveBtn.classList.remove('saved');
            captureSaveBtn.textContent = '💾 Updating backdrop...';
            captureSaveBtn.disabled = true;
        }

        if (autoSaveDebounceTimer) {
            clearTimeout(autoSaveDebounceTimer);
        }
        autoSaveDebounceTimer = setTimeout(() => {
            uploadCaptureToGoogleDrive();
        }, 1200);

        const item = currentBackdropsList[index];
        if (!item.isSceneBackdrop) {
            const resolvedUrl = normalizeMediaUrl(item.file_path, item.type);
            if (loadedBackdropImages[resolvedUrl] === null) {
                showToast(`ℹ️ "${item.title}" host blocks direct export. Cyber portal used!`);
            }
        }
        console.log(`[v8.4] Switched to backdrop #${index} (${item.title})`);
    }

    // --- HTML Sanitization Helper ---
    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // --- Render Tagged Tap Bands in Capture Modal ---
    function renderTaggedTapBandsUI() {
        if (!captureLinkedBandsList) return;
        captureLinkedBandsList.innerHTML = '';

        if (taggedTapBands.length === 0) {
            const emptyEl = document.createElement('div');
            emptyEl.className = 'tapband-empty-hint';
            emptyEl.innerHTML = `<span class="tapband-pulse-dot"></span><span>Tap your Tap Band to link this photo to your account</span>`;
            captureLinkedBandsList.appendChild(emptyEl);
            if (tapbandHeaderHint) tapbandHeaderHint.textContent = "Tap member band(s) to view in app";
            return;
        }

        taggedTapBands.forEach(band => {
            const chip = document.createElement('div');
            chip.className = 'tapband-chip';
            chip.innerHTML = `
                <span class="chip-name">${escapeHtml(band.displayName)}</span>
                <button type="button" class="chip-remove" title="Remove" aria-label="Remove member" onclick="window.removeTaggedTapBand('${escapeHtml(band.cardId)}')">&times;</button>
            `;
            captureLinkedBandsList.appendChild(chip);
        });

        const addMore = document.createElement('span');
        addMore.className = 'tapband-add-more-hint';
        addMore.innerHTML = `<span class="tapband-pulse-dot"></span> Tap another band to link together`;
        captureLinkedBandsList.appendChild(addMore);

        if (tapbandHeaderHint) {
            tapbandHeaderHint.textContent = `${taggedTapBands.length} member${taggedTapBands.length > 1 ? 's' : ''} linked`;
        }
    }

    // --- Add Tagged Tap Band (Multi-user Account Linking) ---
    async function addTaggedTapBand(rawCardId) {
        if (!rawCardId) return;
        const cleanCard = String(rawCardId).trim();
        const normalized = normalizeNfcTapCard(cleanCard);
        if (!normalized) return;

        // Never link Developer or Photobooth backdrops as user accounts
        if (isNonUserData(cleanCard) || isNonUserData(normalized)) {
            console.log(`[Tap Band] Ignored non-user backdrop/developer media ID: "${cleanCard}"`);
            return;
        }

        // Check if already tagged
        if (taggedTapBands.some(b => b.cardId === normalized || b.cardId === cleanCard)) {
            playBeep(440, 0.1, 0.7, 'triangle');
            showToast("ℹ️ Tap Band already linked!");
            return;
        }

        // Pleasant positive chime
        playBeep(987, 0.12, 0.85, 'sine');
        setTimeout(() => playBeep(1318, 0.15, 0.9, 'sine'), 100);

        // Immediate responsive chip while resolving member details
        const tempEntry = { cardId: normalized, displayName: 'Member' };
        taggedTapBands.push(tempEntry);
        renderTaggedTapBandsUI();
        showToast("📡 Tap Band detected! Linking account...");

        try {
            // 1. Look up in Neon One CRM
            let member = await fetchNeonOneMember(normalized, true);
            if (!member && normalized !== cleanCard) {
                member = await fetchNeonOneMember(cleanCard, true);
            }

            // 2. Fallback to local Users dataset only (never Developer or Photobooth tabs)
            let name = member?.displayName;
            if (!name) {
                const local = userDatabase[normalized] || userDatabase[cleanCard];
                if (local?.displayName) name = local.displayName;
                else if (local?.title) name = local.title.replace("'s Portal", '');
            }

            if (!name) name = 'Member';

            tempEntry.displayName = name;
            lastActiveMember = { id: normalized, displayName: name };
            renderTaggedTapBandsUI();
            showToast(`✅ Linked ${name}!`);

            // If a photo was already snapped or uploaded in this session, link it immediately!
            const photoUrlToLink = lastUploadedPhotoUrl || lastCapturedDataUrl;
            if (photoUrlToLink) {
                savePhotoToLocalHistory({
                    id: 'photo_' + Date.now(),
                    cardId: normalized,
                    url: photoUrlToLink,
                    fileId: lastUploadedFileId,
                    timestamp: new Date().toISOString()
                });
                if (lastUploadedPhotoUrl) {
                    try {
                        fetch(`${NEON_PROXY_URL}/api/portal-photos`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                cardId: normalized,
                                url: lastUploadedPhotoUrl,
                                fileId: lastUploadedFileId,
                                timestamp: new Date().toISOString()
                            })
                        }).catch(e => console.warn(`[v8.4] Error syncing photo to proxy for card ${normalized}:`, e));
                    } catch (_) {}
                }

                // 🌟 IMMEDIATELY SYNC CARD LINK TO GOOGLE APPS SCRIPT / GOOGLE SHEET! 🌟
                if (driveScriptUrl && (lastUploadedFileId || lastUploadedPhotoUrl)) {
                    try {
                        fetch(driveScriptUrl, {
                            method: 'POST',
                            headers: { 'Content-Type': 'text/plain' },
                            body: JSON.stringify({
                                action: 'link_card',
                                cardId: normalized,
                                fileId: lastUploadedFileId || '',
                                url: lastUploadedPhotoUrl || '',
                                timestamp: new Date().toISOString()
                            })
                        }).then(r => r.json()).then(res => {
                            console.log(`[v8.5] Linked card "${normalized}" to photo in Google Sheet:`, res);
                        }).catch(err => console.warn(`[v8.5] Error updating card in Google Sheet:`, err));
                    } catch (_) {}
                }
            }
        } catch (err) {
            console.warn("[v6.7] Error resolving member name for Tap Band:", err);
            renderTaggedTapBandsUI();
        }
    }

    // --- Remove Tagged Tap Band ---
    function removeTaggedTapBand(cardId) {
        taggedTapBands = taggedTapBands.filter(b => b.cardId !== cardId);
        playBeep(520, 0.1, 0.6, 'triangle');
        renderTaggedTapBandsUI();
    }
    window.removeTaggedTapBand = removeTaggedTapBand;

    // Inactivity reset timer for Physical Background Mode (resets linked member after 60s of inactivity if no photo taken)
    let physicalModeIdleTimer = null;
    function resetPhysicalModeIdleTimer() {
        if (physicalModeIdleTimer) {
            clearTimeout(physicalModeIdleTimer);
            physicalModeIdleTimer = null;
        }
        if (!isAiBgRemovalEnabled && (taggedTapBands.length > 0 || currentPlayingMedia)) {
            physicalModeIdleTimer = setTimeout(() => {
                if (!isCaptureModalOpen && !isCountingDown) {
                    console.log("[v8.1] 60s idle timeout reached without photo capture. Unlinking attendee.");
                    unlinkCurrentPerson();
                    showToast("Portal reset. Tap band to link.");
                }
            }, 60000);
        }
    }

    // Unlink the current attendee/member so subsequent photos never link to the previous person
    function unlinkCurrentPerson() {
        taggedTapBands = [];
        currentPlayingMedia = null;
        lastActiveMember = null;
        lastCapturedDataUrl = null;
        if (contentIdInput) contentIdInput.value = '';
        if (mediaTitle) {
            mediaTitle.textContent = '';
            mediaTitle.classList.remove('visible');
        }
        if (!isAiBgRemovalEnabled && mediaDisplay) {
            mediaDisplay.innerHTML = '';
        }
        renderTaggedTapBandsUI();
        if (physicalModeIdleTimer) {
            clearTimeout(physicalModeIdleTimer);
            physicalModeIdleTimer = null;
        }
        console.log("[v8.4] Portal unlinked from person. State reset for next attendee.");
    }

    // Close the capture modal and return to portal view
    function closeCaptureModal(shouldUnlink = true) {
        const wasOpen = isCaptureModalOpen || isCountingDown || isUploadingPhoto;
        isCaptureModalOpen = false;
        isCountingDown = false;
        isUploadingPhoto = false;
        isPhotoUploaded = false;
        clearCaptureInactivityTimer();

        if (autoSaveDebounceTimer) {
            clearTimeout(autoSaveDebounceTimer);
            autoSaveDebounceTimer = null;
        }

        // Unlink so next photo session never attributes to this person (unless user is navigating to profile)
        if (wasOpen && shouldUnlink) {
            unlinkCurrentPerson();
        }

        captureNfcBuffer = '';
        if (backdropDebounceTimer) {
            clearTimeout(backdropDebounceTimer);
            backdropDebounceTimer = null;
        }

        if (captureModal) captureModal.classList.remove('active');
        if (captureSpinner) captureSpinner.classList.remove('active');
        if (captureQrOverlay) captureQrOverlay.classList.remove('active');
        if (captureFlash) captureFlash.classList.remove('active');
        if (captureCountdown) {
            captureCountdown.classList.remove('active');
            captureCountdown.classList.remove('anim-pop');
        }

        isContestPhotoSubmitted = false;
        if (shouldUnlink) {
            lastUploadedPhotoUrl = '';
            lastUploadedFileId = '';
        }

        if (contestUploadBtn) {
            contestUploadBtn.classList.remove('submitted');
            contestUploadBtn.textContent = '🏆 Upload Photo to Contest (-)';
        }
        if (captureSaveBtn) {
            captureSaveBtn.classList.remove('saved');
            captureSaveBtn.textContent = '💾 Saving...';
            captureSaveBtn.disabled = false;
        }

        updatePhotoboothVisibility();
        updateCostumeContestUI();

        if (isAiBgRemovalEnabled) {
            if (wasOpen && shouldUnlink && !isAtHomeScreen) {
                isAtHomeScreen = true;
                isShowingRegistration = false;
                isShowingCertifications = false;
                updatePhotoboothVisibility();
                mediaDisplay.innerHTML = '';
                const img = document.createElement('img');
                img.src = defaultClosedDoorUrl;
                img.alt = "Portal Door Closed";
                mediaDisplay.appendChild(img);
            }
        } else {
            if (shouldUnlink && mediaDisplay) mediaDisplay.innerHTML = '';
        }
    }

    // Start 5-4-3-2-1 Countdown and Snapshot
    async function startPhotoCountdown() {
        if (isCountingDown || isCaptureModalOpen) return;
        closeImpactOverlay();
        if (physicalModeIdleTimer) {
            clearTimeout(physicalModeIdleTimer);
            physicalModeIdleTimer = null;
        }

        // Pause media immediately where it is
        pauseActiveMedia();

        // If photobooth is not on yet, turn it on first
        if (!isPhotoboothActive) {
            await togglePhotobooth(true);
        }

        isCountingDown = true;
        if (captureCountdown) {
            captureCountdown.classList.add('active');
        }

        function triggerCountdownPop(val) {
            if (!captureCountdown) return;
            captureCountdown.textContent = val;
            captureCountdown.classList.remove('anim-pop');
            void captureCountdown.offsetWidth; // Force reflow to re-trigger pop animation cleanly
            captureCountdown.classList.add('anim-pop');
        }

        let count = 5;
        triggerCountdownPop(count);
        playBeep(880, 0.18, 0.95, 'triangle');

        const timer = setInterval(async () => {
            count--;
            if (count > 0) {
                triggerCountdownPop(count);
                playBeep(880, 0.18, 0.95, 'triangle');
            } else {
                clearInterval(timer);
                if (captureCountdown) {
                    captureCountdown.classList.remove('active');
                    captureCountdown.classList.remove('anim-pop');
                }
                playBeep(1320, 0.4, 1.0, 'triangle'); // loud confirmation tone

                // Camera flash
                captureFlash.classList.add('active');
                setTimeout(() => {
                    captureFlash.classList.remove('active');
                }, 100);

                // Freeze person cutout from photoboothCanvas
                if (photoboothCanvas && photoboothCanvas.width > 0) {
                    capturedPersonCanvas.width = photoboothCanvas.width;
                    capturedPersonCanvas.height = photoboothCanvas.height;
                    const pCtx = capturedPersonCanvas.getContext('2d');
                    pCtx.clearRect(0, 0, capturedPersonCanvas.width, capturedPersonCanvas.height);
                    pCtx.drawImage(photoboothCanvas, 0, 0);
                }

                // Check and build available backdrops: Option 0 (Your Backdrop) if available
                activeSceneBackdrop = getActiveSceneBackdrop();
                if (activeSceneBackdrop) {
                    currentBackdropsList = [activeSceneBackdrop, ...photoboothBackdrops];
                } else {
                    currentBackdropsList = [...photoboothBackdrops];
                }
                selectedBackdropIndex = 0; // Automatically select Option 0 (or first available backdrop)

                isCountingDown = false;
                isCaptureModalOpen = true;
                isPhotoUploaded = false;

                // Open Capture Modal
                captureModal.classList.add('active');
                updateCostumeContestUI();
                captureQrOverlay.classList.remove('active');
                captureSpinner.classList.remove('active');

                // Render backdrops and composite
                renderBackdropSelectorPills();
                await renderCompositeCapture();

                // Capture local data URL
                try {
                    lastCapturedDataUrl = captureCanvas.toDataURL('image/jpeg', 0.92);
                } catch (_) {}

                // Filter out any backdrop or developer items from taggedTapBands
                taggedTapBands = taggedTapBands.filter(b => b.cardId && !isNonUserData(b.cardId));

                // Retain any members tagged prior to countdown (e.g. tapped before pressing +).
                // Only if no members were pre-tagged, check genuine member fallback.
                if (taggedTapBands.length === 0) {
                    const fallbackMember = (!isNonUserData(currentPlayingMedia?.id, currentPlayingMedia) && !currentPlayingMedia?.isSceneBackdrop) ? currentPlayingMedia : lastActiveMember;
                    if (fallbackMember && fallbackMember.id && !isNonUserData(fallbackMember.id, fallbackMember) && String(fallbackMember.id).length >= 4) {
                        const primaryCard = normalizeNfcTapCard(fallbackMember.id);
                        const primaryName = fallbackMember.displayName || fallbackMember.title?.replace("'s Portal", '') || 'Member';
                        taggedTapBands.push({ cardId: primaryCard, displayName: primaryName });
                        lastActiveMember = { id: primaryCard, displayName: primaryName };
                    }
                }
                renderTaggedTapBandsUI();

                // Save locally immediately so User Profile (/ key) displays it with 0ms delay!
                const initialCard = taggedTapBands[0]?.cardId || lastActiveMember?.id || '';
                if (lastCapturedDataUrl) {
                    savePhotoToLocalHistory({
                        id: 'photo_' + Date.now(),
                        cardId: initialCard,
                        url: lastCapturedDataUrl,
                        timestamp: new Date().toISOString()
                    });
                }

                if (captureSaveBtn) {
                    captureSaveBtn.classList.remove('saved');
                    captureSaveBtn.textContent = '💾 Saving...';
                    captureSaveBtn.disabled = true;
                }

                // If member card is already tagged, upload immediately; otherwise allow 2.5s for instant tap before auto-upload
                if (autoSaveDebounceTimer) clearTimeout(autoSaveDebounceTimer);
                if (taggedTapBands.some(b => b.cardId)) {
                    uploadCaptureToGoogleDrive();
                } else {
                    autoSaveDebounceTimer = setTimeout(() => {
                        if (isCaptureModalOpen && !isUploadingPhoto && !isPhotoUploaded) {
                            uploadCaptureToGoogleDrive();
                        }
                    }, 2500);
                }

                // Start 90-second inactivity timeout
                startCaptureInactivityTimer();

                console.log(`[v8.4] Photo captured & auto-saving in background. Backdrop selection ready (${currentBackdropsList.length} options).`);
            }
        }, 1000);
    }

    // Upload composite photo to Google Drive via Google Apps Script Web App
    async function uploadCaptureToGoogleDrive() {
        if (isUploadingPhoto || isPhotoUploaded) return lastUploadedPhotoUrl;

        if (!captureCanvas) return null;
        isUploadingPhoto = true;

        if (captureSaveBtn) {
            captureSaveBtn.classList.remove('saved');
            captureSaveBtn.textContent = '💾 Saving...';
            captureSaveBtn.disabled = true;
        }

        let imageData = null;

        try {
            // 1. Get Base64 JPEG data from canvas
            try {
                imageData = captureCanvas.toDataURL('image/jpeg', 0.92);
            } catch (canvasErr) {
                console.error("[v5.3] Primary canvas toDataURL failed:", canvasErr);
                // Emergency clean canvas export: composite person cutout over gradient (1080x1620 portrait)
                try {
                    const cleanCanvas = document.createElement('canvas');
                    cleanCanvas.width = 1080;
                    cleanCanvas.height = 1620;
                    const cCtx = cleanCanvas.getContext('2d');
                    const grad = cCtx.createLinearGradient(0, 0, 1080, 1620);
                    grad.addColorStop(0, '#020617');
                    grad.addColorStop(0.5, '#0f172a');
                    grad.addColorStop(1, '#ff6b00');
                    cCtx.fillStyle = grad;
                    cCtx.fillRect(0, 0, 1080, 1620);
                    if (capturedPersonCanvas && capturedPersonCanvas.width > 0) {
                        const ratio = (cameraFitMode === 'cover')
                            ? Math.max(1080 / capturedPersonCanvas.width, 1620 / capturedPersonCanvas.height)
                            : Math.min(1080 / capturedPersonCanvas.width, 1620 / capturedPersonCanvas.height);
                        const drawW = capturedPersonCanvas.width * ratio;
                        const drawH = capturedPersonCanvas.height * ratio;
                        cCtx.drawImage(
                            capturedPersonCanvas,
                            (1080 - drawW) / 2,
                            1620 - drawH,
                            drawW,
                            drawH
                        );
                    }
                    imageData = cleanCanvas.toDataURL('image/jpeg', 0.92);
                    console.log("[v5.3] Emergency clean portrait canvas export generated successfully.");
                } catch (fallbackErr) {
                    console.error("[v5.3] Emergency canvas export failed:", fallbackErr);
                }
            }

            if (!imageData) {
                throw new Error("Failed to export image from canvas");
            }

            // 2. Check if Google Apps Script URL is configured
            if (!driveScriptUrl) {
                console.warn("[v5.2] No Google Apps Script URL configured in Developer Mode.");
                showToast("⚠️ Add Drive Script URL in Dev Mode");
                
                // Fallback: download locally on the device
                const link = document.createElement('a');
                link.download = `Portal_Photo_${Date.now()}.jpg`;
                link.href = imageData;
                link.click();

                // Show local download message on the QR overlay
                showLocalDownloadFallback(imageData);
                isUploadingPhoto = false;
                isPhotoUploaded = true;
                return;
            }

            // Collect target card IDs from tagged Tap Bands (or fallback to genuine active member)
            taggedTapBands = taggedTapBands.filter(b => b.cardId && !isNonUserData(b.cardId));
            let targetCardIds = taggedTapBands.map(b => b.cardId).filter(Boolean);
            if (targetCardIds.length === 0) {
                const fallbackCandidate = (!isNonUserData(currentPlayingMedia?.id, currentPlayingMedia) && !currentPlayingMedia?.isSceneBackdrop ? currentPlayingMedia?.id : '') || lastActiveMember?.id || '';
                if (fallbackCandidate && !isNonUserData(fallbackCandidate) && String(fallbackCandidate).length >= 4) {
                    targetCardIds.push(normalizeNfcTapCard(fallbackCandidate));
                }
            }
            if (targetCardIds.length === 0) {
                targetCardIds.push('');
            }
            const primaryCardId = targetCardIds.find(Boolean) || '';

            console.log(`[v8.5] Uploading photo to Google Drive & Google Sheet (linked cards: ${targetCardIds.join(', ')})...`);

            // 3. POST image data to Google Apps Script Web App
            const response = await fetch(driveScriptUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain' }, // Avoid CORS preflight on Apps Script
                body: JSON.stringify({
                    image: imageData,
                    cardId: primaryCardId,
                    cardIds: targetCardIds,
                    timestamp: new Date().toISOString()
                })
            });

            const result = await response.json();
            console.log("[v5.3] Google Drive upload result:", result);

            if (result && (result.url || result.viewUrl)) {
                const targetUrl = result.url || result.viewUrl;
                const fileId = result.fileId || '';
                lastUploadedPhotoUrl = targetUrl;
                lastUploadedFileId = fileId;

                console.log(`[v8.5] Syncing capture photo to ${targetCardIds.length} linked member(s):`, targetCardIds);

                // Sync photo to Social Medium App backend proxy & localStorage history for EACH tagged Tap Band
                targetCardIds.forEach(cardId => {
                    savePhotoToLocalHistory({
                        id: 'photo_' + Date.now(),
                        cardId: cardId,
                        url: targetUrl,
                        fileId: fileId,
                        timestamp: new Date().toISOString()
                    });
                    try {
                        fetch(`${NEON_PROXY_URL}/api/portal-photos`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                cardId: cardId,
                                url: targetUrl,
                                fileId: fileId,
                                timestamp: new Date().toISOString()
                            })
                        }).catch(err => console.warn(`[v8.4] Photo sync warning for card "${cardId}":`, err));
                    } catch (e) {}
                });

                isPhotoUploaded = true;
                if (captureSaveBtn) {
                    captureSaveBtn.classList.add('saved');
                    captureSaveBtn.textContent = '✅ Saved!';
                    captureSaveBtn.disabled = false;
                }
                showToast(`🚀 Photo saved!`);
                return targetUrl;
            } else {
                throw new Error(result.message || "Upload did not return URL");
            }
        } catch (err) {
            console.error("[v5.3] Google Drive upload error:", err);
            showToast("⚠️ Save error (Downloading locally)");

            // Fallback download using already-extracted imageData
            if (imageData) {
                const link = document.createElement('a');
                link.download = `Portal_Photo_${Date.now()}.jpg`;
                link.href = imageData;
                link.click();
                showLocalDownloadFallback(imageData);
            }
            isPhotoUploaded = true;
            return null;
        } finally {
            if (captureSpinner) {
                captureSpinner.classList.remove('active');
            }
            if (captureSaveBtn && !isPhotoUploaded) {
                captureSaveBtn.disabled = false;
                captureSaveBtn.textContent = '💾 Save Photo (Enter)';
            }
            isUploadingPhoto = false;
        }
    }

    // Submit current photobooth capture to the Social Medium App Costume Contest
    async function uploadPhotoToCostumeContest() {
        if (isContestPhotoSubmitted) return;
        if (!captureCanvas) return;

        let photoUrl = lastUploadedPhotoUrl;
        let fileId = lastUploadedFileId;

        // If not yet uploaded to Drive, upload now
        if (!photoUrl) {
            if (contestUploadBtn) {
                contestUploadBtn.textContent = '⏳ Saving photo...';
            }
            photoUrl = await uploadCaptureToGoogleDrive();
            fileId = lastUploadedFileId;
        }

        if (!photoUrl) {
            showToast('⚠️ Could not get photo URL for contest');
            if (contestUploadBtn) {
                contestUploadBtn.textContent = '🏆 Upload Photo to Contest (-)';
            }
            return;
        }

        if (contestUploadBtn) {
            contestUploadBtn.textContent = '⏳ Submitting to Contest...';
        }

        let targetCardIds = taggedTapBands.map(b => b.cardId);
        if (targetCardIds.length === 0) {
            const fallbackId = currentPlayingMedia?.id || contentIdInput.value.trim() || '';
            if (fallbackId) targetCardIds.push(normalizeNfcTapCard(fallbackId));
        }

        let participantNames = taggedTapBands.map(b => b.displayName).filter(Boolean);
        if (participantNames.length === 0 && currentPlayingMedia && currentPlayingMedia.displayName) {
            participantNames.push(currentPlayingMedia.displayName);
        }
        if (participantNames.length === 0) {
            participantNames.push('Costume Contestant');
        }

        try {
            console.log('[v7.9] Submitting photo to Costume Contest:', photoUrl);
            const res = await fetch(`${NEON_PROXY_URL}/api/costume-contest/entry`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    photoUrl: photoUrl,
                    fileId: fileId,
                    cardIds: targetCardIds,
                    participantNames: participantNames,
                    timestamp: new Date().toISOString()
                })
            });

            const data = await res.json();
            if (data.success) {
                isContestPhotoSubmitted = true;
                if (contestUploadBtn) {
                    contestUploadBtn.classList.add('submitted');
                    contestUploadBtn.textContent = '✅ Uploaded to Contest!';
                }
                showToast('🏆 Uploaded to Costume Contest! Good luck!');
                playBeep(1200, 0.25, 0.9, 'triangle');
            } else {
                throw new Error(data.error || 'Server error');
            }
        } catch (err) {
            console.error('[v7.9] Failed to submit to Costume Contest:', err);
            showToast('⚠️ Contest upload failed, try again');
            if (contestUploadBtn) {
                contestUploadBtn.textContent = '🏆 Upload Photo to Contest (-)';
            }
        }
    }

    // Display the QR Code pointing to the Social Medium App Portal Media module
    function showQrCodeForPhoto(fileUrl, cardIds) {
        if (!captureQrOverlay || !captureQrImg) return;

        const idsArray = Array.isArray(cardIds) ? cardIds : (cardIds ? [cardIds] : []);
        const primaryCardId = idsArray[0] || '';

        // Construct App URL pointing to the Portal Media module with card and photo
        const appParams = new URLSearchParams();
        if (primaryCardId) appParams.set('card', primaryCardId);
        if (fileUrl) appParams.set('newPhoto', fileUrl);

        const appUrl = `${COMPANION_APP_PORTAL_URL}?${appParams.toString()}`;
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(appUrl)}`;

        captureQrImg.src = qrUrl;
        if (captureDirectLink) {
            captureDirectLink.href = appUrl;
            captureDirectLink.style.display = 'none';
        }

        const qrHeading = captureQrOverlay.querySelector('.qr-heading');
        if (qrHeading) {
            if (taggedTapBands.length > 1) {
                qrHeading.textContent = `SAVED TO ${taggedTapBands.length} MEMBERS' ACCOUNTS!`;
            } else if (taggedTapBands.length === 1) {
                qrHeading.textContent = `SAVED TO ${taggedTapBands[0].displayName.toUpperCase()}'S ACCOUNT!`;
            } else {
                qrHeading.textContent = "YOUR PHOTO IS IN THE APP!";
            }
        }
        const qrSubtext = captureQrOverlay.querySelector('.qr-subtext');
        if (qrSubtext) {
            if (taggedTapBands.length > 1) {
                const names = taggedTapBands.map(b => b.displayName).join(' & ');
                qrSubtext.textContent = `Linked to ${names}. Either member can scan with their phone to view and download!`;
            } else {
                qrSubtext.textContent = "Scan with your phone to view & download in the app";
            }
        }

        captureQrOverlay.classList.add('active');
    }

    // Fallback if Drive Script is not configured yet
    function showLocalDownloadFallback(imageData) {
        if (!captureQrOverlay) return;
        const targetCardId = currentPlayingMedia?.id || contentIdInput.value.trim() || '';
        const appUrl = targetCardId
            ? `${COMPANION_APP_PORTAL_URL}?card=${encodeURIComponent(targetCardId)}`
            : COMPANION_APP_PORTAL_URL;

        if (captureDirectLink) {
            captureDirectLink.href = appUrl;
            captureDirectLink.style.display = 'none';
        }
        const helpQr = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(appUrl)}`;
        if (captureQrImg) captureQrImg.src = helpQr;
        captureQrOverlay.classList.add('active');
    }

    // --- Trigger media fetch helper ---
    function triggerContentSearch() {
        const idToTrigger = contentIdInput.value.trim();
        if (idToTrigger) {
            const normalizedId = normalizeNfcTapCard(idToTrigger);
            contentIdInput.value = normalizedId;
            fetchMedia(normalizedId);
        } else {
            openPhotoboothPickerModal();
        }
    }

    // --- Manual input button listener & Enter key listener on contentIdInput ---
    fetchMediaBtn.addEventListener('click', triggerContentSearch);
    contentIdInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            triggerContentSearch();
        }
    });

    const fullscreenToggleBtn = document.getElementById('fullscreenToggleBtn');
    const refreshDataBtn = document.getElementById('refreshDataBtn');
    const hotkeyFullscreen = document.getElementById('hotkeyFullscreen');
    const hotkeyReload = document.getElementById('hotkeyReload');
    const hotkeyKeypadFullscreen = document.getElementById('hotkeyKeypadFullscreen');

    if (fullscreenToggleBtn) {
        fullscreenToggleBtn.addEventListener('click', () => {
            toggleFullscreen();
        });
    }

    if (hotkeyFullscreen) {
        hotkeyFullscreen.addEventListener('click', () => {
            toggleFullscreen();
        });
    }

    if (hotkeyKeypadFullscreen) {
        hotkeyKeypadFullscreen.addEventListener('click', () => {
            toggleFullscreen();
        });
    }

    if (refreshDataBtn) {
        refreshDataBtn.addEventListener('click', () => {
            reloadData();
        });
    }

    if (hotkeyReload) {
        hotkeyReload.addEventListener('click', () => {
            reloadData();
        });
    }

    if (soundToggleBtn) {
        soundToggleBtn.addEventListener('click', () => {
            toggleSound();
        });
    }

    if (photoboothToggleBtn) {
        photoboothToggleBtn.addEventListener('click', () => {
            togglePhotobooth();
        });
    }

    // Clean up cache-busting ?_refresh= query param after a hard refresh so the URL stays tidy
    try {
        const currentUrl = new URL(window.location.href);
        if (currentUrl.searchParams.has('_refresh')) {
            currentUrl.searchParams.delete('_refresh');
            window.history.replaceState({}, document.title, currentUrl.toString());
        }
    } catch (_) {}

    // --- Hard Refresh whole page (clears browser caches & busts HTTP cache to load new deploys) ---
    async function reloadData() {
        showToast('🔄 Hard Refreshing Portal...');
        if (mediaTitle) {
            mediaTitle.textContent = "Hard Refreshing Page...";
            mediaTitle.classList.add('visible');
        }

        // Clear any Cache Storage entries & unregister stale service workers if present
        try {
            if ('caches' in window) {
                const cacheKeys = await window.caches.keys();
                await Promise.all(cacheKeys.map((key) => window.caches.delete(key)));
            }
        } catch (_) {}

        try {
            if ('serviceWorker' in navigator) {
                const regs = await navigator.serviceWorker.getRegistrations();
                await Promise.all(regs.map((r) => r.unregister()));
            }
        } catch (_) {}

        // Navigate to a cache-busted URL so the browser fetches fresh HTML, JS, and CSS
        try {
            const url = new URL(window.location.href);
            url.searchParams.set('_refresh', String(Date.now()));
            window.location.replace(url.toString());
        } catch (_) {
            window.location.reload();
        }
    }

    // --- Global Keypad & Keyboard Listener (Pure Keypad / NFC Navigation) ---
    document.addEventListener('keydown', (event) => {
        // Global Hard Refresh Hotkey: ) or F5 or BrowserRefresh works in any state (unless typing in an input)
        if (event.key === ')' || event.code === 'F5' || event.key === 'BrowserRefresh') {
            if (document.activeElement !== contentIdInput && document.activeElement !== scriptUrlInput) {
                event.preventDefault();
                reloadData();
                return;
            }
        }

        // --- 0. DELETE CONFIRMATION MODAL NAVIGATION ---
        if (isDeleteConfirmOpen) {
            resetDeleteInactivityTimer();

            // Enter confirms deletion
            if (event.key === 'Enter') {
                event.preventDefault();
                confirmDeleteCurrentMedia();
                return;
            }

            // Backspace, /, or Esc cancels deletion and resumes media
            if (event.key === 'Backspace' || event.key === '/' || event.code === 'NumpadDivide' || event.code === 'Slash' || event.key === 'Escape') {
                event.preventDefault();
                closeDeleteConfirmModal();
                return;
            }

            // ( or FN+Esc toggles Fullscreen
            if (event.key === '(' || event.key === 'LaunchCalculator' || event.code === 'LaunchApp2') {
                event.preventDefault();
                toggleFullscreen();
                return;
            }

            return; // Ignore other keys while delete modal is open
        }

        // --- 1. CAPTURE MODAL ACTIVE NAVIGATION ---
        if (isCaptureModalOpen) {
            resetCaptureInactivityTimer();

            const now = Date.now();
            const timeSinceLastKey = now - lastCaptureKeyTime;
            lastCaptureKeyTime = now;

            // If more than 450ms elapsed between keys, reset NFC burst buffer
            if (timeSinceLastKey > 450) {
                captureNfcBuffer = '';
            }

            // Backspace or Esc closes the modal and returns home (Cancel key)
            if (event.key === 'Backspace' || event.key === 'Escape') {
                event.preventDefault();
                if (backdropDebounceTimer) {
                    clearTimeout(backdropDebounceTimer);
                    backdropDebounceTimer = null;
                }
                closeCaptureModal(true); // true = unlinks user for next attendee session
                return;
            }

            // Slash / NumpadDivide: Opens User Profile with Certifications & Recent Photos
            if (event.key === '/' || event.code === 'NumpadDivide' || event.code === 'Slash') {
                event.preventDefault();
                const rawTargetId = taggedTapBands[0]?.cardId || lastActiveMember?.id || (currentPlayingMedia && !currentPlayingMedia.isSceneBackdrop ? currentPlayingMedia.id : '');
                const targetId = isNonUserData(rawTargetId) ? '' : rawTargetId;
                if (!targetId) {
                    return; // Ignore '/' button push when no user is tapped in
                }
                if (backdropDebounceTimer) {
                    clearTimeout(backdropDebounceTimer);
                    backdropDebounceTimer = null;
                }
                if (!isPhotoUploaded && !isUploadingPhoto) {
                    uploadCaptureToGoogleDrive();
                }
                closeCaptureModal(false); // false = keep user profile linked!
                openUserProfileScreen(targetId);
                return;
            }

            // ( or FN+Esc toggles Fullscreen
            if (event.key === '(' || event.key === 'LaunchCalculator' || event.code === 'LaunchApp2') {
                event.preventDefault();
                toggleFullscreen();
                return;
            }

            // Hotkey: + or = (Retake or start next photo) or Space (when photo is uploaded)
            if (event.key === '+' || event.code === 'NumpadAdd' || event.key === '=' || ((isPhotoUploaded || isContestPhotoSubmitted) && (event.key === ' ' || event.code === 'Space'))) {
                event.preventDefault();
                if (!isUploadingPhoto) {
                    closeCaptureModal(false); // Keep user linked for retake
                    startPhotoCountdown();
                    return;
                }
            }

            // Enter key: check if this is an NFC scan burst or a human Enter keypress
            if (event.key === 'Enter') {
                event.preventDefault();
                if (backdropDebounceTimer) {
                    clearTimeout(backdropDebounceTimer);
                    backdropDebounceTimer = null;
                }

                if (captureNfcBuffer.length >= 4) {
                    // NFC RFID scan burst completed!
                    const scannedCard = captureNfcBuffer.trim();
                    captureNfcBuffer = '';
                    console.log(`[v8.6] NFC Tap Band scanned in capture modal: "${scannedCard}"`);
                    addTaggedTapBand(scannedCard);
                    return;
                }

                // Deliberate human Enter press: if not uploaded, upload; if already uploaded, open QR code overlay to download!
                captureNfcBuffer = '';
                if (!isPhotoUploaded && !isUploadingPhoto) {
                    uploadCaptureToGoogleDrive();
                } else if (lastUploadedPhotoUrl) {
                    const cards = taggedTapBands.map(b => b.cardId).filter(Boolean);
                    if (cards.length > 0 && driveScriptUrl) {
                        cards.forEach(cId => {
                            fetch(driveScriptUrl, {
                                method: 'POST',
                                headers: { 'Content-Type': 'text/plain' },
                                body: JSON.stringify({
                                    action: 'link_card',
                                    cardId: cId,
                                    fileId: lastUploadedFileId || '',
                                    url: lastUploadedPhotoUrl,
                                    timestamp: new Date().toISOString()
                                })
                            }).catch(() => {});
                        });
                    }
                    showQrCodeForPhoto(lastUploadedPhotoUrl, taggedTapBands.map(b => b.cardId));
                }
                return;
            }

            // Buffer hex/alphanumeric characters for RFID/NFC Tap Band reader
            if (/^[0-9a-fA-F:\-\s]$/i.test(event.key)) {
                captureNfcBuffer += event.key;
            }

            // Backdrop switching (Keys 0-9):
            // Debounce by 85ms so that if this is an NFC scan starting with 0-9,
            // the subsequent character will arrive in < 40ms and cancel the switch!
            if (event.key >= '0' && event.key <= '9') {
                event.preventDefault();
                const keyVal = event.key;

                if (backdropDebounceTimer) {
                    clearTimeout(backdropDebounceTimer);
                }

                backdropDebounceTimer = setTimeout(() => {
                    backdropDebounceTimer = null;
                    // If buffer accumulated more characters, this was an NFC scan, so do NOT switch backdrop
                    if (captureNfcBuffer.length > 2) return;

                    if (keyVal === '0') {
                        if (activeSceneBackdrop) {
                            selectBackdrop(0);
                        }
                    } else {
                        const num = parseInt(keyVal, 10);
                        const targetIdx = activeSceneBackdrop ? num : (num - 1);
                        if (targetIdx < currentBackdropsList.length) {
                            selectBackdrop(targetIdx);
                        }
                    }
                }, 85);

                return;
            }

            // Hotkey: - or C uploads photo to Costume Contest if contest mode is enabled
            if (isCostumeContestMode && (event.key === '-' || event.code === 'NumpadSubtract' || event.code === 'Minus' || event.key === 'c' || event.key === 'C')) {
                event.preventDefault();
                uploadPhotoToCostumeContest();
                return;
            }

            // Hotkey: - or P toggles Background Mode (Physical Background vs Digital Background)
            if (event.key === '-' || event.code === 'NumpadSubtract' || event.code === 'Minus' || event.key === 'p' || event.key === 'P') {
                event.preventDefault();
                toggleBgRemoval();
                renderBackdropSelectorPills();
                renderCompositeCapture();
                return;
            }

            return; // Ignore other keys while in capture modal
        }

        // --- 2. PHOTOBOOTH GALLERY MODAL ACTIVE NAVIGATION ---
        if (isPhotoboothGalleryOpen) {
            resetGalleryInactivityTimer();

            // Backspace, Enter, or Esc closes the gallery modal (Home / Cancel key)
            if (event.key === 'Backspace' || event.key === '/' || event.code === 'NumpadDivide' || event.code === 'Slash' || event.key === 'Enter' || event.key === 'Escape') {
                event.preventDefault();
                closePhotoboothGalleryModal();
                return;
            }

            // ( or FN+Esc toggles Fullscreen
            if (event.key === '(' || event.key === 'LaunchCalculator' || event.code === 'LaunchApp2') {
                event.preventDefault();
                toggleFullscreen();
                return;
            }

            // Route number keys 0-9 to backdrop selection directly
            if (event.key >= '0' && event.key <= '9') {
                event.preventDefault();
                const matchedItem = photoboothBackdrops.find((b, idx) => 
                    String(b.id) === event.key || String(idx + 1) === event.key
                );
                if (matchedItem) {
                    selectPhotoboothGalleryItem(matchedItem);
                }
                return;
            }

            return; // Ignore other hotkeys while in gallery modal
        }

        // --- 3. GLOBAL PORTAL NAVIGATION ---

        // Hotkey: ( or FN+Esc (LaunchCalculator / LaunchApp2 / F11) toggles Fullscreen
        if (event.key === '(' || event.key === 'LaunchCalculator' || event.code === 'LaunchApp2' || event.key === 'F11') {
            event.preventDefault();
            toggleFullscreen();
            return;
        }

        // Hotkey: ) or F5 performs a cache-busting Hard Refresh of the whole page
        if (event.key === ')' || event.code === 'F5' || event.key === 'BrowserRefresh') {
            event.preventDefault();
            reloadData();
            return;
        }

        // Hotkey: Escape closes Dev Mode if open
        if (event.key === 'Escape') {
            if (controlsDiv.classList.contains('visible')) {
                event.preventDefault();
                controlsDiv.classList.remove('visible');
                return;
            }
        }

        // Hex / Alphanumeric / Digits (0-9, a-f, A-F): Automatically route keystrokes into search bar
        if (/^[0-9a-fA-F]$/i.test(event.key)) {
            if (document.activeElement !== contentIdInput && document.activeElement !== scriptUrlInput) {
                event.preventDefault();
                contentIdInput.value += event.key;
            }
            return;
        }

        // Hotkey: + (plus / add) starts Photobooth Photo Countdown & Capture
        if (event.key === '+' || event.code === 'NumpadAdd') {
            event.preventDefault();
            startPhotoCountdown();
            return;
        }

        // Hotkey: - (minus / subtract / NumpadSubtract) or P toggles AI Background Removal / Physical Backdrop Mode
        if (event.key === '-' || event.code === 'NumpadSubtract' || event.code === 'Minus' || event.key === 'p' || event.key === 'P') {
            if (document.activeElement !== contentIdInput && document.activeElement !== scriptUrlInput) {
                event.preventDefault();
                toggleBgRemoval();
                return;
            }
        }


        // Hotkey: * (asterisk / multiply) toggles Photobooth Mode ON/OFF
        if (event.key === '*' || event.code === 'NumpadMultiply') {
            event.preventDefault();
            togglePhotobooth();
            return;
        }

        // Hotkey: . (dot / decimal point) toggles Sound ON/OFF
        if (event.key === '.' || event.code === 'NumpadDecimal') {
            event.preventDefault();
            toggleSound();
            return;
        }

        // Hotkey: Tab toggles Developer Mode
        if (event.key === 'Tab') {
            event.preventDefault();
            controlsDiv.classList.toggle('visible');
            if (controlsDiv.classList.contains('visible')) {
                console.log("[v5.1] Developer Mode opened.");
                renderDatasetPreview();
            } else {
                console.log("[v5.1] Developer Mode closed.");
            }
            return;
        }

        // Hotkey: / toggles User Profile Screen (Certifications & Recent Photos within 30 days)
        if (event.key === '/' || event.code === 'NumpadDivide' || event.code === 'Slash') {
            event.preventDefault();
            // If already viewing profile, allow '/' to toggle back to media or home
            if (isShowingCertifications) {
                openUserProfileScreen();
                return;
            }
            const rawTargetId = (!isNonUserData(currentPlayingMedia?.id, currentPlayingMedia) && !currentPlayingMedia?.isSceneBackdrop ? currentPlayingMedia?.id : '')
                || (lastActiveMember && !isNonUserData(lastActiveMember.id, lastActiveMember) ? lastActiveMember.id : '')
                || (taggedTapBands.find(b => !isNonUserData(b.cardId))?.cardId)
                || '';
            const targetId = isNonUserData(rawTargetId) ? '' : rawTargetId;
            if (!targetId) {
                return; // Ignore '/' button push when no user is tapped in
            }
            openUserProfileScreen(targetId);
            return;
        }

        // Hotkey: Backspace is the Home button (returns to Home Screen with closed doors & clears input)
        if (event.key === 'Backspace') {
            if (document.activeElement !== scriptUrlInput) {
                event.preventDefault();
                contentIdInput.value = '';
                contentIdInput.blur();
                isShowingCertifications = false;
                unlinkCurrentPerson(); // Resets attendee state for fresh visitor
                returnToHomeScreen();
                return;
            }
        }

        // Hotkey: Enter triggers Media Fetch / Lookup for scanned NFC card or typed ID
        if (event.key === 'Enter') {
            event.preventDefault();
            triggerContentSearch();
            return;
        }



        // Prevent other non-hex special characters if contentIdInput is focused (except control keys)
        if (document.activeElement === contentIdInput && event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
            if (!/^[0-9a-fA-F:\-\s]$/i.test(event.key)) {
                event.preventDefault();
            }
        }
    });

    // Reset inactivity timer on screen touches or clicks inside modals
    if (captureModal) {
        captureModal.addEventListener('pointerdown', resetCaptureInactivityTimer);
    }
    if (photoboothGalleryModal) {
        photoboothGalleryModal.addEventListener('pointerdown', resetGalleryInactivityTimer);
    }
    if (deleteModal) {
        deleteModal.addEventListener('pointerdown', resetDeleteInactivityTimer);
    }

    // Click event listeners for Capture Modal actions
    if (captureSaveBtn) {
        captureSaveBtn.addEventListener('click', () => {
            if (!isPhotoUploaded && !isUploadingPhoto) {
                uploadCaptureToGoogleDrive();
            } else if (lastUploadedPhotoUrl) {
                const cards = taggedTapBands.map(b => b.cardId).filter(Boolean);
                if (cards.length > 0 && driveScriptUrl) {
                    cards.forEach(cId => {
                        fetch(driveScriptUrl, {
                            method: 'POST',
                            headers: { 'Content-Type': 'text/plain' },
                            body: JSON.stringify({
                                action: 'link_card',
                                cardId: cId,
                                fileId: lastUploadedFileId || '',
                                url: lastUploadedPhotoUrl,
                                timestamp: new Date().toISOString()
                            })
                        }).catch(() => {});
                    });
                }
                showQrCodeForPhoto(lastUploadedPhotoUrl, taggedTapBands.map(b => b.cardId));
            }
        });
    }

    if (captureProfileBtn) {
        captureProfileBtn.addEventListener('click', () => {
            const rawTargetId = taggedTapBands[0]?.cardId || lastActiveMember?.id || (currentPlayingMedia && !currentPlayingMedia.isSceneBackdrop ? currentPlayingMedia.id : '');
            const targetId = isNonUserData(rawTargetId) ? '' : rawTargetId;
            if (!targetId) {
                return; // Ignore when no user is tapped in
            }
            if (!isPhotoUploaded && !isUploadingPhoto) {
                uploadCaptureToGoogleDrive();
            }
            closeCaptureModal(false);
            openUserProfileScreen(targetId);
        });
    }

    // --- Remote Settings Sync & Profile Beam Listener ---
    let lastSeenActiveProfileCard = null;
    let lastSeenSettingsUpdatedAt = null;

    async function pollPortalDoorSettings() {
        try {
            const res = await fetch(`${NEON_PROXY_URL}/api/portal-door/settings?_t=${Date.now()}`, { cache: 'no-store' });
            if (!res.ok) return;
            const data = await res.json();
            const settings = data?.settings;
            if (!settings) return;

            // Sync developer mode toggles if updated remotely
            if (settings.updatedAt && settings.updatedAt !== lastSeenSettingsUpdatedAt) {
                lastSeenSettingsUpdatedAt = settings.updatedAt;
                if (typeof settings.sound === 'boolean' && settings.sound !== !isMuted) {
                    isMuted = !settings.sound;
                    updateSoundUI();
                }
                if (typeof settings.contestMode === 'boolean' && settings.contestMode !== isCostumeContestMode) {
                    isCostumeContestMode = settings.contestMode;
                    localStorage.setItem('portal_costume_contest', isCostumeContestMode ? 'true' : 'false');
                    updateCostumeContestUI();
                }
                if (typeof settings.impactMode === 'boolean' && settings.impactMode !== isImpactMode) {
                    toggleImpactMode(settings.impactMode);
                }
                if (typeof settings.digitalBackground === 'boolean' && settings.digitalBackground !== isAiBgRemovalEnabled) {
                    isAiBgRemovalEnabled = settings.digitalBackground;
                    localStorage.setItem('portal_ai_bg_removal', isAiBgRemovalEnabled ? 'true' : 'false');
                    updateBgRemovalUI();
                }
            }

            // Sync remote profile trigger (e.g. from companion app Profile page "Show on Portal Door")
            if (settings.activeProfileCardId && settings.activeProfileCardId !== lastSeenActiveProfileCard) {
                lastSeenActiveProfileCard = settings.activeProfileCardId;
                console.log(`[Portal Door Remote] Beaming User Profile for Card "${settings.activeProfileCardId}"...`);
                openUserProfileScreen(settings.activeProfileCardId);
            }
        } catch (_) {}
    }

    // Initial startup
    console.log("Portal Door v8.5 initialized (Buddy Avatar Showcase & instant User Profile sync ready).");
    mediaTitle.classList.remove('visible');
    controlsDiv.classList.remove('visible');
    updateSoundUI();
    updateCostumeContestUI();
    updateImpactModeUI();
    showHomeScreen();
    loadMediaDatabase();
    loadGlobalLevelTiers();
    setInterval(loadGlobalLevelTiers, 60000);
    setInterval(pollPortalDoorSettings, 2500);
    pollPortalDoorSettings();

    // Remote Developer Settings 2-Way Sync with Neon Kiosk & Social Medium App
    syncPortalDoorSettingsFromBackend();
    setInterval(syncPortalDoorSettingsFromBackend, 3000);

    // Warm up MediaPipe Multi-Person Segmentation in background after short delay so first webcam toggle doesn't lag
    setTimeout(() => {
        if (isAiBgRemovalEnabled) {
            initMultiPersonSegmentation();
        }
    }, 1200);
});

// Variables
let isEnabled = true;
let targetLang = 'zh-TW';
let subtitleObserver = null;
let bodyObserver = null;
let lastText = '';
let currentContainer = null;

// Selectors for overlay mode (captions on video)
const OVERLAY_CONTAINER_SELECTORS = [
    'div[class*="captions-display--captions-container"]',
    'div[class*="captions-display--captions"]',
    '.captions-display--captions-container',
    '[data-purpose="captions-container"]'
];

// Selectors for "display under video" mode
const UNDER_VIDEO_SELECTORS = [
    // Transcript cue related selectors
    '[data-purpose="transcript-cue-container"]',
    'div[class*="transcript-cue-container"]',
    '[class*="transcript-cue"]',
    // Under video specific selectors
    'div[class*="captions-display--under-video"]',
    '[data-purpose="captions-display"]',
    'div[class*="video-viewer--container"] [class*="captions"]',
    // Well container (Udemy uses this pattern)
    '[class*="well--container"]',
    'div[class*="well--well"]',
    // Fallback for any caption-like element below video
    '[class*="ud-text-md"][class*="captions"]',
    'div[class*="subtitle-line"]',
    // Active caption span
    'span[class*="transcript-cue--active"]'
];

// Combined selectors for finding any caption container
const CONTAINER_SELECTORS = [...OVERLAY_CONTAINER_SELECTORS, ...UNDER_VIDEO_SELECTORS];

// Initialization
chrome.storage.sync.get(['enabled', 'targetLang'], (result) => {
    isEnabled = result.enabled !== false;
    targetLang = result.targetLang || 'zh-TW';
    if (isEnabled) {
        init();
    }
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'SETTINGS_UPDATED') {
        if (message.payload.enabled !== undefined) {
            isEnabled = message.payload.enabled;
            if (isEnabled) init();
            else shutdown();
        }
        if (message.payload.targetLang !== undefined) {
            targetLang = message.payload.targetLang;
        }
    }
});

function init() {
    console.log('Udemy Dual Subtitle: Initializing...');
    shutdown(); // Reset first

    // Start by looking for the container immediately
    attemptToAttach();

    // Also watch body for changes (SPA navigation, player loading)
    bodyObserver = new MutationObserver((mutations) => {
        // If we don't have a container, or the current one is detached, try to find it
        if (!currentContainer || !document.body.contains(currentContainer)) {
            attemptToAttach();
        }
    });

    bodyObserver.observe(document.body, {
        childList: true,
        subtree: true
    });
}

function shutdown() {
    if (subtitleObserver) {
        subtitleObserver.disconnect();
        subtitleObserver = null;
    }
    if (bodyObserver) {
        bodyObserver.disconnect();
        bodyObserver = null;
    }
    const injected = document.querySelector('.udemy-dual-subtitle');
    if (injected) injected.remove();
    currentContainer = null;
}

function attemptToAttach() {
    for (const selector of CONTAINER_SELECTORS) {
        const el = document.querySelector(selector);
        if (el) {
            console.log(`Udemy Dual Subtitle: Found container with selector "${selector}"`);
            attachToContainer(el);
            return;
        }
    }
}

function attachToContainer(container) {
    if (currentContainer === container) return; // Already attached

    currentContainer = container;

    // Create observer for this specific container
    if (subtitleObserver) subtitleObserver.disconnect();

    subtitleObserver = new MutationObserver((mutations) => {
        const newText = container.innerText;
        if (newText !== lastText) {
            lastText = newText;
            handleSubtitleChange(newText, container);
        }
    });

    subtitleObserver.observe(container, {
        childList: true,
        characterData: true,
        subtree: true
    });

    console.log('Udemy Dual Subtitle: Attached observer to caption container.');
}

// Debounce timer for reducing API calls
let translateDebounceTimer = null;
let pendingTranslation = null;

// Caching translations to reduce API hits for repeated lines
const translationCache = new Map();

async function handleSubtitleChange(text, container) {
    // If empty text, clear ours
    if (!text || !text.trim()) {
        const existing = document.querySelector('.udemy-dual-subtitle');
        if (existing) existing.innerText = '';
        return;
    }

    // Check cache first for instant display
    const cacheKey = `${text}_${targetLang}`;
    if (translationCache.has(cacheKey)) {
        displayDualSubtitle(translationCache.get(cacheKey), container);
        return;
    }

    // Clear any pending translation
    if (translateDebounceTimer) {
        clearTimeout(translateDebounceTimer);
    }

    // Store current text as pending
    pendingTranslation = text;

    // Small debounce to avoid rapid API calls when subtitles change quickly
    translateDebounceTimer = setTimeout(async () => {
        // Only translate if this is still the current text
        if (pendingTranslation !== text) return;

        try {
            const translatedText = await translateText(text);
            // Only display if text hasn't changed while we were translating
            if (pendingTranslation === text && translatedText) {
                displayDualSubtitle(translatedText, container);
            }
        } catch (err) {
            console.error('Udemy Dual Subtitle: Translation failed', err);
            displayDualSubtitle('', container);
        }
    }, 50); // 50ms debounce - fast enough to feel instant
}

function isUnderVideoMode(container) {
    // Check container's own class name
    const containerClass = container.className || '';
    if (containerClass.includes('transcript') || containerClass.includes('under-video') ||
        containerClass.includes('well--') || containerClass.includes('subtitle-line')) {
        return true;
    }

    // Check if the container matches any "under video" selectors
    for (const selector of UNDER_VIDEO_SELECTORS) {
        try {
            if (container.matches && container.matches(selector)) {
                return true;
            }
            // Also check if container is inside an under-video area
            if (container.closest && container.closest(selector)) {
                return true;
            }
        } catch (e) {
            // Ignore invalid selector errors
        }
    }

    // Additional check: if parent has specific under-video characteristics
    const parent = container.parentElement;
    if (parent) {
        const parentClass = parent.className || '';
        if (parentClass.includes('transcript') || parentClass.includes('under-video') ||
            parentClass.includes('well--') || parentClass.includes('captions-display--under')) {
            return true;
        }
    }

    // Check if container is positioned below the video player
    const videoPlayer = document.querySelector('video, [class*="video-player"], [data-purpose="video-player"]');
    if (videoPlayer && container) {
        const videoRect = videoPlayer.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        // If container is below the video, it's likely "under video" mode
        if (containerRect.top >= videoRect.bottom - 10) {
            return true;
        }
    }

    return false;
}

function displayDualSubtitle(text, originalContainer) {
    const underVideoMode = isUnderVideoMode(originalContainer);
    const elementClass = underVideoMode ? 'udemy-dual-subtitle udemy-dual-subtitle--under-video' : 'udemy-dual-subtitle';

    let dualSubElement = document.querySelector('.udemy-dual-subtitle');

    // Check if we need to recreate the element (mode changed or element missing)
    const needsRecreate = dualSubElement && (
        (underVideoMode && !dualSubElement.classList.contains('udemy-dual-subtitle--under-video')) ||
        (!underVideoMode && dualSubElement.classList.contains('udemy-dual-subtitle--under-video')) ||
        !document.body.contains(dualSubElement)
    );

    if (needsRecreate && dualSubElement) {
        dualSubElement.remove();
        dualSubElement = null;
    }

    if (!dualSubElement) {
        dualSubElement = document.createElement('div');
        dualSubElement.className = elementClass;

        if (underVideoMode) {
            // For under-video mode: insert right after the original container
            originalContainer.insertAdjacentElement('afterend', dualSubElement);
        } else {
            // For overlay mode: find the video player container and append there
            const videoPlayer = document.querySelector('[class*="video-player--container"], [data-purpose="video-player"], .video-player');
            const captionParent = originalContainer.parentElement;

            if (videoPlayer) {
                // Append to video player for proper overlay
                videoPlayer.appendChild(dualSubElement);
            } else if (captionParent) {
                // Fallback: append to caption parent
                captionParent.appendChild(dualSubElement);
            } else {
                originalContainer.appendChild(dualSubElement);
            }
        }
    }

    dualSubElement.innerText = text;
}

async function translateText(sourceText) {
    if (!sourceText) return '';
    const cacheKey = `${sourceText}_${targetLang}`;
    if (translationCache.has(cacheKey)) {
        return translationCache.get(cacheKey);
    }

    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(sourceText)}`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();

        if (data && data[0]) {
            const translated = data[0].map(item => item[0]).join('');
            translationCache.set(cacheKey, translated);

            // Limit cache size
            if (translationCache.size > 1000) {
                const firstKey = translationCache.keys().next().value;
                translationCache.delete(firstKey);
            }

            return translated;
        }
    } catch (e) {
        console.error("Translation API error:", e);
        return '';
    }

    return '';
}

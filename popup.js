document.addEventListener('DOMContentLoaded', () => {
    const enableToggle = document.getElementById('enableToggle');
    const languageSelect = document.getElementById('languageSelect');
    const statusMsg = document.getElementById('statusMsg');

    // Load saved settings
    chrome.storage.sync.get(['enabled', 'targetLang'], (result) => {
        enableToggle.checked = result.enabled !== false; // Default true
        if (result.targetLang) {
            languageSelect.value = result.targetLang;
        }
    });

    // Save on change
    enableToggle.addEventListener('change', () => {
        const enabled = enableToggle.checked;
        chrome.storage.sync.set({ enabled: enabled }, () => {
            statusMsg.textContent = enabled ? 'Enabled' : 'Disabled';
            setTimeout(() => statusMsg.textContent = 'Ready', 2000);

            // Notify content script
            chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
                if (tabs[0]) {
                    chrome.tabs.sendMessage(tabs[0].id, {
                        type: 'SETTINGS_UPDATED',
                        payload: { enabled: enabled }
                    });
                }
            });
        });
    });

    languageSelect.addEventListener('change', () => {
        const lang = languageSelect.value;
        chrome.storage.sync.set({ targetLang: lang }, () => {
            statusMsg.textContent = 'Language Saved';
            setTimeout(() => statusMsg.textContent = 'Ready', 2000);
            // Notify content script
            chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
                if (tabs[0]) {
                    chrome.tabs.sendMessage(tabs[0].id, {
                        type: 'SETTINGS_UPDATED',
                        payload: { targetLang: lang }
                    });
                }
            });
        });
    });
});

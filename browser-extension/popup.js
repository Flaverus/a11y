const DEFAULT_STATE = {
    blur:           false,
    blurIntensity:  3,
    grayscale:      false,
    blackout:       false,
    colorBlindness: 'none'
};

const blurToggle      = document.getElementById('blur-toggle');
const blurRange       = document.getElementById('blur-range');
const blurValue       = document.getElementById('blur-value');
const grayscaleToggle = document.getElementById('grayscale-toggle');
const blackoutToggle  = document.getElementById('blackout-toggle');
const resetBtn        = document.getElementById('reset-btn');
const colorblindness  = document.querySelectorAll('input[name="colorblindness"]');

const getCurrentState = () => {
    const selectedRadio = document.querySelector('input[name="colorblindness"]:checked');
    return {
        blur:           blurToggle.checked,
        blurIntensity:  Number(blurRange.value),
        grayscale:      grayscaleToggle.checked,
        blackout:       blackoutToggle.checked,
        colorBlindness: selectedRadio ? selectedRadio.value : 'none'
    };
};

const renderState = (state) => {
    blurToggle.checked      = state.blur;
    blurRange.value         = state.blurIntensity;
    blurValue.textContent   = `${state.blurIntensity} px`;
    grayscaleToggle.checked = state.grayscale;
    blackoutToggle.checked  = state.blackout;

    colorblindness.forEach(radio => {
        radio.checked = radio.value === state.colorBlindness;
    });
};

const applyToActiveTab = async (state) => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab?.id || !tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('edge://')) {
        return;
    }

    try {
        await chrome.tabs.sendMessage(tab.id, { type: 'APPLY_STATE', state });
    } catch {
        try {
            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files:  ['content.js']
            });
            await chrome.tabs.sendMessage(tab.id, { type: 'APPLY_STATE', state });
        } catch {
            // Restricted tab or orphaned context; ignore until tab is refreshed
        }
    }
};

const handleChange = async () => {
    const state           = getCurrentState();
    blurValue.textContent = `${state.blurIntensity} px`;

    await chrome.storage.local.set({ simState: state });
    await applyToActiveTab(state);
};

const init = async () => {
    const { simState } = await chrome.storage.local.get('simState');
    const state        = { ...DEFAULT_STATE, ...simState };

    renderState(state);
    await applyToActiveTab(state);
};

blurToggle.addEventListener('change', handleChange);
blurRange.addEventListener('input', handleChange);
grayscaleToggle.addEventListener('change', handleChange);
blackoutToggle.addEventListener('change', handleChange);

colorblindness.forEach(radio => {
    radio.addEventListener('change', handleChange);
});

resetBtn.addEventListener('click', async () => {
    renderState(DEFAULT_STATE);
    await chrome.storage.local.set({ simState: DEFAULT_STATE });
    await applyToActiveTab(DEFAULT_STATE);
});

init();
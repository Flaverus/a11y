if (!window.__a11ySimLoaded) {
    window.__a11ySimLoaded = true;

    const IDS = {
        blackout: 'a11y-sim-blackout'
    };

    const COLOR_MATRICES = {
        deuteranopia: '0.367 0.861 -0.228 0 0 0.28 0.673 0.047 0 0 -0.012 0.043 0.969 0 0 0 0 0 1 0',
        protanopia:   '0.152 1.053 -0.205 0 0 0.115 0.786 0.099 0 0 -0.004 -0.048 1.052 0 0 0 0 0 1 0',
        tritanopia:   '1.256 -0.077 -0.179 0 0 -0.078 0.931 0.148 0 0 0.005 0.691 0.304 0 0 0 0 0 1 0'
    };

    const getColorFilterUrl = (type) => {
        const matrix = COLOR_MATRICES[type];
        const svg    = `<svg xmlns="http://www.w3.org/2000/svg"><defs><filter id="f"><feColorMatrix type="matrix" values="${matrix}"/></filter></defs></svg>`;
        return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}#f")`;
    };

    const onBodyReady = (callback) => {
        if (document.body) {
            callback();
        } else {
            document.addEventListener('DOMContentLoaded', callback, { once: true });
        }
    };

    const updateBlackout = (enabled) => {
        if (!enabled) {
            const el = document.getElementById(IDS.blackout);
            if (el) {
                el.remove();
            }
            return;
        }

        onBodyReady(() => {
            if (document.getElementById(IDS.blackout)) {
                return;
            }

            const el = document.createElement('div');
            el.id    = IDS.blackout;
            Object.assign(el.style, {
                position:        'fixed',
                inset:           '0',
                width:           '100%',
                height:          '100%',
                zIndex:          '2147483647',
                backgroundColor: 'black',
                pointerEvents:   'none'
            });
            document.body.appendChild(el);
        });
    };

    const applyState = (state) => {
        if (!state || !document.documentElement) {
            return;
        }

        updateBlackout(Boolean(state.blackout));

        const filters = [];

        if (state.blur) {
            const px = Number(state.blurIntensity) || 0;
            if (px > 0) {
                filters.push(`blur(${px}px)`);
            }
        }

        if (state.grayscale) {
            filters.push('grayscale(100%)');
        }

        if (state.colorBlindness && COLOR_MATRICES[state.colorBlindness]) {
            filters.push(getColorFilterUrl(state.colorBlindness));
        }

        document.documentElement.style.filter = filters.length > 0 ? filters.join(' ') : '';
    };

    // Restore saved state on page load / navigation
    chrome.storage.local.get('simState', ({ simState }) => {
        if (simState) {
            applyState(simState);
        }
    });

    // Sync already-open tabs when settings change in the popup
    chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === 'local' && changes.simState) {
            applyState(changes.simState.newValue);
        }
    });

    // Instant updates from the popup
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
        if (message.type === 'APPLY_STATE') {
            applyState(message.state);
            sendResponse({ ok: true });
        }
    });
}
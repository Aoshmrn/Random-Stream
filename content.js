let currentPos = 'br';
let currentBtnLang = 'en';

function updateButtonPosition(btn) {
    if (!btn) btn = document.getElementById('kick-surfer-btn');
    if (!btn) return;

    btn.innerHTML = currentBtnLang === 'ru' ? '🎲 Дальше' : '🎲 Next';

    btn.style.bottom = 'auto';
    btn.style.top = 'auto';
    btn.style.right = 'auto';
    btn.style.left = 'auto';
    btn.style.transform = 'none';

    const gap = '20px';
    const centerVer = 'calc(50% - 20px)';
    const centerHor = 'calc(50% - 60px)';

    if (currentPos === 'tl') { btn.style.top = '70px'; btn.style.left = gap; }
    else if (currentPos === 'tc') { btn.style.top = '70px'; btn.style.left = centerHor; }
    else if (currentPos === 'tr') { btn.style.top = '70px'; btn.style.right = gap; }
    else if (currentPos === 'ml') { btn.style.top = centerVer; btn.style.left = gap; }
    else if (currentPos === 'mc') { btn.style.top = centerVer; btn.style.left = centerHor; }
    else if (currentPos === 'mr') { btn.style.top = centerVer; btn.style.right = gap; }
    else if (currentPos === 'bl') { btn.style.bottom = gap; btn.style.left = gap; }
    else if (currentPos === 'bc') { btn.style.bottom = gap; btn.style.left = centerHor; }
    else { btn.style.bottom = gap; btn.style.right = gap; }
}

chrome.storage.local.get(['pos', 'uiLang'], (res) => {
    if (res.pos) currentPos = res.pos;
    if (res.uiLang) currentBtnLang = res.uiLang;
    updateButtonPosition();
});

chrome.storage.onChanged.addListener((changes) => {
    if (changes.pos) {
        currentPos = changes.pos.newValue;
        updateButtonPosition();
    }
    if (changes.uiLang) {
        currentBtnLang = changes.uiLang.newValue;
        updateButtonPosition();
    }
});

function injectButton() {
    if (document.getElementById('kick-surfer-btn')) return;
    if (!document.body) return;

    const isTwitch = window.location.hostname.includes("twitch.tv");
    const btn = document.createElement('button');
    btn.id = 'kick-surfer-btn';
    btn.innerHTML = '🎲 Дальше';

    btn.style.position = 'fixed';
    btn.style.zIndex = '9999999';
    btn.style.padding = '12px 24px';
    btn.style.border = 'none';
    btn.style.borderRadius = '30px';
    btn.style.cursor = 'pointer';
    btn.style.fontWeight = 'bold';
    btn.style.fontSize = '16px';
    btn.style.boxShadow = '0 4px 15px rgba(0,0,0,0.4)';
    btn.style.transition = 'all 0.2s ease';

    if (isTwitch) {
        btn.style.backgroundColor = '#9146ff';
        btn.style.color = 'white';
    } else {
        btn.style.backgroundColor = '#53df23';
        btn.style.color = 'black';
    }

    btn.onmouseover = () => btn.style.transform = 'scale(1.1)';
    btn.onmouseout = () => btn.style.transform = 'scale(1)';

    btn.onclick = () => {
        btn.disabled = true;
        btn.innerHTML = '⏳...';
        chrome.runtime.sendMessage({ action: "getNextRandom" }, (response) => {
            if (response && response.url) {
                window.location.href = response.url;
            } else {
                let errorMsg = currentBtnLang === 'ru' ? "Ошибка. Загрузите базу через меню расширения." : "Error. Load database via extension menu.";
                if (response?.error === "empty_pool") {
                    errorMsg = currentBtnLang === 'ru' ? "База пуста. Откройте меню расширения и нажмите 'Смотреть'." : "Database is empty. Open extension menu and click 'Watch Random'.";
                }
                alert(errorMsg);
                btn.disabled = false;
                btn.innerHTML = currentBtnLang === 'ru' ? '🎲 Дальше' : '🎲 Next';
            }
        });
    };

    document.body.appendChild(btn);
    updateButtonPosition(btn);
}

setInterval(injectButton, 2000);
injectButton();
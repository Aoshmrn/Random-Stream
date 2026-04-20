const dict = {
    en: {
        l_title: "🎲 Random Stream/Clip",
        tab_streams: "Live Streams",
        tab_clips: "Clips",
        l_platform: "Platform:",
        l_plat_both: "🎲 Random (Both)",
        l_slang: "Stream Language:",
        l_slang_any: "Any",
        l_cat: "Category:",
        l_cat_any: "🎲 Any",
        l_cliptime: "Time Period:",
        l_time_24h: "24 Hours",
        l_time_7d: "7 Days",
        l_time_30d: "30 Days",
        l_time_all: "All Time",
        l_settings: "Settings",
        l_uilang: "UI Language:",
        l_btnpos: "Button Position:",
        openStreamBtn: "Watch Random",
        showListBtn: "📜 Show list",
        backBtn: "⬅ Back"
    },
    ru: {
        l_title: "🎲 Случайный Стрим/Клип",
        tab_streams: "Прямые трансляции",
        tab_clips: "Клипы",
        l_platform: "Платформа:",
        l_plat_both: "🎲 Случайная (Обе)",
        l_slang: "Язык контента:",
        l_slang_any: "Любой",
        l_cat: "Категория:",
        l_cat_any: "🎲 Любая",
        l_cliptime: "За период:",
        l_time_24h: "24 часа",
        l_time_7d: "7 дней",
        l_time_30d: "30 дней",
        l_time_all: "За все время",
        l_settings: "Настройки",
        l_uilang: "Язык меню:",
        l_btnpos: "Позиция кнопки на сайте:",
        openStreamBtn: "Смотреть",
        showListBtn: "📜 Показать список",
        backBtn: "⬅ Назад"
    }
};

let currentUiLang = 'en';
let currentDict = dict.en;

function applyLang(lang) {
    currentUiLang = lang;
    currentDict = dict[lang] || dict.en;
    for (const id in currentDict) {
        const el = document.getElementById(id);
        if (el) {
            if (el.tagName === 'INPUT' || el.tagName === 'OPTION') el.textContent = currentDict[id];
            else el.innerText = currentDict[id];
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const els = {
        tabStreams: document.getElementById('tab_streams'),
        tabClips: document.getElementById('tab_clips'),
        clipTimeGroup: document.getElementById('clipTimeGroup'),
        clipTime: document.getElementById('clipTimeSelect'),
        platform: document.getElementById('platformSelect'),
        langGroup: document.getElementById('langGroup'),
        lang: document.getElementById('langSelect'),
        cat: document.getElementById('categorySelect'),
        uiLang: document.getElementById('uiLangSelect'),
        btn: document.getElementById('openStreamBtn'),
        listBtn: document.getElementById('showListBtn'),
        list: document.getElementById('streamsList'),

        mainView: document.getElementById('mainView'),
        settingsView: document.getElementById('settingsView'),
        settingsBtn: document.getElementById('settingsBtn'),
        backBtn: document.getElementById('backBtn'),
        gcs: document.querySelectorAll('.gc')
    };

    let currentContentType = 'streams';

    function updateVisibility() {
        els.clipTimeGroup.style.display = currentContentType === 'clips' ? 'flex' : 'none';
        els.langGroup.style.display = (currentContentType === 'clips' && els.platform.value === 'kick') ? 'none' : 'flex';
    }

    function setTab(type) {
        currentContentType = type;
        els.tabStreams.classList.toggle('active', type === 'streams');
        els.tabClips.classList.toggle('active', type === 'clips');
        updateVisibility();
        save();
    }

    els.tabStreams.addEventListener('click', () => setTab('streams'));
    els.tabClips.addEventListener('click', () => setTab('clips'));

    els.platform.addEventListener('change', updateVisibility);

    const save = () => chrome.storage.local.set({
        type: currentContentType,
        platform: els.platform.value,
        lang: els.lang.value,
        cat: els.cat.value,
        clipTime: els.clipTime.value,
        uiLang: els.uiLang.value
    });

    [els.platform, els.lang, els.cat, els.clipTime, els.uiLang].forEach(e => e.addEventListener('change', save));

    els.uiLang.addEventListener('change', () => applyLang(els.uiLang.value));

    els.settingsBtn.addEventListener('click', () => {
        els.mainView.style.display = 'none';
        els.settingsView.style.display = 'block';
    });
    els.backBtn.addEventListener('click', () => {
        els.settingsView.style.display = 'none';
        els.mainView.style.display = 'block';
    });

    function updateGrid(pos) {
        els.gcs.forEach(g => {
            g.classList.remove('active');
            if (g.dataset.pos === pos) g.classList.add('active');
        });
        chrome.storage.local.set({ pos: pos });
    }

    els.gcs.forEach(g => g.addEventListener('click', () => {
        updateGrid(g.dataset.pos);
    }));

    chrome.storage.local.get(['type', 'platform', 'lang', 'cat', 'uiLang', 'pos', 'clipTime'], (res) => {
        if (res.type) setTab(res.type); else setTab('streams');
        if (res.platform) els.platform.value = res.platform;
        if (res.lang) els.lang.value = res.lang;
        if (res.cat) els.cat.value = res.cat;
        if (res.clipTime) els.clipTime.value = res.clipTime;
        if (res.uiLang) {
            els.uiLang.value = res.uiLang;
            applyLang(res.uiLang);
        } else {
            applyLang('en');
        }
        updateGrid(res.pos || 'br');
        updateVisibility();
    });

    els.btn.addEventListener('click', () => {
        els.btn.disabled = true;
        els.btn.textContent = "...";

        chrome.runtime.sendMessage({
            action: "getStreams",
            contentType: currentContentType,
            platform: els.platform.value,
            lang: els.lang.value,
            category: els.cat.value,
            clipTime: els.clipTime.value
        }, (res) => {
            els.btn.disabled = false;
            els.btn.textContent = currentDict.openStreamBtn;

            if (chrome.runtime.lastError) {
                alert("Error: " + chrome.runtime.lastError.message);
                return;
            }
            if (!res || !res.pool) {
                alert("Empty background response.");
                return;
            }

            if (res.pool.length > 0) {
                window.currentPool = res.pool;
                chrome.storage.local.set({ lastPool: res.pool });
                const rnd = res.pool[Math.floor(Math.random() * res.pool.length)];
                chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                    chrome.tabs.update(tabs[0].id, { url: rnd.url });
                });
            } else {
                alert(currentUiLang === 'ru' ? "Стримов не найдено." : "No streams found.");
            }
        });
    });

    els.listBtn.addEventListener('click', () => {
        if (els.list.style.display === 'block') return els.list.style.display = 'none';
        els.list.style.display = 'block';

        chrome.storage.local.get(['lastPool'], (data) => {
            const pool = window.currentPool || data.lastPool;
            if (!pool || pool.length === 0) {
                els.list.innerHTML = currentUiLang === 'ru' ? "База пуста." : "Database is empty.";
                return;
            }
            els.list.innerHTML = pool.map(s => `
                <div class="list-item">
                    <span class="${s.platform}">[${s.platform}]</span> <b>${s.slug}</b> (${s.viewers})
                </div>
            `).join('');
        });
    });
});
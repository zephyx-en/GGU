const $ = id => document.getElementById(id);

// Remove the old offline cache setup so this version only offers a project download.
if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then(registrations => {
        registrations.filter(registration =>
            [registration.active, registration.installing, registration.waiting]
                .some(worker => worker && worker.scriptURL.includes("service-worker.js"))
        ).forEach(registration => registration.unregister());
    }).catch(() => {});
}
if ("caches" in window) {
    caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("ggu-offline-")).map(key => caches.delete(key)))).catch(() => {});
}

function updateClock() {
    const now = new Date();
    $("clock").textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    $("date").textContent = now.toLocaleDateString([], { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    $("timezone-display").textContent = "Local Time (" + tz.replace("_", " ") + ")";
    updateWorldClocks(now);
    updateDateStats(now);
}

const WORLD_TIMEZONES = [
    { city: "UTC", zone: "UTC" },
    { city: "New York", zone: "America/New_York" },
    { city: "London", zone: "Europe/London" },
    { city: "Tokyo", zone: "Asia/Tokyo" },
    { city: "Sydney", zone: "Australia/Sydney" }
];

function updateWorldClocks(now) {
    $("world-clocks").innerHTML = WORLD_TIMEZONES.map(({ city, zone }) => {
        const time = now.toLocaleTimeString([], { timeZone: zone, hour: "2-digit", minute: "2-digit", second: "2-digit" });
        const date = now.toLocaleDateString([], { timeZone: zone, weekday: "short", month: "short", day: "numeric" });
        const zoneName = new Intl.DateTimeFormat([], { timeZone: zone, timeZoneName: "short" })
            .formatToParts(now).find(part => part.type === "timeZoneName").value;
        return '<div class="world-clock-card"><div class="world-clock-name">' + city + ' · ' + zoneName + '</div>' +
            '<div class="world-clock-time">' + time + '</div><div class="world-clock-date">' + date + '</div></div>';
    }).join("");
}

function updateDateStats(now) {
    const start = new Date(now.getFullYear(), 0, 1);
    const nextYear = new Date(now.getFullYear() + 1, 0, 1);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayNumber = Math.floor((today - start) / 86400000) + 1;
    const daysInYear = Math.round((nextYear - start) / 86400000);
    const week = Math.ceil((((today - start) / 86400000) + start.getDay() + 1) / 7);
    const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const dayLength = dayEnd - today;
    const dayProgress = Math.floor(((now - today) / dayLength) * 100);
    const remainingMinutes = Math.max(0, Math.floor((dayEnd - now) / 60000));
    const hoursLeft = Math.floor(remainingMinutes / 60);
    const minutesLeft = remainingMinutes % 60;
    const offsetMinutes = -now.getTimezoneOffset();
    const offsetSign = offsetMinutes >= 0 ? "+" : "-";
    const offsetHours = String(Math.floor(Math.abs(offsetMinutes) / 60)).padStart(2, "0");
    const offsetRemainder = String(Math.abs(offsetMinutes) % 60).padStart(2, "0");
    const yearProgress = Math.floor((dayNumber / daysInYear) * 100);
    const monthDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const monthProgress = Math.floor((now.getDate() / monthDays) * 100);
    const daysLeftInMonth = monthDays - now.getDate();
    const partOfDay = now.getHours() < 12 ? "Morning" : now.getHours() < 17 ? "Afternoon" : now.getHours() < 21 ? "Evening" : "Night";
    const timeZoneName = new Intl.DateTimeFormat([], { timeZoneName: "short" })
        .formatToParts(now).find(part => part.type === "timeZoneName").value;
    const weekend = now.getDay() === 0 || now.getDay() === 6;
    const stats = [
        ["Day of year", dayNumber + " of " + daysInYear],
        ["Week of year", week],
        ["Day progress", dayProgress + "% elapsed"],
        ["Time until midnight", hoursLeft + "h " + minutesLeft + "m"],
        ["UTC offset", "UTC" + offsetSign + offsetHours + ":" + offsetRemainder],
        ["Local time zone", timeZoneName],
        ["Time of day", partOfDay],
        ["Month progress", monthProgress + "% elapsed"],
        ["Days left this month", daysLeftInMonth],
        ["Year progress", yearProgress + "% elapsed"],
        ["Weekend", weekend ? "Yes" : "No"]
    ];
    $("date-stats").innerHTML = stats.map(([label, value]) =>
        '<div class="date-stat-card"><div class="date-stat-label">' + label + '</div><div class="date-stat-value">' + value + '</div></div>'
    ).join("");
}

function getUpcomingHolidays() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const y = today.getFullYear();

    const nth = (yr, m, wd, k) => {
        const f = new Date(yr, m, 1);
        return new Date(yr, m, 1 + (wd - f.getDay() + 7) % 7 + (k - 1) * 7);
    };

    const last = (yr, m, wd) => {
        const l = new Date(yr, m + 1, 0);
        return new Date(yr, m, l.getDate() - (l.getDay() - wd + 7) % 7);
    };

    const list = yr => [
        { name: "New Years Day", date: new Date(yr, 0, 1) },
        { name: "Valentines Day", date: new Date(yr, 1, 14) },
        { name: "St. Patricks Day", date: new Date(yr, 2, 17) },
        { name: "Memorial Day", date: last(yr, 4, 1) },
        { name: "Independence Day", date: new Date(yr, 6, 4) },
        { name: "Labor Day", date: nth(yr, 8, 1, 1) },
        { name: "Halloween", date: new Date(yr, 9, 31) },
        { name: "Thanksgiving", date: nth(yr, 10, 4, 4) },
        { name: "Christmas Day", date: new Date(yr, 11, 25) },
        { name: "New Years Eve", date: new Date(yr, 11, 31) }
    ];

    const up = [...list(y), ...list(y + 1)]
        .map(h => ({ name: h.name, date: h.date, days: Math.ceil((h.date - today) / 86400000) }))
        .filter(h => h.days >= 0)
        .slice(0, 8);

    $("holidays-container").innerHTML = up.map((h, i) => {
        const lbl = h.days === 0 ? "TODAY!" : h.days === 1 ? "1 Day" : h.days + " Days";
        const dt = h.date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
        return '<div class="holiday-card ' + (i === 0 ? 'next-up' : '') + '">' +
               '<div class="holiday-days">' + lbl + '</div>' +
               '<div class="holiday-name">' + h.name + '</div>' +
               '<div class="holiday-date">' + dt + '</div>' +
               '</div>';
    }).join("");
}

setInterval(updateClock, 1000);
updateClock();
getUpcomingHolidays();

function scrollToPageTop() {
    window.scrollTo(0, 0);
}

function animateArcadeEntry() {
    const arcade = $("arcade");
    arcade.classList.remove("arcade-enter");
    void arcade.offsetWidth;
    arcade.classList.add("arcade-enter");
    window.setTimeout(() => arcade.classList.remove("arcade-enter"), 1100);
}

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
$("dashboard").style.display = "block";
$("arcade").style.display = "none";
$("secret-trigger").style.display = "flex";
$("ggu-trigger").style.display = "none";
$("active-game-view").style.display = "none";
$("arcade-home").style.display = "block";
scrollToPageTop();

function openPasswordModal(fromGgu) {
    $("password-modal").style.display = "flex";
    $("pass-input").value = "";
    $("pass-error").style.display = "none";
    $("hide-ggu-btn").style.display = fromGgu ? "inline-block" : "none";
    $("pass-input").focus();
}

$("secret-trigger").onclick = () => openPasswordModal(false);
$("ggu-trigger").onclick = () => openPasswordModal(true);

$("cancel-btn").onclick = () => {
    $("password-modal").style.display = "none";
};

$("hide-ggu-btn").onclick = () => {
    $("password-modal").style.display = "none";
    $("arcade").style.display = "none";
    $("active-game-view").style.display = "none";
    $("arcade-home").style.display = "block";
    $("ggu-trigger").style.display = "none";
    $("dashboard").style.display = "block";
    $("secret-trigger").style.display = "flex";
    scrollToPageTop();
};

function checkPassword() {
    const password = $("pass-input").value.trim().toLowerCase();
    if (password === "egg") {
        $("password-modal").style.display = "none";
        $("dashboard").style.display = "none";
        $("secret-trigger").style.display = "none";
        $("egg-screen").hidden = false;
        $("egg-screen").focus();
    } else if (password === "ggu+2027") {
        $("password-modal").style.display = "none";
        $("dashboard").style.display = "none";
        $("secret-trigger").style.display = "none";
        $("arcade").style.display = "block";
        $("ggu-trigger").style.display = "flex";
                 renderGameCards("all", "");
         scrollToPageTop();
         animateArcadeEntry();
         maybeShowWelcome();
    } else {
        $("pass-error").style.display = "block";
        $("pass-input").value = "";
    }
}

$("unlock-btn").onclick = checkPassword;
$("pass-input").onkeypress = e => {
    if (e.key === "Enter") checkPassword();
};

$("explore-btn").onclick = () => {
    $("collection-sec").scrollIntoView({ behavior: "smooth" });
};

$("nav-games-btn").onclick = () => {
    $("active-game-view").style.display = "none";
    $("arcade-home").style.display = "block";
    scrollToPageTop();
};

const themeSelect = $("theme-select");
const settingsToggle = $("settings-toggle");
const settingsOverlay = $("arcade-settings");
const settingsDefaults = { theme: "mono", textSize: "normal", font: "system", highContrast: false, compact: false, reducedMotion: false };
const validThemes = ["mono", "blue", "violet", "green", "amber"];
const validTextSizes = ["normal", "large", "xlarge"];
const validFonts = ["system", "arial", "georgia", "mono", "trebuchet"];
let savedSettings = { ...settingsDefaults };
try {
    const storedSettings = JSON.parse(localStorage.getItem("playroom-settings") || "null");
    if (storedSettings && typeof storedSettings === "object") savedSettings = { ...settingsDefaults, ...storedSettings };
} catch (_) {}
if (!validThemes.includes(savedSettings.theme)) savedSettings.theme = settingsDefaults.theme;
if (!validTextSizes.includes(savedSettings.textSize)) savedSettings.textSize = settingsDefaults.textSize;
if (!validFonts.includes(savedSettings.font)) savedSettings.font = settingsDefaults.font;

function applySettings() {
    document.body.dataset.theme = savedSettings.theme;
    document.body.dataset.textSize = savedSettings.textSize;
    document.body.dataset.font = savedSettings.font;
    document.body.dataset.highContrast = String(savedSettings.highContrast);
    document.body.dataset.compact = String(savedSettings.compact);
    document.body.dataset.reducedMotion = String(savedSettings.reducedMotion);
    themeSelect.value = savedSettings.theme;
    $("text-size-select").value = savedSettings.textSize;
    $("font-select").value = savedSettings.font;
    $("high-contrast-toggle").checked = Boolean(savedSettings.highContrast);
    $("compact-toggle").checked = Boolean(savedSettings.compact);
    $("reduced-motion-toggle").checked = Boolean(savedSettings.reducedMotion);
}

function saveSettings() {
    try { localStorage.setItem("playroom-settings", JSON.stringify(savedSettings)); } catch (_) {}
}

const welcomeOverlay = $("welcome-overlay");
function maybeShowWelcome(force = false) {
    try {
        if (!force && localStorage.getItem("ggu-welcome-complete") === "true") return;
    } catch (_) {}
    $("welcome-theme-step").hidden = false;
    $("welcome-save-step").hidden = true;
    $("welcome-theme-choice").hidden = true;
    $("welcome-theme-next").hidden = true;
    $("welcome-choose-theme").hidden = false;
    $("welcome-theme-select").value = savedSettings.theme;
    welcomeOverlay.hidden = false;
    $("welcome-keep-theme").focus();
}

function showWelcomeSaveStep() {
    $("welcome-theme-step").hidden = true;
    $("welcome-save-step").hidden = false;
    $("welcome-finish").focus();
}

$("welcome-keep-theme").onclick = showWelcomeSaveStep;
$("welcome-choose-theme").onclick = () => {
    $("welcome-theme-choice").hidden = false;
    $("welcome-choose-theme").hidden = true;
    $("welcome-theme-next").hidden = false;
    $("welcome-theme-select").focus();
};
$("welcome-theme-select").onchange = () => {
    savedSettings.theme = $("welcome-theme-select").value;
    applySettings();
    saveSettings();
};
$("welcome-theme-next").onclick = showWelcomeSaveStep;
$("welcome-finish").onclick = () => {
    try { localStorage.setItem("ggu-welcome-complete", "true"); } catch (_) {}
    welcomeOverlay.hidden = true;
};
$("settings-welcome-button").onclick = () => {
    closeSettings();
    maybeShowWelcome(true);
};

const PROJECT_API_SOURCE = [
    'export default async function handler(req, res) {',
    '    if (req.method !== "POST") {',
    '        res.setHeader("Allow", "POST");',
    '        return res.status(405).json({ error: "Use POST to ask Cloudy a question." });',
    '    }',
    '',
    '    const apiKey = process.env.GROQ_API_KEY;',
    '    if (!apiKey) return res.status(500).json({ error: "Cloudy is not configured yet. Add GROQ_API_KEY in the hosting environment." });',
    '    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";',
    '    if (!message || message.length > 1000) return res.status(400).json({ error: "Enter a question up to 1000 characters." });',
    '',
    '    try {',
    '        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {',
    '            method: "POST",',
    '            headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },',
    '            body: JSON.stringify({',
    '                model: "openai/gpt-oss-20b",',
    '                reasoning_effort: "low",',
    '                max_completion_tokens: 160,',
    '                temperature: 0.2,',
    '                messages: [',
    '                    { role: "system", content: "You are Cloudy, a warm and gently whimsical helper for GGU+. Keep answers concise and simple, with occasional cloud or weather imagery used sparingly. Decline lengthy tasks such as writing full essays. If you do not understand or cannot help, say so plainly." },',
    '                    { role: "user", content: message }',
    '                ]',
    '            })',
    '        });',
    '        const data = await response.json();',
    '        if (!response.ok) return res.status(502).json({ error: "Cloudy could not get a reply right now. Please try again later." });',
    '        const reply = data?.choices?.[0]?.message?.content;',
    '        if (typeof reply !== "string" || !reply.trim()) return res.status(502).json({ error: "Cloudy received an empty reply. Please try again." });',
    '        return res.status(200).json({ reply: reply.trim() });',
    '    } catch (_) {',
    '        return res.status(502).json({ error: "Could not connect to Cloudy right now. Please try again later." });',
    '    }',
    '}'
].join("\n");

function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function makeZip(files) {
    const encoder = new TextEncoder();
    const chunks = [];
    const central = [];
    let offset = 0;
    const put16 = (view, at, value) => view.setUint16(at, value, true);
    const put32 = (view, at, value) => view.setUint32(at, value, true);

    for (const file of files) {
        const name = encoder.encode(file.name);
        const data = encoder.encode(file.content);
        const checksum = crc32(data);
        const local = new Uint8Array(30 + name.length);
        const localView = new DataView(local.buffer);
        put32(localView, 0, 0x04034b50); put16(localView, 4, 20); put16(localView, 6, 0x0800);
        put16(localView, 8, 0); put16(localView, 10, 0); put16(localView, 12, 0x21);
        put32(localView, 14, checksum); put32(localView, 18, data.length); put32(localView, 22, data.length);
        put16(localView, 26, name.length); put16(localView, 28, 0); local.set(name, 30);
        chunks.push(local, data);

        const directory = new Uint8Array(46 + name.length);
        const directoryView = new DataView(directory.buffer);
        put32(directoryView, 0, 0x02014b50); put16(directoryView, 4, 20); put16(directoryView, 6, 20);
        put16(directoryView, 8, 0x0800); put16(directoryView, 10, 0); put16(directoryView, 12, 0); put16(directoryView, 14, 0x21);
        put32(directoryView, 16, checksum); put32(directoryView, 20, data.length); put32(directoryView, 24, data.length);
        put16(directoryView, 28, name.length); put16(directoryView, 30, 0); put16(directoryView, 32, 0);
        put16(directoryView, 34, 0); put16(directoryView, 36, 0); put32(directoryView, 38, 0);
        put32(directoryView, 42, offset); directory.set(name, 46);
        central.push(directory);
        offset += local.length + data.length;
    }

    const directoryLength = central.reduce((sum, part) => sum + part.length, 0);
    const end = new Uint8Array(22);
    const endView = new DataView(end.buffer);
    put32(endView, 0, 0x06054b50); put16(endView, 4, 0); put16(endView, 6, 0);
    put16(endView, 8, files.length); put16(endView, 10, files.length);
    put32(endView, 12, directoryLength); put32(endView, 16, offset); put16(endView, 20, 0);
    return new Blob([...chunks, ...central, end], { type: "application/zip" });
}

async function downloadProject(button, status) {
    const buttons = [$("welcome-download-button"), $("settings-download-button")];
    buttons.forEach(item => { item.disabled = true; });
    status.textContent = "Preparing your project ZIP…";
    try {
        const paths = ["index.html", "styles.css", "script.js"];
        const files = await Promise.all(paths.map(async path => {
            const response = await fetch(new URL("./" + path, location.href), { cache: "no-store" });
            if (!response.ok) throw new Error("Could not include " + path + " in the download.");
            return { name: path, content: await response.text() };
        }));
        files.push({ name: "api/cloudy.js", content: PROJECT_API_SOURCE });
        files.push({
            name: "README.md",
            content: "# GGU+ 2027\\n\\nExtract this ZIP and open index.html to play the built-in browser games. The downloaded copy includes the website source and Cloudy API handler.\\n\\nCloudy needs a server-side deployment that supports the included api/cloudy.js endpoint, plus a GROQ_API_KEY environment variable. Do not put API keys in browser code or commit them to a public repository.\\n\\nGame settings and supported progress are saved by the browser and are not included in this ZIP."
        });
        const blob = makeZip(files);
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "ggu-plus-project.zip";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        status.textContent = "Project ZIP downloaded. Cloudy needs its server-side API configured; the included games run in the browser.";
    } catch (error) {
        status.textContent = error.message || "Could not create the project ZIP. Please try again.";
    } finally {
        buttons.forEach(item => { item.disabled = false; });
    }
}

$("welcome-download-button").onclick = event => downloadProject(event.currentTarget, $("welcome-download-status"));
$("settings-download-button").onclick = event => downloadProject(event.currentTarget, $("settings-download-status"));

function closeSettings() {
    settingsOverlay.hidden = true;
    settingsToggle.setAttribute("aria-expanded", "false");
    settingsToggle.focus({ preventScroll: true });
}

applySettings();
themeSelect.onchange = () => { savedSettings.theme = themeSelect.value; applySettings(); saveSettings(); };
$("text-size-select").onchange = () => { savedSettings.textSize = $("text-size-select").value; applySettings(); saveSettings(); };
$("font-select").onchange = () => { savedSettings.font = $("font-select").value; applySettings(); saveSettings(); };
$("high-contrast-toggle").onchange = () => { savedSettings.highContrast = $("high-contrast-toggle").checked; applySettings(); saveSettings(); };
$("compact-toggle").onchange = () => { savedSettings.compact = $("compact-toggle").checked; applySettings(); saveSettings(); };
$("reduced-motion-toggle").onchange = () => { savedSettings.reducedMotion = $("reduced-motion-toggle").checked; applySettings(); saveSettings(); };

settingsToggle.onclick = () => {
    settingsOverlay.hidden = false;
    settingsToggle.setAttribute("aria-expanded", "true");
    $("settings-close").focus();
};
$("fullscreen-toggle").onclick = async () => {
    try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    } catch (_) {}
};
const updateFullscreenButton = () => {
    $("fullscreen-toggle").textContent = document.fullscreenElement ? "Exit full screen" : "Enter full screen";
};
document.addEventListener("fullscreenchange", updateFullscreenButton);
updateFullscreenButton();
$("settings-close").onclick = closeSettings;
$("settings-done").onclick = closeSettings;
$("settings-reset").onclick = () => {
    savedSettings = { ...settingsDefaults };
    applySettings();
    saveSettings();
};
settingsOverlay.onclick = event => { if (event.target === settingsOverlay) closeSettings(); };
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !settingsOverlay.hidden) closeSettings();
});

$("back-to-grid").onclick = () => {
    $("active-game-view").style.display = "none";
    $("arcade-home").style.display = "block";
    scrollToPageTop();
};

const GAMES = [
    { id: "reaction", num: "01", cat: "quick", tag: "QUICK PLAY", title: "Reaction Rush", desc: "How fast are your reflexes?", icon: "⚡", grad: "grad-coral" },
    { id: "number", num: "02", cat: "puzzle", tag: "PUZZLE", title: "Number Nook", desc: "Find the hidden number.", icon: "❓", grad: "grad-purple" },
    { id: "clicker", num: "03", cat: "quick", tag: "QUICK PLAY", title: "Quick Click", desc: "Tap as many times as you can.", icon: "👆", grad: "grad-teal" },
    { id: "rps", num: "04", cat: "quick", tag: "QUICK PLAY", title: "Rock Paper Scissors", desc: "A classic, best of five.", icon: "✌️", grad: "grad-blue" },
    { id: "memory", num: "05", cat: "puzzle", tag: "PUZZLE", title: "Memory Match", desc: "Find all the matching pairs.", icon: "🃏", grad: "grad-coral" },
    { id: "ttt", num: "06", cat: "puzzle", tag: "PUZZLE", title: "Tic-Tac-Toe", desc: "Can you beat the computer?", icon: "❌", grad: "grad-purple" },
    { id: "spacebar", num: "07", cat: "quick", tag: "QUICK PLAY", title: "Spacebar Clicker", desc: "Endless mode with 20 upgrades.", icon: "⌨️", grad: "grad-indigo" },
    { id: "target", num: "08", cat: "quick", tag: "QUICK PLAY", title: "Target Tap", desc: "Chase the dot before time runs out.", icon: "🎯", grad: "grad-teal" },
    { id: "scramble", num: "09", cat: "puzzle", tag: "PUZZLE", title: "Word Scramble", desc: "Unjumble the letters to find the word.", icon: "🔤", grad: "grad-purple" },
    { id: "highlow", num: "10", cat: "quick", tag: "QUICK PLAY", title: "Higher or Lower", desc: "Guess the next card and build a streak.", icon: "📈", grad: "grad-coral" },
    { id: "lights", num: "11", cat: "puzzle", tag: "PUZZLE", title: "Lights Out", desc: "Switch off every light in the grid.", icon: "💡", grad: "grad-indigo" },
    { id: "drive", num: "12", cat: "quick", tag: "QUICK PLAY", title: "Drive Away", desc: "Dodge traffic in a 3-lane getaway.", icon: "🏎️", grad: "grad-coral" },
    { id: "pixelwars", num: "13", cat: "puzzle", tag: "PUZZLE", title: "Pixel Wars", desc: "Conquer the grid against the red AI.", icon: "🟦", grad: "grad-blue" },
    { id: "doors", num: "14", cat: "quick", tag: "QUICK PLAY", title: "Doors", desc: "Survive 50 rooms and hide from entities.", icon: "🚪", grad: "grad-purple" },
    { id: "lemons", num: "15", cat: "quick", tag: "TYCOON", title: "Sell Lemons", desc: "Build a lemonade empire and rebirth.", icon: "🍋", grad: "grad-teal" },
    { id: "coinflip", num: "16", cat: "quick", tag: "QUICK PLAY", title: "Coin Streak", desc: "Call the flip and build your winning streak.", icon: "🪙", grad: "grad-blue" },
    { id: "colorclash", num: "17", cat: "quick", tag: "QUICK PLAY", title: "Color Clash", desc: "Match the ink color before the timer runs out.", icon: "🎨", grad: "grad-indigo", tags: ["REFLEX", "COLOR"] },
    { id: "xenosphere", num: "18", cat: "puzzle", tag: "PLANET SIM", title: "Xenosphere", desc: "Guide an alien world through generations of evolution.", icon: "🌍", grad: "grad-blue", tags: ["STRATEGY", "ECOSYSTEM", "CHOICES"] },
    { id: "keyboard", num: "19", cat: "quick", tag: "IDLE TYCOON", title: "Keyboard Clicker", desc: "Start with W, unlock the full keyboard, and rebirth.", icon: "⌨️", grad: "grad-indigo", tags: ["CLICKER", "UPGRADES", "REBIRTH"] },
    { id: "food", num: "20", cat: "quick", tag: "FOOD TYCOON", title: "Food Clicker", desc: "Pick a tasty treat, build a food empire, and collect halos.", icon: "🍰", grad: "grad-coral", tags: ["CLICKER", "FOOD", "40 UPGRADES", "REBIRTH"] },
    { id: "skybound", num: "21", cat: "quick", tag: "PLATFORM FIGHTER", title: "Skybound Showdown", desc: "Outplay quirky rivals across 50 original platform arenas.", icon: "🥊", grad: "grad-indigo", tags: ["PLATFORMER", "FIGHTER", "50 LEVELS"] },
    { id: "metro", num: "22", cat: "quick", tag: "ENDLESS RUNNER", title: "Metro Lanes", desc: "Dodge the rush, leap barriers, slide under signs, and collect tokens.", icon: "🚇", grad: "grad-blue", tags: ["RUNNER", "DODGE", "ENDLESS"] },
    { id: "pong2p", num: "23", cat: "quick", tag: "2 PLAYERS · 1 KEYBOARD", title: "Keyboard Pong", desc: "A fast local paddle duel: W/S versus the arrow keys.", icon: "🏓", grad: "grad-teal" },
    { id: "sumo2p", num: "24", cat: "quick", tag: "2 PLAYERS · 1 KEYBOARD", title: "Keyboard Sumo", desc: "Bump your rival out of the arena using one shared keyboard.", icon: "🥊", grad: "grad-purple" },
    { id: "cockpit", num: "25", cat: "quick", tag: "DRIVING", title: "Highway Horizon", desc: "Steer through traffic from a first-person cockpit view.", icon: "🚘", grad: "grad-blue" },
    { id: "snakesladders", num: "26", cat: "quick", tag: "VS BOT", title: "Snakes vs. Ladders", desc: "Race the computer to 100; climb ladders and slide down snakes.", icon: "🐍", grad: "grad-teal" },
    { id: "chessbot", num: "27", cat: "puzzle", tag: "VS BOT", title: "Chess vs. Bot", desc: "Play a full game of chess with legal moves, castling, en passant, and promotion.", icon: "♟️", grad: "grad-purple" },
    { id: "cloudy", num: "28", cat: "assistant", tag: "AI ASSISTANT", title: "Cloudy", desc: "Ask Cloudy a question and get a little help.", icon: "🌙", grad: "grad-cloudy", tags: ["AI", "CHAT"] },
];

let currentFilter = "all";
const GAME_TAGS = {
    reaction: ["REFLEX", "TIMING"], number: ["LOGIC", "NUMBER"], clicker: ["SPEED", "ARCADE"],
    rps: ["DUEL", "CLASSIC"], memory: ["MEMORY", "MATCHING"], ttt: ["STRATEGY", "VS BOT"],
    spacebar: ["CLICKER", "UPGRADES", "TYCOON"], target: ["AIM", "SPEED"], scramble: ["WORDS", "VOCABULARY"],
    highlow: ["CARDS", "STREAK"], lights: ["LOGIC", "GRID"], drive: ["DODGE", "ARCADE"],
    pixelwars: ["STRATEGY", "TERRITORY"], doors: ["SURVIVAL", "CHOICES"], lemons: ["TYCOON", "IDLE"],
    coinflip: ["LUCK", "STREAK"], food: ["CLICKER", "FOOD", "TYCOON", "REBIRTH", "HALOS"],
    pong2p: ["LOCAL MULTIPLAYER", "KEYBOARD"], sumo2p: ["LOCAL MULTIPLAYER", "KEYBOARD"],
    cockpit: ["FIRST PERSON", "DRIVING", "DODGE"],
    snakesladders: ["BOARD GAME", "DICE", "VS BOT"], chessbot: ["CHESS", "STRATEGY", "VS BOT"]
};

function renderGameCards(f, q) {
    const s = q.toLowerCase().trim();
    const fl = GAMES.filter(x => (f === "all" || x.cat === f) &&
        (x.title.toLowerCase().includes(s) || x.desc.toLowerCase().includes(s) ||
        (x.tags || GAME_TAGS[x.id] || []).some(tag => tag.toLowerCase().includes(s))));
    $("games-grid").innerHTML = fl.map(x =>
        '<div class="pr-card">' +
        '<div class="pr-banner ' + x.grad + '">' +
        '<span class="banner-tag">' + x.num + ' / ' + x.tag + '</span>' +
        '<div class="banner-icon">' + x.icon + '</div>' +
        '</div>' +
        '<div class="pr-card-body">' +
        '<div><h3>' + x.title + '</h3><p>' + x.desc + '</p>' +
        '<div class="game-tags">' + (x.tags || GAME_TAGS[x.id] || [x.tag]).map(tag => '<span class="game-tag">' + tag + '</span>').join("") + '</div></div>' +
        '<button class="play-btn" data-id="' + x.id + '">Play -></button>' +
        '</div></div>'
    ).join("");
    document.querySelectorAll(".play-btn").forEach(b => {
        b.onclick = () => launchGame(b.dataset.id);
    });
}

document.querySelectorAll(".pill").forEach(p => {
    p.onclick = () => {
        document.querySelectorAll(".pill").forEach(x => x.classList.remove("active"));
        p.classList.add("active");
        currentFilter = p.dataset.filter;
        renderGameCards(currentFilter, $("game-search").value);
    };
});

$("game-search").oninput = e => {
    renderGameCards(currentFilter, e.target.value);
};

function launchGame(id) {
    const g = GAMES.find(x => x.id === id);
    $("arcade-home").style.display = "none";
    $("active-game-view").style.display = "block";
    scrollToPageTop();
    $("active-game-title").textContent = g.title;
    $("active-game-tag").textContent = id === "spacebar" ? "ENDLESS TYCOON" : g.tag;
    const st = $("game-stage");
    st.innerHTML = "";
    window.onkeydown = null;
    window.onkeyup = null;

    const map = {
        reaction: loadReaction,
        number: loadNumber,
        clicker: loadClicker,
        spacebar: loadSpacebarEndless,
        rps: loadRPS,
        memory: loadMemory,
        ttt: loadTTT,
        target: loadTarget,
        scramble: loadScramble,
        highlow: loadHighLow,
        lights: loadLights,
        drive: loadDriveAway,
        pixelwars: loadPixelWars,
        doors: loadDoors,
        lemons: loadSellLemons,
        coinflip: loadCoinStreak,
        colorclash: loadColorClash,
        xenosphere: loadXenosphere,
        keyboard: loadKeyboardClicker,
        food: loadFoodClicker,
        skybound: loadSkyboundShowdown,
        metro: loadMetroLanes,
        pong2p: loadKeyboardPong,
        sumo2p: loadKeyboardSumo,
        cockpit: loadHighwayHorizon,
        snakesladders: loadSnakesAndLadders,
        chessbot: loadChessVsBot,
        cloudy: loadCloudy
    };

    if (map[id]) map[id](st);
}

function loadCloudy(st) {
    st.innerHTML = `
        <section class="cloudy-chat" aria-label="Chat with Cloudy">
            <header class="cloudy-chat-heading">
                <div class="cloudy-icon" aria-hidden="true"><span>☁️</span><i>✦</i></div>
                <div><h2>Cloudy</h2><p>A little cloud for curious questions.</p></div>
            </header>
            <div class="cloudy-messages" id="cloudy-messages" role="log" aria-live="polite" aria-relevant="additions">
                <p class="cloudy-welcome">Hi, I’m Cloudy ☁️ Ask me something and I’ll do my best to help.</p>
            </div>
            <form class="cloudy-form" id="cloudy-form">
                <label class="sr-only" for="cloudy-question">Your question</label>
                <textarea id="cloudy-question" rows="2" maxlength="1000" placeholder="Ask Cloudy something…" required></textarea>
                <button class="btn-primary" id="cloudy-send" type="submit">Send</button>
            </form>
            <p class="cloudy-note" id="cloudy-note">A little reminder from your cloud: don’t share private or sensitive information.</p>
        </section>`;

    const form = $("cloudy-form");
    const input = $("cloudy-question");
    const send = $("cloudy-send");
    const messages = $("cloudy-messages");

    function addMessage(text, kind) {
        const bubble = document.createElement("p");
        bubble.className = `cloudy-message ${kind}`;
        bubble.textContent = text;
        messages.appendChild(bubble);
        messages.scrollTop = messages.scrollHeight;
        return bubble;
    }

    form.onsubmit = async event => {
        event.preventDefault();
        const question = input.value.trim();
        if (!question || send.disabled) return;

        addMessage(question, "user");
        input.value = "";
        send.disabled = true;
        input.disabled = true;
        const pending = addMessage("Cloudy is thinking…", "assistant pending");

        try {
            const response = await fetch("/api/cloudy", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: question })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Cloudy couldn’t answer just now.");
            if (typeof data.reply !== "string" || !data.reply.trim()) {
                throw new Error("Cloudy returned an empty response. Please try again.");
            }
            pending.textContent = data.reply;
            pending.classList.remove("pending");
        } catch (error) {
            pending.textContent = "Cloudy drifted out of reach for a moment. Please try again soon.";
            pending.classList.add("error");
            pending.classList.remove("pending");
        } finally {
            send.disabled = false;
            input.disabled = false;
            input.focus();
            messages.scrollTop = messages.scrollHeight;
        }
    };
}

function loadReaction(st) {
    st.innerHTML = '<p class="muted-text">Wait for green, then click as fast as you can!</p><div id="r-box" class="react-box" style="background:#27272a">Click to Start</div>';
    const b = $("r-box");
    let s = "idle", t0 = 0, tm = null;

    b.onclick = () => {
        if (s === "idle" || s === "done") {
            s = "wait";
            b.style.background = "#dc2626";
            b.textContent = "Wait for green...";
            tm = setTimeout(() => {
                s = "go";
                b.style.background = "#16a34a";
                b.textContent = "CLICK NOW!";
                t0 = Date.now();
            }, Math.floor(Math.random() * 2500) + 1200);
        } else if (s === "wait") {
            clearTimeout(tm);
            s = "done";
            b.style.background = "#27272a";
            b.textContent = "Too early! Click to retry.";
        } else if (s === "go") {
            const ms = Date.now() - t0;
            s = "done";
            b.style.background = "#27272a";
            b.textContent = ms + " ms! Click to go again.";
        }
    };
}

function loadNumber(st) {
    const sec = Math.floor(Math.random() * 100) + 1;
    let tr = 0;
    st.innerHTML = '<p class="muted-text">Guess the secret number between 1 and 100.</p><input type="number" id="num-in" class="game-input" placeholder="1 - 100"><br><button class="btn-primary" id="num-btn">Guess</button><p id="num-msg" style="margin-top:14px;font-weight:600"></p>';

    $("num-btn").onclick = () => {
        const v = Number($("num-in").value);
        const m = $("num-msg");
        if (!v) return;
        tr++;
        if (v === sec) m.textContent = "Found " + sec + " in " + tr + " tries!";
        else if (v < sec) m.textContent = "Higher than " + v;
        else m.textContent = "Lower than " + v;
        $("num-in").value = "";
    };
}

function loadClicker(st) {
    let c = 0, t = 10, r = false;
    st.innerHTML = '<p class="muted-text">Click as fast as possible in 10 seconds!</p><h1 id="clk-num" style="font-size:4rem;margin:16px 0">0</h1><p id="clk-time" style="margin-bottom:16px">Time: 10s</p><button class="btn-primary" id="clk-btn">Tap Me!</button>';

    $("clk-btn").onclick = () => {
        if (r === "over") return;
        if (!r) {
            r = true;
            const iv = setInterval(() => {
                t--;
                const el = $("clk-time");
                if (!el) return clearInterval(iv);
                el.textContent = "Time: " + t + "s";
                if (t <= 0) {
                    clearInterval(iv);
                    r = "over";
                    el.textContent = "Done! " + (c / 10).toFixed(1) + " per second";
                }
            }, 1000);
        }
        c++;
        $("clk-num").textContent = c;
    };
}

function loadRPS(st) {
    let p = 0, c = 0;
    st.innerHTML = '<p class="muted-text">First to 3 wins!</p><h2 id="rps-sc" style="margin:14px 0">You 0 - 0 Bot</h2><div style="display:flex;gap:10px;margin:14px 0"><button class="btn-secondary rps-b" data-m="Rock">Rock</button><button class="btn-secondary rps-b" data-m="Paper">Paper</button><button class="btn-secondary rps-b" data-m="Scissors">Scissors</button></div><p id="rps-msg"></p>';

    document.querySelectorAll(".rps-b").forEach(b => {
        b.onclick = () => {
            if (p === 3 || c === 3) return;
            const o = ["Rock", "Paper", "Scissors"];
            const bot = o.at(Math.floor(Math.random() * 3));
            const u = b.dataset.m;
            let res = "Tie!";
            if ((u === "Rock" && bot === "Scissors") || (u === "Paper" && bot === "Rock") || (u === "Scissors" && bot === "Paper")) {
                p++;
                res = "You win round!";
            } else if (u !== bot) {
                c++;
                res = "Bot wins round!";
            }
            $("rps-sc").textContent = "You " + p + " - " + c + " Bot";
            $("rps-msg").textContent = "You: " + u + " | Bot: " + bot + " -> " + res;
        };
    });
}

function loadMemory(st) {
    const syms = ["A", "B", "C", "D", "E", "F", "G", "H"];
    const cards = [...syms, ...syms].sort(() => Math.random() - 0.5);
    let fl = [], mt = 0, mv = 0, lk = false;
    st.innerHTML = '<p id="mm-st" class="muted-text">Moves: <strong id="mm-mv">0</strong></p><div class="mem-grid" id="mm-g"></div><button class="btn-secondary" id="mm-r">Restart</button>';
    const g = $("mm-g");

    cards.forEach(sym => {
        const c = document.createElement("div");
        c.className = "mem-card";
        c.textContent = "?";
        c.onclick = () => {
            if (lk || c.dataset.open === "1" || c.dataset.done === "1") return;
            c.textContent = sym;
            c.dataset.open = "1";
            c.style.borderColor = "#38bdf8";
            fl.push({ el: c, val: sym });

            if (fl.length === 2) {
                mv++;
                $("mm-mv").textContent = mv;
                lk = true;
                const a = fl.at(0);
                const b = fl.at(1);
                if (a.val === b.val) {
                    a.el.dataset.done = "1";
                    b.el.dataset.done = "1";
                    a.el.style.borderColor = "#22c55e";
                    b.el.style.borderColor = "#22c55e";
                    fl = [];
                    lk = false;
                    mt += 2;
                    if (mt === cards.length) {
                        $("mm-st").innerHTML = '<span style="color:#22c55e;font-weight:700">All Matched in ' + mv + ' moves!</span>';
                    }
                } else {
                    setTimeout(() => {
                        a.el.textContent = "?";
                        b.el.textContent = "?";
                        a.el.dataset.open = "0";
                        b.el.dataset.open = "0";
                        a.el.style.borderColor = "#27272a";
                        b.el.style.borderColor = "#27272a";
                        fl = [];
                        lk = false;
                    }, 650);
                }
            }
        };
        g.appendChild(c);
    });

    $("mm-r").onclick = () => loadMemory(st);
}

function loadTTT(st) {
    let b = Array(9).fill(null), act = true;
    st.innerHTML = '<p id="ttt-st" style="font-weight:700">Your Turn (X)</p><div class="ttt-grid" id="ttt-g"></div><button class="btn-secondary" id="ttt-r">Reset</button>';
    const w = ["0,1,2", "3,4,5", "6,7,8", "0,3,6", "1,4,7", "2,5,8", "0,4,8", "2,4,6"];

    const chk = arr => {
        for (let line of w) {
            const p = line.split(",").map(Number);
            const x = p.at(0), y = p.at(1), z = p.at(2);
            if (arr.at(x) && arr.at(x) === arr.at(y) && arr.at(x) === arr.at(z)) return arr.at(x);
        }
        return arr.includes(null) ? null : "TIE";
    };

    const ren = () => {
        const g = $("ttt-g");
        g.innerHTML = "";
        b.forEach((v, i) => {
            const c = document.createElement("div");
            c.className = "ttt-cell";
            c.textContent = v || "";
            c.onclick = () => {
                if (!act || b.at(i)) return;
                b.splice(i, 1, "X");
                ren();
                let r = chk(b);
                if (r) {
                    act = false;
                    $("ttt-st").textContent = r === "X" ? "You Win!" : "Tie!";
                    return;
                }
                act = false;
                setTimeout(() => {
                    const av = b.map((x, idx) => x === null ? idx : null).filter(x => x !== null);
                    const pick = av.at(Math.floor(Math.random() * av.length));
                    b.splice(pick, 1, "O");
                    ren();
                    r = chk(b);
                    if (r) {
                        $("ttt-st").textContent = r === "O" ? "Bot Wins!" : "Tie!";
                        return;
                    }
                    act = true;
                }, 250);
            };
            g.appendChild(c);
        });
    };

    $("ttt-r").onclick = () => {
        b = Array(9).fill(null);
        act = true;
        $("ttt-st").textContent = "Your Turn (X)";
        ren();
    };
    ren();
}
function loadSpacebarEndless(st) {
    st.innerHTML =
        '<h3 style="margin-bottom:8px">Choose Spacebar Mode</h3>' +
        '<p class="muted-text" style="margin-bottom:20px">Play the 20-upgrade endless tycoon or test your raw tapping speed.</p>' +
        '<div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap">' +
        '<button class="btn-primary" id="sb-mode-endless">Endless Tycoon (20 Upgrades)</button>' +
        '<button class="btn-secondary" id="sb-mode-timed">10s Speed Challenge</button>' +
        '</div>';

    $("sb-mode-endless").onclick = () => startSpacebarEndless(st);
    $("sb-mode-timed").onclick = () => startSpacebarTimed(st);
}

function startSpacebarTimed(st) {
    let count = 0, time = 10, state = "ready";
    st.innerHTML =
        '<div style="margin-bottom:12px"><button class="link-btn" id="sb-back-mode"><- Switch Mode</button></div>' +
        '<div class="sb-header">' +
        '<div class="sb-stat"><span>Presses</span><strong id="sbt-cnt">0</strong></div>' +
        '<div class="sb-stat"><span>Time Left</span><strong id="sbt-tm">10.0s</strong></div>' +
        '<div class="sb-stat"><span>Speed</span><strong id="sbt-pps">0.0 /s</strong></div>' +
        '</div>' +
        '<p id="sbt-msg" class="muted-text">Press SPACEBAR or click the bar to start the 10-second timer!</p>' +
        '<div class="sb-bar" id="sbt-key">[ SPACEBAR ]</div>' +
        '<button class="btn-secondary" id="sbt-rst" style="display:none">Try Again</button>';

    $("sb-back-mode").onclick = () => { window.onkeydown = null; loadSpacebarEndless(st); };
    $("sbt-rst").onclick = () => startSpacebarTimed(st);

    const hit = () => {
        if (state === "done") return;
        if (state === "ready") {
            state = "running";
            $("sbt-msg").textContent = "GO! Mash the spacebar!";
            const start = Date.now();
            const iv = setInterval(() => {
                if (!$("sbt-tm")) return clearInterval(iv);
                const left = Math.max(0, 10 - (Date.now() - start) / 1000);
                $("sbt-tm").textContent = left.toFixed(1) + "s";
                const elapsed = Math.max(0.1, 10 - left);
                $("sbt-pps").textContent = (count / elapsed).toFixed(1) + " /s";
                if (left <= 0) {
                    clearInterval(iv);
                    state = "done";
                    const finalPps = (count / 10).toFixed(1);
                    const rank = count >= 110 ? "GODLIKE" : count >= 80 ? "PRO TAPPER" : count >= 55 ? "FAST" : "WARMING UP";
                    $("sbt-msg").innerHTML = '<span style="color:#22c55e;font-weight:700">Time Up! ' + count + ' presses (' + finalPps + '/s) - Rank: ' + rank + '</span>';
                    $("sbt-rst").style.display = "inline-block";
                }
            }, 50);
        }
        count++;
        $("sbt-cnt").textContent = count;
        const b = $("sbt-key");
        if (b) { b.classList.add("pressed"); setTimeout(() => b.classList.remove("pressed"), 60); }
    };

    $("sbt-key").onmousedown = hit;
    window.onkeydown = e => {
        if (e.code === "Space" && $("sbt-key")) {
            e.preventDefault();
            if (!e.repeat) hit();
        }
    };
}

const HALO_STORAGE_KEY = "playroom-halos";
let haloBank = 0;
try { haloBank = Math.max(0, Number(localStorage.getItem(HALO_STORAGE_KEY)) || 0); } catch (_) {}
function getHalos() { return haloBank; }
function haloMultiplier() { return 1 + getHalos() * 0.1; }
function awardHalos(amount) {
    haloBank += Math.max(1, Math.floor(amount));
    try { localStorage.setItem(HALO_STORAGE_KEY, String(haloBank)); } catch (_) {}
    return haloBank;
}
function haloHud(label) {
    return '<div class="sb-stat halo-stat"><span>✦ Shared Halos</span><strong id="' + label + '">' + getHalos() + '</strong></div>';
}

function startSpacebarEndless(st) {
    let pr = 0, pc = 1, ps = 0;
    const upg = [
        { name: "Mechanical Switch", type: "click", val: 1, cost: 15, owned: 0 },
        { name: "Auto-Tapper v1", type: "sec", val: 1, cost: 25, owned: 0 },
        { name: "Lubed Stabilizers", type: "click", val: 3, cost: 80, owned: 0 },
        { name: "Rubber Duck Helper", type: "sec", val: 4, cost: 150, owned: 0 },
        { name: "Double-Tap Macro", type: "click", val: 8, cost: 350, owned: 0 },
        { name: "Desk Fan Bobber", type: "sec", val: 12, cost: 600, owned: 0 },
        { name: "Carbon Keycap", type: "click", val: 20, cost: 1200, owned: 0 },
        { name: "USB Script Bot", type: "sec", val: 35, cost: 2500, owned: 0 },
        { name: "Titanium Spring", type: "click", val: 55, cost: 5000, owned: 0 },
        { name: "Dual Keyboard Rig", type: "sec", val: 90, cost: 9500, owned: 0 },
        { name: "Optical Laser Sensor", type: "click", val: 140, cost: 18000, owned: 0 },
        { name: "Server Macro Farm", type: "sec", val: 250, cost: 35000, owned: 0 },
        { name: "Hydraulic Finger", type: "click", val: 380, cost: 70000, owned: 0 },
        { name: "AI Keystroke Swarm", type: "sec", val: 700, cost: 140000, owned: 0 },
        { name: "Zero-Gravity Switch", type: "click", val: 1000, cost: 280000, owned: 0 },
        { name: "Overclocked Mainframe", type: "sec", val: 2000, cost: 550000, owned: 0 },
        { name: "Plasma Actuation", type: "click", val: 3000, cost: 1100000, owned: 0 },
        { name: "Quantum Tap Engine", type: "sec", val: 6500, cost: 2400000, owned: 0 },
        { name: "Time-Loop Keycap", type: "click", val: 10000, cost: 5000000, owned: 0 },
        { name: "Singularity Spacebar", type: "sec", val: 25000, cost: 12000000, owned: 0 }
    ];
    const baseCosts = upg.map(u => u.cost);
    st.innerHTML =
        '<div class="tycoon-banner"><span class="tycoon-art">⌨️</span><div><span class="eyebrow">COSMIC KEYBOARD FACTORY</span><p class="muted-text">Tap, upgrade, and rebirth to earn shared halos.</p></div></div>' +
        '<div class="sb-header"><div class="sb-stat"><span>Presses</span><strong id="sb-pts">0</strong></div>' +
        '<div class="sb-stat"><span>Per Press</span><strong id="sb-pc">+1</strong></div>' +
        '<div class="sb-stat"><span>Per Second</span><strong id="sb-ps">0/s</strong></div>' + haloHud("sb-halos") + '</div>' +
        '<button class="sb-bar spacebar-art" id="sb-key">[ SPACEBAR ]</button>' +
        '<button class="halo-rebirth" id="sb-rebirth" disabled>Rebirth for Halos · Need 25,000 presses</button>' +
        '<p class="muted-text halo-note" id="sb-halo-note">Each halo permanently adds 10% income in Food, Keyboard, and Spacebar Clicker.</p>' +
        '<div class="upg-grid" id="sb-shop"></div>';

    const fmt = n => Math.floor(n).toLocaleString();
    const upd = () => {
        if (!$("sb-pts")) return;
        $("sb-pts").textContent = fmt(pr);
        $("sb-pc").textContent = "+" + fmt(pc * haloMultiplier());
        $("sb-ps").textContent = fmt(ps * haloMultiplier()) + "/s";
        $("sb-halos").textContent = getHalos();
        const rebirth = $("sb-rebirth");
        rebirth.disabled = pr < 25000;
        rebirth.textContent = pr < 25000 ? "Rebirth for Halos · Need 25,000 presses" : "✦ Rebirth for " + Math.max(1, Math.floor(pr / 25000)) + " Halos";
        upg.forEach((u, i) => { const card = $("upg-" + i); if (card) card.classList.toggle("can-buy", pr >= u.cost); });
    };
    const ren = () => {
        const shop = $("sb-shop");
        shop.innerHTML = upg.map((u, i) => '<div class="upg-card ' + (pr >= u.cost ? 'can-buy' : '') + '" id="upg-' + i + '"><div><div class="upg-top"><span>' + u.name + '</span><span class="upg-count">' + u.owned + '</span></div><div class="upg-desc">+' + fmt(u.val) + (u.type === "click" ? " per press" : " per sec") + '</div></div><button class="upg-btn" data-idx="' + i + '">Buy (' + fmt(u.cost) + ')</button></div>').join("");
        shop.querySelectorAll(".upg-btn").forEach(button => button.onclick = () => {
            const u = upg.at(Number(button.dataset.idx));
            if (pr < u.cost) return;
            pr -= u.cost; u.owned++; u.cost = Math.ceil(u.cost * 1.45);
            if (u.type === "click") pc += u.val; else ps += u.val;
            ren(); upd();
        });
    };
    const press = () => {
        pr += pc * haloMultiplier();
        const key = $("sb-key");
        if (key) { key.classList.add("pressed"); setTimeout(() => key.classList.remove("pressed"), 90); }
        upd();
    };
    $("sb-rebirth").onclick = () => {
        if (pr < 25000) return;
        const earned = Math.max(1, Math.floor(pr / 25000));
        awardHalos(earned); pr = 0; pc = 1; ps = 0;
        upg.forEach((u, i) => { u.cost = baseCosts[i]; u.owned = 0; });
        $("sb-halo-note").textContent = "Rebirth complete! +" + earned + " halos. Your shared halo bonus is now " + haloMultiplier().toFixed(1) + "x.";
        ren(); upd();
    };
    $("sb-key").onmousedown = press;
    window.onkeydown = e => { if (e.code === "Space" && $("sb-key")) { e.preventDefault(); if (!e.repeat) press(); } };
    const timer = setInterval(() => {
        if (!$("sb-pts")) return clearInterval(timer);
        if (ps > 0) { pr += ps * haloMultiplier() / 10; upd(); }
    }, 100);
    ren(); upd();
}


function loadTarget(st) {
    let sc = 0, tm = 20;
    st.innerHTML = '<p>Score: <strong id="tt-sc">0</strong> | Time: <strong id="tt-tm">20s</strong></p><div class="target-arena" id="tt-ar"><div class="target-dot" id="tt-dt"></div></div>';
    const dt = $("tt-dt");

    const mv = () => {
        dt.style.left = Math.random() * 80 + 10 + "%";
        dt.style.top = Math.random() * 75 + 12 + "%";
    };

    mv();
    dt.onmousedown = e => {
        e.stopPropagation();
        if (tm <= 0) return;
        sc++;
        $("tt-sc").textContent = sc;
        mv();
    };

    const iv = setInterval(() => {
        tm--;
        const el = $("tt-tm");
        if (!el) return clearInterval(iv);
        el.textContent = tm + "s";
        if (tm <= 0) {
            clearInterval(iv);
            dt.style.display = "none";
            el.textContent = "Time Up!";
        }
    }, 1000);
}

function loadScramble(st) {
    const w = ["PLANET", "ROCKET", "GALAXY", "PUZZLE", "ARCADE", "WIZARD", "CASTLE", "DRAGON", "COBALT", "PYTHON"];
    let cur = "", sc = 0;
    st.innerHTML = '<p class="muted-text">Score: <strong id="ws-sc">0</strong></p><div class="tile-row" id="ws-tl"></div><input id="ws-in" class="game-input" style="text-transform:uppercase" placeholder="TYPE WORD"><br><button class="btn-primary" id="ws-sub">Submit</button><p id="ws-msg" style="margin-top:12px"></p>';

    const nxt = () => {
        cur = w.at(Math.floor(Math.random() * w.length));
        $("ws-tl").innerHTML = cur.split("").sort(() => Math.random() - 0.5).map(c => '<div class="scrabble-tile">' + c + '</div>').join("");
        $("ws-in").value = "";
    };

    $("ws-sub").onclick = () => {
        if ($("ws-in").value.trim().toUpperCase() === cur) {
            sc += 10;
            $("ws-sc").textContent = sc;
            $("ws-msg").textContent = "Correct! +10";
            nxt();
        } else {
            $("ws-msg").textContent = "Try again!";
        }
    };
    nxt();
}

function loadHighLow(st) {
    let cur = Math.floor(Math.random() * 13) + 1, sk = 0;
    st.innerHTML = '<p class="muted-text">Streak: <strong id="hl-st">0</strong></p><div class="scrabble-tile" id="hl-cd" style="width:80px;height:105px;font-size:2.4rem;margin:18px auto">' + cur + '</div><div style="display:flex;gap:10px"><button class="btn-primary" id="hl-hi">Higher</button><button class="btn-secondary" id="hl-lo">Lower</button></div><p id="hl-msg" style="margin-top:12px"></p>';

    const gs = d => {
        const nx = Math.floor(Math.random() * 13) + 1;
        if ((d === "hi" && nx >= cur) || (d === "lo" && nx <= cur)) {
            sk++;
            $("hl-msg").textContent = "Nice! Next card was " + nx;
        } else {
            sk = 0;
            $("hl-msg").textContent = "Wrong! Card was " + nx + ". Streak reset.";
        }
        cur = nx;
        $("hl-cd").textContent = cur;
        $("hl-st").textContent = sk;
    };

    $("hl-hi").onclick = () => gs("hi");
    $("hl-lo").onclick = () => gs("lo");
}

function loadLights(st) {
    let g = Array(25).fill(false), mv = 0, sol = false;
    st.innerHTML = '<p id="lo-st" class="muted-text">Turn off all lights! Moves: <strong id="lo-mv">0</strong></p><div class="lights-grid" id="lo-g"></div><button class="btn-secondary" id="lo-r">New Puzzle</button>';

    const toggle = (r, c) => {
        if (r >= 0 && r < 5 && c >= 0 && c < 5) {
            const idx = r * 5 + c;
            g.splice(idx, 1, !g.at(idx));
        }
    };

    const fl = i => {
        const r = Math.floor(i / 5), c = i % 5;
        toggle(r, c);
        toggle(r - 1, c);
        toggle(r + 1, c);
        toggle(r, c - 1);
        toggle(r, c + 1);
    };

    const ren = () => {
        const el = $("lo-g");
        el.innerHTML = "";
        g.forEach((on, i) => {
            const c = document.createElement("div");
            c.className = "light-cell" + (on ? " on" : "");
            c.onclick = () => {
                if (sol) return;
                fl(i);
                mv++;
                ren();
                if (!g.includes(true)) {
                    sol = true;
                    $("lo-st").innerHTML = '<span style="color:#22c55e;font-weight:700">All Lights Out in ' + mv + ' moves!</span>';
                } else {
                    $("lo-st").innerHTML = 'Turn off all lights! Moves: <strong id="lo-mv">' + mv + '</strong>';
                }
            };
            el.appendChild(c);
        });
    };

    const init = () => {
        g = Array(25).fill(false);
        mv = 0;
        sol = false;
        for (let i = 0; i < 7; i++) fl(Math.floor(Math.random() * 25));
        if (!g.includes(true)) fl(12);
        $("lo-st").innerHTML = 'Turn off all lights! Moves: <strong id="lo-mv">0</strong>';
        ren();
    };

    $("lo-r").onclick = init;
    init();
}
function loadDriveAway(st, selectedMode) {
    if (!selectedMode) {
        st.innerHTML =
            '<h2 style="margin-bottom:8px">Drive Away</h2>' +
            '<p class="muted-text" style="margin-bottom:18px">Choose how you want to escape.</p>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;width:100%;max-width:760px">' +
            '<button class="btn-secondary" id="da-mode-endless" style="padding:18px;text-align:left"><strong>Endless</strong><br><span class="muted-text">Keep driving. Any crash ends the run.</span></button>' +
            '<button class="btn-secondary" id="da-mode-medium" style="padding:18px;text-align:left"><strong>Medium</strong><br><span class="muted-text">Outrun the cops, dodge traffic, and use limited boost. Fuel is unlimited; explore detailed off-ramps and robberies.</span></button>' +
            '<button class="btn-secondary" id="da-mode-hard" style="padding:18px;text-align:left"><strong>Hard</strong><br><span class="muted-text">The original Drive Away challenge: manage fuel, cops, traffic, and upgrades.</span></button>' +
            '</div>';
        $("da-mode-endless").onclick = () => loadDriveAway(st, "endless");
        $("da-mode-medium").onclick = () => loadDriveAway(st, "medium");
        $("da-mode-hard").onclick = () => loadDriveAway(st, "hard");
        return;
    }

    const mode = selectedMode;
    const nitroCap = mode === "medium" ? 60 : 100;
    let ln = 1, score = 0, cash = 50, fuel = 100, armor = 0, copDist = mode === "medium" ? 55 : 35, speed = 6, nitro = nitroCap, boosting = false, alive = true, paused = false;
    let stopCount = 0;
    const lx = ["16.6%", "50%", "83.3%"];

    const STOPS = [
        {
            name: "SHELL-SHOCK GAS STATION",
            tag: "GAS & ROBBERY",
            color: "#facc15",
            desc: "Refuel your getaway car or hold up the register for quick cash.",
            buyLabel: "Fill Tank + Nitro ($40)",
            buyCost: 40,
            onBuy: () => { fuel = 100; nitro = 100; },
            lootCash: 120,
            lootRisk: 22
        },
        {
            name: "QUICK-MART 24/7",
            tag: "STORE & LOOT",
            color: "#38bdf8",
            desc: "Buy a radar jammer to lose the cops or loot the safe.",
            buyLabel: "Radar Jammer (+35% Escape) ($65)",
            buyCost: 65,
            onBuy: () => { copDist = Math.min(100, copDist + 35); },
            lootCash: 200,
            lootRisk: 28
        },
        {
            name: "FIRST NATIONAL HIGHWAY BANK",
            tag: "HIGH-STAKES VAULT",
            color: "#22c55e",
            desc: "High security! Crack the vault for huge money or buy armored plating.",
            buyLabel: "Armor Plating (+1 Shield) ($90)",
            buyCost: 90,
            onBuy: () => { armor += 1; },
            lootCash: 450,
            lootRisk: 42
        },
        {
            name: "RUSTY'S CHOP SHOP",
            tag: "GARAGE",
            color: "#f87171",
            desc: "Swap plates to lose heat and repair your getaway vehicle.",
            buyLabel: "Plate Swap + Full Repair ($80)",
            buyCost: 80,
            onBuy: () => { fuel = 100; armor += 1; copDist = Math.min(100, copDist + 25); },
            lootCash: 160,
            lootRisk: 25
        }
    ];

    st.innerHTML =
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:8px">' +
        '<div class="sb-stat"><span>Score</span><strong id="da-sc">0</strong></div>' +
        '<div class="sb-stat"><span>Cash</span><strong id="da-cs" style="color:#22c55e">$50</strong></div>' +
        '<div class="sb-stat" id="da-fuel-stat"><span>Fuel</span><strong id="da-fl" style="color:#facc15">' + (mode === "hard" ? '100%' : 'INFINITE') + '</strong></div>' +
        '<div class="sb-stat"><span>Cop Gap</span><strong id="da-cp" style="color:#ef4444">35%</strong></div>' +
        '<div class="sb-stat"><span>Nitro</span><strong id="da-nt" style="color:#38bdf8">100%</strong></div>' +
        '<div class="sb-stat"><span>Shields</span><strong id="da-ar" style="color:#38bdf8">0</strong></div>' +
        '</div>' +
        '<p id="da-st" class="muted-text">' + (mode === "medium" ? 'Police are closing in! Dodge traffic, collect nitro, and use the RIGHT LANE off-ramps for detailed shops and robberies. Fuel is unlimited.' : mode === "endless" ? 'Endless run: dodge every car—one crash ends your run. Collect cash and nitro, and take RIGHT LANE off-ramps.' : 'Dodge traffic, grab green cash and blue nitro, and skim past cars for close-call bonuses. Take RIGHT LANE off-ramps to shop or loot!') + '</p>' +
        '<div id="da-wrap" style="position:relative;width:100%;max-width:340px;height:390px;margin:10px auto">' +
        '<div id="da-road" style="width:100%;height:100%;background:#111114;border:3px solid #3f3f46;border-radius:14px;position:relative;overflow:hidden">' +
        '<div id="da-stripes" style="position:absolute;inset:0;pointer-events:none"></div>' +
        '<div id="da-player" style="position:absolute;bottom:62px;left:50%;width:42px;height:66px;transform:translateX(-50%);transition:left 0.09s;z-index:6">' +
        '<div style="position:absolute;top:-22px;left:4px;width:10px;height:24px;background:linear-gradient(to top,rgba(254,240,138,0.5),transparent);border-radius:4px"></div>' +
        '<div style="position:absolute;top:-22px;right:4px;width:10px;height:24px;background:linear-gradient(to top,rgba(254,240,138,0.5),transparent);border-radius:4px"></div>' +
        '<div style="width:100%;height:100%;background:linear-gradient(180deg,#38bdf8,#0284c7);border:2px solid #bae6fd;border-radius:10px;position:relative;box-shadow:0 6px 16px rgba(0,0,0,0.85)">' +
        '<div style="position:absolute;top:12px;left:5px;right:5px;height:13px;background:#09090b;border-radius:4px"></div>' +
        '<div style="position:absolute;bottom:9px;left:6px;right:6px;height:9px;background:#09090b;border-radius:3px"></div>' +
        '<div id="da-flame" style="display:none;position:absolute;bottom:-14px;left:11px;right:11px;height:14px;background:linear-gradient(to bottom,#facc15,#ef4444);border-radius:0 0 8px 8px"></div>' +
        '</div></div>' +
        '<div id="da-cop" style="position:absolute;bottom:4px;left:50%;width:42px;height:62px;transform:translateX(-50%);transition:left 0.22s,bottom 0.15s;z-index:7;background:#18181b;border:2px solid #fafafa;border-radius:10px">' +
        '<div style="position:absolute;top:10px;left:5px;right:5px;height:11px;background:#3f3f46;border-radius:3px"></div>' +
        '<div style="position:absolute;top:26px;left:4px;right:4px;height:7px;display:flex">' +
        '<div class="siren-l" style="flex:1;background:#ef4444"></div><div class="siren-r" style="flex:1;background:#3b82f6"></div></div>' +
        '<div style="position:absolute;bottom:6px;left:0;right:0;text-align:center;font-size:0.58rem;font-weight:800;color:#fafafa">POLICE</div>' +
        '</div></div>' +
        '<div id="da-shop-overlay" style="display:none;position:absolute;inset:0;background:rgba(9,9,11,0.96);border:2px solid #52525b;border-radius:14px;padding:16px;z-index:20;flex-direction:column;justify-content:center;align-items:center;text-align:center"></div>' +
        '</div>' +
        '<div style="display:flex;gap:10px;justify-content:center">' +
        '<button class="btn-secondary" id="da-left"><- Left</button>' +
        '<button class="btn-primary" id="da-boost">NITRO (Space)</button>' +
        '<button class="btn-secondary" id="da-right">Right -></button>' +
        '</div>';

    const rd = $("da-road"), pl = $("da-player"), cop = $("da-cop"), stripesBox = $("da-stripes"), overlay = $("da-shop-overlay");
    let items = [], stripes = [], tick = 0;

    for (let y = -40; y < 410; y += 55) {
        [33.33, 66.66].forEach(pct => {
            const d = document.createElement("div");
            d.style.cssText = "position:absolute;width:4px;height:28px;background:#3f3f46;left:" + pct + "%;top:" + y + "px;border-radius:2px";
            stripesBox.appendChild(d);
            stripes.push({ el: d, y });
        });
    }

    const updHud = () => {
        if (!$("da-sc")) return;
        $("da-sc").textContent = score;
        $("da-cs").textContent = "$" + cash;
        $("da-fl").textContent = Math.ceil(fuel) + "%";
        $("da-fl").style.color = fuel > 35 ? "#facc15" : "#ef4444";
        $("da-cp").textContent = Math.ceil(copDist) + "%";
        $("da-cp").style.color = copDist > 40 ? "#22c55e" : copDist > 20 ? "#facc15" : "#ef4444";
        $("da-nt").textContent = Math.ceil(nitro) + "%";
        $("da-ar").textContent = armor;

        const copBottom = Math.max(-45, 36 - copDist * 0.8);
        cop.style.display = mode === "endless" ? "none" : "block";
        cop.style.bottom = copBottom + "px";
        cop.style.left = lx.at(ln);
        $("da-fl").textContent = mode === "hard" ? Math.ceil(fuel) + "%" : "INFINITE";
        $("da-cp").parentElement.style.display = mode === "endless" ? "none" : "";
    };

    const bustPlayer = reason => {
        alive = false;
        $("da-st").innerHTML = '<span style="color:#ef4444;font-weight:700">' + reason + ' Score: ' + score + ' | Cash: $' + cash + '</span> <button class="btn-primary small-btn" id="da-re" style="margin-left:8px">Retry</button>';
        $("da-re").onclick = () => loadDriveAway(st, mode);
    };

    const setL = d => {
        if (!alive || paused) return;
        ln = Math.max(0, Math.min(2, ln + d));
        pl.style.left = lx.at(ln);
    };

    const setBoost = on => {
        if (!alive || paused) return;
        boosting = on && nitro > 5;
        $("da-flame").style.display = boosting ? "block" : "none";
    };

    const openStop = stop => {
        paused = true;
        setBoost(false);
        overlay.style.display = "flex";
        let robbed = false;

        const renderStop = () => {
            overlay.innerHTML =
                '<span class="eyebrow" style="color:' + stop.color + '">' + stop.tag + '</span>' +
                '<h3 style="margin-bottom:6px">' + stop.name + '</h3>' +
                '<p class="muted-text" style="margin-bottom:12px;font-size:0.8rem">' + stop.desc + '</p>' +
                '<p style="font-size:0.82rem;margin-bottom:12px">Cash: <strong style="color:#22c55e">$' + cash + '</strong> | Cop Gap: <strong style="color:#ef4444">' + Math.ceil(copDist) + '%</strong></p>' +
                '<div style="display:flex;flex-direction:column;gap:8px;width:100%;margin-bottom:12px">' +
                '<button class="btn-secondary small-btn" id="st-buy" ' + (cash < stop.buyCost ? 'style="opacity:0.45"' : '') + '>' + (mode === "medium" && stop.name === "SHELL-SHOCK GAS STATION" ? 'Boost Refill (+35%) ($40)' : stop.buyLabel) + '</button>' +
                '<button class="btn-secondary small-btn" id="st-loot" style="border-color:#ef4444;color:#f87171;' + (robbed ? 'opacity:0.45' : '') + '">' +
                (robbed ? 'Vault/Register Emptied!' : 'LOOT PLACE (+$' + stop.lootCash + ' | -' + stop.lootRisk + '% Cop Gap)') + '</button>' +
                '</div>' +
                '<button class="btn-primary" id="st-onramp">Take On-Ramp Back to Highway -></button>';

            $("st-buy").onclick = () => {
                if (cash < stop.buyCost) return;
                cash -= stop.buyCost;
                if (mode === "medium" && stop.name === "SHELL-SHOCK GAS STATION") nitro = Math.min(nitroCap, nitro + 35);
                else stop.onBuy();
                updHud();
                renderStop();
            };

            $("st-loot").onclick = () => {
                if (robbed) return;
                robbed = true;
                cash += stop.lootCash;
                score += 40;
                copDist = Math.max(0, copDist - stop.lootRisk);
                updHud();
                if (copDist <= 0) {
                    overlay.style.display = "none";
                    return bustPlayer("SURROUNDED AT THE SCENE!");
                }
                renderStop();
            };

            $("st-onramp").onclick = () => {
                overlay.style.display = "none";
                ln = 1;
                pl.style.left = lx.at(1);
                paused = false;
                $("da-st").textContent = robbed ? "Sirens wailing! Floor it back onto the highway!" : "Merged back onto the highway!";
            };
        };
        renderStop();


};
$("da-left").onclick = () => setL(-1);
$("da-right").onclick = () => setL(1);
$("da-boost").onmousedown = () => setBoost(true);
$("da-boost").onmouseup = () => setBoost(false);
$("da-boost").onmouseleave = () => setBoost(false);
window.onkeydown = e => {
if (!$("da-road")) return;
if (e.key === "ArrowLeft" || e.key === "a") setL(-1);
if (e.key === "ArrowRight" || e.key === "d") setL(1);
if (e.code === "Space") { e.preventDefault(); setBoost(true); }
};
window.onkeyup = e => { if (e.code === "Space") setBoost(false); };
const CIV_COLORS = ["#e4e4e7", "#f59e0b", "#a855f7", "#10b981", "#71717a"];
const lp = setInterval(() => {
if (!$("da-road") || !alive) return clearInterval(lp);
if (paused) return;
tick++;
if (mode === "hard") {
    fuel = Math.max(0, fuel - (boosting ? 0.13 : 0.06));
    if (fuel <= 0) return bustPlayer("OUT OF GAS!");
}
if (boosting && nitro > 0) {
nitro = Math.max(0, nitro - 1.3);
copDist = Math.min(100, copDist + 0.18);
if (nitro === 0) setBoost(false);
} else {
if (mode === "hard" && !boosting && nitro < nitroCap) nitro = Math.min(nitroCap, nitro + 0.35);
if (mode !== "endless") copDist = Math.max(0, copDist - (mode === "medium" ? 0.015 : 0.04));
}
if (mode !== "endless" && copDist <= 0) return bustPlayer("PIT-MANEUVERED BY POLICE!");
const curSpeed = boosting ? speed * 1.55 : speed;
updHud();
stripes.forEach(s => {
s.y += curSpeed;
if (s.y > 400) s.y = -45;
s.el.style.top = s.y + "px";
});
if (tick % 175 === 0) {
const stop = STOPS.at(stopCount % STOPS.length);
stopCount++;
const el = document.createElement("div");
el.style.cssText = "position:absolute;right:0;top:-95px;width:33.33%;height:90px;background:rgba(250,204,21,0.16);border-left:3px dashed " + stop.color + ";border-top:2px solid " + stop.color + ";border-bottom:2px solid " + stop.color + ";display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:4px;z-index:3";
el.innerHTML = 'OFF-RAMP ->' + stop.name + '';
rd.appendChild(el);
items.push({ el, lane: 2, y: -95, type: "ramp", stop });
} else if (tick % Math.max(16, 36 - Math.floor(score / 10)) === 0) {
    const lane = Math.floor(Math.random() * 3);
    const roll = Math.random();
    const itemType = roll < 0.1 ? "nitro" : roll < 0.28 ? "cash" : "civ";
    const el = document.createElement("div");
    if (itemType === "cash") {
el.style.cssText = "position:absolute;left:" + lx.at(lane) + ";top:-45px;width:34px;height:34px;transform:translateX(-50%);background:#16a34a;border:2px solid #86efac;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:0.78rem;color:#fafafa";
el.textContent = "$35";
rd.appendChild(el);
    items.push({ el, lane, y: -45, type: "cash" });
} else if (itemType === "nitro") {
    el.style.cssText = "position:absolute;left:" + lx.at(lane) + ";top:-45px;width:34px;height:34px;transform:translateX(-50%);background:#0284c7;border:2px solid #7dd3fc;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:0.72rem;color:#fafafa";
    el.textContent = "N₂O";
    rd.appendChild(el);
    items.push({ el, lane, y: -45, type: "nitro" });
} else {
    const col = CIV_COLORS.at(Math.floor(Math.random() * CIV_COLORS.length));
el.style.cssText = "position:absolute;left:" + lx.at(lane) + ";top:-70px;width:40px;height:64px;transform:translateX(-50%);background:" + col + ";border:2px solid #27272a;border-radius:9px";
el.innerHTML =
'' +
'';
rd.appendChild(el);
items.push({ el, lane, y: -70, type: "civ" });
}
}
if (tick % 6 === 0) {
const flash = (tick / 6) % 2 === 0;
cop.querySelectorAll(".siren-l").forEach(x => x.style.opacity = flash ? "1" : "0.25");
cop.querySelectorAll(".siren-r").forEach(x => x.style.opacity = flash ? "0.25" : "1");
}
for (let idx = items.length - 1; idx >= 0; idx--) {
const o = items.at(idx);
const itemSpeed = o.type === "civ" ? curSpeed * 0.65 : curSpeed;
o.y += itemSpeed;
o.el.style.top = o.y + "px";
if (o.type === "civ" && !o.nearMiss && Math.abs(o.lane - ln) === 1 && o.y > 260 && o.y < 310) {
o.nearMiss = true;
score += 3;
cash += 10;
nitro = Math.min(nitroCap, nitro + 8);
copDist = Math.min(100, copDist + 3);
$("da-st").textContent = "Close call! +$10, +3 score, and a little nitro.";
updHud();
}
if (o.lane === ln && o.y > 215 && o.y < 320) {
if (o.type === "ramp") {
o.el.remove();
items.splice(idx, 1);
openStop(o.stop);
break;
} else if (o.type === "cash") {
cash += 35;
score += 5;
o.el.remove();
items.splice(idx, 1);
continue;
} else if (o.type === "nitro") {
nitro = Math.min(nitroCap, nitro + 35);
score += 10;
$("da-st").textContent = "Nitro pickup! +35% boost fuel.";
updHud();
o.el.remove();
items.splice(idx, 1);
continue;
} else {
o.el.remove();
items.splice(idx, 1);
            return bustPlayer("CRASHED! RUN OVER");
}
}
if (o.y > 400) {
o.el.remove();
items.splice(idx, 1);
if (o.type === "civ") {
score += boosting ? 2 : 1;
speed = Math.min(13, 6 + score * 0.06);
}
}
}
}, 30);
}
function loadPixelWars(st) {
    const sz = 10;
    let b = Array(sz * sz).fill(0);
    b.splice(0, 1, 1);
    b.splice(sz * sz - 1, 1, 2);
    let tn = 1;
    st.innerHTML = '<p id="pw-st" class="muted-text">Click next to your <strong style="color:#38bdf8">Blue</strong> pixels to expand!</p><div class="pw-grid" id="pw-g"></div><div style="display:flex;gap:16px;align-items:center"><span id="pw-sc">Blue: 1 | Red: 1</span><button class="btn-secondary small-btn" id="pw-r">Reset</button></div>';

    const nb = i => {
        const r = Math.floor(i / sz), c = i % sz, res = [];
        if (r > 0) res.push((r - 1) * sz + c);
        if (r < sz - 1) res.push((r + 1) * sz + c);
        if (c > 0) res.push(r * sz + (c - 1));
        if (c < sz - 1) res.push(r * sz + (c + 1));
        return res;
    };

    const clm = (i, p) => {
        b.splice(i, 1, p);
        nb(i).forEach(n => {
            if (b.at(n) !== 0 && b.at(n) !== p) b.splice(n, 1, p);
        });
    };

    const bot = () => {
        const v = [];
        b.forEach((x, i) => {
            if (x === 0 && nb(i).some(n => b.at(n) === 2)) v.push(i);
        });
        if (v.length > 0) {
            v.sort((a, k) => nb(k).filter(n => b.at(n) === 1).length - nb(a).filter(n => b.at(n) === 1).length);
            clm(v.at(0), 2);
        }
        tn = 1;
        ren();
    };

    const ren = () => {
        const g = $("pw-g");
        g.innerHTML = "";
        let p1 = 0, p2 = 0;
        b.forEach((v, i) => {
            if (v === 1) p1++;
            if (v === 2) p2++;
            const c = document.createElement("div");
            c.className = "pw-cell" + (v === 1 ? " pw-p1" : v === 2 ? " pw-p2" : "");
            c.onclick = () => {
                if (tn !== 1 || v !== 0 || !nb(i).some(n => b.at(n) === 1)) return;
                clm(i, 1);
                tn = 2;
                ren();
                setTimeout(bot, 220);
            };
            g.appendChild(c);
        });
        $("pw-sc").innerHTML = '<strong style="color:#38bdf8">Blue: ' + p1 + '</strong> | <strong style="color:#ef4444">Red: ' + p2 + '</strong>';
        if (!b.includes(0) || p1 === 0 || p2 === 0) {
            $("pw-st").innerHTML = p1 > p2 ? '<span style="color:#22c55e;font-weight:700">Blue Wins the Pixel War!</span>' : '<span style="color:#ef4444;font-weight:700">Red AI Conquered the Grid!</span>';
        }
    };

    $("pw-r").onclick = () => loadPixelWars(st);
    ren();
}

function loadDoors(st) {
    let room = 1, hp = 100, coins = 15, vit = 1, lock = 1, cruc = 0;
    let state = "doors", timer = null, step = 0, needLane = 0;

    st.innerHTML =
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-bottom:10px">' +
        '<div class="sb-stat"><span>Room</span><strong id="dr-rm">1 / 50</strong></div>' +
        '<div class="sb-stat"><span>Health</span><strong id="dr-hp" style="color:#22c55e">100</strong></div>' +
        '<div class="sb-stat"><span>Gold</span><strong id="dr-cn" style="color:#facc15">15</strong></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:12px">' +
        '<button class="btn-secondary small-btn" id="dr-use-vit">Vitamins (+30 HP) [1]</button>' +
        '<button class="btn-secondary small-btn" id="dr-use-lock">Lockpick (Skip) [1]</button>' +
        '<span id="dr-cruc-tag" class="location-badge" style="margin:0;padding:6px 12px">Crucifix: 0</span>' +
        '</div>' +
        '<div id="dr-box" style="width:100%;max-width:540px;min-height:240px;background:#09090b;border:1px solid #27272a;border-radius:14px;padding:20px;margin:0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center">' +
        '<p id="dr-msg" style="font-weight:700;margin-bottom:14px">You enter the hotel lobby. Pick a door...</p>' +
        '<div id="dr-area" style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;width:100%"></div>' +
        '</div>';

    const upd = () => {
        $("dr-rm").textContent = room + " / 50";
        $("dr-hp").textContent = hp;
        $("dr-hp").style.color = hp > 45 ? "#22c55e" : hp > 20 ? "#facc15" : "#ef4444";
        $("dr-cn").textContent = coins;
        $("dr-use-vit").textContent = "Vitamins (+30 HP) [" + vit + "]";
        $("dr-use-lock").textContent = "Lockpick (Skip) [" + lock + "]";
        $("dr-cruc-tag").textContent = "Crucifix: " + cruc;
        $("dr-cruc-tag").style.borderColor = cruc > 0 ? "#38bdf8" : "#27272a";
    };

    const advance = () => {
        room++;
        if (room >= 50) return renderWin();
        if (room % 10 === 0) return renderShop();
        renderDoors();
    };

    $("dr-use-vit").onclick = () => {
        if (state !== "doors" || vit <= 0 || hp >= 100) return;
        vit--;
        hp = Math.min(100, hp + 30);
        upd();
        $("dr-msg").innerHTML = '<span style="color:#22c55e">Used Vitamins! Restored +30 HP.</span>';
    };

    $("dr-use-lock").onclick = () => {
        if (state !== "doors" || lock <= 0) return;
        lock--;
        coins += 10;
        upd();
        $("dr-msg").innerHTML = '<span style="color:#38bdf8">Picked the lock safely! +10 Gold.</span>';
        advance();
    };

    const renderWin = () => {
        state = "end";
        upd();
        $("dr-msg").innerHTML = '<span style="color:#22c55e;font-size:1.15rem">ESCAPED! You survived all 50 doors with ' + coins + ' Gold!</span>';
        $("dr-area").innerHTML = '<button class="btn-primary" id="dr-again">Play Again</button>';
        $("dr-again").onclick = () => loadDoors(st);
    };

    const renderDead = cause => {
        state = "end";
        hp = 0;
        upd();
        $("dr-msg").innerHTML = '<span style="color:#ef4444;font-size:1.1rem">YOU DIED TO ' + cause + ' at Room ' + room + '!</span>';
        $("dr-area").innerHTML = '<button class="btn-primary" id="dr-retry">Try Again</button>';
        $("dr-retry").onclick = () => loadDoors(st);
    };

    const renderShop = () => {
        state = "shop";
        upd();
        $("dr-msg").innerHTML = '<span style="color:#a78bfa">JEFF\'S SHOP (Room ' + room + ') - Spend your gold before continuing!</span>';
        $("dr-area").innerHTML =
            '<button class="btn-secondary" id="sh-v">Vitamins (25G)</button>' +
            '<button class="btn-secondary" id="sh-l">Lockpick (30G)</button>' +
            '<button class="btn-secondary" id="sh-c">Crucifix (65G)</button>' +
            '<button class="btn-primary" id="sh-go">Continue -></button>';

        $("sh-v").onclick = () => { if (coins >= 25) { coins -= 25; vit++; upd(); } };
        $("sh-l").onclick = () => { if (coins >= 30) { coins -= 30; lock++; upd(); } };
        $("sh-c").onclick = () => { if (coins >= 65) { coins -= 65; cruc++; upd(); } };
        $("sh-go").onclick = () => { $("dr-msg").textContent = "Left Jeff's Shop. Choose a door..."; renderDoors(); };
    };

    const triggerEntity = () => {
        if (cruc > 0) {
            cruc--;
            upd();
            $("dr-msg").innerHTML = '<span style="color:#38bdf8">CRUCIFIX ACTIVATED! The entity was banished!</span>';
            advance();
            return;
        }

        const roll = Math.random();
        const area = $("dr-area");
        area.innerHTML = "";

        if (roll < 0.35) {
            state = "rush";
            $("dr-msg").innerHTML = '<span style="color:#facc15">THE LIGHTS FLICKER! RUSH IS CHARGING!</span>';
            area.innerHTML = '<button class="btn-primary" id="ev-closet" style="background:#ef4444;color:#fafafa">HIDE IN CLOSET!</button>';
            timer = setTimeout(() => {
                if (state !== "rush") return;
                hp -= 55;
                if (hp <= 0) return renderDead("RUSH");
                $("dr-msg").innerHTML = '<span style="color:#ef4444">Rush slammed into you! -55 HP!</span>';
                advance();
            }, 1600);
            $("ev-closet").onclick = () => {
                clearTimeout(timer);
                $("dr-msg").innerHTML = '<span style="color:#22c55e">Hid in the closet just in time! Rush passed.</span>';
                advance();
            };
        } else if (roll < 0.65) {
            state = "screech";
            $("dr-msg").innerHTML = '<span style="color:#facc15">Dark room... You hear "PSST!" behind you!</span>';
            area.innerHTML = '<button class="btn-primary" id="ev-look">LOOK AROUND NOW!</button>';
            timer = setTimeout(() => {
                if (state !== "screech") return;
                hp -= 35;
                if (hp <= 0) return renderDead("SCREECH");
                $("dr-msg").innerHTML = '<span style="color:#ef4444">Screech bit you! -35 HP!</span>';
                advance();
            }, 1450);
            $("ev-look").onclick = () => {
                clearTimeout(timer);
                coins += 10;
                $("dr-msg").innerHTML = '<span style="color:#22c55e">You scared Screech away! +10 Gold.</span>';
                advance();
            };
        } else if (roll < 0.85) {
            state = "ambush";
            let rebounds = 0;
            const maxRebounds = 2;
            const runWave = () => {
                $("dr-msg").innerHTML = '<span style="color:#ef4444">AMBUSH WAVE ' + (rebounds + 1) + '/' + maxRebounds + '! HIDE!</span>';
                area.innerHTML = '<button class="btn-primary" id="ev-amb" style="background:#ef4444;color:#fafafa">GET IN CLOSET!</button>';
                timer = setTimeout(() => {
                    hp -= 45;
                    if (hp <= 0) return renderDead("AMBUSH");
                    $("dr-msg").innerHTML = '<span style="color:#ef4444">Ambush caught you! -45 HP!</span>';
                    advance();
                }, 1350);
                $("ev-amb").onclick = () => {
                    clearTimeout(timer);
                    rebounds++;
                    if (rebounds < maxRebounds) {
                        $("dr-msg").textContent = "Wait... it's coming back!";
                        area.innerHTML = "";
                        setTimeout(runWave, 550);
                    } else {
                        coins += 20;
                        $("dr-msg").innerHTML = '<span style="color:#22c55e">Survived Ambush! +20 Gold.</span>';
                        advance();
                    }
                };
            };
            runWave();
        } else {
            state = "seek";
            step = 0;
            const nextSeekStep = () => {
                if (step >= 3) {
                    coins += 25;
                    $("dr-msg").innerHTML = '<span style="color:#22c55e">Slammed the door on SEEK! +25 Gold.</span>';
                    return advance();
                }
                needLane = Math.floor(Math.random() * 3);
                const labels = ["LEFT", "CENTER", "RIGHT"];
                $("dr-msg").innerHTML = '<span style="color:#facc15">SEEK CHASE (' + (step + 1) + '/3)! DODGE ' + labels.at(needLane) + '!</span>';
                area.innerHTML = labels.map((lbl, idx) => '<button class="btn-secondary sk-btn" data-i="' + idx + '">' + lbl + '</button>').join("");
                timer = setTimeout(() => renderDead("SEEK"), 1500);
                area.querySelectorAll(".sk-btn").forEach(b => {
                    b.onclick = () => {
                        clearTimeout(timer);
                        if (Number(b.dataset.i) === needLane) {
                            step++;
                            nextSeekStep();
                        } else {
                            renderDead("SEEK");
                        }
                    };
                });
            };
            nextSeekStep();
        }
    };

    const renderDoors = () => {
        state = "doors";
        upd();
        const area = $("dr-area");
        area.innerHTML = "";
        const trapIdx = Math.floor(Math.random() * 3);
        const drawerIdx = (trapIdx + 1) % 3;

        for (let i = 0; i < 3; i++) {
            const d = document.createElement("div");
            d.className = "door-card";
            const hasDrawer = i === drawerIdx;
            d.innerHTML =
                '<span style="font-size:0.72rem;color:#71717a">ROOM ' + (room + 1) + '</span>' +
                '<strong style="font-size:1.1rem">DOOR ' + (i + 1) + '</strong>' +
                '' + (hasDrawer ? '[+Drawer]' : '[Handle]') + '';
d.onclick = () => {
if (state !== "doors") return;
if (i === trapIdx) {
triggerEntity();
} else {
const loot = Math.floor(Math.random() * 14) + (hasDrawer ? 12 : 5);
coins += loot;
if (hasDrawer && Math.random() < 0.35) {
vit++;
$("dr-msg").innerHTML = 'Looted drawer: Found Vitamins & +' + loot + ' Gold!';
} else {
$("dr-msg").textContent = "Room clear! Found +" + loot + " Gold.";
}
advance();
}
};
area.appendChild(d);
}
};
renderDoors();
}

function loadCoinStreak(st) {
    let streak = 0, best = 0, flips = 0;
    st.innerHTML =
        '<p class="muted-text">Pick a side before the coin lands.</p>' +
        '<div class="sb-header"><div class="sb-stat"><span>Streak</span><strong id="coin-streak">0</strong></div>' +
        '<div class="sb-stat"><span>Best</span><strong id="coin-best">0</strong></div></div>' +
        '<div id="coin-result" style="font-size:4rem;margin:12px 0">🪙</div>' +
        '<div style="display:flex;gap:10px;justify-content:center">' +
        '<button class="btn-primary coin-pick" data-pick="Heads">Heads</button>' +
        '<button class="btn-secondary coin-pick" data-pick="Tails">Tails</button></div>' +
        '<p id="coin-msg" class="muted-text" style="margin-top:14px">Flips: 0</p>';

    document.querySelectorAll(".coin-pick").forEach(button => {
        button.onclick = () => {
            const result = Math.random() < 0.5 ? "Heads" : "Tails";
            flips++;
            if (button.dataset.pick === result) {
                streak++;
                best = Math.max(best, streak);
                $("coin-msg").textContent = result + "! Great call — keep the streak going. Flips: " + flips;
            } else {
                streak = 0;
                $("coin-msg").textContent = result + "! Streak ended. Flip again! Flips: " + flips;
            }
            $("coin-result").textContent = result === "Heads" ? "🙂" : "🌙";
            $("coin-streak").textContent = streak;
            $("coin-best").textContent = best;
        };
    });
}

function loadColorClash(st) {
    const colors = [
        { name: "RED", value: "#ef4444" },
        { name: "BLUE", value: "#38bdf8" },
        { name: "GREEN", value: "#22c55e" },
        { name: "YELLOW", value: "#facc15" },
        { name: "PURPLE", value: "#a78bfa" },
        { name: "ORANGE", value: "#fb923c" }
    ];
    let score = 0, time = 20, target = null, locked = false;
    st.innerHTML =
        '<p class="muted-text">Tap the button that matches the word’s ink color, not the word itself!</p>' +
        '<div class="sb-header"><div class="sb-stat"><span>Score</span><strong id="cc-score">0</strong></div>' +
        '<div class="sb-stat"><span>Time</span><strong id="cc-time">20s</strong></div></div>' +
        '<h2 id="cc-word" style="font-size:3rem;margin:18px 0">READY?</h2>' +
        '<div id="cc-buttons" style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"></div>' +
        '<p id="cc-msg" class="muted-text" style="margin-top:14px">Choose the matching ink color!</p>';

    const nextRound = () => {
        const word = colors[Math.floor(Math.random() * colors.length)];
        target = colors[Math.floor(Math.random() * colors.length)];
        if (target === word) target = colors[(colors.indexOf(target) + 1 + Math.floor(Math.random() * (colors.length - 1))) % colors.length];
        const wordEl = $("cc-word");
        wordEl.textContent = word.name;
        wordEl.style.color = target.value;
        $("cc-buttons").innerHTML = colors.map(color =>
            '<button class="btn-secondary cc-choice" data-color="' + color.name + '" style="border-color:' + color.value + ';color:' + color.value + '">' + color.name + '</button>'
        ).join("");
        document.querySelectorAll(".cc-choice").forEach(button => {
            button.onclick = () => {
                if (locked || time <= 0) return;
                if (button.dataset.color === target.name) {
                    score++;
                    $("cc-score").textContent = score;
                    $("cc-msg").textContent = "Nice! Keep going.";
                } else {
                    score = Math.max(0, score - 1);
                    $("cc-score").textContent = score;
                    $("cc-msg").textContent = "Color clash! One point off.";
                }
                nextRound();
            };
        });
    };

    nextRound();
    const timer = setInterval(() => {
        if (!$("cc-time")) return clearInterval(timer);
        time--;
        $("cc-time").textContent = time + "s";
        if (time <= 0) {
            clearInterval(timer);
            locked = true;
            $("cc-word").textContent = "TIME!";
            $("cc-word").style.color = "#fafafa";
            $("cc-buttons").innerHTML = '<button class="btn-primary" id="cc-restart">Play Again</button>';
            $("cc-msg").textContent = "Final score: " + score + ".";
            $("cc-restart").onclick = () => {
                clearInterval(timer);
                loadColorClash(st);
            };
        }
    }, 1000);
}

function loadXenosphere(st) {
    let generation = 1;
    let world = { air: 52, life: 38, climate: 60, stability: 75 };
    let species = 3;
    let ended = false;
    const choices = [
        { title: "Seed a living ocean", detail: "Builds biodiversity and steadies the climate.", effect: { life: 12, climate: 6, stability: 4, air: -2 }, trait: "Ocean life" },
        { title: "Grow vast forests", detail: "Stores carbon, creates oxygen, and shelters new species.", effect: { life: 8, air: 12, climate: 8, stability: 2 }, trait: "Canopy forests" },
        { title: "Raise hardy megafauna", detail: "A bold ecosystem gamble: more life, but greater climate strain.", effect: { life: 16, climate: -8, stability: -5, air: 1 }, trait: "Grazing giants" },
        { title: "Tune the atmosphere", detail: "Improve the air and climate before life expands further.", effect: { air: 14, climate: 10, life: -2, stability: 4 }, trait: "Balanced atmosphere" },
        { title: "Protect fragile habitats", detail: "A careful generation focused on resilience and stability.", effect: { stability: 14, life: 5, climate: 3, air: 2 }, trait: "Resilient habitats" },
        { title: "Trigger rapid adaptation", detail: "Rapid evolution can unlock many species, at some cost to stability.", effect: { life: 12, stability: -9, air: 3, climate: -2 }, trait: "Rapid evolution" }
    ];
    const clamp = value => Math.max(0, Math.min(100, value));

    st.innerHTML =
        '<p class="muted-text">You are the steward of a living alien world. Each choice advances a generation. Keep the planet stable, nurture life, and see how many species can evolve.</p>' +
        '<div class="xeno-universe" aria-label="Live view of your evolving planet"><div class="xeno-star"></div><div class="xeno-orbit"><div class="xeno-planet" id="xe-planet"><span class="xeno-land xeno-land-one"></span><span class="xeno-land xeno-land-two"></span><span class="xeno-land xeno-land-three"></span><span class="xeno-cloud"></span></div></div><p class="xeno-world-label" id="xe-world-label">Young world · Generation 1</p></div>' +
        '<div class="planet-stats" id="xe-stats"></div>' +
        '<p id="xe-status" class="muted-text" style="margin-bottom:14px">Generation 1 · A young world is beginning to stir.</p>' +
        '<div class="planet-actions" id="xe-actions"></div>' +
        '<p id="xe-log" class="muted-text" style="margin-top:16px">Choose the first direction for evolution.</p>';

    const render = () => {
        const planet = $("xe-planet");
        const size = 142 + Math.min(58, species * 2);
        const wobble = Math.round((100 - world.stability) * 0.14);
        const roundness = 48 - wobble;
        const hue = Math.round(190 - world.climate * 0.45 + world.air * 0.18);
        planet.style.width = size + "px";
        planet.style.height = size + "px";
        planet.style.borderRadius = (roundness + 2) + "% " + (roundness - 1) + "% " + (roundness + 1) + "% " + (roundness - 2) + "% / " + (roundness - 1) + "% " + (roundness + 2) + "% " + (roundness - 2) + "% " + (roundness + 1) + "%";
        planet.style.setProperty("--planet-hue", hue);
        planet.style.setProperty("--land-hue", Math.round(105 - hue * 0.12));
        planet.style.setProperty("--land-lightness", Math.round(27 + world.life * 0.22) + "%");
        planet.style.setProperty("--land-opacity", Math.max(0.28, world.life / 100));
        planet.style.setProperty("--cloud-opacity", 0.12 + world.air / 100 * 0.42);
        planet.style.setProperty("--planet-spin", (generation * 19) + "deg");
        planet.style.setProperty("--cloud-shift", (generation * 13 % 100) + "%");
        $("xe-world-label").textContent = (world.life > 65 ? "Thriving world" : world.life < 25 ? "Barren world" : "Evolving world") + " · Generation " + generation;
        $("xe-stats").innerHTML = [
            ["Generation", generation], ["Species", species], ["Atmosphere", world.air + "%"],
            ["Biodiversity", world.life + "%"], ["Climate", world.climate + "%"], ["Stability", world.stability + "%"]
        ].map(([label, value]) => '<div class="planet-stat"><span>' + label + '</span><strong>' + value + '</strong></div>').join("");
        $("xe-actions").innerHTML = choices.map((choice, index) =>
            '<button class="planet-action" data-choice="' + index + '"><strong>' + choice.title + '</strong><span>' + choice.detail + '</span></button>'
        ).join("");
        $("xe-actions").querySelectorAll(".planet-action").forEach(button => {
            button.onclick = () => evolve(Number(button.dataset.choice));
        });
    };

    const evolve = index => {
        if (ended) return;
        const choice = choices[index];
        Object.keys(choice.effect).forEach(stat => { world[stat] = clamp(world[stat] + choice.effect[stat]); });
        generation++;
        if (world.life >= 45 && world.air >= 30) species += 1 + (generation % 3 === 0 ? 1 : 0);
        if (generation % 4 === 0) {
            const event = Math.random();
            if (event < 0.34) {
                world.climate = clamp(world.climate - 8);
                world.stability = clamp(world.stability - 4);
                $("xe-log").textContent = "A volcanic winter tested " + choice.trait + ". Climate -8, stability -4.";
            } else if (event < 0.67) {
                world.air = clamp(world.air + 6);
                world.life = clamp(world.life + 4);
                $("xe-log").textContent = "A burst of photosynthesis flourished alongside " + choice.trait + ". Atmosphere +6, biodiversity +4.";
            } else {
                world.stability = clamp(world.stability + 7);
                $("xe-log").textContent = "The ecosystem found balance after " + choice.trait + ". Stability +7.";
            }
        } else {
            $("xe-log").textContent = "Generation " + generation + ": " + choice.trait + " took root across the planet.";
        }
        const health = (world.air + world.life + world.climate + world.stability) / 4;
        $("xe-status").textContent = "Generation " + generation + " · World health " + Math.round(health) + "%";
        if (world.stability <= 0 || world.climate <= 0 || world.air <= 0) {
            ended = true;
            $("xe-status").textContent = "The ecosystem collapsed in generation " + generation + ". You evolved " + species + " species.";
            $("xe-actions").innerHTML = '<button class="btn-primary" id="xe-restart">Seed a New Planet</button>';
            $("xe-restart").onclick = () => loadXenosphere(st);
            return;
        }
        if (generation > 30 && species >= 30 && world.stability >= 40) {
            ended = true;
            $("xe-status").textContent = "Planetary triumph! " + species + " species thrive after " + generation + " generations.";
            $("xe-actions").innerHTML = '<button class="btn-primary" id="xe-restart">Evolve Another World</button>';
            $("xe-restart").onclick = () => loadXenosphere(st);
            return;
        }
        render();
    };
    render();
}

function loadKeyboardClicker(st) {
    const letters = "QWERTYUIOPASDFGHJKLZXCVBNM".split("");
    const unlockOrder = letters.filter(letter => letter !== "W");
    let owned = ["W"], nextIndex = 0, cash = 0, perClick = 1, perSecond = 0, rebirths = 0;
    let nextCost = 20, autoCost = 250;
    st.innerHTML =
        '<div class="tycoon-banner keyboard-banner"><span class="tycoon-art">⌨️</span><div><span class="eyebrow">BUILD YOUR KEYBOARD</span><p class="muted-text">Unlock keys, automate your clicks, and rebirth for shared halos.</p></div></div>' +
        '<div class="sb-header"><div class="sb-stat"><span>Keycoins</span><strong id="kc-cash">0</strong></div>' +
        '<div class="sb-stat"><span>Per press</span><strong id="kc-click">1</strong></div>' +
        '<div class="sb-stat"><span>Auto / sec</span><strong id="kc-auto">0</strong></div>' +
        '<div class="sb-stat"><span>Rebirths</span><strong id="kc-rebirths">0</strong></div>' + haloHud("kc-halos") + '</div>' +
        '<div class="keyboard-layout" id="kc-board"></div>' +
        '<div class="tycoon-controls"><button class="btn-primary" id="kc-buy-key">Unlock next key (20)</button>' +
        '<button class="btn-secondary" id="kc-buy-auto">Auto-typer (+1/sec) (250)</button>' +
        '<button class="halo-rebirth" id="kc-rebirth" disabled>Rebirth (unlock every letter)</button></div>' +
        '<p id="kc-msg" class="muted-text halo-note">Click the glowing W or press W. Every halo boosts income by 10% in all three clicker games.</p>';

    const fmt = n => Math.floor(n).toLocaleString();
    const render = () => {
        $("kc-cash").textContent = fmt(cash);
        $("kc-click").textContent = fmt(perClick * haloMultiplier());
        $("kc-auto").textContent = fmt(perSecond * haloMultiplier());
        $("kc-rebirths").textContent = rebirths;
        $("kc-halos").textContent = getHalos();
        $("kc-board").innerHTML = letters.map(letter => {
            const classes = owned.includes(letter) ? "keyboard-key owned-key" : letter === unlockOrder[nextIndex] ? "keyboard-key next-key" : "keyboard-key";
            return '<button class="' + classes + '" data-key="' + letter + '" ' + (owned.includes(letter) ? "" : "disabled") + '>' + letter + '</button>';
        }).join("");
        const complete = owned.length === letters.length;
        $("kc-buy-key").disabled = complete || cash < nextCost;
        $("kc-buy-key").textContent = complete ? "Full keyboard unlocked!" : "Unlock " + unlockOrder[nextIndex] + " (" + fmt(nextCost) + ")";
        $("kc-buy-auto").textContent = "Auto-typer (+1/sec) (" + fmt(autoCost) + ")";
        $("kc-buy-auto").disabled = cash < autoCost;
        $("kc-rebirth").disabled = !complete;
        $("kc-rebirth").textContent = complete ? "✦ Rebirth for " + Math.max(1, Math.floor(cash / 10000)) + " Halos" : "Rebirth (unlock every letter)";
    };
    const pressKey = key => {
        if (!owned.includes(key)) return;
        cash += perClick * haloMultiplier();
        const button = $("kc-board").querySelector('[data-key="' + key + '"]');
        if (button) { button.classList.add("active-key"); setTimeout(() => button.classList.remove("active-key"), 120); }
        render();
    };
    $("kc-buy-key").onclick = () => {
        if (nextIndex >= unlockOrder.length || cash < nextCost) return;
        const letter = unlockOrder[nextIndex++]; owned.push(letter); cash -= nextCost;
        perClick += 1 + Math.floor(owned.length / 4); nextCost = Math.ceil(nextCost * 1.55);
        $("kc-msg").textContent = letter + " unlocked! Your growing keyboard makes every press more powerful.";
        render();
    };
    $("kc-buy-auto").onclick = () => {
        if (cash < autoCost) return;
        cash -= autoCost; perSecond++; autoCost = Math.ceil(autoCost * 1.8); render();
    };
    $("kc-rebirth").onclick = () => {
        if (owned.length !== letters.length) return;
        const earned = Math.max(1, Math.floor(cash / 10000));
        awardHalos(earned); rebirths++; owned = ["W"]; nextIndex = 0; cash = 0; perClick = 1; perSecond = 0; nextCost = 20; autoCost = 250;
        $("kc-msg").textContent = "Rebirth! You earned " + earned + " halos. Shared income bonus: " + haloMultiplier().toFixed(1) + "x.";
        render();
    };
    $("kc-board").onclick = event => { const key = event.target.dataset.key; if (key) pressKey(key); };
    window.onkeydown = event => {
        const key = event.key.toUpperCase();
        if (owned.includes(key) && !event.repeat && $("kc-board")) { event.preventDefault(); pressKey(key); }
    };
    const timer = setInterval(() => {
        if (!$("kc-cash")) return clearInterval(timer);
        if (perSecond > 0) { cash += perSecond * haloMultiplier(); render(); }
    }, 1000);
    render();
}

function loadSkyboundShowdown(st) {
    const levelNames = [
        "First Hop", "Cloudberry Crossing", "Bounce Garden", "The Wobbly Works", "Sparky Skyway",
        "Puddlejump Plaza", "Mushroom Moonwalk", "Windmill Heights", "Crate Escape", "Thunderhead Thunderdome",
        "Sunbeam Steps", "The Upside-Up", "Marshmallow Mesa", "Gusty Gulch", "Static Summit",
        "Bubblegum Bridges", "Treetop Tangle", "Clockwork Clouds", "The Great Gap", "Lightning Lookout",
        "Crumble Canyon", "Breezy Boardwalk", "Pancake Peaks", "The Tilted Terrace", "Stormbell Spire",
        "Jellybean Junction", "Rocket Rooftops", "Floaty Fortress", "The Zigzag Zone", "Volt Vortex",
        "Frosting Falls", "Kite String Kingdom", "The Pinball Platforms", "Highwire Hideaway", "Thunder Drum Ridge",
        "Acorn Airspace", "The Moving Day", "Cloud Castle Chaos", "Skybridge Switchback", "Neon Nimbus",
        "The Last Leap", "Prism Peak", "Whirligig World", "The Long Way Up", "Tempest Towers",
        "Starfruit Station", "The Bumper Bowl", "Rainbow Runaround", "Final Flight Deck", "Champion's Cloudscape"
    ];
    const worlds = ["Puffy Park", "Gustgarden", "Copper Cloudworks", "Bubbletop Bay", "Thunder Orchard", "Frosting Falls", "Kitewind Kingdom", "Neon Nimbus", "Prism Peaks", "The High Sky"];
    const modifiers = ["Warm-up: get comfortable with the platforms.", "Bouncy arena: lighter gravity means floatier jumps.", "Gusty arena: a crosswind nudges everyone midair.", "Quickstep arena: rivals move a little faster.", "Spark arena: watch out for the roaming zap orb!"];
    const layouts = [
        [{ x: 170, y: 330, w: 190 }, { x: 540, y: 330, w: 190 }],
        [{ x: 85, y: 350, w: 180 }, { x: 360, y: 285, w: 180 }, { x: 635, y: 350, w: 180 }],
        [{ x: 110, y: 300, w: 190 }, { x: 600, y: 300, w: 190 }],
        [{ x: 215, y: 350, w: 165 }, { x: 520, y: 275, w: 165 }],
        [{ x: 75, y: 365, w: 145 }, { x: 285, y: 310, w: 145 }, { x: 500, y: 310, w: 145 }, { x: 710, y: 365, w: 120 }],
        [{ x: 85, y: 335, w: 120 }, { x: 250, y: 270, w: 155 }, { x: 470, y: 345, w: 130 }, { x: 690, y: 290, w: 135 }],
        [{ x: 60, y: 300, w: 180 }, { x: 360, y: 365, w: 175 }, { x: 650, y: 285, w: 190 }],
        [{ x: 110, y: 370, w: 120 }, { x: 295, y: 325, w: 115 }, { x: 490, y: 280, w: 130 }, { x: 700, y: 340, w: 130 }],
        [{ x: 55, y: 345, w: 235 }, { x: 405, y: 290, w: 135 }, { x: 610, y: 360, w: 230 }],
        [{ x: 95, y: 285, w: 145 }, { x: 310, y: 350, w: 125 }, { x: 500, y: 315, w: 150 }, { x: 710, y: 270, w: 115 }],
        [{ x: 70, y: 365, w: 190 }, { x: 365, y: 300, w: 170 }, { x: 635, y: 365, w: 195 }],
        [{ x: 120, y: 325, w: 125 }, { x: 300, y: 275, w: 125 }, { x: 475, y: 345, w: 125 }, { x: 655, y: 295, w: 125 }]
    ];
    const themes = [
        ["#172554", "#312e81", "#38bdf8"], ["#052e2b", "#166534", "#4ade80"],
        ["#3b0764", "#581c87", "#c084fc"], ["#431407", "#9a3412", "#fdba74"],
        ["#172033", "#334155", "#facc15"], ["#164e63", "#155e75", "#67e8f9"],
        ["#365314", "#3f6212", "#bef264"], ["#312e81", "#4338ca", "#a5b4fc"],
        ["#4a044e", "#86198f", "#f0abfc"], ["#0f172a", "#1e3a8a", "#fda4af"]
    ];
    let level = 1, unlocked = 1;
    try {
        const saved = Number(localStorage.getItem("skybound-level"));
        if (Number.isFinite(saved)) unlocked = Math.max(1, Math.min(50, saved));
        level = unlocked;
    } catch (_) {}
    const characters = [
        { id: "sky-rider", name: "Sky Rider", unlockAt: 1, color: "#38bdf8", accent: "#bae6fd", power: 1, speed: 4.3 },
        { id: "cloud-fox", name: "Cloud Fox", unlockAt: 2, color: "#fb923c", accent: "#fed7aa", power: 1.12, speed: 4.7 },
        { id: "moss-knight", name: "Moss Knight", unlockAt: 4, color: "#4ade80", accent: "#bbf7d0", power: 1.3, speed: 3.8 },
        { id: "star-spark", name: "Star Spark", unlockAt: 7, color: "#c084fc", accent: "#e9d5ff", power: 1.08, speed: 5.1 },
        { id: "ember-owl", name: "Ember Owl", unlockAt: 11, color: "#f87171", accent: "#fecaca", power: 1.45, speed: 3.9 },
        { id: "tide-jumper", name: "Tide Jumper", unlockAt: 16, color: "#2dd4bf", accent: "#ccfbf1", power: 1.2, speed: 4.6 }
    ];
    const weapons = [
        { id: "gloves", name: "Training Gloves", icon: "🥊", cost: 0, damage: 0, reach: 0, cooldown: 0.48, special: 1.55, desc: "Quick, dependable close-range strikes." },
        { id: "comet", name: "Comet Staff", icon: "☄️", cost: 180, damage: 5, reach: 30, cooldown: 0.72, special: 1.7, desc: "Long reach and a sweeping burst." },
        { id: "boomerang", name: "Boomerang Blade", icon: "🪃", cost: 320, damage: 3, reach: 48, cooldown: 0.9, special: 1.85, desc: "Huge range, but slower to throw." },
        { id: "thunder", name: "Thunder Gauntlet", icon: "⚡", cost: 520, damage: 9, reach: 8, cooldown: 0.82, special: 1.9, desc: "A heavy punch with a shocking launch." },
        { id: "meteor", name: "Meteor Hammer", icon: "🔨", cost: 780, damage: 14, reach: 22, cooldown: 1.08, special: 2.05, desc: "Slow, mighty hits that send rivals flying." },
        { id: "nova", name: "Nova Launcher", icon: "🌟", cost: 1100, damage: 7, reach: 60, cooldown: 1.15, special: 2.2, desc: "A sky-wide burst. Make every shot count." }
    ];
    let coins = 100, ownedWeapons = ["gloves"], equippedWeapons = ["gloves"], selectedSlot = 0, selectedCharacterId = "sky-rider";
    try {
        const saved = JSON.parse(localStorage.getItem("skybound-progress") || "{}");
        if (Number.isFinite(Number(saved.coins))) coins = Math.max(0, Number(saved.coins));
        if (Array.isArray(saved.ownedWeapons)) ownedWeapons = ["gloves", ...saved.ownedWeapons.filter(id => weapons.some(weapon => weapon.id === id))].filter((id, index, list) => list.indexOf(id) === index);
        else {
            const legacyLevel = Math.max(0, Math.min(weapons.length - 1, Number(saved.weaponLevel) || 0));
            ownedWeapons = weapons.slice(0, legacyLevel + 1).map(weapon => weapon.id);
        }
        if (Array.isArray(saved.equippedWeapons)) equippedWeapons = saved.equippedWeapons.filter(id => ownedWeapons.includes(id));
        if (!equippedWeapons.length) equippedWeapons = ["gloves"];
        if (characters.some(character => character.id === saved.characterId && character.unlockAt <= unlocked)) selectedCharacterId = saved.characterId;
    } catch (_) {}
    const saveProgress = () => {
        try {
            localStorage.setItem("skybound-level", String(unlocked));
            localStorage.setItem("skybound-progress", JSON.stringify({ coins, ownedWeapons, equippedWeapons, characterId: selectedCharacterId }));
        } catch (_) {}
    };

    st.innerHTML = '<div class="skybound-game">' +
        '<div class="skybound-heading"><div><span class="eyebrow">50 ORIGINAL ARENAS · ONE BIG SKY</span><h2>Skybound Showdown</h2><p class="muted-text">Battle with health, upgrade your gear, and unlock a crew of original champions.</p></div><div class="skybound-level"><span>ARENA</span><strong id="sky-level">01 / 50</strong></div></div>' +
        '<div class="skybound-hud"><div><span>YOU · <b id="sky-player-name">Sky Rider</b></span><strong id="sky-player-stock">♥ ♥ ♥</strong><div class="sky-health"><i id="sky-player-health"></i></div><small id="sky-player-hp">100 / 100 HP</small><small id="sky-player-damage">0% launch</small></div><div class="skybound-stage-name"><strong id="sky-name"></strong><small id="sky-modifier"></small></div><div><span>RIVAL</span><strong id="sky-rival-stock">♥ ♥ ♥</strong><div class="sky-health"><i id="sky-rival-health"></i></div><small id="sky-rival-hp">100 / 100 HP</small><small id="sky-rival-damage">0% launch</small></div></div>' +
        '<canvas id="sky-canvas" width="900" height="500" aria-label="Skybound Showdown platform fighting arena"></canvas>' +
        '<div class="skybound-controls"><span><kbd>A</kbd> <kbd>D</kbd> move</span><span><kbd>W</kbd> / <kbd>↑</kbd> jump</span><span><kbd>J</kbd> strike</span><span><kbd>K</kbd> burst</span><span><kbd>Q</kbd> / <kbd>E</kbd> switch weapons</span></div>' +
        '<div class="skybound-touch" aria-label="Touch controls"><button type="button" data-sky-key="left">◀</button><button type="button" data-sky-key="right">▶</button><button type="button" data-sky-key="jump">JUMP</button><button type="button" data-sky-key="attack">STRIKE</button><button type="button" data-sky-key="special">BURST</button></div>' +
        '<section class="skybound-loadout"><div><h3>Champions</h3><p>Win arenas to recruit new fighters. Each new champion adds a weapon slot!</p><div class="sky-roster" id="sky-roster"></div></div><div class="sky-weapon-shop"><h3>Weapon lab</h3><p>Equip a weapon in the selected slot. Weapons have different reach, power, and cooldowns.</p><strong id="sky-coins">100 credits</strong><div id="sky-weapon-slots" class="sky-roster"></div><small id="sky-weapon-ready">Weapon ready</small><div id="sky-weapon-store"></div></div></section>' +
        '<div class="skybound-result" id="sky-result" hidden><strong id="sky-result-title"></strong><span id="sky-result-copy"></span><button class="btn-primary" id="sky-action" type="button"></button></div>' +
        '<p class="skybound-tip">Drain the rival’s health to take a stock. Knock them off the arena to launch them out!</p></div>';

    const canvas = $("sky-canvas"), ctx = canvas.getContext("2d");
    const held = { left: false, right: false, jump: false };
    let player, rival, roundOver = false, resultWon = false, lastTime = 0, elapsed = 0, hazardCooldown = 0;
    let platforms = [], theme = themes[0], arenaName = "", modifier = "", rivalStyle = null, frameId;
    const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
    const selectedCharacter = () => characters.find(character => character.id === selectedCharacterId) || characters[0];
    const weaponById = id => weapons.find(weapon => weapon.id === id) || weapons[0];
    const slotCount = () => characters.filter(character => character.unlockAt <= unlocked).length;
    const renderLoadout = () => {
        $("sky-roster").innerHTML = characters.map(character => {
            const open = character.unlockAt <= unlocked;
            const active = character.id === selectedCharacterId;
            return '<button type="button" class="sky-roster-card' + (active ? ' selected' : '') + '" data-character="' + character.id + '" ' + (!open || (!roundOver && !active) ? 'disabled' : '') + '><b style="color:' + character.color + '">' + (open ? character.name : '???') + '</b><small>' + (open ? (active ? 'Selected' : 'Select') : 'Unlock at arena ' + String(character.unlockAt).padStart(2, '0')) + '</small></button>';
        }).join("");
        $("sky-roster").querySelectorAll("[data-character]").forEach(button => button.onclick = () => {
            if (button.disabled) return;
            selectedCharacterId = button.dataset.character;
            saveProgress(); renderLoadout();
            if (roundOver) startRound();
        });
        while (equippedWeapons.length < slotCount()) equippedWeapons.push(null);
        equippedWeapons = equippedWeapons.slice(0, slotCount());
        if (!equippedWeapons[0]) equippedWeapons[0] = "gloves";
        if (selectedSlot >= slotCount()) selectedSlot = 0;
        $("sky-coins").textContent = coins.toLocaleString() + " credits";
        $("sky-weapon-slots").innerHTML = equippedWeapons.map((id, index) => {
            const weapon = id ? weaponById(id) : null;
            return '<button type="button" class="sky-roster-card' + (index === selectedSlot ? ' selected' : '') + '" data-slot="' + index + '"><b>' + (weapon ? weapon.icon + ' ' + weapon.name : '＋ Empty slot') + '</b><small>' + (index === selectedSlot ? 'Active · ' : 'Select · ') + (weapon ? weapon.cooldown.toFixed(1) + 's cooldown' : 'choose a weapon below') + '</small></button>';
        }).join("");
        $("sky-weapon-slots").querySelectorAll("[data-slot]").forEach(button => button.onclick = () => {
            selectedSlot = Number(button.dataset.slot); renderLoadout();
        });
        $("sky-weapon-store").innerHTML = weapons.map(weapon => {
            const owned = ownedWeapons.includes(weapon.id);
            const equippedHere = equippedWeapons[selectedSlot] === weapon.id;
            const label = equippedHere ? 'Equipped in this slot' : owned ? 'Equip in selected slot' : 'Buy · ' + weapon.cost.toLocaleString() + ' credits';
            return '<div class="sky-weapon-item"><span>' + weapon.icon + ' <b>' + weapon.name + '</b><small>' + weapon.desc + ' · +' + weapon.damage + ' damage · ' + weapon.reach + ' reach · ' + weapon.cooldown.toFixed(1) + 's cooldown</small></span><button type="button" class="btn-secondary small-btn" data-weapon="' + weapon.id + '" ' + (equippedHere || (!owned && coins < weapon.cost) ? 'disabled' : '') + '>' + label + '</button></div>';
        }).join("");
        $("sky-weapon-store").querySelectorAll("[data-weapon]").forEach(button => button.onclick = () => {
            const weapon = weaponById(button.dataset.weapon);
            if (!ownedWeapons.includes(weapon.id)) {
                if (coins < weapon.cost) return;
                coins -= weapon.cost; ownedWeapons.push(weapon.id);
            }
            equippedWeapons[selectedSlot] = weapon.id;
            saveProgress(); renderLoadout();
        });
        $("sky-weapon-ready").textContent = player && player.attackCooldown > 0 ? weaponById(equippedWeapons[selectedSlot]).name + ' recharging · ' + player.attackCooldown.toFixed(1) + 's' : 'Active weapon ready · press Q / E to switch slots';
        saveProgress();
    };
    const makeFighter = (x, color, accent, maxHealth = 100) => ({ x, y: 350, vx: 0, vy: 0, w: 34, h: 48, color, accent, damage: 0, health: maxHealth, maxHealth, stocks: 3, facing: x < 450 ? 1 : -1, attack: 0, attackCooldown: 0, attackHit: false, invulnerable: 0, grounded: false });

    function setArena() {
        const index = level - 1, world = Math.floor(index / 5), variation = index % 5;
        const rivalStyles = [
            { name: "Cloud Sprinter", speed: 2.0, range: 100, cooldown: 1.3 },
            { name: "Patient Counter", speed: 1.35, range: 120, cooldown: 1.75 },
            { name: "Brawler", speed: 2.25, range: 112, cooldown: 1.05 },
            { name: "High Jumper", speed: 1.65, range: 105, cooldown: 1.45 },
            { name: "Long-Range Ace", speed: 1.5, range: 145, cooldown: 1.6 }
        ];
        rivalStyle = rivalStyles[Math.floor(index / 2) % rivalStyles.length];
        arenaName = levelNames[index];
        modifier = modifiers[variation] + " Rival style: " + rivalStyle.name + ".";
        const baseLayout = layouts[(index * 7 + world * 3) % layouts.length];
        platforms = baseLayout.map((platform, platformIndex) => ({
            ...platform,
            x: clamp(platform.x + ((index * 37 + platformIndex * 53) % 61) - 30, 20, 880 - platform.w),
            y: clamp(platform.y + ((index * 13 + platformIndex * 17) % 35) - 17, 245, 385)
        }));
        theme = themes[world];
        $("sky-level").textContent = String(level).padStart(2, "0") + " / 50";
        $("sky-name").textContent = arenaName;
        $("sky-modifier").textContent = modifier;
        $("active-game-tag").textContent = "ARENA " + String(level).padStart(2, "0") + " / 50";
    }

    function startRound() {
        setArena();
        const character = selectedCharacter();
        player = makeFighter(265, character.color, character.accent, 100);
        player.speed = character.speed;
        player.power = character.power;
        rival = makeFighter(635, "#fb7185", "#fecdd3", 90 + Math.min(40, (level - 1) * 2));
        rival.speed = rivalStyle.speed;
        rival.attackRange = rivalStyle.range;
        rival.attackRate = rivalStyle.cooldown;
        roundOver = false;
        elapsed = 0;
        hazardCooldown = 0;
        $("sky-result").hidden = true;
        $("sky-player-name").textContent = character.name;
        renderLoadout();
        updateHud();
    }

    function updateHud() {
        if (!player || !rival) return;
        $("sky-player-stock").textContent = "♥ ".repeat(player.stocks).trim() || "OUT";
        $("sky-rival-stock").textContent = "♥ ".repeat(rival.stocks).trim() || "OUT";
        $("sky-weapon-ready").textContent = player.attackCooldown > 0 ? weaponById(equippedWeapons[selectedSlot]).name + ' recharging · ' + player.attackCooldown.toFixed(1) + 's' : weaponById(equippedWeapons[selectedSlot]).name + ' ready · press Q / E to switch';
        $("sky-player-damage").textContent = Math.floor(player.damage) + "% launch";
        $("sky-rival-damage").textContent = Math.floor(rival.damage) + "% launch";
        $("sky-player-hp").textContent = Math.ceil(player.health) + " / " + player.maxHealth + " HP";
        $("sky-rival-hp").textContent = Math.ceil(rival.health) + " / " + rival.maxHealth + " HP";
        $("sky-player-health").style.width = clamp(player.health / player.maxHealth * 100, 0, 100) + "%";
        $("sky-rival-health").style.width = clamp(rival.health / rival.maxHealth * 100, 0, 100) + "%";
        $("sky-player-health").style.background = player.health <= 30 ? "#ef4444" : "#38bdf8";
        $("sky-rival-health").style.background = rival.health <= 30 ? "#ef4444" : "#fb7185";
    }

    function finishRound(won) {
        if (roundOver) return;
        roundOver = true;
        resultWon = won;
        if (won) {
            const reward = 100 + level * 25;
            coins += reward;
            if (level < 50) unlocked = Math.max(unlocked, level + 1);
            saveProgress();
            $("sky-result-copy").textContent = level === 50 ? "You are the champion of the clouds! Earned " + reward + " credits." : arenaName + " cleared! +" + reward + " credits. Arena " + (level + 1) + " is ready.";
        } else {
            $("sky-result-copy").textContent = "Every sky champ takes a tumble. Give this arena another go.";
        }
        $("sky-result-title").textContent = won ? (level === 50 ? "50 arenas conquered! ✨" : "Rival defeated! ✨") : "Back on your feet!";
        $("sky-action").textContent = won ? (level === 50 ? "Play from arena 1" : "Next arena →") : "Retry arena";
        $("sky-result").hidden = false;
        renderLoadout();
    }

    function loseStock(fighter, isPlayer) {
        fighter.stocks--;
        if (fighter.stocks <= 0) { finishRound(!isPlayer); return; }
        fighter.x = isPlayer ? 265 : 635; fighter.y = 300; fighter.vx = 0; fighter.vy = 0;
        fighter.damage = 0; fighter.health = fighter.maxHealth; fighter.invulnerable = 1.4;
        updateHud();
    }

    function attack(attacker, defender, power) {
        if (attacker.attackCooldown > 0 || roundOver) return;
        const isPlayer = attacker === player;
        const weapon = isPlayer ? weaponById(equippedWeapons[selectedSlot]) : weapons[0];
        attacker.attack = power === 1 ? 0.25 : 0.38;
        attacker.attackCooldown = isPlayer ? weapon.cooldown * (power === 1 ? 1 : weapon.special) : Math.max(0.85, (attacker.attackRate || 1.55) - level * 0.008);
        attacker.attackHit = false;
        attacker.attackPower = power;
        const reach = (power === 1 ? 96 : 132) + weapon.reach;
        if (defender.invulnerable > 0 || Math.abs(attacker.x - defender.x) >= reach || Math.abs((attacker.y + attacker.h / 2) - (defender.y + defender.h / 2)) >= 82) return;
        attacker.attackHit = true;
        const rawDamage = isPlayer ? (power === 1 ? 22 : 34) + weapon.damage : (power === 1 ? 8 : 13);
        const damage = rawDamage * (isPlayer ? attacker.power : 1);
        defender.health = Math.max(0, defender.health - damage);
        defender.damage += isPlayer ? 12 : 7;
        const direction = attacker.x <= defender.x ? 1 : -1;
        const force = (power === 1 ? 4.4 : 6.5) + defender.damage * 0.055 + (isPlayer ? weapon.damage * 0.035 : 0);
        defender.vx = direction * force;
        defender.vy = -force * (power === 1 ? 0.62 : 0.78);
        defender.grounded = false;
        if (defender.health <= 0) loseStock(defender, defender === player);
    }

    function moveFighter(f, dt, isPlayer) {
        const direction = isPlayer ? (Number(held.right) - Number(held.left)) : 0;
        const levelBoost = Math.min(1.15, (level - 1) * 0.018);
        let target = 0;
        if (isPlayer) target = direction * (f.speed || 4.3);
        else {
            const delta = player.x - f.x;
            const distance = Math.abs(delta);
            target = distance > 58 ? Math.sign(delta) * ((f.speed || 1.7) + levelBoost) : 0;
            if (player.y + 18 < f.y && f.grounded && Math.random() < dt * (1.1 + levelBoost * 0.35)) f.vy = -10.7;
            if (distance < (f.attackRange || 104) && Math.abs(player.y - f.y) < 76) {
                f.attackCooldown -= dt;
                if (f.attackCooldown <= 0) attack(f, player, level > 32 && Math.random() < 0.28 ? 2 : 1);
            }
        }
        if (isPlayer && f.attackCooldown > 0) f.attackCooldown = Math.max(0, f.attackCooldown - dt);
        f.vx += (target - f.vx) * Math.min(1, dt * (isPlayer ? 14 : 7));
        f.vy += (level % 5 === 1 ? 0.38 : 0.55) * 60 * dt;
        if (level % 5 === 2 && !f.grounded) f.vx += (f.x < 450 ? 0.025 : -0.025) * dt * 60;
        f.x += f.vx * dt * 60;
        f.y += f.vy * dt * 60;
        f.grounded = false;
        const priorBottom = f.y + f.h - f.vy * dt * 60;
        if (f.vy >= 0) {
            if (priorBottom <= 430 && f.y + f.h >= 430) { f.y = 430 - f.h; f.vy = 0; f.grounded = true; }
            platforms.forEach(p => {
                if (priorBottom <= p.y && f.y + f.h >= p.y && f.x + f.w > p.x && f.x < p.x + p.w) {
                    f.y = p.y - f.h; f.vy = 0; f.grounded = true;
                }
            });
        }
        if (f.grounded) f.vx *= 0.8;
        f.facing = isPlayer ? (rival.x > f.x ? 1 : -1) : (player.x > f.x ? 1 : -1);
        f.attack = Math.max(0, f.attack - dt);
        f.invulnerable = Math.max(0, f.invulnerable - dt);
        if (f.x < -55 || f.x > 920 || f.y > 575 || f.y < -180) loseStock(f, isPlayer);
    }

    function drawFighter(f) {
        ctx.save();
        ctx.translate(f.x + f.w / 2, f.y + f.h / 2);
        ctx.scale(f.facing, 1);
        ctx.globalAlpha = f.invulnerable > 0 && Math.floor(elapsed * 12) % 2 === 0 ? 0.48 : 1;
        ctx.fillStyle = f.color;
        ctx.beginPath(); ctx.roundRect(-f.w / 2, -f.h / 2 + 9, f.w, f.h - 10, 11); ctx.fill();
        ctx.fillStyle = f.accent;
        ctx.beginPath(); ctx.arc(0, -f.h / 2 + 8, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111827";
        ctx.beginPath(); ctx.arc(4, -f.h / 2 + 7, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = f.accent;
        ctx.fillRect(-f.w / 2 - 5, 3, 9, 9);
        if (f.attack > 0) {
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = f.attackPower === 2 ? "#fde68a" : f.accent;
            ctx.beginPath(); ctx.ellipse(32, 1, f.attackPower === 2 ? 39 : 31, f.attackPower === 2 ? 25 : 19, 0, -0.9, 0.9); ctx.fill();
        }
        ctx.restore();
    }

    function draw() {
        const sky = ctx.createLinearGradient(0, 0, 0, 500);
        sky.addColorStop(0, theme[0]); sky.addColorStop(1, theme[1]);
        ctx.fillStyle = sky; ctx.fillRect(0, 0, 900, 500);
        ctx.globalAlpha = 0.45;
        for (let i = 0; i < 28; i++) {
            const x = (i * 137 + 38) % 900, y = (i * 79 + 24) % 330;
            ctx.fillStyle = i % 3 === 0 ? theme[2] : "#ffffff";
            ctx.beginPath(); ctx.arc(x, y, i % 4 === 0 ? 2.2 : 1.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(255,255,255,.08)";
        ctx.beginPath(); ctx.ellipse(170, 150, 90, 18, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(690, 205, 120, 20, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(10,15,30,.78)"; ctx.fillRect(0, 430, 900, 70);
        ctx.fillStyle = theme[2]; ctx.fillRect(0, 430, 900, 5);
        platforms.forEach(p => {
            ctx.fillStyle = "rgba(7,12,27,.85)"; ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, 15, 7); ctx.fill();
            ctx.fillStyle = theme[2]; ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, 5, 4); ctx.fill();
        });
        if (level % 5 === 0) {
            const hx = 450 + Math.sin(elapsed * 1.5) * 215, hy = 240 + Math.sin(elapsed * 2.2) * 48;
            ctx.fillStyle = "rgba(250,204,21,.18)"; ctx.beginPath(); ctx.arc(hx, hy, 30, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(hx, hy, 12, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#fff7ed"; ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center"; ctx.fillText("✦", hx, hy + 6);
            if (hazardCooldown <= 0) {
                [player, rival].forEach(f => {
                    if (Math.hypot(f.x + f.w / 2 - hx, f.y + f.h / 2 - hy) < 34 && f.invulnerable <= 0) {
                        f.damage += 9; f.vx += f.x < hx ? -5 : 5; f.vy = -5; f.grounded = false; f.invulnerable = 0.7; hazardCooldown = 0.55;
                    }
                });
            }
        }
        if (player) drawFighter(player);
        if (rival) drawFighter(rival);
        if (roundOver) {
            ctx.fillStyle = "rgba(5,8,20,.35)"; ctx.fillRect(0, 0, 900, 500);
        }
    }

    function gameLoop(now) {
        if (!canvas.isConnected) {
            window.onkeydown = null; window.onkeyup = null;
            document.querySelectorAll(".skybound-touch button").forEach(button => { button.onpointerdown = null; button.onpointerup = null; button.onpointercancel = null; });
            return;
        }
        const dt = lastTime ? Math.min(0.032, (now - lastTime) / 1000) : 0.016;
        lastTime = now; elapsed += dt; hazardCooldown = Math.max(0, hazardCooldown - dt);
        if (!roundOver) {
            if (held.jump && player.grounded) { player.vy = -11.6; player.grounded = false; held.jump = false; }
            moveFighter(player, dt, true);
            if (player.attackQueued) { attack(player, rival, 1); player.attackQueued = false; }
            if (player.specialQueued) { attack(player, rival, 2); player.specialQueued = false; }
            moveFighter(rival, dt, false);
            updateHud();
        }
        draw();
        frameId = requestAnimationFrame(gameLoop);
    }

    renderLoadout();
    const keyAction = key => ({ a: "left", arrowleft: "left", d: "right", arrowright: "right", w: "jump", arrowup: "jump", " ": "jump", j: "attack", k: "special", q: "previous-weapon", e: "next-weapon" }[key]);
    window.onkeydown = event => {
        const key = event.key.toLowerCase(), action = keyAction(key);
        if (!action || roundOver) return;
        event.preventDefault();
        if (action === "left" || action === "right") held[action] = true;
        else if (action === "jump") held.jump = true;
        else if (action === "attack" && !event.repeat) player.attackQueued = true;
        else if (action === "special" && !event.repeat) player.specialQueued = true;
        else if ((action === "next-weapon" || action === "previous-weapon") && !event.repeat) {
            selectedSlot = (selectedSlot + (action === "next-weapon" ? 1 : slotCount() - 1)) % slotCount();
            renderLoadout();
        }
    };
    window.onkeyup = event => {
        const action = keyAction(event.key.toLowerCase());
        if (action === "left" || action === "right") held[action] = false;
        if (action === "jump") held.jump = false;
    };
    document.querySelectorAll(".skybound-touch button").forEach(button => {
        const action = button.dataset.skyKey;
        button.onpointerdown = event => {
            event.preventDefault();
            if (roundOver) return;
            if (action === "left" || action === "right") held[action] = true;
            else if (action === "jump") held.jump = true;
            else if (action === "attack") player.attackQueued = true;
            else if (action === "special") player.specialQueued = true;
        };
        button.onpointerup = button.onpointercancel = () => {
            if (action === "left" || action === "right") held[action] = false;
            if (action === "jump") held.jump = false;
        };
    });
    $("sky-action").onclick = () => {
        if (!resultWon) startRound();
        else if (level >= 50) { level = 1; startRound(); }
        else { level++; startRound(); }
    };
    startRound();
    frameId = requestAnimationFrame(gameLoop);
}

function loadMetroLanes(st) {
    st.innerHTML = '<div class="metro-game"><header class="metro-heading"><div><span class="eyebrow">DODGE THE RUSH</span><h2>Metro Lanes</h2><p class="muted-text">Switch lanes, jump barriers, slide under signs, and grab tokens. How far can you run?</p></div><div class="metro-stats"><span>DISTANCE <b id="metro-distance">0 m</b></span><span>TOKENS <b id="metro-coins">0</b></span><span>BEST <b id="metro-best">0 m</b></span></div></header><canvas id="metro-canvas" width="720" height="440" aria-label="Metro Lanes endless runner"></canvas><div class="metro-controls"><span><kbd>←</kbd> <kbd>→</kbd> change lane</span><span><kbd>↑</kbd> / <kbd>Space</kbd> jump</span><span><kbd>↓</kbd> slide</span></div><div class="metro-touch"><button type="button" data-metro="left">◀</button><button type="button" data-metro="jump">JUMP</button><button type="button" data-metro="slide">SLIDE</button><button type="button" data-metro="right">▶</button></div><div class="metro-message" id="metro-message" hidden><strong id="metro-message-title"></strong><span id="metro-message-copy"></span><button class="btn-primary" id="metro-restart" type="button">Run again</button></div></div>';
    const canvas = $("metro-canvas"), ctx = canvas.getContext("2d");
    const laneX = [240, 360, 480];
    let lane = 1, objects = [], distance = 0, coins = 0, speed = 250, spawnTimer = 0, lastTime = 0, running = true, jumpTime = 0, slideTime = 0, stripeOffset = 0, raf;
    let best = 0;
    try { best = Number(localStorage.getItem("metro-lanes-best")) || 0; } catch (_) {}
    $("metro-best").textContent = best + " m";

    const spawnWave = () => {
        const typeRoll = Math.random();
        const type = typeRoll < 0.44 ? "barrier" : typeRoll < 0.78 ? "sign" : "crate";
        const obstacleLane = Math.floor(Math.random() * 3);
        objects.push({ lane: obstacleLane, y: -35, type, hit: false });
        if (Math.random() < 0.72) {
            const coinLane = (obstacleLane + 1 + Math.floor(Math.random() * 2)) % 3;
            for (let i = 0; i < 3; i++) objects.push({ lane: coinLane, y: -100 - i * 42, type: "coin", hit: false });
        }
    };
    const endRun = () => {
        running = false;
        const score = Math.floor(distance);
        best = Math.max(best, score);
        try { localStorage.setItem("metro-lanes-best", String(best)); } catch (_) {}
        $("metro-best").textContent = best + " m";
        $("metro-message-title").textContent = "Run over!";
        $("metro-message-copy").textContent = "You covered " + score + " m and collected " + coins + " tokens.";
        $("metro-message").hidden = false;
    };
    const restart = () => {
        lane = 1; objects = []; distance = 0; coins = 0; speed = 250; spawnTimer = 0.4; jumpTime = 0; slideTime = 0; lastTime = 0; running = true;
        $("metro-message").hidden = true;
        $("metro-distance").textContent = "0 m";
        $("metro-coins").textContent = "0";
    };
    const act = action => {
        if (!running) return;
        if (action === "left") lane = Math.max(0, lane - 1);
        if (action === "right") lane = Math.min(2, lane + 1);
        if (action === "jump" && jumpTime <= 0 && slideTime <= 0) jumpTime = 0.72;
        if (action === "slide" && jumpTime <= 0) slideTime = 0.62;
    };
    const keyHandler = event => {
        const key = event.key.toLowerCase();
        const actions = { arrowleft: "left", a: "left", arrowright: "right", d: "right", arrowup: "jump", w: "jump", " ": "jump", arrowdown: "slide", s: "slide" };
        if (actions[key]) { event.preventDefault(); if (!event.repeat) act(actions[key]); }
    };
    window.onkeydown = keyHandler;
    document.querySelectorAll(".metro-touch button").forEach(button => button.onclick = () => act(button.dataset.metro));
    $("metro-restart").onclick = restart;

    const draw = () => {
        const w = canvas.width, h = canvas.height;
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, "#10182b"); bg.addColorStop(1, "#172033");
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#20283a"; ctx.fillRect(0, 0, 176, h); ctx.fillRect(544, 0, 176, h);
        ctx.fillStyle = "#30394c"; ctx.fillRect(180, 0, 360, h);
        ctx.strokeStyle = "rgba(226,232,240,.2)"; ctx.lineWidth = 3; ctx.setLineDash([24, 22]); ctx.lineDashOffset = stripeOffset;
        [300, 420].forEach(x => { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }); ctx.setLineDash([]);
        ctx.fillStyle = "#facc15"; ctx.fillRect(182, 0, 4, h); ctx.fillRect(534, 0, 4, h);
        ctx.fillStyle = "rgba(148,163,184,.16)";
        for (let i = 0; i < 7; i++) { const y = (i * 82 + stripeOffset * 1.7) % h; ctx.fillRect(25 + (i % 2) * 75, y, 48, 18); ctx.fillRect(575 + (i % 2) * 70, y, 50, 18); }
        ctx.fillStyle = "#94a3b8"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center"; ctx.fillText("METRO EXPRESS", 360, 28);
        objects.forEach(obj => {
            const x = laneX[obj.lane], y = obj.y;
            if (obj.type === "coin") {
                ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = "#fff7cc"; ctx.font = "bold 13px sans-serif"; ctx.fillText("$", x, y + 5);
            } else if (obj.type === "barrier") {
                ctx.fillStyle = "#fb7185"; ctx.fillRect(x - 35, y - 18, 70, 36); ctx.fillStyle = "#ffe4e6"; ctx.fillRect(x - 27, y - 11, 54, 5); ctx.fillRect(x - 27, y + 2, 54, 5);
            } else if (obj.type === "sign") {
                ctx.fillStyle = "#f59e0b"; ctx.fillRect(x - 37, y - 28, 74, 16); ctx.fillRect(x - 32, y - 12, 5, 36); ctx.fillRect(x + 27, y - 12, 5, 36);
            } else {
                ctx.fillStyle = "#c084fc"; ctx.fillRect(x - 30, y - 25, 60, 46); ctx.fillStyle = "#e9d5ff"; ctx.fillRect(x - 22, y - 17, 44, 5);
            }
        });
        const py = 365 - (jumpTime > 0 ? Math.sin((0.72 - jumpTime) / 0.72 * Math.PI) * 78 : 0);
        ctx.save(); ctx.translate(laneX[lane], py);
        ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(0, 27, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.roundRect(-18, slideTime > 0 ? 2 : -29, 36, slideTime > 0 ? 27 : 52, 10); ctx.fill();
        ctx.fillStyle = "#bae6fd"; ctx.beginPath(); ctx.arc(0, slideTime > 0 ? 1 : -25, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.arc(4, slideTime > 0 ? 0 : -26, 2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    };
    const loop = now => {
        if (!canvas.isConnected || $("active-game-view").style.display === "none") {
            if (window.onkeydown === keyHandler) window.onkeydown = null;
            return;
        }
        const dt = lastTime ? Math.min(0.04, (now - lastTime) / 1000) : 0.016;
        lastTime = now;
        if (running) {
            distance += dt * speed / 12; speed = Math.min(520, speed + dt * 4.1); stripeOffset = (stripeOffset + speed * dt * 0.12) % 46;
            jumpTime = Math.max(0, jumpTime - dt); slideTime = Math.max(0, slideTime - dt);
            spawnTimer -= dt;
            if (spawnTimer <= 0) { spawnWave(); spawnTimer = Math.max(0.48, 0.94 - distance / 2500) + Math.random() * 0.2; }
            objects.forEach(obj => {
                obj.y += speed * dt;
                if (obj.type === "coin" && !obj.hit && obj.lane === lane && obj.y > 330 && obj.y < 395) { obj.hit = true; coins++; $("metro-coins").textContent = coins; }
                if (obj.type !== "coin" && !obj.hit && obj.lane === lane && obj.y > 330 && obj.y < 393) {
                    const avoided = (obj.type === "barrier" && jumpTime > 0.12) || (obj.type === "sign" && slideTime > 0.12);
                    if (!avoided) { obj.hit = true; endRun(); }
                }
            });
            objects = objects.filter(obj => obj.y < 475 && !obj.hit);
            $("metro-distance").textContent = Math.floor(distance) + " m";
        }
        draw(); raf = requestAnimationFrame(loop);
    };
    restart(); raf = requestAnimationFrame(loop);
}

function loadFoodClicker(st) {
    const foods = [
        { name: "Cookie", art: "🍪", desc: "Warm, chewy, and freshly baked", boost: 1 },
        { name: "Burger", art: "🍔", desc: "Stacked high with big flavor", boost: 1.15 },
        { name: "Cheesecake", art: "🍰", desc: "A creamy slice of luxury", boost: 1.3 },
        { name: "Pizza Slice", art: "🍕", desc: "A perfect cheesy triangle", boost: 1.45 },
        { name: "Donut", art: "🍩", desc: "A sweet little sales machine", boost: 1.6 },
        { name: "Taco", art: "🌮", desc: "A crunchy flavor explosion", boost: 1.8 },
        { name: "Cupcake", art: "🧁", desc: "Frosted fun with extra sparkle", boost: 2 },
        { name: "Sushi", art: "🍣", desc: "The finest bite in town", boost: 2.25 }
    ];
    const upgrades = [
        ["Sprinkle Jar","click",1,15,"✨"],["Paper Napkins","sec",1,25,"🧻"],["Cookie Tray","click",2,55,"🍪"],["Lemonade Stand","sec",3,100,"🍋"],
        ["Secret Recipe","click",5,180,"📖"],["Oven Upgrade","sec",8,320,"🔥"],["Friendly Server","click",9,560,"🧑‍🍳"],["Delivery Bicycle","sec",15,950,"🚲"],
        ["Double Portions","click",18,1600,"🍽️"],["Food Truck","sec",28,2700,"🚚"],["Golden Frosting","click",35,4500,"🌟"],["Market Stall","sec",50,7400,"🏪"],
        ["Pastry Chef","click",65,12000,"👩‍🍳"],["Neon Diner","sec",90,19500,"🍟"],["Mega Mixer","click",120,32000,"🥣"],["Pizza Oven","sec",170,52000,"🍕"],
        ["Chocolate Fountain","click",220,85000,"🍫"],["Catering Crew","sec",300,138000,"🎉"],["Royal Platter","click",400,225000,"👑"],["Dessert Cafe","sec",550,365000,"☕"],
        ["Sugar Rocket","click",750,590000,"🚀"],["Brunch Palace","sec",1000,950000,"🥞"],["Diamond Cutlery","click",1400,1550000,"💎"],["Citywide Kitchens","sec",1900,2500000,"🏙️"],
        ["Infinite Buffet","click",2600,4050000,"🍱"],["Food Critic Buzz","sec",3500,6550000,"⭐"],["Cloud Kitchen","click",4800,10600000,"☁️"],["Flavor Lab","sec",6500,17200000,"🧪"],
        ["Celebrity Chef","click",8800,27900000,"📺"],["Golden Food Truck Fleet","sec",12000,45200000,"🚛"],["Dessert Theme Park","click",16500,73200000,"🎡"],["Global Restaurant Chain","sec",22500,118000000,"🌎"],
        ["Moon Cheese Press","click",31000,191000000,"🌙"],["Underwater Bakery","sec",42000,310000000,"🫧"],["Meteor Spice","click",58000,502000000,"☄️"],["Interstellar Food Court","sec",78000,813000000,"🪐"],
        ["Galaxy-Sized Grill","click",108000,1317000000,"🌌"],["Time-Travel Cookbook","sec",145000,2134000000,"⏳"],["Universe Buffet","click",200000,3457000000,"✨"],["The Infinite Feast","sec",275000,5600000000,"♾️"]
    ].map(([name,type,val,cost,icon]) => ({ name,type,val,cost,baseCost:cost,owned:0,icon }));
    let selected = foods[0], cash = 0, clickPower = 1, income = 0, rebirths = 0, rebirthCost = 100000;
    const fmt = n => Math.floor(n).toLocaleString();
    st.innerHTML =
        '<div class="food-hero"><div class="food-hero-copy"><span class="eyebrow">TINY BITES. HUGE EMPIRE.</span><h2>Food Clicker</h2><p class="muted-text">Pick your favorite food, tap to sell it, and grow a delicious empire.</p></div><div class="food-orbit"><span id="food-big-art">🍪</span><i>✦</i><b>✧</b></div></div>' +
        '<p class="muted-text">Choose a food to start clicking.</p>' +
        '<div class="food-picker" id="food-picker"></div>' +
        '<div class="food-gameplay" id="food-gameplay" hidden>' +
        '<div class="sb-header food-stats"><div class="sb-stat"><span>Cash</span><strong id="food-cash">0</strong></div><div class="sb-stat"><span>Per Serve</span><strong id="food-click">1</strong></div><div class="sb-stat"><span>Kitchen / sec</span><strong id="food-auto">0</strong></div><div class="sb-stat"><span>Rebirths</span><strong id="food-rebirths">0</strong></div>' + haloHud("food-halos") + '</div>' +
                 '<button class="food-serve" id="food-serve"><span class="food-click-orbit"><span class="food-click-art" id="food-serve-art">🍪</span><i class="food-click-spark food-click-spark-one">✦</i><i class="food-click-spark food-click-spark-two">✧</i></span><strong id="food-serve-label">Serve Cookie</strong><small>Tap the food to earn delicious cash!</small></button>' +
        '<div class="food-actions"><button class="halo-rebirth" id="food-rebirth" disabled>✨ Rebirth · Need $100,000</button><span class="food-bonus" id="food-bonus"></span></div>' +
        '<h3 class="food-upgrades-title">40 Kitchen Upgrades <span>— build your food empire</span></h3><div class="upg-grid food-upgrades" id="food-shop"></div></div>';

    const render = () => {
        const multiplier = haloMultiplier() * selected.boost;
        $("food-cash").textContent = "$" + fmt(cash);
        $("food-click").textContent = "$" + fmt(clickPower * multiplier);
        $("food-auto").textContent = "$" + fmt(income * multiplier) + "/s";
        $("food-rebirths").textContent = rebirths;
        $("food-halos").textContent = getHalos();
        $("food-big-art").textContent = selected.art;
        $("food-serve-art").textContent = selected.art;
        $("food-serve-label").textContent = "Serve " + selected.name;
        $("food-bonus").textContent = selected.boost.toFixed(2) + "x food bonus · " + haloMultiplier().toFixed(1) + "x halo bonus";
        $("food-rebirth").disabled = cash < rebirthCost;
        $("food-rebirth").textContent = cash < rebirthCost ? "✨ Rebirth · Need $" + fmt(rebirthCost) : "✨ Rebirth for " + Math.max(1, Math.floor(cash / rebirthCost)) + " Halos";
        $("food-picker").querySelectorAll(".food-choice").forEach(button => button.classList.toggle("selected", button.dataset.food === selected.name));
        $("food-shop").querySelectorAll(".upg-card").forEach((card, index) => card.classList.toggle("can-buy", cash >= upgrades[index].cost));
    };
    const renderShop = () => {
        $("food-shop").innerHTML = upgrades.map((upgrade,index) => '<div class="upg-card ' + (cash >= upgrade.cost ? "can-buy" : "") + '"><div><div class="upg-top"><span>' + upgrade.icon + " " + upgrade.name + '</span><span class="upg-count">' + upgrade.owned + '</span></div><div class="upg-desc">+' + fmt(upgrade.val) + (upgrade.type === "click" ? " per serve" : " per second") + '</div></div><button class="upg-btn" data-upgrade="' + index + '">Buy ($' + fmt(upgrade.cost) + ')</button></div>').join("");
        $("food-shop").querySelectorAll(".upg-btn").forEach(button => button.onclick = () => {
            const upgrade = upgrades[Number(button.dataset.upgrade)];
            if (cash < upgrade.cost) return;
            cash -= upgrade.cost; upgrade.owned++; upgrade.cost = Math.ceil(upgrade.cost * 1.55);
            if (upgrade.type === "click") clickPower += upgrade.val; else income += upgrade.val;
            renderShop(); render();
        });
    };
    $("food-picker").innerHTML = foods.map(food => '<button class="food-choice' + (food === selected ? " selected" : "") + '" data-food="' + food.name + '"><span>' + food.art + '</span><strong>' + food.name + '</strong><small>' + food.boost.toFixed(2) + 'x</small></button>').join("");
    $("food-picker").querySelectorAll(".food-choice").forEach(button => button.onclick = () => {
        selected = foods.find(food => food.name === button.dataset.food);
        $("food-picker").hidden = true;
        $("food-gameplay").hidden = false;
        render();
    });
    $("food-serve").onclick = () => {
        cash += clickPower * haloMultiplier() * selected.boost;
        const button = $("food-serve"); button.classList.remove("serving"); void button.offsetWidth; button.classList.add("serving");
        render();
    };
    $("food-rebirth").onclick = () => {
        if (cash < rebirthCost) return;
        const earned = Math.max(1, Math.floor(cash / rebirthCost));
        awardHalos(earned); rebirths++; cash = 0; clickPower = 1; income = 0;
        upgrades.forEach(upgrade => { upgrade.owned = 0; upgrade.cost = upgrade.baseCost; });
        rebirthCost = Math.ceil(rebirthCost * 2.5);
        renderShop(); render();
    };
    const timer = setInterval(() => {
        if (!$("food-cash")) return clearInterval(timer);
        if (income > 0) { cash += income * haloMultiplier() * selected.boost; render(); }
    }, 1000);
    renderShop(); render();
}

function loadSellLemons(st) {
    let cash = 0, totalEarned = 0, clickVal = 1, perSec = 0, rebirths = 0, mult = 1;
    let rebirthCost = 50000;

    const upgrades = [
        { name: "Wooden Squeezers", type: "click", val: 1, cost: 15, owned: 0 },
        { name: "Cardboard Stand", type: "sec", val: 2, cost: 30, owned: 0 },
        { name: "Organic Lemons", type: "click", val: 4, cost: 100, owned: 0 },
        { name: "Neighborhood Kid", type: "sec", val: 10, cost: 220, owned: 0 },
        { name: "Electric Juicer", type: "click", val: 15, cost: 600, owned: 0 },
        { name: "Lemonade Food Truck", type: "sec", val: 45, cost: 1400, owned: 0 },
        { name: "Secret Sugar Recipe", type: "click", val: 50, cost: 3500, owned: 0 },
        { name: "Mall Kiosk Franchise", type: "sec", val: 180, cost: 8000, owned: 0 },
        { name: "Industrial Press", type: "click", val: 200, cost: 20000, owned: 0 },
        { name: "Citrus Bottling Plant", type: "sec", val: 750, cost: 45000, owned: 0 },
        { name: "Global Export Fleet", type: "sec", val: 3000, cost: 150000, owned: 0 },
        { name: "Lemonade Megacorp", type: "sec", val: 12000, cost: 500000, owned: 0 }
    ];
    const baseCosts = upgrades.map(u => u.cost);

    st.innerHTML =
        '<div class="sb-header">' +
        '<div class="sb-stat"><span>Cash</span><strong id="lm-cs" style="color:#22c55e">$0</strong></div>' +
        '<div class="sb-stat"><span>Per Cup</span><strong id="lm-pc">$1</strong></div>' +
        '<div class="sb-stat"><span>Per Sec</span><strong id="lm-ps">$0/s</strong></div>' +
        '<div class="sb-stat"><span>Rebirth Mult</span><strong id="lm-mt" style="color:#facc15">1.0x</strong></div>' +
        '</div>' +
        '<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:10px 0 18px">' +
        '<button class="btn-primary" id="lm-sell" style="background:#facc15;color:#09090b;font-size:1rem;padding:14px 26px">🍋 SELL LEMONADE (+$1)</button>' +
        '<button class="btn-secondary" id="lm-rebirth" style="border-color:#a78bfa;color:#a78bfa">✨ Rebirth ($50,000)</button>' +
        '</div>' +
        '<p id="lm-msg" class="muted-text" style="margin-bottom:12px">Click to sell lemonade and build your citrus empire!</p>' +
        '<div class="upg-grid" id="lm-shop"></div>';

    const fmt = n => Math.floor(n).toLocaleString();

    const updateUI = () => {
        if (!$("lm-cs")) return;
        const activeClick = clickVal * mult;
        const activeSec = perSec * mult;
        $("lm-cs").textContent = "$" + fmt(cash);
        $("lm-pc").textContent = "$" + fmt(activeClick);
        $("lm-ps").textContent = "$" + fmt(activeSec) + "/s";
        $("lm-mt").textContent = mult.toFixed(1) + "x (" + rebirths + ")";
        $("lm-sell").textContent = "🍋 SELL LEMONADE (+$" + fmt(activeClick) + ")";

        const rbBtn = $("lm-rebirth");
        rbBtn.textContent = "✨ Rebirth ($" + fmt(rebirthCost) + ")";
        rbBtn.style.opacity = cash >= rebirthCost ? "1" : "0.5";

        upgrades.forEach((u, i) => {
            const card = $("lm-upg-" + i);
            if (card) {
                if (cash >= u.cost) card.classList.add("can-buy");
                else card.classList.remove("can-buy");
            }
        });
    };

    const renderShop = () => {
        const shop = $("lm-shop");
        shop.innerHTML = upgrades.map((u, i) =>
            '<div class="upg-card ' + (cash >= u.cost ? 'can-buy' : '') + '" id="lm-upg-' + i + '">' +
            '<div><div class="upg-top"><span>' + u.name + '</span><span class="upg-count">' + u.owned + '</span></div>' +
            '<div class="upg-desc">+$' + fmt(u.val) + (u.type === "click" ? " base/cup" : " base/sec") + '</div></div>' +
            '<button class="upg-btn" data-idx="' + i + '">Buy ($' + fmt(u.cost) + ')</button></div>'
        ).join("");

        shop.querySelectorAll(".upg-btn").forEach(btn => {
            btn.onclick = () => {
                const u = upgrades.at(Number(btn.dataset.idx));
                if (cash < u.cost) return;
                cash -= u.cost;
                u.owned++;
                u.cost = Math.ceil(u.cost * 1.48);
                if (u.type === "click") clickVal += u.val;
                else perSec += u.val;
                renderShop();
                updateUI();
            };
        });
    };

    $("lm-sell").onclick = () => {
        const gain = clickVal * mult;
        cash += gain;
        totalEarned += gain;
        updateUI();
    };

    $("lm-rebirth").onclick = () => {
        if (cash < rebirthCost) {
            $("lm-msg").textContent = "Need $" + fmt(rebirthCost) + " to Rebirth!";
            return;
        }
        rebirths++;
        mult = 1 + rebirths * 0.5;
        cash = 0;
        clickVal = 1;
        perSec = 0;
        rebirthCost = Math.ceil(rebirthCost * 2.5);

        upgrades.forEach((u, idx) => {
            u.owned = 0;
            u.cost = baseCosts.at(idx);
        });

        $("lm-msg").innerHTML = '<span style="color:#facc15;font-weight:700">✨ REBIRTH #' + rebirths + '! Permanent ' + mult.toFixed(1) + 'x Cash Multiplier active!</span>';
        renderShop();
        updateUI();
    };

    const loop = setInterval(() => {
        if (!$("lm-cs")) return clearInterval(loop);
        if (perSec > 0) {
            const tickGain = (perSec * mult) / 10;
            cash += tickGain;
            totalEarned += tickGain;
            updateUI();
        }
    }, 100);

    renderShop();
    updateUI();
}

function loadKeyboardPong(st) {
    st.innerHTML =
        '<p class="muted-text">First to 5 points wins. Player 1: W/S · Player 2: ↑/↓</p>' +
        '<p style="margin:8px 0 12px;font-weight:700">P1 <strong id="pong-p1">0</strong> — <strong id="pong-p2">0</strong> P2</p>' +
        '<canvas id="pong-canvas" width="800" height="440" aria-label="Two-player keyboard Pong"></canvas>' +
        '<button class="btn-secondary" id="pong-reset" style="margin-top:12px">Restart match</button>';
    const canvas = $("pong-canvas"), ctx = canvas.getContext("2d");
    const keys = {};
    let score1, score2, p1, p2, ball, paused, last = 0;
    const resetBall = direction => { ball = { x: 400, y: 220, vx: direction * 310, vy: (Math.random() * 180 - 90) }; };
    const reset = () => { score1 = 0; score2 = 0; p1 = 180; p2 = 180; paused = false; resetBall(Math.random() < .5 ? -1 : 1); $("pong-p1").textContent = score1; $("pong-p2").textContent = score2; };
    const keyHandler = event => {
        const key = event.key.toLowerCase();
        if (["w", "s", "arrowup", "arrowdown"].includes(key)) { event.preventDefault(); keys[key] = event.type === "keydown"; }
    };
    window.onkeydown = keyHandler;
    window.onkeyup = keyHandler;
    $("pong-reset").onclick = reset;
    const draw = () => {
        ctx.fillStyle = "#09090b"; ctx.fillRect(0, 0, 800, 440);
        ctx.setLineDash([10, 12]); ctx.strokeStyle = "#3f3f46"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(400, 0); ctx.lineTo(400, 440); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#38bdf8"; ctx.fillRect(28, p1, 14, 80);
        ctx.fillStyle = "#fb7185"; ctx.fillRect(758, p2, 14, 80);
        ctx.fillStyle = "#fafafa"; ctx.beginPath(); ctx.arc(ball.x, ball.y, 9, 0, Math.PI * 2); ctx.fill();
        if (paused) { ctx.fillStyle = "#fafafa"; ctx.font = "bold 30px sans-serif"; ctx.textAlign = "center"; ctx.fillText(score1 === 5 ? "PLAYER 1 WINS!" : "PLAYER 2 WINS!", 400, 220); }
    };
    const loop = now => {
        if (!canvas.isConnected || $("active-game-view").style.display === "none") { if (window.onkeydown === keyHandler) { window.onkeydown = null; window.onkeyup = null; } return; }
        const dt = last ? Math.min(.04, (now - last) / 1000) : .016; last = now;
        if (!paused) {
            if (keys.w) p1 = Math.max(0, p1 - 390 * dt); if (keys.s) p1 = Math.min(360, p1 + 390 * dt);
            if (keys.arrowup) p2 = Math.max(0, p2 - 390 * dt); if (keys.arrowdown) p2 = Math.min(360, p2 + 390 * dt);
            ball.x += ball.vx * dt; ball.y += ball.vy * dt;
            if (ball.y < 9 || ball.y > 431) ball.vy *= -1;
            if (ball.vx < 0 && ball.x < 48 && ball.x > 28 && ball.y + 9 > p1 && ball.y - 9 < p1 + 80) { ball.vx = Math.abs(ball.vx) * 1.04; ball.vy += ((ball.y - p1 - 40) / 40) * 105; }
            if (ball.vx > 0 && ball.x > 752 && ball.x < 772 && ball.y + 9 > p2 && ball.y - 9 < p2 + 80) { ball.vx = -Math.abs(ball.vx) * 1.04; ball.vy += ((ball.y - p2 - 40) / 40) * 105; }
            if (ball.x < 0 || ball.x > 800) {
                if (ball.x < 0) score2++; else score1++;
                $("pong-p1").textContent = score1; $("pong-p2").textContent = score2;
                if (score1 >= 5 || score2 >= 5) paused = true; else resetBall(ball.x < 0 ? -1 : 1);
            }
        }
        draw(); requestAnimationFrame(loop);
    };
    reset(); requestAnimationFrame(loop);
}

function loadKeyboardSumo(st) {
    st.innerHTML =
        '<p class="muted-text">Push your rival out of the ring! P1: WASD + F dash · P2: arrows + Enter dash · first to 3 points.</p>' +
        '<p style="margin:8px 0 12px;font-weight:700">P1 <strong id="sumo-p1">0</strong> — <strong id="sumo-p2">0</strong> P2</p>' +
        '<canvas id="sumo-canvas" width="800" height="500" aria-label="Two-player keyboard Sumo"></canvas>' +
        '<button class="btn-secondary" id="sumo-reset" style="margin-top:12px">Restart match</button>';
    const canvas = $("sumo-canvas"), ctx = canvas.getContext("2d"), keys = {};
    let a, b, scoreA = 0, scoreB = 0, last = 0, paused = false;
    const spawn = () => { a = { x: 350, y: 250, vx: 0, vy: 0, dash: 0, color: "#38bdf8" }; b = { x: 450, y: 250, vx: 0, vy: 0, dash: 0, color: "#fb7185" }; };
    const reset = () => { scoreA = 0; scoreB = 0; paused = false; $("sumo-p1").textContent = "0"; $("sumo-p2").textContent = "0"; spawn(); };
    const keyHandler = event => {
        const key = event.key.toLowerCase();
        if (["w", "a", "s", "d", "f", "arrowup", "arrowdown", "arrowleft", "arrowright", "enter"].includes(key)) event.preventDefault();
        if (event.type === "keydown" && !event.repeat && !paused) {
            if (key === "f" && a.dash <= 0) { a.dash = .24; a.vx += (b.x - a.x) * .09; a.vy += (b.y - a.y) * .09; }
            if (key === "enter" && b.dash <= 0) { b.dash = .24; b.vx += (a.x - b.x) * .09; b.vy += (a.y - b.y) * .09; }
        }
        keys[key] = event.type === "keydown";
    };
    window.onkeydown = keyHandler; window.onkeyup = keyHandler;
    $("sumo-reset").onclick = reset;
    const draw = () => {
        ctx.fillStyle = "#101014"; ctx.fillRect(0, 0, 800, 500);
        ctx.fillStyle = "#27272a"; ctx.beginPath(); ctx.arc(400, 250, 195, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(400, 250, 195, 0, Math.PI * 2); ctx.stroke();
        [[a, "P1"], [b, "P2"]].forEach(([p, name]) => { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 25, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#09090b"; ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center"; ctx.fillText(name, p.x, p.y + 5); if (p.dash > 0) { ctx.strokeStyle = "#fafafa"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 31, 0, Math.PI * 2); ctx.stroke(); } });
        if (paused) { ctx.fillStyle = "#fafafa"; ctx.font = "bold 30px sans-serif"; ctx.textAlign = "center"; ctx.fillText(scoreA === 3 ? "PLAYER 1 WINS!" : "PLAYER 2 WINS!", 400, 70); }
    };
    const loop = now => {
        if (!canvas.isConnected || $("active-game-view").style.display === "none") { if (window.onkeydown === keyHandler) { window.onkeydown = null; window.onkeyup = null; } return; }
        const dt = last ? Math.min(.04, (now - last) / 1000) : .016; last = now;
        if (!paused) {
            [[a, keys.d - keys.a, keys.s - keys.w], [b, keys.arrowright - keys.arrowleft, keys.arrowdown - keys.arrowup]].forEach(([p, dx, dy]) => { p.vx += dx * 470 * dt; p.vy += dy * 470 * dt; const max = p.dash > 0 ? 560 : 260; const speed = Math.hypot(p.vx, p.vy); if (speed > max) { p.vx *= max / speed; p.vy *= max / speed; } p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(.88, dt * 60); p.vy *= Math.pow(.88, dt * 60); p.dash = Math.max(0, p.dash - dt); });
            const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1;
            if (dist < 50) { const push = (50 - dist) * 6; const forceA = a.dash > 0 ? 1.8 : .5, forceB = b.dash > 0 ? 1.8 : .5; a.vx -= dx / dist * push * forceB * dt; a.vy -= dy / dist * push * forceB * dt; b.vx += dx / dist * push * forceA * dt; b.vy += dy / dist * push * forceA * dt; }
            for (const [p, opponent] of [[a, b], [b, a]]) { if (Math.hypot(p.x - 400, p.y - 250) > 195) { if (p === a) scoreB++; else scoreA++; $("sumo-p1").textContent = scoreA; $("sumo-p2").textContent = scoreB; if (scoreA >= 3 || scoreB >= 3) paused = true; else spawn(); break; } }
        }
        draw(); requestAnimationFrame(loop);
    };
    reset(); requestAnimationFrame(loop);
}

function loadHighwayHorizon(st) {
    st.innerHTML =
        '<p class="muted-text">First-person highway drive. Steer with ←/→ or A/D, accelerate with ↑/W, brake with ↓/S.</p>' +
        '<p style="margin:8px 0;font-weight:700">Distance: <strong id="hh-distance">0 m</strong> · Speed: <strong id="hh-speed">90 km/h</strong></p>' +
        '<canvas id="hh-canvas" width="900" height="480" aria-label="First-person highway driving game"></canvas>' +
        '<p id="hh-message" class="muted-text" style="margin-top:10px"></p>' +
        '<button class="btn-secondary" id="hh-restart" style="margin-top:10px">Start / restart drive</button>';
    const canvas = $("hh-canvas"), ctx = canvas.getContext("2d"), keys = {};
    let position = 0, speed = 0.5, distance = 0, spawn = 0, traffic = [], ended = false, last = 0, curve = 0;
    const keyHandler = event => { const key = event.key.toLowerCase(); if (["arrowleft", "arrowright", "arrowup", "arrowdown", "w", "a", "s", "d"].includes(key)) event.preventDefault(); keys[key] = event.type === "keydown"; };
    window.onkeydown = keyHandler; window.onkeyup = keyHandler;
    const restart = () => { position = 0; speed = .5; distance = 0; spawn = .6; traffic = []; ended = false; $("hh-message").textContent = "Keep clear of traffic and see how far you can drive!"; };
    $("hh-restart").onclick = restart;
    const draw = () => {
        const w = 900, h = 480, horizon = 145;
        const sky = ctx.createLinearGradient(0, 0, 0, horizon); sky.addColorStop(0, "#0c1b36"); sky.addColorStop(1, "#4b7da3"); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#354b36"; ctx.fillRect(0, horizon, w, h - horizon);
        const bend = Math.sin(distance * .014) * 55;
        ctx.fillStyle = "#34343b"; ctx.beginPath(); ctx.moveTo(400 + bend * .35 - 30, horizon); ctx.lineTo(400 + bend - 360, h); ctx.lineTo(400 + bend + 360, h); ctx.lineTo(400 + bend * .35 + 30, horizon); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 5; [[-1, -1], [1, 1]].forEach(([a]) => { ctx.beginPath(); ctx.moveTo(400 + bend * .35 + a * 30, horizon); ctx.lineTo(400 + bend + a * 360, h); ctx.stroke(); });
        ctx.fillStyle = "#e5e7eb";
        for (let i = 0; i < 16; i++) { const z = ((i / 16 + (distance * .012 % 1)) % 1); const y = horizon + z * z * (h - horizon); const half = 30 + z * 330; const x = 400 + bend * z; const dash = 2 + z * 15; if (i % 2 === 0) { ctx.fillRect(x - half / 3 - dash / 2, y, dash, 3 + z * 10); ctx.fillRect(x + half / 3 - dash / 2, y, dash, 3 + z * 10); } }
        traffic.forEach(car => { const z = car.z, y = horizon + z * z * (h - horizon), roadHalf = 30 + z * 330, x = 400 + bend * z + car.lane * roadHalf * .58, cw = 12 + z * 54, ch = 8 + z * 72; ctx.fillStyle = car.color; ctx.fillRect(x - cw / 2, y - ch, cw, ch); ctx.fillStyle = "#111827"; ctx.fillRect(x - cw * .32, y - ch * .75, cw * .64, ch * .28); ctx.fillStyle = "#fde68a"; ctx.fillRect(x - cw * .38, y - ch * .15, cw * .18, ch * .1); ctx.fillRect(x + cw * .2, y - ch * .15, cw * .18, ch * .1); });
        ctx.fillStyle = "#111827"; ctx.fillRect(0, 405, w, 75);
        ctx.fillStyle = "#475569"; ctx.fillRect(315, 425, 270, 55);
        ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.moveTo(405, 438); ctx.lineTo(495, 438); ctx.lineTo(555, 480); ctx.lineTo(345, 480); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.moveTo(420, 441); ctx.lineTo(480, 441); ctx.lineTo(510, 463); ctx.lineTo(390, 463); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#f8fafc"; ctx.font = "bold 17px sans-serif"; ctx.textAlign = "left"; ctx.fillText("HIGHWAY HORIZON", 22, 34); ctx.font = "14px sans-serif"; ctx.fillText(Math.round(speed * 180) + " km/h", 22, 58);
        if (ended) { ctx.fillStyle = "rgba(0,0,0,.62)"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "bold 36px sans-serif"; ctx.fillText("CRASH!", 450, 220); ctx.font = "20px sans-serif"; ctx.fillText("Distance: " + Math.floor(distance) + " m", 450, 260); }
    };
    const loop = now => {
        if (!canvas.isConnected || $("active-game-view").style.display === "none") { if (window.onkeydown === keyHandler) { window.onkeydown = null; window.onkeyup = null; } return; }
        const dt = last ? Math.min(.04, (now - last) / 1000) : .016; last = now;
        if (!ended) {
            if (keys.arrowleft || keys.a) position = Math.max(-.95, position - dt * 1.7);
            if (keys.arrowright || keys.d) position = Math.min(.95, position + dt * 1.7);
            if (keys.arrowup || keys.w) speed = Math.min(1, speed + dt * .24); else speed = Math.max(.34, speed - dt * .035);
            if (keys.arrowdown || keys.s) speed = Math.max(.2, speed - dt * .48);
            distance += speed * dt * 95; spawn -= dt;
            if (spawn <= 0) { traffic.push({ lane: Math.floor(Math.random() * 3) - 1, z: .04, color: ["#fb7185", "#fbbf24", "#a78bfa", "#f8fafc"][Math.floor(Math.random() * 4)] }); spawn = .75 + Math.random() * .65; }
            traffic.forEach(car => { car.z += dt * (.28 + speed * .22); if (car.z > .88 && car.z < 1.02 && Math.abs(position - car.lane * .58) < .29) { ended = true; $("hh-message").textContent = "Collision! You drove " + Math.floor(distance) + " m."; } });
            traffic = traffic.filter(car => car.z < 1.08);
            $("hh-distance").textContent = Math.floor(distance) + " m"; $("hh-speed").textContent = Math.round(speed * 180) + " km/h";
        }
        draw(); requestAnimationFrame(loop);
    };
    restart(); requestAnimationFrame(loop);
}

// Revised local multiplayer and driving games.
function loadKeyboardPong(st) {
    st.innerHTML = '<h2>Keyboard Pong</h2><p class="muted-text">Choose a mode. Solo mode is a paddle-and-brick challenge; two-player mode is classic Pong.</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn-primary" id="pong-solo">1 Player · Breakout</button><button class="btn-secondary" id="pong-duo">2 Players · Pong</button></div>';
    const start = mode => {
        const solo = mode === 1;
        st.innerHTML = '<p class="muted-text">' + (solo ? 'Move with A/D or ←/→. Break every block and keep the ball alive.' : 'First to 5 points wins. Player 1: W/S · Player 2: ↑/↓') + '</p>' +
            (solo ? '<p style="font-weight:700">Score: <strong id="pong-score">0</strong> · Lives: <strong id="pong-lives">3</strong></p>' : '<p style="font-weight:700">P1 <strong id="pong-p1">0</strong> — <strong id="pong-p2">0</strong> P2</p>') +
            '<canvas id="pong-canvas" width="800" height="440" aria-label="Keyboard Pong game" style="display:block;width:100%;max-width:800px;height:auto;margin:10px auto;background:#09090b;border-radius:12px;touch-action:none"></canvas>' +
            '<p id="pong-message" class="muted-text" style="min-height:24px">' + (solo ? 'Break every block and keep the ball in play!' : 'Keep the ball in play!') + '</p>' +
            '<button class="btn-secondary" id="pong-reset">Restart</button> <button class="btn-secondary" id="pong-modes">Change mode</button>';
        const canvas = $("pong-canvas"), ctx = canvas.getContext("2d"), keys = {};
        let p1 = 360, p2 = 360, ball, score1 = 0, score2 = 0, score = 0, lives = 3, bricks = [], state = "ready", last = 0;
        const resetBall = direction => { ball = { x: solo ? p1 + 40 : 400, y: solo ? 366 : 220, vx: solo ? 210 : direction * 300, vy: solo ? -275 : (Math.random() * 140 - 70) }; state = "playing"; };
        const reset = () => {
            p1 = 360; p2 = 360; score1 = 0; score2 = 0; score = 0; lives = 3;
            bricks = [];
            if (solo) for (let row = 0; row < 5; row++) for (let col = 0; col < 10; col++) bricks.push({ x: 45 + col * 72, y: 42 + row * 25, alive: true, color: ["#38bdf8", "#a78bfa", "#fb7185", "#facc15", "#4ade80"][row] });
            resetBall(Math.random() < .5 ? -1 : 1);
            if (!solo) state = "playing";
            updateScore();
            $("pong-message").textContent = solo ? "Ball ready on your paddle — launch when ready!" : "Keep the ball in play!";
        };
        const updateScore = () => {
            if (solo) { $("pong-score").textContent = score; $("pong-lives").textContent = lives; }
            else { $("pong-p1").textContent = score1; $("pong-p2").textContent = score2; }
        };
        const keyHandler = event => {
            const key = event.key.toLowerCase();
            if (["w", "s", "arrowup", "arrowdown", "a", "d", " "].includes(key)) event.preventDefault();
            keys[key] = event.type === "keydown";
        };
        window.onkeydown = keyHandler; window.onkeyup = keyHandler;
        canvas.onpointermove = event => {
            const rect = canvas.getBoundingClientRect(), x = (event.clientX - rect.left) * canvas.width / rect.width;
            if (solo) p1 = Math.max(0, Math.min(720, x - 40));
        };
        canvas.onclick = null;
        $("pong-reset").onclick = reset;
        $("pong-modes").onclick = () => loadKeyboardPong(st);
        const draw = () => {
            ctx.fillStyle = "#09090b"; ctx.fillRect(0, 0, 800, 440);
            if (solo) {
                bricks.forEach(brick => { if (!brick.alive) return; ctx.fillStyle = brick.color; ctx.fillRect(brick.x, brick.y, 64, 17); ctx.strokeStyle = "#09090b"; ctx.strokeRect(brick.x, brick.y, 64, 17); });
                ctx.fillStyle = "#38bdf8"; ctx.fillRect(p1, 400, 80, 12);
                ctx.fillStyle = "#bae6fd"; ctx.fillRect(p1 + 8, 403, 64, 3);
                ctx.fillStyle = "#fafafa"; ctx.beginPath(); ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2); ctx.fill();
                if (state === "won" || state === "lost") { ctx.fillStyle = "rgba(9,9,11,.72)"; ctx.fillRect(0, 0, 800, 440); ctx.fillStyle = "#fff"; ctx.font = "bold 32px sans-serif"; ctx.textAlign = "center"; ctx.fillText(state === "won" ? "ALL BLOCKS CLEARED!" : "OUT OF LIVES", 400, 220); }
            } else {
                ctx.setLineDash([10, 12]); ctx.strokeStyle = "#3f3f46"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(400, 0); ctx.lineTo(400, 440); ctx.stroke(); ctx.setLineDash([]);
                ctx.fillStyle = "#38bdf8"; ctx.fillRect(28, p1, 14, 80); ctx.fillStyle = "#fb7185"; ctx.fillRect(758, p2, 14, 80);
                ctx.fillStyle = "#fafafa"; ctx.beginPath(); ctx.arc(ball.x, ball.y, 9, 0, Math.PI * 2); ctx.fill();
                if (state === "won") { ctx.fillStyle = "rgba(9,9,11,.65)"; ctx.fillRect(0, 0, 800, 440); ctx.fillStyle = "#fff"; ctx.font = "bold 32px sans-serif"; ctx.textAlign = "center"; ctx.fillText(score1 >= 5 ? "PLAYER 1 WINS!" : "PLAYER 2 WINS!", 400, 220); }
            }
        };
        const loop = now => {
            if (!canvas.isConnected || $("active-game-view").style.display === "none") { if (window.onkeydown === keyHandler) { window.onkeydown = null; window.onkeyup = null; } return; }
            const dt = last ? Math.min(.035, (now - last) / 1000) : .016; last = now;
            if (solo) {
                p1 = Math.max(0, Math.min(720, p1 + (Number(Boolean(keys.d || keys.arrowright)) - Number(Boolean(keys.a || keys.arrowleft))) * 430 * dt));
                if (state === "playing") {
                    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
                    if (ball.x < 8 || ball.x > 792) { ball.vx *= -1; ball.x = Math.max(8, Math.min(792, ball.x)); }
                    if (ball.y < 8) { ball.vy = Math.abs(ball.vy); }
                    if (ball.vy > 0 && ball.y + 8 >= 400 && ball.y < 420 && ball.x >= p1 - 5 && ball.x <= p1 + 85) { ball.vy = -Math.abs(ball.vy); ball.vx += ((ball.x - p1 - 40) / 40) * 100; ball.y = 392; }
                    for (const brick of bricks) if (brick.alive && ball.x + 8 > brick.x && ball.x - 8 < brick.x + 64 && ball.y + 8 > brick.y && ball.y - 8 < brick.y + 17) { brick.alive = false; ball.vy *= -1; score += 10; updateScore(); break; }
                    if (bricks.every(brick => !brick.alive)) { state = "won"; $("pong-message").textContent = "You cleared the whole wall!"; }
                    if (ball.y > 448) { lives--; updateScore(); if (lives <= 0) { state = "lost"; $("pong-message").textContent = "Game over — restart to try again."; } else { resetBall(1); $("pong-message").textContent = "Missed! The ball is back in play."; } }
                }
            } else if (state === "playing") {
                if (keys.w) p1 = Math.max(0, p1 - 390 * dt); if (keys.s) p1 = Math.min(360, p1 + 390 * dt);
                if (keys.arrowup) p2 = Math.max(0, p2 - 390 * dt); if (keys.arrowdown) p2 = Math.min(360, p2 + 390 * dt);
                ball.x += ball.vx * dt; ball.y += ball.vy * dt;
                if (ball.y < 9 || ball.y > 431) ball.vy *= -1;
                if (ball.vx < 0 && ball.x < 49 && ball.x > 28 && ball.y + 9 > p1 && ball.y - 9 < p1 + 80) { ball.vx = Math.abs(ball.vx) * 1.04; ball.vy += ((ball.y - p1 - 40) / 40) * 105; }
                if (ball.vx > 0 && ball.x > 751 && ball.x < 772 && ball.y + 9 > p2 && ball.y - 9 < p2 + 80) { ball.vx = -Math.abs(ball.vx) * 1.04; ball.vy += ((ball.y - p2 - 40) / 40) * 105; }
                if (ball.x < 0 || ball.x > 800) { if (ball.x < 0) score2++; else score1++; updateScore(); if (score1 >= 5 || score2 >= 5) { state = "won"; $("pong-message").textContent = "Match over — restart or change mode."; } else resetBall(ball.x < 0 ? -1 : 1); }
            }
            draw(); requestAnimationFrame(loop);
        };
        reset(); requestAnimationFrame(loop);
    };
    $("pong-solo").onclick = () => start(1);
    $("pong-duo").onclick = () => start(2);
}

function loadKeyboardSumo(st) {
    st.innerHTML = '<p class="muted-text">Always 2 players. Push your rival out of the ring! P1: WASD + F dash · P2: arrow keys + Enter dash · first to 3 points.</p><p style="margin:8px 0 12px;font-weight:700">P1 <strong id="sumo-p1">0</strong> — <strong id="sumo-p2">0</strong> P2</p><canvas id="sumo-canvas" width="800" height="500" aria-label="Two-player keyboard Sumo" style="display:block;width:100%;max-width:800px;height:auto;margin:10px auto;background:#101014;border-radius:12px;touch-action:none"></canvas><button class="btn-secondary" id="sumo-reset">Restart match</button>';
    const canvas = $("sumo-canvas"), ctx = canvas.getContext("2d"), keys = {};
    let a, b, scoreA = 0, scoreB = 0, last = 0, paused = false;
    const spawn = () => { a = { x: 350, y: 250, vx: 0, vy: 0, dash: 0, color: "#38bdf8" }; b = { x: 450, y: 250, vx: 0, vy: 0, dash: 0, color: "#fb7185" }; };
    const reset = () => { scoreA = 0; scoreB = 0; paused = false; $("sumo-p1").textContent = "0"; $("sumo-p2").textContent = "0"; spawn(); };
    const handler = event => {
        const key = event.key.toLowerCase();
        if (["w", "a", "s", "d", "f", "arrowup", "arrowdown", "arrowleft", "arrowright", "enter"].includes(key)) event.preventDefault();
        if (event.type === "keydown" && !event.repeat && !paused) {
            const dash = (p, opponent) => { if (p.dash > 0) return; const dx = opponent.x - p.x, dy = opponent.y - p.y, length = Math.hypot(dx, dy) || 1; p.vx = dx / length * 520; p.vy = dy / length * 520; p.dash = .28; };
            if (key === "f") dash(a, b); if (key === "enter") dash(b, a);
        }
        keys[key] = event.type === "keydown";
    };
    window.onkeydown = handler; window.onkeyup = handler;
    $("sumo-reset").onclick = reset;
    const draw = () => {
        ctx.fillStyle = "#101014"; ctx.fillRect(0, 0, 800, 500);
        ctx.fillStyle = "#27272a"; ctx.beginPath(); ctx.arc(400, 250, 195, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(400, 250, 195, 0, Math.PI * 2); ctx.stroke();
        [[a, "P1"], [b, "P2"]].forEach(([p, label]) => { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 25, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#09090b"; ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center"; ctx.fillText(label, p.x, p.y + 5); if (p.dash > 0) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 31, 0, Math.PI * 2); ctx.stroke(); } });
        if (paused) { ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(0, 0, 800, 500); ctx.fillStyle = "#fff"; ctx.font = "bold 30px sans-serif"; ctx.textAlign = "center"; ctx.fillText(scoreA === 3 ? "PLAYER 1 WINS!" : "PLAYER 2 WINS!", 400, 70); }
    };
    const loop = now => {
        if (!canvas.isConnected || $("active-game-view").style.display === "none") { if (window.onkeydown === handler) { window.onkeydown = null; window.onkeyup = null; } return; }
        const dt = last ? Math.min(.035, (now - last) / 1000) : .016; last = now;
        if (!paused) {
            [[a, Number(Boolean(keys.d)) - Number(Boolean(keys.a)), Number(Boolean(keys.s)) - Number(Boolean(keys.w))], [b, Number(Boolean(keys.arrowright)) - Number(Boolean(keys.arrowleft)), Number(Boolean(keys.arrowdown)) - Number(Boolean(keys.arrowup))]].forEach(([p, dx, dy]) => {
                if (p.dash <= 0) { p.vx += dx * 560 * dt; p.vy += dy * 560 * dt; const speed = Math.hypot(p.vx, p.vy), max = 275; if (speed > max) { p.vx *= max / speed; p.vy *= max / speed; } }
                p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(.88, dt * 60); p.vy *= Math.pow(.88, dt * 60); p.dash = Math.max(0, p.dash - dt);
            });
            const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1;
            if (dist < 50) { const push = (50 - dist) * 7; a.vx -= dx / dist * push * dt * (b.dash > 0 ? 2.1 : .8); a.vy -= dy / dist * push * dt * (b.dash > 0 ? 2.1 : .8); b.vx += dx / dist * push * dt * (a.dash > 0 ? 2.1 : .8); b.vy += dy / dist * push * dt * (a.dash > 0 ? 2.1 : .8); }
            for (const [p, opponent] of [[a, b], [b, a]]) if (Math.hypot(p.x - 400, p.y - 250) > 195) { if (p === a) scoreB++; else scoreA++; $("sumo-p1").textContent = scoreA; $("sumo-p2").textContent = scoreB; if (scoreA >= 3 || scoreB >= 3) paused = true; else spawn(); break; }
        }
        draw(); requestAnimationFrame(loop);
    };
    reset(); requestAnimationFrame(loop);
}

function loadHighwayHorizon(st) {
    st.innerHTML = '<div style="max-width:900px;margin:auto"><h2>Highway Horizon</h2><p class="muted-text">Choose a driver mode. Dodge traffic from the cockpit and see who can drive farther.</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:14px 0"><button class="btn-primary" id="hh-one">1 Player</button><button class="btn-secondary" id="hh-two">2 Players · Split Screen</button></div></div>';
    const start = count => {
        st.innerHTML = '<div class="hh-game"><p class="muted-text">' + (count === 1 ? 'Steer: A/D or ←/→ · Accelerate: W/↑ · Brake: S/↓' : 'P1: A/D steer, W/S accelerate/brake · P2: ←/→ steer, ↑/↓ accelerate/brake') + '</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-bottom:8px">' + Array.from({ length: count }, (_, i) => '<span class="sb-stat"><span>' + (count === 1 ? 'Distance / speed' : 'Driver ' + (i + 1) + ' · Distance / speed') + '</span><strong id="hh-stat-' + i + '">0 m · 90 km/h</strong></span>').join("") + '</div><canvas id="hh-canvas" width="900" height="500" aria-label="First-person highway driving game" style="display:block;width:100%;max-width:900px;height:auto;margin:10px auto;background:#172033;border-radius:12px;touch-action:none"></canvas><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn-secondary" data-hh="left">◀ Steer left</button><button class="btn-secondary" data-hh="gas">Accelerate</button><button class="btn-secondary" data-hh="brake">Brake</button><button class="btn-secondary" data-hh="right">Steer right ▶</button></div><p id="hh-message" class="muted-text" style="min-height:24px;margin-top:8px"></p><button class="btn-primary" id="hh-restart">Restart drive</button> <button class="btn-secondary" id="hh-modes">Change mode</button></div>';
        const canvas = $("hh-canvas"), ctx = canvas.getContext("2d"), keys = {};
        const drivers = Array.from({ length: count }, () => ({ x: 0, speed: .55, distance: 0, spawn: .6, traffic: [], ended: false }));
        let last = 0;
        const controls = [{ left: ["a", "arrowleft"], right: ["d", "arrowright"], gas: ["w", "arrowup"], brake: ["s", "arrowdown"] }, { left: ["arrowleft"], right: ["arrowright"], gas: ["arrowup"], brake: ["arrowdown"] }];
        const handler = event => { const key = event.key.toLowerCase(); if (["arrowleft", "arrowright", "arrowup", "arrowdown", "w", "a", "s", "d"].includes(key)) event.preventDefault(); keys[key] = event.type === "keydown"; };
        window.onkeydown = handler; window.onkeyup = handler;
        const restart = () => { drivers.forEach(driver => { driver.x = 0; driver.speed = .55; driver.distance = 0; driver.spawn = .5; driver.traffic = []; driver.ended = false; }); $("hh-message").textContent = "Keep clear of traffic — stay on the road!"; };
        $("hh-restart").onclick = restart; $("hh-modes").onclick = () => loadHighwayHorizon(st);
        document.querySelectorAll("[data-hh]").forEach(button => {
            const action = button.dataset.hh, key = { left: "a", right: "d", gas: "w", brake: "s" }[action];
            button.onpointerdown = event => { event.preventDefault(); keys[key] = true; };
            button.onpointerup = button.onpointerleave = button.onpointercancel = () => { keys[key] = false; };
        });
        const drawView = (driver, index) => {
            const w = 900 / count, x0 = index * w, h = 500, horizon = 145, cx = w / 2;
            ctx.save();
            ctx.translate(x0, 0);
            ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();

            // View beyond the windshield.
            const sky = ctx.createLinearGradient(0, 0, 0, horizon);
            sky.addColorStop(0, "#10213d"); sky.addColorStop(.62, "#5f9db8"); sky.addColorStop(1, "#d2b98b");
            ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "#65794d"; ctx.fillRect(0, horizon, w, h - horizon);
            ctx.fillStyle = "#7b8053";
            for (let i = 0; i < 18; i++) {
                const z = ((i / 18 + driver.distance * .012) % 1), y = horizon + z * z * 245;
                const size = 5 + z * 28, leftX = w * (.04 + (i % 4) * .045), rightX = w - leftX;
                ctx.fillRect(leftX - 2, y - size * .18, 4 + z * 3, size * .75);
                ctx.beginPath(); ctx.arc(leftX, y - size * .55, size * .42, 0, Math.PI * 2); ctx.fill();
                ctx.fillRect(rightX - 2, y - size * .18, 4 + z * 3, size * .75);
                ctx.beginPath(); ctx.arc(rightX, y - size * .55, size * .42, 0, Math.PI * 2); ctx.fill();
            }
            const roadCenter = cx - driver.x * w * .2;
            ctx.fillStyle = "#292d35"; ctx.beginPath();
            ctx.moveTo(roadCenter - w * .045, horizon); ctx.lineTo(roadCenter - w * .48, 430); ctx.lineTo(roadCenter + w * .48, 430); ctx.lineTo(roadCenter + w * .045, horizon); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = "#f5d36b"; ctx.lineWidth = Math.max(2, w * .006);
            ctx.beginPath(); ctx.moveTo(roadCenter - w * .045, horizon); ctx.lineTo(roadCenter - w * .48, 430); ctx.moveTo(roadCenter + w * .045, horizon); ctx.lineTo(roadCenter + w * .48, 430); ctx.stroke();
            for (let i = 0; i < 14; i++) {
                const z = ((i / 14 + driver.distance * .035) % 1), y = horizon + z * z * 280, half = w * (.045 + z * .39), dash = 2 + z * w * .018;
                if (i % 2 === 0) { ctx.fillStyle = "#e8e7df"; ctx.fillRect(roadCenter - half / 3 - dash / 2, y, dash, 2 + z * 17); ctx.fillRect(roadCenter + half / 3 - dash / 2, y, dash, 2 + z * 17); }
            }
            driver.traffic.forEach(car => {
                const z = car.z, y = horizon + z * z * 280, half = w * (.045 + z * .39), carX = roadCenter + car.lane * half * .58;
                const cw = 8 + z * w * .13, ch = 8 + z * 86;
                ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(carX, y, cw * .72, ch * .12, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = car.color; ctx.beginPath(); ctx.roundRect(carX - cw / 2, y - ch, cw, ch, Math.max(2, cw * .12)); ctx.fill();
                ctx.fillStyle = "#172033"; ctx.fillRect(carX - cw * .32, y - ch * .75, cw * .64, ch * .26);
                ctx.fillStyle = "#fff1b8"; ctx.fillRect(carX - cw * .42, y - ch * .16, cw * .2, ch * .09); ctx.fillRect(carX + cw * .22, y - ch * .16, cw * .2, ch * .09);
            });

            // Windshield frame and rear-view mirrors.
            const roof = ctx.createLinearGradient(0, 0, 0, 62); roof.addColorStop(0, "#090d13"); roof.addColorStop(1, "#242a32");
            ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, 34); ctx.quadraticCurveTo(cx, 71, 0, 34); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#111720";
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * .14, 0); ctx.lineTo(w * .2, 265); ctx.lineTo(w * .12, 303); ctx.lineTo(0, 292); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * .86, 0); ctx.lineTo(w * .8, 265); ctx.lineTo(w * .88, 303); ctx.lineTo(w, 292); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#080b10"; ctx.beginPath(); ctx.roundRect(cx - w * .16, 34, w * .32, 18, 8); ctx.fill();
            ctx.fillStyle = "#465360"; ctx.beginPath(); ctx.roundRect(cx - w * .145, 37, w * .29, 10, 5); ctx.fill();
            ctx.fillStyle = "rgba(190,225,238,.22)"; ctx.fillRect(2, 57, w - 4, 2);
            for (const side of [-1, 1]) {
                const mx = side < 0 ? w * .045 : w * .955;
                ctx.fillStyle = "#080b10"; ctx.beginPath(); ctx.roundRect(mx - w * .075, 76, w * .15, 34, 9); ctx.fill();
                ctx.fillStyle = "#617886"; ctx.beginPath(); ctx.roundRect(mx - w * .066, 80, w * .132, 25, 6); ctx.fill();
                ctx.strokeStyle = "rgba(220,240,248,.45)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(mx - w * .06, 99); ctx.lineTo(mx + w * .06, 83); ctx.stroke();
            }

            // Hood, padded dashboard, vents, instrument cluster, and steering wheel.
            const dash = ctx.createLinearGradient(0, 365, 0, 500); dash.addColorStop(0, "#30343b"); dash.addColorStop(.18, "#171b21"); dash.addColorStop(1, "#080a0e");
            ctx.fillStyle = "#18212a"; ctx.beginPath(); ctx.moveTo(cx - w * .23, 355); ctx.lineTo(cx + w * .23, 355); ctx.lineTo(cx + w * .36, 409); ctx.lineTo(cx - w * .36, 409); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#28323b"; ctx.beginPath(); ctx.moveTo(cx - w * .2, 359); ctx.lineTo(cx + w * .2, 359); ctx.lineTo(cx + w * .3, 397); ctx.lineTo(cx - w * .3, 397); ctx.closePath(); ctx.fill();
            ctx.fillStyle = dash; ctx.beginPath(); ctx.moveTo(0, 394); ctx.quadraticCurveTo(cx, 370, w, 394); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = "#414851"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 397); ctx.quadraticCurveTo(cx, 373, w, 397); ctx.stroke();
            ctx.fillStyle = "#090c11"; ctx.beginPath(); ctx.roundRect(cx - w * .34, 403, w * .68, 49, 12); ctx.fill();
            ctx.strokeStyle = "#47505a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(cx - w * .34, 403, w * .68, 49, 12); ctx.stroke();
            ctx.fillStyle = "#6e777e"; ctx.font = "bold " + Math.max(7, w * .022) + "px sans-serif"; ctx.textAlign = "center"; ctx.fillText("HORIZON", cx, 414);
            const dialRadius = Math.max(13, w * .055);
            [-1, 1].forEach((side, dialIndex) => {
                const dx = cx + side * w * .22, dy = 431;
                ctx.fillStyle = "#05070a"; ctx.beginPath(); ctx.arc(dx, dy, dialRadius + 3, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = dialIndex ? "#38bdf8" : "#facc15"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(dx, dy, dialRadius, Math.PI * .8, Math.PI * 2.2); ctx.stroke();
                ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + side * dialRadius * .48, dy - dialRadius * .45); ctx.stroke();
                ctx.fillStyle = "#b8c1c9"; ctx.font = "" + Math.max(6, w * .017) + "px sans-serif"; ctx.fillText(dialIndex ? "FUEL" : "RPM", dx, dy + dialRadius * .62);
            });
            ctx.fillStyle = "#10151b"; ctx.fillRect(cx - w * .085, 462, w * .17, 30);
            ctx.fillStyle = "#7b8791"; ctx.fillRect(cx - w * .07, 468, w * .14, 3);
            ctx.fillStyle = "#d8e1e7"; ctx.font = "bold " + Math.max(8, w * .027) + "px sans-serif"; ctx.fillText(Math.round(driver.speed * 180) + " km/h", cx, 462);
            const wheelX = cx, wheelY = 483, wheelR = w * .145;
            ctx.save(); ctx.translate(wheelX, wheelY); ctx.rotate(driver.x * .32);
            ctx.fillStyle = "#090b0e"; ctx.beginPath(); ctx.arc(0, 0, wheelR + 8, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#59616a"; ctx.lineWidth = Math.max(6, w * .025); ctx.beginPath(); ctx.arc(0, 0, wheelR, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = "#171b20"; ctx.lineWidth = Math.max(3, w * .012); ctx.beginPath(); ctx.moveTo(0, -wheelR + 3); ctx.lineTo(0, wheelR * .56); ctx.moveTo(-wheelR * .82, -wheelR * .18); ctx.lineTo(0, wheelR * .1); ctx.lineTo(wheelR * .82, -wheelR * .18); ctx.stroke();
            ctx.fillStyle = "#252b32"; ctx.beginPath(); ctx.roundRect(-wheelR * .36, -wheelR * .04, wheelR * .72, wheelR * .47, 8); ctx.fill();
            ctx.fillStyle = "#cbd5e1"; ctx.font = "bold " + Math.max(6, w * .018) + "px sans-serif"; ctx.textAlign = "center"; ctx.fillText("HH", 0, wheelR * .25);
            ctx.restore();
            ctx.fillStyle = "rgba(0,0,0,.58)"; ctx.beginPath(); ctx.roundRect(w * .2 - 5, 117, w * .26, 30, 8); ctx.fill();
            ctx.fillStyle = "#f8fafc"; ctx.font = "bold " + Math.max(9, w * .032) + "px sans-serif"; ctx.textAlign = "center"; ctx.fillText(count === 1 ? "YOU" : "DRIVER " + (index + 1), w * .33, 138);
            if (driver.ended) { ctx.fillStyle = "rgba(0,0,0,.58)"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "bold 26px sans-serif"; ctx.fillText("CRASH!", cx, 230); ctx.font = "16px sans-serif"; ctx.fillText(Math.floor(driver.distance) + " m", cx, 260); }
            ctx.restore();
        };
        const loop = now => {
            if (!canvas.isConnected || $("active-game-view").style.display === "none") { if (window.onkeydown === handler) { window.onkeydown = null; window.onkeyup = null; } return; }
            const dt = last ? Math.min(.04, (now - last) / 1000) : .016; last = now;
            drivers.forEach((driver, i) => {
                if (driver.ended) return;
                const c = controls[i], down = action => c[action].some(key => keys[key]);
                if (down("left")) driver.x = Math.max(-.92, driver.x - dt * 1.25);
                if (down("right")) driver.x = Math.min(.92, driver.x + dt * 1.25);
                if (down("gas")) driver.speed = Math.min(1, driver.speed + dt * .3); else driver.speed = Math.max(.4, driver.speed - dt * .025);
                if (down("brake")) driver.speed = Math.max(.25, driver.speed - dt * .55);
                driver.distance += driver.speed * dt * 95; driver.spawn -= dt;
                if (driver.spawn <= 0) { driver.traffic.push({ lane: Math.floor(Math.random() * 3) - 1, z: .02, color: ["#fb7185", "#fbbf24", "#a78bfa", "#f8fafc"][Math.floor(Math.random() * 4)] }); driver.spawn = Math.max(.5, 1.15 - driver.speed * .25) + Math.random() * .45; }
                driver.traffic.forEach(car => { car.z += dt * (.28 + driver.speed * .27); if (car.z > .83 && car.z < 1.03 && Math.abs(driver.x - car.lane * .58) < .27) driver.ended = true; });
                driver.traffic = driver.traffic.filter(car => car.z < 1.08);
                $("hh-stat-" + i).textContent = Math.floor(driver.distance) + " m · " + Math.round(driver.speed * 180) + " km/h";
            });
            if (drivers.every(driver => driver.ended)) {
                const message = count === 2 ? (Math.abs(drivers[0].distance - drivers[1].distance) < 1 ? "Draw!" : "Driver " + (drivers[0].distance > drivers[1].distance ? "1" : "2") + " wins!") : "Crash! You drove " + Math.floor(drivers[0].distance) + " m.";
                $("hh-message").textContent = message + " Select Restart Drive to race again.";
            }
            ctx.fillStyle = "#09090b"; ctx.fillRect(0, 0, 900, 500); drivers.forEach(drawView); if (count === 2) { ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(450, 0); ctx.lineTo(450, 500); ctx.stroke(); }
            requestAnimationFrame(loop);
        };
        restart(); requestAnimationFrame(loop);
    };
    $("hh-one").onclick = () => start(1); $("hh-two").onclick = () => start(2);
}

function loadSnakesAndLadders(st) {
    const ladders = { 4: 14, 9: 31, 20: 38, 28: 84, 40: 59, 51: 67, 63: 81, 71: 91 };
    const snakes = { 17: 7, 54: 34, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 99: 78 };
    let positions = [0, 0], turn = 0, busy = false, over = false;
         st.innerHTML = '<div class="snl-game"><div class="snl-head"><div><span class="eyebrow">RACE TO 100</span><h2>Snakes vs. Ladders</h2><p>Roll a six-sided die. Land exactly on 100 to win.</p></div><div class="snl-dice" id="snl-die">⚀</div></div><div class="snl-players" aria-label="Player positions"><div class="snl-player-card" id="snl-you-card"><span class="snl-player-avatar you-avatar">Y</span><span class="snl-player-details"><strong>You</strong><small id="snl-you-position">Starting · square 0</small></span><span class="snl-turn-indicator">YOUR TURN</span></div><div class="snl-player-card" id="snl-bot-card"><span class="snl-player-avatar bot-avatar">B</span><span class="snl-player-details"><strong>Bot</strong><small id="snl-bot-position">Starting · square 0</small></span><span class="snl-turn-indicator">BOT TURN</span></div></div><div class="snl-board" id="snl-board" role="grid" aria-label="Snakes and ladders board"></div><div class="snl-bottom"><p class="snl-status" id="snl-status" aria-live="polite">Your turn — roll the die!</p><button class="btn-primary" id="snl-roll">Roll die</button><button class="btn-secondary" id="snl-reset">New game</button></div><div class="snl-legend"><span><i class="snl-legend-token you-avatar">Y</i> You</span><span><i class="snl-legend-token bot-avatar">B</i> Bot</span><span>🪜 Ladder</span><span>🐍 Snake</span></div></div>';
         const board = $("snl-board"), status = $("snl-status"), die = $("snl-die"), roll = $("snl-roll");
     const render = () => {
         board.innerHTML = "";
         $("snl-you-card").classList.toggle("active", turn === 0 && !over);
         $("snl-bot-card").classList.toggle("active", turn === 1 && !over);
         $("snl-you-position").textContent = positions[0] === 0 ? "Starting · square 0" : "Square " + positions[0] + (positions[0] === 100 ? " · FINISH!" : "");
         $("snl-bot-position").textContent = positions[1] === 0 ? "Starting · square 0" : "Square " + positions[1] + (positions[1] === 100 ? " · FINISH!" : "");
         for (let row = 9; row >= 0; row--) for (let col = 0; col < 10; col++) {
             const n = row % 2 === 0 ? row * 10 + col + 1 : row * 10 + (10 - col);
             const special = ladders[n] ? "🪜" : snakes[n] ? "🐍" : "";
             const cell = document.createElement("div");
             cell.className = "snl-cell" + ((row + col) % 2 ? " alt" : "") + (ladders[n] ? " ladder" : "") + (snakes[n] ? " snake" : "");
             cell.innerHTML = '<span class="snl-number">' + n + '</span>' + (special ? '<span class="snl-special" title="' + (ladders[n] ? "Ladder to " + ladders[n] : "Snake to " + snakes[n]) + '">' + special + '</span>' : '') + '<span class="snl-tokens">' + (positions[0] === n ? '<i class="snl-player" aria-label="You">Y</i>' : '') + (positions[1] === n ? '<i class="snl-bot" aria-label="Bot">B</i>' : '') + '</span>';
             board.appendChild(cell);
         }
     };
    const newGame = () => { positions = [0, 0]; turn = 0; busy = false; over = false; die.textContent = "⚀"; roll.disabled = false; status.textContent = "Your turn — roll the die!"; render(); };
    const doRoll = isBot => {
        if (busy || over || turn !== (isBot ? 1 : 0)) return;
        busy = true; roll.disabled = true;
        const n = Math.floor(Math.random() * 6) + 1;
        die.textContent = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"][n - 1];
        const before = positions[turn];
        let message = (isBot ? "Bot" : "You") + " rolled " + n + ". ";
        if (before + n <= 100) {
            positions[turn] = before + n;
            const landing = positions[turn];
            if (ladders[landing]) { positions[turn] = ladders[landing]; message += "Climb the ladder from " + landing + " to " + ladders[landing] + "! "; }
            else if (snakes[landing]) { positions[turn] = snakes[landing]; message += "A snake slides you from " + landing + " to " + snakes[landing] + ". "; }
        } else message += "You need an exact roll to reach 100. ";
        render();
        if (positions[turn] === 100) { over = true; status.textContent = message + (isBot ? "The bot wins!" : "You win!"); busy = false; return; }
        turn = 1 - turn;
        status.textContent = message + (isBot ? "Your turn." : "Bot is rolling…");
        if (isBot) { busy = false; roll.disabled = false; }
        else setTimeout(() => { busy = false; doRoll(true); }, 850);
        if (isBot) roll.disabled = true;
        if (isBot) setTimeout(() => { if (!over) { roll.disabled = false; status.textContent += " Roll the die."; } }, 700);
    };
    roll.onclick = () => doRoll(false); $("snl-reset").onclick = newGame; render();
}

function loadChessVsBot(st) {
    const glyph = { wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙", bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟" };
    const values = { p: 100, n: 320, b: 335, r: 500, q: 900, k: 20000 };
    const initialBoard = () => {
        const b = Array(64).fill(null), back = "rnbqkbnr";
        for (let c = 0; c < 8; c++) { b[c] = { color: "b", type: back[c] }; b[8 + c] = { color: "b", type: "p" }; b[48 + c] = { color: "w", type: "p" }; b[56 + c] = { color: "w", type: back[c] }; }
        return { board: b, turn: "w", castle: { K: true, Q: true, k: true, q: true }, ep: -1, half: 0, full: 1, history: {} };
    };
    let game = initialBoard(), selected = -1, targets = [], pending = null, thinking = false, ended = false;
    st.innerHTML = '<div class="chess-game"><div class="chess-info"><div><span class="eyebrow">YOU ARE WHITE</span><h2>Chess vs. Bot</h2></div><p class="chess-status" id="chess-status" aria-live="polite">Your move.</p><button class="btn-secondary" id="chess-new">New game</button></div><div class="chess-layout"><div class="chess-board" id="chess-board" role="grid" aria-label="Chess board"></div><aside class="chess-side"><h3>Move list</h3><div id="chess-moves" class="chess-moves">Game start</div><div class="chess-promotion" id="chess-promotion" hidden><strong>Promote pawn to:</strong><div><button data-promote="q">♕ Queen</button><button data-promote="r">♖ Rook</button><button data-promote="b">♗ Bishop</button><button data-promote="n">♘ Knight</button></div></div><p class="chess-hint">Click a piece, then a highlighted square. Bot plays Black.</p></aside></div></div>';
    const boardEl = $("chess-board"), statusEl = $("chess-status"), moveEl = $("chess-moves"), promotionEl = $("chess-promotion");
    const colorName = c => c === "w" ? "White" : "Black";
    const onBoard = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
    const findKing = (s, color) => s.board.findIndex(p => p && p.color === color && p.type === "k");
    const attacked = (s, square, by) => {
        const r = square >> 3, c = square & 7, b = s.board;
        const pawnRow = r + (by === "w" ? 1 : -1);
        for (const dc of [-1, 1]) if (onBoard(pawnRow, c + dc)) { const p = b[pawnRow * 8 + c + dc]; if (p && p.color === by && p.type === "p") return true; }
        for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) if (onBoard(r+dr,c+dc)) { const p=b[(r+dr)*8+c+dc]; if(p&&p.color===by&&p.type==="n") return true; }
        for (const [dr,dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) { let rr=r+dr,cc=c+dc; while(onBoard(rr,cc)){const p=b[rr*8+cc];if(p){if(p.color===by&&(p.type==="k"||(dr===0||dc===0?(p.type==="q"||p.type==="r"):(p.type==="q"||p.type==="b"))))return true;break;}rr+=dr;cc+=dc;} }
        return false;
    };
    const inCheck = (s, color) => { const k = findKing(s, color); return k < 0 || attacked(s, k, color === "w" ? "b" : "w"); };
    const pseudoMoves = (s, from) => {
        const b=s.board, p=b[from], out=[]; if(!p)return out;
        const r=from>>3,c=from&7, enemy=p.color==="w"?"b":"w";
        const add=(to,extra={})=>{if(to>=0&&to<64&&(!b[to]||b[to].color!==p.color))out.push({from,to,...extra});};
        if(p.type==="p"){
            const d=p.color==="w"?-1:1, start=p.color==="w"?6:1, nr=r+d;
            if(onBoard(nr,c)&&!b[nr*8+c]){add(nr*8+c);if(r===start&&!b[(r+2*d)*8+c])add((r+2*d)*8+c,{double:true});}
            for(const dc of [-1,1])if(onBoard(nr,c+dc)){const to=nr*8+c+dc;if(b[to]&&b[to].color===enemy)add(to);else if(to===s.ep)add(to,{ep:true});}
        } else if(p.type==="n"){
            for(const[dr,dc]of[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]])if(onBoard(r+dr,c+dc))add((r+dr)*8+c+dc);
        } else {
            const dirs=p.type==="b"?[[-1,-1],[-1,1],[1,-1],[1,1]]:p.type==="r"?[[-1,0],[1,0],[0,-1],[0,1]]:[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
            for(const[dr,dc]of dirs){let rr=r+dr,cc=c+dc;while(onBoard(rr,cc)){const to=rr*8+cc;if(!b[to])out.push({from,to});else{if(b[to].color!==p.color)out.push({from,to});break;}if(p.type==="k")break;rr+=dr;cc+=dc;}}
            if(p.type==="k"&&r===(p.color==="w"?7:0)&&c===4&&!inCheck(s,p.color)){
                const right=p.color==="w"?"K":"k",left=p.color==="w"?"Q":"q",row=r;
                if(s.castle[right]&&!b[row*8+5]&&!b[row*8+6]&&b[row*8+7]?.type==="r"&&b[row*8+7]?.color===p.color&&!attacked(s,row*8+5,enemy)&&!attacked(s,row*8+6,enemy))out.push({from,to:row*8+6,castle:"K"});
                if(s.castle[left]&&!b[row*8+1]&&!b[row*8+2]&&!b[row*8+3]&&b[row*8]?.type==="r"&&b[row*8]?.color===p.color&&!attacked(s,row*8+3,enemy)&&!attacked(s,row*8+2,enemy))out.push({from,to:row*8+2,castle:"Q"});
            }
        }
        return out;
    };
    const applyMove=(s,m,promotion="q")=>{
        const n={board:s.board.map(p=>p?{...p}:null),turn:s.turn==="w"?"b":"w",castle:{...s.castle},ep:-1,half:s.half+1,full:s.full+(s.turn==="b"?1:0),history:{...s.history}};
        const p=n.board[m.from], captured=n.board[m.to];n.board[m.from]=null;n.half=(p.type==="p"||captured||m.ep)?0:n.half;
        if(m.ep)n.board[m.to+(p.color==="w"?8:-8)]=null;
        n.board[m.to]=m.promotion?{color:p.color,type:promotion}:p;
        if(m.double)n.ep=m.from+(p.color==="w"?-8:8);
        if(m.castle){const row=p.color==="w"?56:0,rookFrom=row+(m.castle==="K"?7:0),rookTo=row+(m.castle==="K"?5:3);n.board[rookTo]=n.board[rookFrom];n.board[rookFrom]=null;}
        if(p.type==="k"){if(p.color==="w"){n.castle.K=false;n.castle.Q=false;}else{n.castle.k=false;n.castle.q=false;}}
        if(p.type==="r"){if(m.from===56)n.castle.Q=false;if(m.from===63)n.castle.K=false;if(m.from===0)n.castle.q=false;if(m.from===7)n.castle.k=false;}
        if(captured?.type==="r"){if(m.to===56)n.castle.Q=false;if(m.to===63)n.castle.K=false;if(m.to===0)n.castle.q=false;if(m.to===7)n.castle.k=false;}
        return n;
    };
    const legalMoves=(s,color=s.turn)=>{const all=[];for(let i=0;i<64;i++)if(s.board[i]?.color===color)for(const m of pseudoMoves(s,i)){const test=applyMove(s,m);if(!inCheck(test,color))all.push(m);}return all;};
    const positionKey=s=>s.board.map(p=>p?p.color+p.type:"..").join("")+s.turn+Object.keys(s.castle).filter(k=>s.castle[k]).join("")+s.ep;
    const insufficient=s=>{const pieces=s.board.filter(p=>p&&p.type!=="k");if(!pieces.length)return true;if(pieces.length===1&&["b","n"].includes(pieces[0].type))return true;return pieces.length>0&&pieces.every(p=>p.type==="b")&&new Set(s.board.map((p,i)=>p&&p.type==="b"?((i>>3)+(i&7))%2:null).filter(x=>x!==null)).size===1;};
    const san=(s,m,moves)=>{const p=s.board[m.from],file="abcdefgh"[m.from&7],rank=8-(m.from>>3),capture=Boolean(s.board[m.to]||m.ep);let text=p.type==="p"?(capture?file+"x":""):p.type.toUpperCase();if(p.type!=="p"){const peers=moves.filter(x=>x.to===m.to&&x.from!==m.from&&s.board[x.from]?.type===p.type);if(peers.length)text+=peers.some(x=>(x.from&7)!==(m.from&7))?file:String(rank);}return text+(capture?"x":"")+"abcdefgh"[m.to&7]+(8-(m.to>>3))+(m.castle==="K"?"":"");};
    const render=()=>{
        boardEl.innerHTML="";const checkSquare=inCheck(game,game.turn)?findKing(game,game.turn):-1;
        for(let i=0;i<64;i++){const p=game.board[i],cell=document.createElement("button");cell.type="button";cell.className="chess-square "+(((i>>3)+(i&7))%2?"dark":"light");if(i===selected)cell.classList.add("selected");if(targets.some(m=>m.to===i))cell.classList.add(p?"capture-target":"move-target");if(i===checkSquare)cell.classList.add("in-check");cell.setAttribute("role","gridcell");cell.setAttribute("aria-label",(p?(colorName(p.color)+" "+({p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"}[p.type])):"empty")+" square "+"abcdefgh"[i&7]+(8-(i>>3)));cell.innerHTML=(p?'<span class="chess-piece '+(p.color==="w"?"white-piece":"black-piece")+'">'+glyph[p.color+p.type]+'</span>':'')+((i&7)===0?'<small class="chess-coord">'+(8-(i>>3))+'</small>':'')+((i>>3)===7?'<small class="chess-file">'+'abcdefgh'[i&7]+'</small>':'');cell.onclick=()=>clickSquare(i);boardEl.appendChild(cell);}
    };
    const finishStatus=()=>{
        const moves=legalMoves(game),check=inCheck(game,game.turn),key=positionKey(game);game.history[key]=(game.history[key]||0)+1;
        if(!moves.length){ended=true;statusEl.textContent=check?(game.turn==="w"?"Checkmate — the bot wins.":"Checkmate — you win!"):"Draw by stalemate.";return;}
        if(game.history[key]>=3){ended=true;statusEl.textContent="Draw by threefold repetition.";return;}
        if(game.half>=100){ended=true;statusEl.textContent="Draw by the fifty-move rule.";return;}
        if(insufficient(game)){ended=true;statusEl.textContent="Draw — insufficient material.";return;}
        statusEl.textContent=(game.turn==="b"?"Bot to move.":"Your move.")+(check?" Check!":"");
    };
    const squareName=i=>"abcdefgh"[i&7]+(8-(i>>3));
    const commit=(m,promotion="q")=>{
        const before=game, piece=before.board[m.from], moves=legalMoves(before), notation=m.castle?(m.castle==="K"?"O-O":"O-O-O"):san(before,m,moves)+(before.board[m.to]||m.ep?"x":"");
        const capture=Boolean(before.board[m.to]||m.ep);let moveText=m.castle?(m.castle==="K"?"O-O":"O-O-O"):(piece.type==="p"&&capture?squareName(m.from).slice(0,1)+"x":"")+squareName(m.to)+(m.promotion?"="+promotion.toUpperCase():"");
        game=applyMove(before,m,promotion);selected=-1;targets=[];pending=null;promotionEl.hidden=true;
        const nextMoves=legalMoves(game),check=inCheck(game,game.turn);if(!nextMoves.length&&check)moveText+="#";else if(check)moveText+="+";
        const row=before.turn==="w"?document.createElement("div"):moveEl.lastElementChild;if(before.turn==="w"){row.className="chess-move-row";row.innerHTML='<span class="chess-move-number">'+before.full+'.</span><span>'+moveText+'</span><span class="chess-bot-move"></span>';moveEl.appendChild(row);}else if(row?.classList.contains("chess-move-row")){row.lastElementChild.textContent=moveText;}
        moveEl.scrollTop=moveEl.scrollHeight;finishStatus();render();if(!ended&&game.turn==="b")setTimeout(botMove,450);
    };
    const clickSquare=i=>{
        if(ended||thinking||game.turn!=="w"||pending)return;
        const target=targets.find(m=>m.to===i);if(target){if(target.promotion){pending=target;promotionEl.hidden=false;return;}commit(target);return;}
        if(game.board[i]?.color==="w"){selected=i;targets=legalMoves(game).filter(m=>m.from===i);render();return;}selected=-1;targets=[];render();
    };
    const evaluate=s=>{let score=0;for(let i=0;i<64;i++){const p=s.board[i];if(!p)continue;const advance=p.type==="p"?(p.color==="b"?(i>>3)-1:6-(i>>3))*7:0;score+=(p.color==="b"?1:-1)*(values[p.type]+advance); }return score;};
    const botMove=()=>{
        if(ended||game.turn!=="b"||!boardEl.isConnected)return;thinking=true;
        const moves=legalMoves(game);if(!moves.length){thinking=false;finishStatus();return;}
        let best=-Infinity,choices=[];
        for(const m of moves){const candidate=applyMove(game,m,m.promotion?"q":"q"), replies=legalMoves(candidate), mate=!replies.length&&inCheck(candidate,"w"), score=(mate?100000:evaluate(candidate)-evaluate(game))+(game.board[m.to]?values[game.board[m.to].type]*0.72:0)+(m.ep?70:0)+(Math.random()*16);if(score>best){best=score;choices=[m];}else if(score===best)choices.push(m);}
        thinking=false;const move=choices[Math.floor(Math.random()*choices.length)];if(move)commit(move);
    };
    const reset=()=>{game=initialBoard();selected=-1;targets=[];pending=null;thinking=false;ended=false;moveEl.innerHTML="Game start";promotionEl.hidden=true;finishStatus();render();};
    promotionEl.querySelectorAll("[data-promote]").forEach(button=>button.onclick=()=>{if(pending){const move={...pending,promotion:true};commit(move,button.dataset.promote);}});
    $("chess-new").onclick=reset;reset();
}

function loadWildTrails(st) {
    const typeChart = {
        Fire: { Grass: 2, Water: .5, Fire: .5, Electric: 1, Normal: 1 },
        Water: { Fire: 2, Grass: .5, Water: .5, Electric: 1, Normal: 1 },
        Grass: { Water: 2, Fire: .5, Grass: .5, Electric: 1, Normal: 1 },
        Electric: { Water: 1, Grass: 1, Fire: 1, Electric: .5, Normal: 1 },
        Normal: { Fire: 1, Water: 1, Grass: 1, Electric: 1, Normal: 1 }
    };
    const move = (name, type, power) => ({ name, type, power });
    const dex = [
        { name: "Charmander", type: "Fire", icon: "🦎", hp: 92, attack: 20, moves: [move("Scratch", "Normal", 15), move("Ember", "Fire", 25)] },
        { name: "Bulbasaur", type: "Grass", icon: "🌱", hp: 100, attack: 18, moves: [move("Tackle", "Normal", 15), move("Vine Whip", "Grass", 25)] },
        { name: "Squirtle", type: "Water", icon: "🐢", hp: 105, attack: 18, moves: [move("Tackle", "Normal", 15), move("Water Gun", "Water", 25)] },
        { name: "Pikachu", type: "Electric", icon: "⚡", hp: 82, attack: 22, moves: [move("Quick Attack", "Normal", 16), move("Thunder Shock", "Electric", 25)] },
        { name: "Pidgey", type: "Normal", icon: "🐦", hp: 72, attack: 15, moves: [move("Peck", "Normal", 16), move("Gust", "Normal", 22)] },
        { name: "Vulpix", type: "Fire", icon: "🦊", hp: 78, attack: 17, moves: [move("Quick Attack", "Normal", 16), move("Ember", "Fire", 23)] },
        { name: "Oddish", type: "Grass", icon: "🌿", hp: 84, attack: 17, moves: [move("Tackle", "Normal", 15), move("Leaf Flick", "Grass", 24)] },
        { name: "Psyduck", type: "Water", icon: "🦆", hp: 88, attack: 18, moves: [move("Scratch", "Normal", 16), move("Bubble", "Water", 24)] }
    ];
    const routes = [
        { name: "Meadow Route", icon: "🌼", wild: ["Pidgey", "Bulbasaur", "Oddish", "Pikachu"] },
        { name: "Cinder Trail", icon: "🌋", wild: ["Charmander", "Vulpix", "Pidgey", "Pikachu"] },
        { name: "Bluebell Shore", icon: "🌊", wild: ["Squirtle", "Psyduck", "Pidgey", "Oddish"] }
    ];
    const makePokemon = (data, wild = false) => ({ ...data, hp: data.hp, maxHp: data.hp, moves: data.moves.map(m => ({ ...m })), wild });
    let party = [makePokemon(dex[0])], activeIndex = 0, wild = null, balls = 8, coins = 0, caught = 0, routeIndex = 0, busy = false, battleOver = false;
    st.innerHTML = '<div class="wild-game"><header class="wild-heading"><div><span class="eyebrow">GAME IN TESTING</span><h2>Wild Trails</h2><p>Explore scenic routes, befriend wild Pokémon, and stop by the Pokémon Center.</p></div><div class="wild-trainer"><span>🧢</span><small>ROOKIE TRAINER</small></div></header>' +
        '<div class="wild-hud"><div><span>POKÉ BALLS</span><strong id="wild-balls">8</strong></div><div><span>POKÉDOLLARS</span><strong id="wild-coins">0</strong></div><div><span>CAUGHT</span><strong id="wild-caught">0</strong></div><div><span>PARTY</span><strong id="wild-party-count">1 / 6</strong></div></div>' +
        '<section class="wild-route"><div class="wild-landscape"><div class="wild-sun"></div><div class="wild-cloud wild-cloud-one"></div><div class="wild-cloud wild-cloud-two"></div><div class="wild-hill wild-hill-back"></div><div class="wild-hill wild-hill-front"></div><span class="wild-grass grass-one">✦</span><span class="wild-grass grass-two">✿</span><span class="wild-grass grass-three">✦</span><span class="wild-landmark" id="wild-landmark">🌼</span></div><div class="wild-route-info"><div><span class="eyebrow">CURRENT ROUTE</span><h3 id="wild-route-name">Meadow Route</h3><p id="wild-route-copy">Tall grass rustles nearby. What might be hiding there?</p></div><label class="wild-route-select">Travel to<select id="wild-route-select"></select></label></div></section>' +
                 '<section class="wild-world-panel"><div class="wild-world-heading"><div><span class="eyebrow">YOUR ADVENTURE</span><h3>Explore the world</h3><p>Walk with WASD / arrow keys or the controls. Get close to a place, then press E or tap Enter.</p></div><span class="wild-world-coords" id="wild-world-coords">Meadow Route</span></div><div class="wild-overworld" id="wild-overworld" tabindex="0" role="application" aria-label="Adventure map. Use arrow keys or WASD to walk."><button class="wild-place wild-place-grass" data-place="grass" style="--col:3;--row:2" type="button" aria-label="Tall grass"><span>🌾</span><small>Tall grass</small></button><button class="wild-place wild-place-stop" data-place="stop" style="--col:8;--row:3" type="button" aria-label="PokéStop"><span>🔵</span><small>PokéStop</small></button><button class="wild-place wild-place-center" data-place="center" style="--col:10;--row:5" type="button" aria-label="Pokémon Center"><span>🏥</span><small>Pokémon Center</small></button><button class="wild-place wild-place-sign" data-place="sign" style="--col:2;--row:6" type="button" aria-label="Route sign"><span>🪧</span><small>Route sign</small></button><span class="wild-player" id="wild-player" style="--col:6;--row:4" aria-label="You">🧢</span></div><div class="wild-world-controls"><div class="wild-dpad" aria-label="Movement controls"><button type="button" data-step="0,-1" aria-label="Walk up">▲</button><button type="button" data-step="-1,0" aria-label="Walk left">◀</button><button type="button" data-step="0,1" aria-label="Walk down">▼</button><button type="button" data-step="1,0" aria-label="Walk right">▶</button></div><div class="wild-nearby"><span id="wild-nearby-copy" aria-live="polite">Walk around and see what you find.</span><button class="wild-enter-button" id="wild-enter" type="button" disabled>Nothing nearby</button></div></div><p class="wild-place-message" id="wild-place-message" aria-live="polite">The trails are open. Head to the blue PokéStop for supplies!</p></section>' +
         '<div class="wild-adventure-actions"><button class="wild-explore" id="wild-explore">🌾 Explore the tall grass</button><button class="wild-center-button" id="wild-center">🏥 Visit Pokémon Center</button></div>' +
        '<section class="wild-battle" id="wild-battle" hidden><div class="wild-battle-top"><span class="eyebrow" id="wild-battle-label">WILD ENCOUNTER</span><span class="wild-type" id="wild-type">GRASS</span></div><div class="wild-scene"><div class="wild-mon wild-enemy"><div class="wild-status"><strong id="wild-enemy-name">Wild Pokémon</strong><span id="wild-enemy-hp-text">HP 100 / 100</span><div class="wild-hp"><i id="wild-enemy-hp"></i></div></div><div class="wild-creature" id="wild-enemy-icon">🌱</div></div><div class="wild-mon wild-player"><div class="wild-creature" id="wild-player-icon">🦎</div><div class="wild-status"><strong id="wild-player-name">Charmander</strong><span id="wild-player-hp-text">HP 92 / 92</span><div class="wild-hp"><i id="wild-player-hp"></i></div></div></div></div><div class="wild-battle-bottom"><div class="wild-log" id="wild-log" aria-live="polite">A wild Pokémon appeared!</div><div class="wild-controls" id="wild-controls"></div></div></section>' +
        '<section class="wild-party-panel"><div class="wild-section-title"><div><span class="eyebrow">YOUR TEAM</span><h3>Pokémon Party</h3></div><span class="wild-team-note">Choose who leads</span></div><div class="wild-party" id="wild-party"></div></section>' +
        '<p class="wild-tip">Type matchups matter: Fire beats Grass, Water beats Fire, and Grass beats Water. Weaken wild Pokémon before throwing a Poké Ball!</p></div>';

    const $w = id => st.querySelector("#" + id);
    const currentRoute = () => routes[routeIndex];
    const log = message => { const el = $w("wild-log"); if (el) el.textContent = message; };
    const hpBar = (pokemon, element) => { element.style.width = Math.max(0, pokemon.hp / pokemon.maxHp * 100) + "%"; element.classList.toggle("low", pokemon.hp / pokemon.maxHp < .3); };
    const updateHud = () => {
        $w("wild-balls").textContent = balls; $w("wild-coins").textContent = coins;
        $w("wild-caught").textContent = caught; $w("wild-party-count").textContent = party.length + " / 6";
        const leader = party[activeIndex];
        $w("wild-player-name").textContent = leader.name;
        $w("wild-player-icon").textContent = leader.icon;
        $w("wild-player-hp-text").textContent = "HP " + leader.hp + " / " + leader.maxHp;
        hpBar(leader, $w("wild-player-hp"));
        renderParty();
    };
    const renderParty = () => {
        $w("wild-party").innerHTML = party.map((pokemon, index) => '<button class="wild-party-card' + (index === activeIndex ? ' active' : '') + '" data-party="' + index + '" ' + (busy || wild || pokemon.hp <= 0 || index === activeIndex ? 'disabled' : '') + '><span class="wild-party-icon">' + pokemon.icon + '</span><span class="wild-party-details"><strong>' + pokemon.name + '</strong><small>' + pokemon.type + ' · ' + pokemon.hp + '/' + pokemon.maxHp + ' HP</small><i class="wild-party-hp"><b style="width:' + (pokemon.hp / pokemon.maxHp * 100) + '%"></b></i></span>' + (index === activeIndex ? '<span class="wild-lead">LEAD</span>' : '') + '</button>').join("");
        $w("wild-party").querySelectorAll("[data-party]").forEach(button => button.onclick = () => { activeIndex = Number(button.dataset.party); updateHud(); });
    };
    const finishBattle = message => {
        battleOver = true; busy = false;
        if (wild) wild = null;
        log(message); updateHud(); renderControls();
    };
    const renderControls = () => {
        const controls = $w("wild-controls");
        if (!wild) {
            controls.innerHTML = '<button class="wild-action" id="wild-continue">Continue exploring</button>';
                         $w("wild-continue").onclick = () => { $w("wild-battle").hidden = true; $w("wild-explore").disabled = false; battleOver = false; if (typeof setPlayerPosition === "function") setPlayerPosition(); };
            return;
        }
        controls.innerHTML = '<div class="wild-move-grid">' + party[activeIndex].moves.map((m, i) => '<button class="wild-action wild-move" data-move="' + i + '" ' + (busy ? 'disabled' : '') + '><strong>' + m.name + '</strong><small>' + m.type + ' · ' + m.power + ' power</small></button>').join("") + '</div><div class="wild-tool-row"><button class="wild-ball-button" id="wild-throw" ' + (busy || balls <= 0 || party.length >= 6 ? 'disabled' : '') + '>🔴 Throw Poké Ball · ' + balls + '</button><button class="wild-run-button" id="wild-run" ' + (busy ? 'disabled' : '') + '>Run away</button></div>';
        controls.querySelectorAll("[data-move]").forEach(button => button.onclick = () => playerMove(Number(button.dataset.move)));
        $w("wild-throw").onclick = throwBall;
        $w("wild-run").onclick = () => { if (busy) return; finishBattle("You safely escaped. The trail is waiting!"); };
    };
    const showBattle = pokemon => {
        wild = makePokemon(pokemon, true); busy = false; battleOver = false;
        $w("wild-battle").hidden = false; $w("wild-battle-label").textContent = "A WILD " + wild.name.toUpperCase() + " APPEARED!";
        $w("wild-type").textContent = wild.type.toUpperCase(); $w("wild-enemy-name").textContent = "Wild " + wild.name;
        $w("wild-enemy-icon").textContent = wild.icon; $w("wild-enemy-hp-text").textContent = "HP " + wild.hp + " / " + wild.maxHp;
        hpBar(wild, $w("wild-enemy-hp")); $w("wild-explore").disabled = true;
        log("A wild " + wild.name + " appeared! What will " + party[activeIndex].name + " do?");
        updateHud(); renderControls();
    };
    const enemyTurn = () => {
        if (!wild || battleOver) return;
        const attacker = wild, defender = party[activeIndex];
        const enemyMove = attacker.moves[Math.floor(Math.random() * attacker.moves.length)];
        const effectiveness = typeChart[enemyMove.type]?.[defender.type] ?? 1;
        const damage = Math.max(1, Math.round((attacker.attack + enemyMove.power) * .5 * effectiveness * (.9 + Math.random() * .2)));
        defender.hp = Math.max(0, defender.hp - damage);
        let message = wild.name + " used " + enemyMove.name + "!";
        if (effectiveness > 1) message += " Super effective!";
        if (effectiveness < 1) message += " Not very effective...";
        message += " " + defender.name + " lost " + damage + " HP.";
        updateHud(); log(message);
        if (defender.hp <= 0) {
            const next = party.findIndex(pokemon => pokemon.hp > 0);
            if (next < 0) {
                busy = false; renderControls();
                log(defender.name + " fainted. Your team needs a rest at the Pokémon Center!");
                return;
            }
            activeIndex = next; updateHud(); log(defender.name + " fainted! Go, " + party[activeIndex].name + "!");
        }
        busy = false; renderControls();
    };
    const playerMove = index => {
        if (busy || !wild) return;
        const attacker = party[activeIndex], moveData = attacker.moves[index];
        busy = true; renderControls();
        const effectiveness = typeChart[moveData.type]?.[wild.type] ?? 1;
        const damage = Math.max(1, Math.round((attacker.attack + moveData.power) * .5 * effectiveness * (.9 + Math.random() * .2)));
        wild.hp = Math.max(0, wild.hp - damage);
        $w("wild-enemy-hp-text").textContent = "HP " + wild.hp + " / " + wild.maxHp; hpBar(wild, $w("wild-enemy-hp"));
        let message = attacker.name + " used " + moveData.name + "!";
        if (effectiveness > 1) message += " It's super effective!";
        if (effectiveness < 1) message += " It's not very effective...";
        message += " " + wild.name + " took " + damage + " damage.";
        log(message);
        if (wild.hp <= 0) {
            coins += 15 + Math.floor(Math.random() * 16);
            finishBattle("Wild " + wild.name + " fainted! You earned some Pokédollars.");
            return;
        }
        setTimeout(enemyTurn, 750);
    };
    const throwBall = () => {
        if (busy || !wild || balls <= 0 || party.length >= 6) return;
        balls--; busy = true; renderControls(); updateHud();
        const hpFactor = 1 - wild.hp / wild.maxHp;
        const chance = Math.min(.92, .18 + hpFactor * .68);
        log("You tossed a Poké Ball...");
        setTimeout(() => {
            if (!wild) return;
            if (Math.random() < chance) {
                const caughtPokemon = makePokemon(dex.find(pokemon => pokemon.name === wild.name));
                party.push(caughtPokemon); caught++; coins += 5;
                finishBattle(wild.name + " was caught! Welcome to the team! +5 Pokédollars.");
            } else {
                log("Oh no! " + wild.name + " broke free!");
                enemyTurn();
            }
        }, 650);
    };
    const center = () => {
        if (wild || busy) { log("Finish this encounter before visiting the Pokémon Center."); return; }
        party.forEach(pokemon => { pokemon.hp = pokemon.maxHp; });
        balls = Math.min(20, balls + 3); updateHud();
        $w("wild-battle").hidden = true; $w("wild-explore").disabled = false;
        log("Welcome to the Pokémon Center! Your whole team is fully rested. The nurse gave you 3 Poké Balls.");
    };
    $w("wild-route-select").innerHTML = routes.map((route, index) => '<option value="' + index + '">' + route.name + '</option>').join("");
    $w("wild-route-select").onchange = event => {
        routeIndex = Number(event.target.value);
        $w("wild-route-name").textContent = currentRoute().name;
        $w("wild-landmark").textContent = currentRoute().icon;
        $w("wild-route-copy").textContent = "A new path stretches ahead. Search the grass for Pokémon!";
    };
    $w("wild-explore").onclick = () => {
        if (wild || busy || party.every(pokemon => pokemon.hp <= 0)) {
            if (party.every(pokemon => pokemon.hp <= 0)) log("Your team is exhausted. Visit the Pokémon Center to heal up!");
            return;
        }
        if (Math.random() < .23) {
            $w("wild-route-copy").textContent = "You explored the trail, but no Pokémon appeared this time. Try again!";
            log("The grass rustles... but nothing came out."); return;
        }
        const possible = currentRoute().wild.map(name => dex.find(pokemon => pokemon.name === name));
        const found = possible[Math.floor(Math.random() * possible.length)];
        $w("wild-route-copy").textContent = "Something is hiding in the tall grass!";
        showBattle(found);
    };
         $w("wild-center").onclick = center;

     const map = $w("wild-overworld"), player = $w("wild-player");
     const places = {
         grass: { x: 3, y: 2, name: "Tall grass" },
         stop: { x: 8, y: 3, name: "PokéStop" },
         center: { x: 10, y: 5, name: "Pokémon Center" },
         sign: { x: 2, y: 6, name: "Route sign" }
     };
     let position = { x: 6, y: 4 }, walkCount = 0, stopReadyAt = 0;
     const setPlayerPosition = () => {
         player.style.setProperty("--col", position.x);
         player.style.setProperty("--row", position.y);
         const nearby = Object.entries(places).find(([, place]) => Math.abs(place.x - position.x) + Math.abs(place.y - position.y) <= 1);
         const enter = $w("wild-enter");
         if (!nearby) {
             $w("wild-nearby-copy").textContent = "Walk around and see what you find.";
             enter.textContent = "Nothing nearby"; enter.disabled = true;
             enter.onclick = null;
             return;
         }
         const [kind, place] = nearby;
         $w("wild-nearby-copy").textContent = "You are near " + place.name + ".";
         enter.disabled = !!wild || busy;
         enter.textContent = kind === "stop" && walkCount < stopReadyAt ? "PokéStop recharging" : "Enter " + place.name;
         enter.disabled = enter.disabled || (kind === "stop" && walkCount < stopReadyAt);
         enter.onclick = () => {
             if (wild || busy) return;
             if (kind === "stop") {
                 balls = Math.min(20, balls + 3); coins += 3; stopReadyAt = walkCount + 5;
                 updateHud(); $w("wild-place-message").textContent = "PokéStop spun! You picked up 3 Poké Balls and 3 Pokédollars. Come back after walking a little.";
             } else if (kind === "center") {
                 center(); $w("wild-place-message").textContent = "Welcome to the Pokémon Center! Your team is healed and your Poké Balls are restocked.";
             } else if (kind === "sign") {
                 routeIndex = (routeIndex + 1) % routes.length;
                 $w("wild-route-select").value = routeIndex;
                 $w("wild-route-name").textContent = currentRoute().name;
                 $w("wild-landmark").textContent = currentRoute().icon;
                 $w("wild-world-coords").textContent = currentRoute().name;
                 $w("wild-route-copy").textContent = "A new trail stretches ahead. Explore to meet its wild Pokémon!";
                 $w("wild-place-message").textContent = "You followed the sign to " + currentRoute().name + ".";
             } else {
                 $w("wild-explore").click();
                 $w("wild-place-message").textContent = "You rustled through the grass looking for Pokémon.";
             }
             setPlayerPosition();
         };
     };
     const walk = (dx, dy) => {
         if (wild || busy) return;
         const nextX = Math.max(1, Math.min(11, position.x + dx));
         const nextY = Math.max(1, Math.min(7, position.y + dy));
         if (nextX === position.x && nextY === position.y) return;
         position = { x: nextX, y: nextY }; walkCount++;
         setPlayerPosition();
         if (position.x === places.grass.x && position.y === places.grass.y && Math.random() < .2 && !party.every(pokemon => pokemon.hp <= 0)) {
             const possible = currentRoute().wild.map(name => dex.find(pokemon => pokemon.name === name));
             $w("wild-route-copy").textContent = "Something rustled in the grass!";
             showBattle(possible[Math.floor(Math.random() * possible.length)]);
         }
     };
     st.addEventListener("keydown", event => {
         if (event.target.matches("input, select, textarea")) return;
         const directions = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] };
         if (directions[event.key]) { event.preventDefault(); walk(...directions[event.key]); }
         if (event.key === "Enter" || event.key.toLowerCase() === "e") { event.preventDefault(); $w("wild-enter").click(); }
     });
     st.querySelectorAll("[data-step]").forEach(button => button.onclick = () => walk(...button.dataset.step.split(",").map(Number)));
     st.querySelectorAll("[data-place]").forEach(button => button.onclick = () => {
         const place = places[button.dataset.place];
         position = { x: place.x, y: place.y }; setPlayerPosition(); map.focus();
     });
     $w("wild-route-select").addEventListener("change", () => { $w("wild-world-coords").textContent = currentRoute().name; });
     setPlayerPosition();
     updateHud(); renderControls();

}

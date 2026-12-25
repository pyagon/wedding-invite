gsap.registerPlugin(ScrollToPlugin, ScrollTrigger);

// Avatar Categories: Default Cute (default Guy 👨), Guy & Girl (one each), and All 12 Zodiac Animals
const AVATAR_CATEGORIES = [
    {
        title: "Default Cute Crew",
        items: [
            { emoji: "👨", label: "Guy" },
            { emoji: "🐻", label: "Bear" },
            { emoji: "🐼", label: "Panda" },
            { emoji: "🐰", label: "Bunny" },
            { emoji: "🦊", label: "Fox" },
            { emoji: "🐱", label: "Kitty" },
            { emoji: "🐶", label: "Puppy" },
            { emoji: "🐨", label: "Koala" },
            { emoji: "🐸", label: "Froggy" },
            { emoji: "🐧", label: "Penguin" },
            { emoji: "🐥", label: "Chick" },
            { emoji: "🦄", label: "Unicorn" },
            { emoji: "🧸", label: "Teddy" }
        ]
    },
    {
        title: "Guy & Girl",
        items: [
            { emoji: "👨", label: "Guy" },
            { emoji: "👩", label: "Girl" }
        ]
    },
    {
        title: "12 Zodiac Animals",
        items: [
            { emoji: "🐭", label: "Rat" },
            { emoji: "🐮", label: "Ox" },
            { emoji: "🐯", label: "Tiger" },
            { emoji: "🐇", label: "Rabbit" },
            { emoji: "🐉", label: "Dragon" },
            { emoji: "🐍", label: "Snake" },
            { emoji: "🐴", label: "Horse" },
            { emoji: "🐐", label: "Goat" },
            { emoji: "🐒", label: "Monkey" },
            { emoji: "🐓", label: "Rooster" },
            { emoji: "🐕", label: "Dog" },
            { emoji: "🐖", label: "Pig" }
        ]
    }
];

const ALL_AVATAR_EMOJIS = AVATAR_CATEGORIES.flatMap(cat => cat.items.map(i => i.emoji));
const DEFAULT_AVATARS = AVATAR_CATEGORIES[0].items.map(i => i.emoji);

// 1. Unified Passenger Itinerary System (Per-Guest Avatar, Meal & Dietary Tracking + Optional Email)
let pax = { adult: 1, kids: 0 };
let passengerDrafts = {
    adult: [{ name: "", avatar: "👨" }],
    kids: []
};
let guestData = {
    primaryName: "",
    email: "",
    passengers: [],
    parking: null
};
// Paste the Google Apps Script Web App URL (ending in /exec) here after deploying.
const GOOGLE_SHEET_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbzoaMj-j1gyJMTrrmU5eDTNqlNPE7OoB2CuX9a7saNd_Zy2QEJm9WTHGHWfg5fVr53e/exec";
let rsvpSubmitted = false;

function submitRsvpToSheet(status) {
    if (rsvpSubmitted) return;
    if (!GOOGLE_SHEET_WEBAPP_URL || GOOGLE_SHEET_WEBAPP_URL.includes("PASTE_YOUR")) {
        console.warn("RSVP not sent: GOOGLE_SHEET_WEBAPP_URL is not set yet.");
        return;
    }
    rsvpSubmitted = true;
    const payload = {
        status: status,
        primaryName: guestData.primaryName || document.getElementById('guestName').value.trim(),
        email: guestData.email || "",
        parking: guestData.parking === true,
        passengers: (guestData.passengers || []).map(p => ({
            name: p.name || "",
            type: p.type || "Adult",
            avatar: p.avatar || "",
            meal: p.meal || "non-veg",
            dietary: p.dietary || ""
        }))
    };
    // text/plain + no-cors avoids a CORS preflight that Apps Script cannot answer.
    fetch(GOOGLE_SHEET_WEBAPP_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
    }).catch(err => {
        console.error("RSVP submit failed:", err);
        rsvpSubmitted = false;
    });
}

let activeMealGuestIndex = 0;
let isEditingFromBoard = false;
let modalTarget = null;
let seatbeltDimTimeout = null;

// 2. Parallax Cloud Track Engine
function initClouds() {
    const container = document.getElementById('clouds');
    if (!container) return;

    const totalClouds = 14;
    for (let i = 0; i < totalClouds; i++) {
        const cloud = document.createElement('div');
        cloud.className = 'cloud';
        container.appendChild(cloud);

        const yPos = (i % 2 === 0)
            ? Math.random() * 200 + 30
            : window.innerHeight - (Math.random() * 200 + 140);

        gsap.set(cloud, {
            x: Math.random() * window.innerWidth,
            y: yPos,
            scale: Math.random() * 0.45 + 0.55,
            opacity: Math.random() * 0.25 + 0.65
        });

        gsap.to(cloud, {
            x: window.innerWidth + 250,
            duration: 32 + Math.random() * 20,
            repeat: -1,
            ease: "none",
            delay: -i * 5
        });
    }
}
initClouds();

// Generate Speed / Wind Action Lines for Takeoff Transition
function initTakeoffLines() {
    const container = document.getElementById('takeoffLines');
    if (!container) return;
    for (let i = 0; i < 32; i++) {
        const line = document.createElement('div');
        line.className = 'speed-line';
        line.style.left = Math.random() * 100 + '%';
        line.style.height = (Math.random() * 130 + 70) + 'px';
        line.style.animationDelay = (Math.random() * 0.8) + 's';
        line.style.animationDuration = (0.45 + Math.random() * 0.35) + 's';
        container.appendChild(line);
    }
}
initTakeoffLines();

function buildAvatarBadgeGroup(containerId, pillClass = 'hud-avatar-pill') {
    const container = document.getElementById(containerId);
    if (!container || !guestData.passengers) return;
    container.innerHTML = '';
    guestData.passengers.forEach(p => {
        const badge = document.createElement('span');
        badge.className = pillClass;
        badge.title = p.name;
        badge.innerText = p.avatar;
        container.appendChild(badge);
    });
}

function syncAvatarsAcrossJourney() {
    if (!guestData.passengers || guestData.passengers.length === 0) return;

    const lead = guestData.passengers[0];
    buildAvatarBadgeGroup('planeAvatarCluster', 'plane-passenger-badge');
    buildAvatarBadgeGroup('takeoffAvatarGroup', 'hud-avatar-pill');
    buildAvatarBadgeGroup('touchdownAvatarGroup', 'hud-avatar-pill');

    const legacyPlane = document.getElementById('planeAvatarBadge');
    const legacyTakeoff = document.getElementById('takeoffAvatarBadge');
    const legacyTouchdown = document.getElementById('touchdownAvatarBadge');
    if (legacyPlane) legacyPlane.innerText = lead.avatar;
    if (legacyTakeoff) legacyTakeoff.innerText = lead.avatar;
    if (legacyTouchdown) legacyTouchdown.innerText = lead.avatar;

    const takeoffSub = document.getElementById('takeoffPassengerSubtext');
    const napBadge = document.getElementById('napAvatarBadge');
    const napLine = document.getElementById('napPassengerLine');
    const napBubbles = document.getElementById('napPassengerBubbles');
    const arrivalStrip = document.getElementById('arrivalCardPaxStrip');
    const confirmedRow = document.getElementById('confirmedAvatarRow');

    if (napBadge) napBadge.innerText = lead.avatar;

    const rosterDisplay = guestData.passengers.map(p => `${p.avatar} ${p.name}`).join(" • ");
    if (takeoffSub) takeoffSub.innerText = `CLIMBING TO CRUISING ALTITUDE • ${rosterDisplay.toUpperCase()}`;
    if (napLine) napLine.innerText = `${rosterDisplay} — drifting off for a quick power nap...`;

    if (napBubbles) {
        napBubbles.innerHTML = '';
        guestData.passengers.forEach(p => {
            const pill = document.createElement('span');
            pill.className = 'nap-guest-pill';
            pill.innerText = `${p.avatar} ${p.name} 💤`;
            napBubbles.appendChild(pill);
        });
    }

    if (arrivalStrip) {
        arrivalStrip.innerHTML = '';
        guestData.passengers.forEach(p => {
            const chip = document.createElement('span');
            chip.className = 'arrival-pax-pill';
            chip.innerText = `${p.avatar} ${p.name}`;
            arrivalStrip.appendChild(chip);
        });
    }

    if (confirmedRow) {
        confirmedRow.innerHTML = '';
        guestData.passengers.forEach(p => {
            const chip = document.createElement('span');
            chip.className = 'confirmed-pax-chip';
            chip.innerText = `${p.avatar} ${p.name}`;
            confirmedRow.appendChild(chip);
        });
    }
}

function setJourneyMilestone(percentage) {
    gsap.to("#progressBar", {
        width: percentage + "%",
        duration: 0.8,
        ease: "power2.out"
    });
}

// 3. Gate Control Interactions
document.getElementById('btnOpenEnvelope').addEventListener('click', () => {
    const nameInput = document.getElementById('guestName');
    const name = nameInput ? nameInput.value.trim() : "";

    if (!name) {
        gsap.to("#guestName", { x: [-12, 12, -12, 12, 0], duration: 0.4 });
        return;
    }

    guestData.primaryName = name;
    if (!passengerDrafts.adult[0].name) {
        passengerDrafts.adult[0].name = name;
    }

    renderPasses();
    gsap.to("#envelope", { rotationY: 180, duration: 0.8, ease: "back.inOut(1.1)" });
});

document.getElementById('btnReject').addEventListener('click', () => {
    const name = document.getElementById('guestName').value.trim();
    if (!name) {
        gsap.to("#guestName", { x: [-12, 12, -12, 12, 0], duration: 0.4 });
        return;
    }
    guestData.primaryName = name;
    submitRsvpToSheet('DECLINED');
    document.getElementById('rejectName').innerText = name;
    gsap.to("#envelopeWrapper", {
        opacity: 0,
        scale: 0.8,
        duration: 0.5,
        onComplete: () => {
            document.getElementById('envelopeWrapper').classList.add('hidden');
            document.getElementById('reject-message').classList.remove('hidden');
        }
    });
});

// 4. Kiosk Counter Operations with Full-Screen Avatar Studio (In-Place Refresh)
function updatePax(type, val) {
    if (type === 'adult') {
        if (pax.adult + val < 1) return;
        pax.adult += val;
        if (val > 0) {
            const nextAvatar = DEFAULT_AVATARS[pax.adult % DEFAULT_AVATARS.length];
            passengerDrafts.adult.push({ name: "", avatar: nextAvatar });
        } else {
            passengerDrafts.adult.pop();
        }
    } else if (type === 'kids') {
        if (pax.kids + val < 0) return;
        pax.kids += val;
        if (val > 0) {
            const nextAvatar = DEFAULT_AVATARS[(pax.kids + 6) % DEFAULT_AVATARS.length];
            passengerDrafts.kids.push({ name: "", avatar: nextAvatar });
        } else {
            passengerDrafts.kids.pop();
        }
    }

    document.getElementById(type + 'Count').innerText = pax[type];

    gsap.fromTo("#kioskIndicator",
        { backgroundColor: "#ff9800", boxShadow: "0 0 15px #ff9800" },
        { backgroundColor: "#2ecc71", boxShadow: "0 0 8px #2ecc71", duration: 0.15, yoyo: true, repeat: 2 }
    );
    renderPasses(true);
}

function refreshAvatarModalSelection(draft) {
    const previewEmoji = document.getElementById('modalPreviewEmoji');
    const previewName = document.getElementById('modalPreviewName');
    if (previewEmoji) previewEmoji.innerText = draft.avatar;
    if (previewName && modalTarget) {
        const guestLabel = draft.name.trim() || (modalTarget.type === 'adult' ? `Adult ${modalTarget.index + 1}` : `Child ${modalTarget.index + 1}`);
        previewName.innerText = `${guestLabel.toUpperCase()} • ${modalTarget.type.toUpperCase()}`;
    }
    document.querySelectorAll('.avatar-tile-btn').forEach(btn => {
        btn.classList.toggle('selected', btn.dataset.emoji === draft.avatar);
    });
}

function openAvatarModal(type, index) {
    modalTarget = { type, index };
    const draft = passengerDrafts[type][index];

    const body = document.getElementById('avatarModalBody');
    if (!body) return;
    body.innerHTML = '';

    AVATAR_CATEGORIES.forEach(cat => {
        const section = document.createElement('div');
        const heading = document.createElement('div');
        heading.className = 'avatar-category-title';
        heading.innerText = cat.title;
        section.appendChild(heading);

        const grid = document.createElement('div');
        grid.className = 'avatar-grid';

        cat.items.forEach(item => {
            const tile = document.createElement('button');
            tile.type = 'button';
            tile.className = 'avatar-tile-btn' + (draft.avatar === item.emoji ? ' selected' : '');
            tile.dataset.emoji = item.emoji;
            tile.innerHTML = `<span class="avatar-tile-emoji">${item.emoji}</span><span class="avatar-tile-label">${item.label}</span>`;
            tile.addEventListener('click', () => {
                draft.avatar = item.emoji;
                renderPasses(false);
                refreshAvatarModalSelection(draft);
            });
            grid.appendChild(tile);
        });

        section.appendChild(grid);
        body.appendChild(section);
    });

    refreshAvatarModalSelection(draft);

    const backdrop = document.getElementById('avatarModalBackdrop');
    if (!backdrop) return;
    backdrop.classList.remove('hidden');
    gsap.fromTo(".avatar-modal-card", { scale: 0.92, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.22, ease: "back.out(1.4)" });
}

function closeAvatarModal() {
    const backdrop = document.getElementById('avatarModalBackdrop');
    if (backdrop) backdrop.classList.add('hidden');
    modalTarget = null;
}

function closeAvatarModalOnBackdrop(e) {
    if (e.target && e.target.id === 'avatarModalBackdrop') {
        closeAvatarModal();
    }
}

function randomizeModalAvatar() {
    if (!modalTarget) return;
    const draft = passengerDrafts[modalTarget.type][modalTarget.index];
    const pool = ALL_AVATAR_EMOJIS.filter(e => e !== draft.avatar);
    const randomEmoji = pool[Math.floor(Math.random() * pool.length)];
    draft.avatar = randomEmoji;
    renderPasses(false);
    refreshAvatarModalSelection(draft);
    gsap.fromTo("#modalPreviewEmoji", { scale: 0.7, rotate: -15 }, { scale: 1, rotate: 0, duration: 0.25, ease: "back.out(1.7)" });
}

function renderPasses(animate = false) {
    const container = document.getElementById('passStackContainer');
    if (!container) return;
    container.innerHTML = '';

    const addEditableCard = (type, index, draft, placeholder) => {
        const div = document.createElement('div');
        div.className = 'boarding-pass-card';

        const avatarBtn = document.createElement('button');
        avatarBtn.type = 'button';
        avatarBtn.className = 'avatar-trigger-btn';
        avatarBtn.title = "Change passenger avatar";
        avatarBtn.innerHTML = `<span class="avatar-trigger-emoji">${draft.avatar}</span><span class="avatar-change-flag">CHANGE</span>`;
        avatarBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openAvatarModal(type, index);
        });

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'pax-name-input';
        input.value = draft.name;
        input.placeholder = placeholder;
        input.addEventListener('input', (e) => {
            passengerDrafts[type][index].name = e.target.value;
        });

        div.appendChild(avatarBtn);
        div.appendChild(input);
        container.appendChild(div);
    };

    for (let i = 0; i < pax.adult; i++) {
        addEditableCard('adult', i, passengerDrafts.adult[i], i === 0 ? "Primary Guest Name" : `Enter Adult ${i + 1} Name`);
    }
    for (let i = 0; i < pax.kids; i++) {
        addEditableCard('kids', i, passengerDrafts.kids[i], `Enter Child ${i + 1} Name`);
    }

    if (animate && container.lastChild) {
        gsap.from(container.lastChild, { x: -15, opacity: 0, duration: 0.25 });
        container.scrollTop = container.scrollHeight;
    }
}

function syncPassengerRoster() {
    const updatedRoster = [];
    let flatIdx = 0;

    passengerDrafts.adult.forEach((d, idx) => {
        const resolvedName = d.name.trim() || (idx === 0 ? guestData.primaryName : `Adult ${idx + 1}`);
        const existing = guestData.passengers[flatIdx] || {};
        updatedRoster.push({
            name: resolvedName,
            type: 'Adult',
            avatar: d.avatar || "👨",
            meal: existing.meal || "",
            dietary: existing.dietary || ""
        });
        flatIdx++;
    });

    passengerDrafts.kids.forEach((d, idx) => {
        const resolvedName = d.name.trim() || `Child ${idx + 1}`;
        const existing = guestData.passengers[flatIdx] || {};
        updatedRoster.push({
            name: resolvedName,
            type: 'Child',
            avatar: d.avatar || "🐥",
            meal: existing.meal || "",
            dietary: existing.dietary || ""
        });
        flatIdx++;
    });

    guestData.passengers = updatedRoster;
    if (activeMealGuestIndex >= guestData.passengers.length) {
        activeMealGuestIndex = 0;
    }
    syncAvatarsAcrossJourney();
}

document.getElementById('btnConfirmCheckIn').addEventListener('click', async () => {
    syncPassengerRoster();
    const total = guestData.passengers.length;
    const output = document.getElementById('physicalTicketOutput');
    const btn = document.getElementById('btnConfirmCheckIn');

    btn.disabled = true;
    btn.innerText = "Printing tickets...";

    for (let i = 0; i < total; i++) {
        const paxObj = guestData.passengers[i];
        const ticket = document.createElement('div');
        ticket.className = 'printed-ticket';
        ticket.innerHTML = `<strong>BOARDING PASS</strong><br><span style="font-size:20px;">${paxObj.avatar}</span> <span style="color:#2980b9; font-weight:bold;">${paxObj.name.toUpperCase()}</span><br>PASS ${i + 1} OF ${total}`;
        output.appendChild(ticket);

        await gsap.fromTo(ticket, { y: -15, opacity: 0 }, { y: 12, opacity: 1, duration: 0.45, ease: "power2.out" });
        await gsap.to(ticket, { y: 45, opacity: 0, duration: 0.35, delay: 0.35 });
        ticket.remove();
    }

    btn.disabled = false;
    btn.innerText = "Issue Boarding Pass";

    renderMealGuestTabs();
    loadGuestMealUI(0);

    if (isEditingFromBoard) {
        isEditingFromBoard = false;
        gsap.to(window, { scrollTo: "#stage-arrivals-board", duration: 1.0, ease: "power2.inOut" });
        await new Promise(r => setTimeout(r, 400));
        refreshBoardManifest();
        return;
    }

    revealInflightJourney();
});

// 5. Extended Takeoff Sequence Auto-Scroll -> In-Flight Cabin
async function revealInflightJourney() {
    syncAvatarsAcrossJourney();
    document.getElementById('globalProgress').style.display = 'block';
    document.body.style.overflowY = "auto";
    document.getElementById('main-content').classList.remove('hidden');

    setJourneyMilestone(35);
    ScrollTrigger.refresh();

    const transEl = document.getElementById('trans1');
    await gsap.to(window, { scrollTo: { y: transEl, offsetY: 0 }, duration: 0.9, ease: "power2.inOut" });
    await gsap.to(window, { scrollTo: { y: transEl.offsetTop + transEl.offsetHeight - window.innerHeight }, duration: 4.8, ease: "none" });
    await gsap.to(window, { scrollTo: "#stage-catering", duration: 1.0, ease: "power2.out" });
    setJourneyMilestone(55);
}

// 6. Per-Passenger Meal & Dietary Selection UI
function renderMealGuestTabs() {
    const tabContainer = document.getElementById('passengerMealTabs');
    if (!tabContainer) return;
    tabContainer.innerHTML = '';

    guestData.passengers.forEach((p, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pax-meal-tab' + (idx === activeMealGuestIndex ? ' active-tab' : '') + (p.meal ? ' has-meal' : '');

        const mealLabel = p.meal === 'non-veg' ? 'Standard' : (p.meal === 'veg' ? 'Veg' : 'Pick Meal');
        btn.innerHTML = `<span>${p.avatar} ${p.name}</span><span class="tab-badge">${mealLabel}</span>`;

        btn.addEventListener('click', () => {
            saveCurrentGuestDietary();
            loadGuestMealUI(idx);
        });
        tabContainer.appendChild(btn);
    });
}

function saveCurrentGuestDietary() {
    if (!guestData.passengers[activeMealGuestIndex]) return;
    const notesEl = document.getElementById('dietaryNotes');
    if (notesEl) {
        guestData.passengers[activeMealGuestIndex].dietary = notesEl.value.trim();
    }
}

function loadGuestMealUI(index) {
    activeMealGuestIndex = index;
    const p = guestData.passengers[index];
    if (!p) return;

    document.getElementById('activeMealGuestLabel').innerText = `Selecting Meal & Dietary Notes for: ${p.avatar} ${p.name} (${p.type})`;
    document.getElementById('napkinGuestTitle').innerText = `Notes / Allergies for ${p.avatar} ${p.name}:`;
    document.getElementById('dietaryNotes').value = p.dietary || "";

    const standardPlate = document.getElementById('mealNonVeg');
    const vegetarianPlate = document.getElementById('mealVeg');
    document.querySelectorAll('.bite-mark').forEach(b => b.classList.remove('bitten'));

    standardPlate.classList.toggle('selected-plate', p.meal === 'non-veg');
    vegetarianPlate.classList.toggle('selected-plate', p.meal === 'veg');

    const nextBtn = document.getElementById('btnNextGuestMeal');
    if (guestData.passengers.length > 1 && index < guestData.passengers.length - 1) {
        nextBtn.classList.remove('hidden');
    } else {
        nextBtn.classList.add('hidden');
    }

    renderMealGuestTabs();
}

document.getElementById('dietaryNotes').addEventListener('input', () => {
    saveCurrentGuestDietary();
});

document.getElementById('btnNextGuestMeal').addEventListener('click', () => {
    saveCurrentGuestDietary();
    if (activeMealGuestIndex < guestData.passengers.length - 1) {
        loadGuestMealUI(activeMealGuestIndex + 1);
    }
});

window.selectMeal = function (type) {
    const p = guestData.passengers[activeMealGuestIndex];
    if (!p) return;

    p.meal = type;
    document.querySelectorAll('.bite-mark').forEach(b => b.classList.remove('bitten'));

    const standardPlate = document.getElementById('mealNonVeg');
    const vegetarianPlate = document.getElementById('mealVeg');
    standardPlate.classList.toggle('selected-plate', type === 'non-veg');
    vegetarianPlate.classList.toggle('selected-plate', type === 'veg');

    renderMealGuestTabs();
};

document.getElementById('btnConfirmMeal').addEventListener('click', async () => {
    saveCurrentGuestDietary();

    const missingIdx = guestData.passengers.findIndex(p => !p.meal);
    if (missingIdx !== -1) {
        loadGuestMealUI(missingIdx);
        document.getElementById('stewardessSpeech').innerText = `"Please select a meal preference for ${guestData.passengers[missingIdx].name} first!"`;
        gsap.fromTo("#platesWrapper", { x: -10 }, { x: 10, duration: 0.08, yoyo: true, repeat: 4 });
        return;
    }

    if (isEditingFromBoard) {
        isEditingFromBoard = false;
        gsap.to(window, { scrollTo: "#stage-arrivals-board", duration: 1.0, ease: "power2.inOut" });
        await new Promise(r => setTimeout(r, 400));
        refreshBoardManifest();
        return;
    }

    const btn = document.getElementById('btnConfirmMeal');
    btn.disabled = true;
    btn.innerText = "Serving meals...";

    const currentMeal = guestData.passengers[activeMealGuestIndex].meal || 'non-veg';
    const activePlate = document.getElementById(currentMeal === 'non-veg' ? 'mealNonVeg' : 'mealVeg');
    const bites = activePlate.querySelectorAll('.bite-mark');

    document.getElementById('stewardessSpeech').innerText = '"Bon Appétit! Enjoy your meals..."';
    await gsap.to(activePlate, { scale: 1.22, duration: 0.35, ease: "back.out(1.5)" });

    for (let i = 0; i < bites.length; i++) {
        await new Promise(r => setTimeout(r, 420));
        bites[i].classList.add('bitten');
        gsap.fromTo(activePlate, { rotation: -4 }, { rotation: 4, duration: 0.12, yoyo: true, repeat: 1 });
    }

    await new Promise(r => setTimeout(r, 500));

    syncAvatarsAcrossJourney();
    const napOverlay = document.getElementById('cabinNapOverlay');
    napOverlay.classList.remove('hidden');
    document.body.classList.add('nap-active');
    gsap.fromTo("#foodComaBubble", { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: "back.out(1.4)" });

    try {
        await gsap.to(napOverlay, { opacity: 1, duration: 2.2, ease: "sine.inOut" });

        setJourneyMilestone(75);
        await new Promise(r => setTimeout(r, 1500));

        document.getElementById('mealServicePhase').classList.add('hidden');
        document.getElementById('arrivalCardPhase').classList.remove('hidden');

        await gsap.to(napOverlay, { opacity: 0, duration: 2.0, ease: "sine.inOut" });
    } finally {
        napOverlay.classList.add('hidden');
        document.body.classList.remove('nap-active');
        btn.disabled = false;
        btn.innerText = "Confirm Meals";
        ScrollTrigger.refresh();
    }
});

// Optional Email Sync inside Arrival Card
const guestEmailInput = document.getElementById('guestEmail');
if (guestEmailInput) {
    guestEmailInput.addEventListener('input', (e) => {
        guestData.email = e.target.value.trim();
    });
}

// Parking / Transport Toggle inside Arrival Card
const transportButtons = document.querySelectorAll('.transport-btn');
const btnConfirmInflight = document.getElementById('btnConfirmInflight');

transportButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        transportButtons.forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');

        const mode = e.currentTarget.getAttribute('data-transport');
        guestData.parking = (mode === 'drive');

        if (btnConfirmInflight.classList.contains('hidden')) {
            btnConfirmInflight.classList.remove('hidden');
            gsap.fromTo(btnConfirmInflight, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.3 });
            ScrollTrigger.refresh();
        }
    });
});

// Accessible Reading Mode Toggle (White BG, Black Text, No Placard)
const btnToggleAccessible = document.getElementById('btnToggleAccessible');
if (btnToggleAccessible) {
    btnToggleAccessible.addEventListener('click', () => {
        const boardStage = document.getElementById('stage-arrivals-board');
        const isEnabled = boardStage.classList.toggle('accessible-mode');
        btnToggleAccessible.setAttribute('aria-pressed', String(isEnabled));
        btnToggleAccessible.innerText = isEnabled
            ? 'Aa Accessible Reading Mode: ON'
            : 'Aa Accessible Reading Mode: OFF';
    });
}

// Airport-Rack Split-Flap Character Cycling Animation (Sequential Rows + Food Choice/Notes + Optional Email + Parking)
const FLAP_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function scrambleFlapCell(el, text, durationMs = 1550, preserveCase = false) {
    if (!el) return Promise.resolve();
    const rawTarget = String(text || "NONE");
    const cleanTarget = preserveCase ? rawTarget : rawTarget.toUpperCase();
    const tokens = Array.from(cleanTarget);
    const startTime = performance.now();
    let lastSwap = 0;
    el.classList.add("flipping");

    return new Promise((resolve) => {
        function tick(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / durationMs, 1);

            if (progress >= 1) {
                el.innerText = cleanTarget;
                el.classList.remove("flipping");
                resolve();
                return;
            }

            const swapInterval = 52 + progress * 85;
            if (now - lastSwap >= swapInterval || el.innerText === "") {
                lastSwap = now;
                let scrambled = "";
                for (let i = 0; i < tokens.length; i++) {
                    const tk = tokens[i];
                    if (tk === " " || tk === "@" || tk === ".") {
                        scrambled += tk;
                    } else if (i / tokens.length < Math.max(0, (progress - 0.25) / 0.75)) {
                        scrambled += tk;
                    } else {
                        scrambled += FLAP_CHARS[Math.floor(Math.random() * FLAP_CHARS.length)];
                    }
                }
                el.innerText = scrambled;
            }
            requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    });
}

function formatMealPref(p) {
    const meal = p.meal === 'veg' ? 'VEGETARIAN' : 'STANDARD';
    const notes = p.dietary ? ` • ${p.dietary}` : '';
    return `${meal}${notes}`;
}

function buildBoardRowsImmediately() {
    const container = document.getElementById('fidsPassengerFlips');
    if (!container) return [];

    const roster = guestData.passengers.length > 0
        ? guestData.passengers
        : [{ avatar: "👨", name: guestData.primaryName || "GUEST", type: "Adult", meal: "non-veg", dietary: "" }];

    container.innerHTML = '';
    return roster.map((p, idx) => {
        const row = document.createElement('div');
        row.className = 'fids-guest-row';

        const meta = document.createElement('div');
        meta.className = 'fids-guest-meta';

        const num = document.createElement('span');
        num.className = 'fids-row-index';
        num.innerText = String(idx + 1).padStart(2, '0');

        const avatar = document.createElement('span');
        avatar.className = 'fids-row-avatar';
        avatar.innerText = p.avatar || "👨";

        const nameCell = document.createElement('span');
        nameCell.className = 'flap-cell';
        nameCell.innerText = '---';

        meta.appendChild(num);
        meta.appendChild(avatar);
        meta.appendChild(nameCell);

        const detailCell = document.createElement('div');
        detailCell.className = 'flap-cell flap-detail-wrap';

        const labelSpan = document.createElement('span');
        labelSpan.className = 'flap-inline-label';
        labelSpan.innerText = 'FOOD CHOICE/NOTES';

        const valueSpan = document.createElement('span');
        valueSpan.className = 'flap-detail-value';
        valueSpan.innerText = '---';

        detailCell.appendChild(labelSpan);
        detailCell.appendChild(valueSpan);

        row.appendChild(meta);
        row.appendChild(detailCell);
        container.appendChild(row);

        return {
            nameCell,
            detailValueEl: valueSpan,
            name: p.name,
            detail: formatMealPref(p)
        };
    });
}

async function animateAllBoardFlaps() {
    const rows = buildBoardRowsImmediately();
    const emailEl = document.getElementById('flapEmailInfo');
    const parkingEl = document.getElementById('flapParkingInfo');

    const emailText = guestData.email ? guestData.email : 'NOT PROVIDED (OPTIONAL)';
    if (emailEl) {
        emailEl.innerText = '---';
        await scrambleFlapCell(emailEl, emailText, 1250, true);
    }

    if (parkingEl) parkingEl.innerText = '---';

    for (let i = 0; i < rows.length; i++) {
        await Promise.all([
            scrambleFlapCell(rows[i].nameCell, rows[i].name, 1450),
            scrambleFlapCell(rows[i].detailValueEl, rows[i].detail, 1750)
        ]);
        await new Promise(r => setTimeout(r, 260));
    }

    const parkingText = guestData.parking === true
        ? 'DRIVING • COMPLIMENTARY PARKING RESERVED'
        : 'NOT DRIVING • NO PARKING NEEDED';
    if (parkingEl) {
        await scrambleFlapCell(parkingEl, parkingText, 1600);
    }
}

function refreshBoardManifest() {
    animateAllBoardFlaps();
}

function resetOverheadSeatbeltSignUI() {
    if (seatbeltDimTimeout) {
        clearTimeout(seatbeltDimTimeout);
        seatbeltDimTimeout = null;
    }
    const housing = document.getElementById('psuSignHousing');
    if (housing) {
        housing.classList.remove('seatbelt-off');
        housing.classList.add('seatbelt-active');
    }
    const sticky = document.getElementById('touchdownSticky');
    if (sticky) {
        sticky.classList.remove('sky-darkening', 'road-black');
    }
}

function dimSeatbeltSignAfterTouchdown(delayMs = 450) {
    if (seatbeltDimTimeout) clearTimeout(seatbeltDimTimeout);
    seatbeltDimTimeout = setTimeout(() => {
        const housing = document.getElementById('psuSignHousing');
        if (housing) {
            housing.classList.remove('seatbelt-active');
            housing.classList.add('seatbelt-off');
        }
    }, delayMs);
}

// Submit Arrival Card -> Sky First Half -> Dark Blue -> Vibration -> Taxi (Seatbelt ON) -> Gate -> Seatbelt OFF -> Flipboard
document.getElementById('btnConfirmInflight').addEventListener('click', async () => {
    if (guestData.parking === null) return;
    isEditingFromBoard = false;
    if (guestEmailInput) guestData.email = guestEmailInput.value.trim();

    syncAvatarsAcrossJourney();
    resetOverheadSeatbeltSignUI();

    const trans2El = document.getElementById('trans2');
    const stickyEl = document.getElementById('touchdownSticky');
    const touchdownHud = document.getElementById('touchdownHud');
    const statusText = document.getElementById('touchdownStatusText');

    trans2El.classList.remove('hidden');
    document.getElementById('stage-arrivals-board').classList.remove('hidden');
    buildBoardRowsImmediately();

    setJourneyMilestone(100);
    ScrollTrigger.refresh();

    // 1. Daylight sky descent (extended)
    if (statusText) statusText.innerText = 'CRUISING THROUGH DAYLIGHT SKY...';
    await gsap.to(window, { scrollTo: { y: trans2El, offsetY: 0 }, duration: 1.4, ease: "power2.inOut" });
    await gsap.to(window, { scrollTo: { y: trans2El.offsetTop + trans2El.offsetHeight * 0.36 }, duration: 3.6, ease: "none" });

    // 2. Dark navy approach (extended)
    if (stickyEl) stickyEl.classList.add('sky-darkening');
    if (statusText) statusText.innerText = 'DESCENDING INTO DARK NAVY...';
    await gsap.to(window, { scrollTo: { y: trans2El.offsetTop + trans2El.offsetHeight * 0.62 }, duration: 3.6, ease: "power1.in" });

    // 3. Touchdown vibration (seatbelt stays ON)
    if (statusText) statusText.innerText = 'TOUCHDOWN VIBRATION • SEATBELTS ON';
    gsap.fromTo(touchdownHud,
        { x: -4, y: 2, rotate: -0.4 },
        { x: 4, y: -2, rotate: 0.4, duration: 0.075, repeat: 32, yoyo: true, ease: "none" }
    );
    gsap.fromTo("body",
        { x: -2 },
        { x: 2, duration: 0.075, repeat: 28, yoyo: true, ease: "none", onComplete: () => gsap.set("body", { x: 0 }) }
    );
    await new Promise(r => setTimeout(r, 1200));

    // 4. Taxiing along runway to gate (seatbelt stays ON the entire time)
    if (statusText) statusText.innerText = 'TAXIING TO GATE • SEATBELTS ON';
    await gsap.to(window, { scrollTo: { y: trans2El.offsetTop + trans2El.offsetHeight - window.innerHeight }, duration: 5.2, ease: "none" });

    // 5. Arrival at gate -> road black -> THEN turn off seatbelt sign
    if (stickyEl) stickyEl.classList.add('road-black');
    if (statusText) statusText.innerText = 'ARRIVED AT GATE • UNFASTEN SEATBELTS';
    dimSeatbeltSignAfterTouchdown(450);

    // Hold at gate so the status change and plane position are clearly visible
    await new Promise(r => setTimeout(r, 3400));

    await gsap.to(window, { scrollTo: "#stage-arrivals-board", duration: 1.2, ease: "power2.out" });
    await animateAllBoardFlaps();
});

// Edit Passenger Info from the Flipboard
function editSection(section) {
    rsvpSubmitted = false;
    isEditingFromBoard = true;
    document.getElementById('finalConfirmedBanner').classList.add('hidden');
    document.getElementById('fidsActionBar').classList.remove('hidden');

    if (section === 'kiosk') {
        gsap.set("#envelope", { rotationY: 180 });
        gsap.to(window, { scrollTo: "#rsvp-gate", duration: 1.0, ease: "power2.inOut" });
    }
}

// Confirm on Flipboard -> Reveal Venue & Calendar Banner
document.getElementById('btnFinalConfirm').addEventListener('click', () => {
    submitRsvpToSheet('CONFIRMED');
    syncAvatarsAcrossJourney();
    const banner = document.getElementById('finalConfirmedBanner');
    document.getElementById('fidsActionBar').classList.add('hidden');
    banner.classList.remove('hidden');

    gsap.fromTo(banner,
        { opacity: 0, y: 25, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "back.out(1.4)" }
    );
    gsap.to(window, { scrollTo: { y: banner, offsetY: 90 }, duration: 0.8, ease: "power2.out" });
});

// Core Calendar Export Links Configuration (12:30 PM Wedding Lunch)
function addToGoogle() {
    const baseUrl = "https://calendar.google.com/calendar/render?action=TEMPLATE";
    const title = "&text=Pang+Yong+%26+Rui+Mei%27s+Wedding+Lunch";
    const loc = "&location=Crowne+Plaza+Changi+Airport+T3,+Camellia+Room+Level+2,+75+Airport+Blvd,+Singapore+819664";
    const dates = "&dates=20270605T043000Z/20270605T073000Z";
    const details = "&details=We+look+forward+to+celebrating+our+wedding+lunch+with+you!+Reception+begins+at+12:00+PM+and+lunch+starts+at+12:30+PM.";
    window.open(baseUrl + title + dates + loc + details, '_blank');
}

function addToApple() {
    const icsFileContent = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//PangYongRuiMei//WeddingCalendar//EN",
        "BEGIN:VEVENT",
        "UID:wedding-june5-2027-pyrm",
        "DTSTAMP:20260520T000000Z",
        "DTSTART:20270605T043000Z",
        "DTEND:20270605T073000Z",
        "SUMMARY:Pang Yong & Rui Mei's Wedding Lunch",
        "LOCATION:Crowne Plaza Changi Airport T3, Camellia Room Level 2, 75 Airport Blvd, Singapore 819664",
        "DESCRIPTION:We look forward to celebrating our wedding lunch with you! Reception begins at 12:00 PM and lunch starts at 12:30 PM.",
        "END:VEVENT",
        "END:VCALENDAR"
    ].join("\r\n");

    const blob = new Blob([icsFileContent], { type: "text/calendar;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", "PangYong_RuiMei_Wedding.ics");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Scroll Intersection Module Entrance Setup
gsap.utils.toArray(".animate-in").forEach(el => {
    ScrollTrigger.create({
        trigger: el,
        start: "top 85%",
        onEnter: () => gsap.to(el, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" })
    });
});
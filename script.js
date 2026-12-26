gsap.registerPlugin(ScrollToPlugin, ScrollTrigger);

// Paste your Google Apps Script /exec URL here after Step 3
const GOOGLE_SHEET_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbzoaMj-j1gyJMTrrmU5eDTNqlNPE7OoB2CuX9a7saNd_Zy2QEJm9WTHGHWfg5fVr53e/exec";

async function submitRsvpToSheet(payload) {
    if (!GOOGLE_SHEET_WEBAPP_URL || GOOGLE_SHEET_WEBAPP_URL.includes("PASTE_YOUR")) return;
    try {
        await fetch(GOOGLE_SHEET_WEBAPP_URL, {
            method: "POST",
            redirect: "follow",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(payload)
        });
    } catch (err) {
        console.error("Failed to save RSVP to sheet:", err);
    }
}

function toSentenceCase(text) {
    const cleaned = String(text || "").trim().replace(/\s+/g, " ");
    if (!cleaned) return "";
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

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
let activeMealGuestIndex = 0;
let isEditingFromBoard = false;
let modalTarget = null;
let seatbeltDimTimeout = null;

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

// Vertical takeoff contrail streaks
function initTakeoffLines() {
    const container = document.getElementById('takeoffLines');
    if (!container) return;
    container.innerHTML = '';
    for (let i = 0; i < 20; i++) {
        const line = document.createElement('div');
        line.className = 'speed-line';
        line.style.left = (Math.random() * 100) + '%';
        line.style.height = (Math.random() * 170 + 110) + 'px';
        line.style.animationDelay = (Math.random() * 0.9) + 's';
        line.style.animationDuration = (0.75 + Math.random() * 0.45) + 's';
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
    const walkerParty = document.getElementById('walkerParty');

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

    if (walkerParty) {
        walkerParty.innerHTML = '';
        guestData.passengers.forEach(p => {
            const span = document.createElement('span');
            span.className = 'walker-avatar';
            span.innerText = p.avatar;
            walkerParty.appendChild(span);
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

// Gate Control Interactions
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

    submitRsvpToSheet({
        status: "DECLINED",
        primaryName: name
    });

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

// Kiosk Counter & Avatar Studio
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
        renderPassportBooks();
        return;
    }

    revealInflightJourney();
});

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

// Meal & Dietary UI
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
        guestData.passengers[activeMealGuestIndex].dietary = toSentenceCase(notesEl.value);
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
        renderPassportBooks();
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

    // Single slow blink into darkness
    syncAvatarsAcrossJourney();
    const napOverlay = document.getElementById('cabinNapOverlay');
    napOverlay.classList.remove('hidden');
    document.body.classList.add('nap-active');
    gsap.fromTo("#foodComaBubble", { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.4)" });

    try {
        const blinkTl = gsap.timeline();
        blinkTl
            .to(napOverlay, { opacity: 0.88, duration: 1.25, ease: "sine.inOut" })
            .to(napOverlay, { opacity: 0.18, duration: 1.15, ease: "sine.inOut" })
            .to(napOverlay, { opacity: 1, duration: 1.65, ease: "sine.inOut" });
        await blinkTl;

        setJourneyMilestone(75);
        await new Promise(r => setTimeout(r, 1400));

        document.getElementById('mealServicePhase').classList.add('hidden');
        document.getElementById('arrivalCardPhase').classList.remove('hidden');

        await gsap.to(napOverlay, { opacity: 0, duration: 1.4, ease: "sine.inOut" });
    } finally {
        napOverlay.classList.add('hidden');
        document.body.classList.remove('nap-active');
        btn.disabled = false;
        btn.innerText = "Confirm Meals";
        ScrollTrigger.refresh();
    }
});

const guestEmailInput = document.getElementById('guestEmail');
if (guestEmailInput) {
    guestEmailInput.addEventListener('input', (e) => {
        guestData.email = e.target.value.trim();
    });
}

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

// Accessible Reading Mode Toggle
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

// Render All Passenger Passport Booklets Up Front
function renderPassportBooks() {
    const roster = guestData.passengers.length > 0
        ? guestData.passengers
        : [{ avatar: "👨", name: guestData.primaryName || "Guest", type: "Adult", meal: "non-veg", dietary: "" }];

    document.getElementById('passportEmailDisplay').innerText = guestData.email || "Not provided";
    document.getElementById('passportParkingDisplay').innerText = guestData.parking === true ? "Driving" : "Not Driving";

    const listEl = document.getElementById('passportPassengerList');
    listEl.innerHTML = '';

    roster.forEach((p, idx) => {
        const book = document.createElement('div');
        book.className = 'passport-booklet';

        const mealText = p.meal === 'veg' ? 'Vegetarian' : 'Standard';
        const notesText = p.dietary ? toSentenceCase(p.dietary) : 'None';
        const cleanMrzName = String(p.name || 'GUEST').toUpperCase().replace(/[^A-Z0-9]+/g, '<').slice(0, 18).padEnd(18, '<');

        book.innerHTML = `
            <div class="passport-book-top">
                <span>CHANGI WEDDING AIR • PASSPORT</span>
                <span>PAX ${idx + 1}</span>
            </div>
            <div class="passport-book-body">
                <div class="passport-photo-box">
                    <span class="passport-photo-emoji">${p.avatar || "👨"}</span>
                    <span class="passport-photo-code">${p.type.toUpperCase()}</span>
                </div>
                <div class="passport-fields">
                    <div><span class="passport-field-label">Bearer</span><span class="passport-field-val">${p.name}</span></div>
                    <div><span class="passport-field-label">Meal</span><span class="passport-field-val">${mealText}</span></div>
                    <div style="grid-column: 1 / -1;"><span class="passport-field-label">Dietary Notes</span><span class="passport-field-val">${notesText}</span></div>
                </div>
            </div>
            <div class="passport-mrz">P&lt;SGP${cleanMrzName}&lt;&lt;05062027&lt;&lt;&lt;&lt;&lt;&lt;</div>
            <div class="passport-stamp-overlay" id="passportStamp-${idx}">APPROVED</div>
        `;
        listEl.appendChild(book);
    });
}

function resetOverheadSeatbeltSignUI() {
    if (seatbeltDimTimeout) {
        clearTimeout(seatbeltDimTimeout);
        seatbeltDimTimeout = null;
    }
    const sticky = document.getElementById('touchdownSticky');
    if (sticky) sticky.classList.remove('parked-at-gate');

    const housing = document.getElementById('psuSignHousing');
    if (housing) {
        housing.classList.remove('seatbelt-off');
        housing.classList.add('seatbelt-active');
    }
}

function dimSeatbeltSignAfterTaxi() {
    if (seatbeltDimTimeout) clearTimeout(seatbeltDimTimeout);
    seatbeltDimTimeout = setTimeout(() => {
        const housing = document.getElementById('psuSignHousing');
        if (housing) {
            housing.classList.remove('seatbelt-active');
            housing.classList.add('seatbelt-off');
        }
    }, 1200);
}

// Taxiing -> Gate -> Stop Motion -> Seatbelt Sign Off -> Passport Booklets
document.getElementById('btnConfirmInflight').addEventListener('click', async () => {
    if (guestData.parking === null) return;
    isEditingFromBoard = false;
    if (guestEmailInput) guestData.email = guestEmailInput.value.trim();

    syncAvatarsAcrossJourney();
    resetOverheadSeatbeltSignUI();

    const trans2El = document.getElementById('trans2');
    const stickyEl = document.getElementById('touchdownSticky');
    const statusText = document.getElementById('touchdownStatusText');

    trans2El.classList.remove('hidden');
    document.getElementById('stage-arrivals-board').classList.remove('hidden');
    renderPassportBooks();

    setJourneyMilestone(100);
    ScrollTrigger.refresh();

    if (statusText) statusText.innerText = 'TAXIING TO GATE';
    await gsap.to(window, { scrollTo: { y: trans2El, offsetY: 0 }, duration: 0.9, ease: "power2.inOut" });
    await gsap.to(window, { scrollTo: { y: trans2El.offsetTop + trans2El.offsetHeight - window.innerHeight }, duration: 3.6, ease: "none" });

    if (stickyEl) stickyEl.classList.add('parked-at-gate');
    if (statusText) statusText.innerText = 'PARKED AT GATE';
    dimSeatbeltSignAfterTaxi();
    await new Promise(r => setTimeout(r, 2400));

    await gsap.to(window, { scrollTo: "#stage-arrivals-board", duration: 1.1, ease: "power2.out" });
});

function editSection(section) {
    isEditingFromBoard = true;
    if (section === 'kiosk') {
        gsap.set("#envelope", { rotationY: 180 });
        gsap.to(window, { scrollTo: "#rsvp-gate", duration: 1.0, ease: "power2.inOut" });
    }
}

// Confirm (bottom-right) -> Stamp ALL Passports -> Submit to Sheet -> Full-Screen Walk-Through -> Fade to Calendar
document.getElementById('btnFinalConfirm').addEventListener('click', async () => {
    const confirmBtn = document.getElementById('btnFinalConfirm');
    confirmBtn.disabled = true;
    confirmBtn.innerText = "Stamping passports...";

    syncAvatarsAcrossJourney();
    submitRsvpToSheet({
        status: "CONFIRMED",
        primaryName: guestData.primaryName,
        email: guestData.email,
        parking: guestData.parking,
        passengers: guestData.passengers
    });

    const stamps = document.querySelectorAll('.passport-stamp-overlay');
    for (let i = 0; i < stamps.length; i++) {
        stamps[i].classList.add('stamped');
        await new Promise(r => setTimeout(r, 420));
    }
    await new Promise(r => setTimeout(r, 700));

    // Full-screen arrival walk-through: doors open slowly, guests walk toward Pang Yong & Rui Mei
    const overlay = document.getElementById('arrivalWalkOverlay');
    overlay.classList.remove('fade-out');
    overlay.classList.remove('doors-open');
    overlay.classList.remove('hidden');
    gsap.set("#walkerParty", { y: 160, scale: 0.72, opacity: 0 });

    await new Promise(r => setTimeout(r, 350));
    overlay.classList.add('doors-open');

    await gsap.to("#walkerParty", {
        y: -25,
        scale: 1.08,
        opacity: 1,
        duration: 2.9,
        ease: "power2.out"
    });
    await new Promise(r => setTimeout(r, 1200));

    // Fade to calendar invite screen
    document.getElementById('stage-calendar-invite').classList.remove('hidden');
    window.scrollTo({ top: document.getElementById('stage-calendar-invite').offsetTop, behavior: "instant" });

    overlay.classList.add('fade-out');
    await new Promise(r => setTimeout(r, 950));
    overlay.classList.add('hidden');
    confirmBtn.disabled = false;
    confirmBtn.innerText = "Confirm & Stamp All";
});

// Core Calendar Export Links Configuration (12:30 PM Wedding Lunch)
function addToGoogle() {
    const baseUrl = "https://calendar.google.com/calendar/render?action=TEMPLATE";
    const title = "&text=Celebrate+With+Us%21+Pang+Yong+%26+Rui+Mei%27s+Wedding+Lunch";
    const loc = "&location=Crowne+Plaza+Changi+Airport+T3,+Camellia+Room+Level+2,+75+Airport+Blvd,+Singapore+819664";
    const dates = "&dates=20270605T043000Z/20270605T073000Z";
    const details = "&details=We+can%27t+wait+to+celebrate+our+wedding+lunch+with+you%21+Reception+begins+at+12:00+PM+and+lunch+starts+at+12:30+PM.";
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
        "SUMMARY:Celebrate With Us! Pang Yong & Rui Mei's Wedding Lunch",
        "LOCATION:Crowne Plaza Changi Airport T3, Camellia Room Level 2, 75 Airport Blvd, Singapore 819664",
        "DESCRIPTION:We can't wait to celebrate our wedding lunch with you! Reception begins at 12:00 PM and lunch starts at 12:30 PM.",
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
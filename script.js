gsap.registerPlugin(ScrollToPlugin, ScrollTrigger);

let pax = { adult: 1, kids: 0 };
let guestData = { name: "", attending: null, parking: null, accommodation: null, meal: "", dietary: "" };
let mealSelectedFlag = false;

function initClouds() {
    const container = document.getElementById('clouds');
    for (let i = 0; i < 7; i++) {
        let cloud = document.createElement('div');
        cloud.className = 'cloud';
        container.appendChild(cloud);
        gsap.set(cloud, { x: Math.random() * window.innerWidth, y: Math.random() * 300 + 50, scale: Math.random() * 0.8 + 0.4 });
        gsap.to(cloud, { x: window.innerWidth + 250, duration: 35 + Math.random() * 25, repeat: -1, ease: "none", delay: -i * 8 });
    }
}
initClouds();

document.getElementById('btnOpenEnvelope').addEventListener('click', () => {
    const name = document.getElementById('guestName').value.trim();
    if(!name) {
        gsap.to("#guestName", { x: [-10, 10, -10, 10, 0], duration: 0.4 });
        return;
    }
    guestData.name = name;
    guestData.attending = true;
    renderPasses();
    gsap.to("#envelope", { rotationY: 180, duration: 0.8, ease: "back.inOut(1.2)" });
});

document.getElementById('btnReject').addEventListener('click', () => {
    const name = document.getElementById('guestName').value.trim();
    if(!name) {
        gsap.to("#guestName", { x: [-10, 10, -10, 10, 0], duration: 0.4 });
        return;
    }
    
    guestData.name = name;
    guestData.attending = false;
    document.getElementById('rejectName').innerText = name.toUpperCase();

    gsap.to("#envelopeWrapper", { opacity: 0, scale: 0.8, duration: 0.5, onComplete: () => {
        document.getElementById('envelopeWrapper').classList.add('hidden');
        document.getElementById('reject-message').classList.remove('hidden');
        console.log("Guest Cannot Attend: ", guestData);
    }});
});

function updatePax(type, val) {
    if (type === 'adult' && pax.adult + val < 1) return;
    if (type === 'kids' && pax.kids + val < 0) return;
    pax[type] += val;
    document.getElementById(type + 'Count').innerText = pax[type];
    
    gsap.fromTo("#kioskIndicator", 
        { backgroundColor: "#ff9800", boxShadow: "0 0 15px #ff9800" }, 
        { backgroundColor: "#2ecc71", boxShadow: "0 0 8px #2ecc71", duration: 0.15, yoyo: true, repeat: 3, ease: "power1.inOut" }
    );
    gsap.fromTo("#passStackContainer", { backgroundColor: "#c8d6e5" }, { backgroundColor: "#e0e6ed", duration: 0.5 });
    
    renderPasses(true);
}

function renderPasses(animate = false) {
    const container = document.getElementById('passStackContainer');
    container.innerHTML = ''; 
    const addCard = (label, icon) => {
        const div = document.createElement('div');
        div.className = 'boarding-pass-card';
        div.innerHTML = `<span style="font-size:20px; margin-right:10px;">${icon}</span> <span>${label}</span>`;
        container.appendChild(div);
    };
    for(let i=0; i<pax.adult; i++) addCard(i===0 ? guestData.name.toUpperCase() : `ADULT ${i+1}`, '👨‍💼');
    for(let i=0; i<pax.kids; i++) addCard(`CHILD ${i+1}`, '🧒');
    
    if(animate) {
        gsap.from(container.lastChild, { x: -20, opacity: 0, duration: 0.3 });
        container.scrollTop = container.scrollHeight;
    }
}

document.getElementById('btnConfirmCheckIn').addEventListener('click', async () => {
    const total = pax.adult + pax.kids;
    const output = document.getElementById('physicalTicketOutput');
    const btn = document.getElementById('btnConfirmCheckIn');
    
    btn.disabled = true;
    btn.innerText = "Printing...";

    gsap.fromTo("#kioskIndicator", 
        { backgroundColor: "#ff9800", boxShadow: "0 0 15px #ff9800" }, 
        { backgroundColor: "#2ecc71", boxShadow: "0 0 8px #2ecc71", duration: 0.1, yoyo: true, repeat: 15, ease: "power1.inOut" }
    );

    for(let i = 0; i < total; i++) {
        const ticket = document.createElement('div');
        ticket.className = 'printed-ticket';
        ticket.innerHTML = `<strong>BOARDING PASS</strong><br>${guestData.name.toUpperCase() || 'GUEST'}<br>PAX ${i+1}/${total}`;
        output.appendChild(ticket);

        await gsap.fromTo(ticket, { y: 0, opacity: 0 }, { y: 50, opacity: 1, duration: 0.8, ease: "power2.out" });
        await gsap.to(ticket, { y: 150, opacity: 0, duration: 0.5, delay: 0.5 }); 
        ticket.remove();
    }
    
    startFlightTransition();
});

function startFlightTransition() {
    document.getElementById('globalProgress').style.display = 'block';
    document.body.style.overflowY = "auto";
    document.getElementById('main-content').classList.remove('hidden');
    
    ScrollTrigger.create({
        trigger: "#main-content",
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
            let progress = Math.max(5, self.progress * 100);
            document.getElementById('progressBar').style.width = progress + '%';
            const plane = document.querySelector('.plane-indicator');
            if(plane) plane.style.opacity = progress >= 95 ? '0' : '1';
        }
    });

    gsap.to(window, { scrollTo: "#section-meal", duration: 1.2 });
}

function handleMealSelection(type) {
    if(mealSelectedFlag) return;
    mealSelectedFlag = true;

    guestData.meal = type;
    const selectedPlate = document.getElementById(type === 'Veg' ? 'mealVeg' : 'mealNonVeg');
    const otherPlate = document.querySelector(`.plate:not(#${selectedPlate.id})`);
    const emoji = selectedPlate.querySelector('.emoji-target');
    const wrapper = document.getElementById('platesWrapper');
    
    gsap.to(otherPlate, { opacity: 0, scale: 0, duration: 0.4 });
    
    const containerCenter = wrapper.offsetWidth / 2;
    const plateCenter = selectedPlate.offsetLeft + (selectedPlate.offsetWidth / 2);
    const moveX = containerCenter - plateCenter;
    
    gsap.to(selectedPlate, { x: moveX, scale: 1.2, duration: 0.8, ease: "power2.inOut", borderColor: "#3498db" });

    const tl = gsap.timeline({ delay: 1 });
    tl.to(emoji, { clipPath: "polygon(0% 0%, 100% 0%, 100% 70%, 70% 70%, 70% 100%, 0% 100%)", duration: 0.2 }) 
      .to(emoji, { clipPath: "polygon(0% 0%, 100% 0%, 100% 40%, 40% 40%, 40% 100%, 0% 100%)", duration: 0.2, delay: 0.4 }) 
      .to(emoji, { opacity: 0, scale: 0.5, duration: 0.2, delay: 0.4 }); 

    document.getElementById('allergy-prompt').classList.remove('hidden');
    gsap.fromTo("#allergy-prompt", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.5, delay: 2.2, ease: "power2.out" });
}

function resetMealSelection() {
    mealSelectedFlag = false;
    guestData.meal = "";

    gsap.to("#allergy-prompt", { opacity: 0, y: 20, duration: 0.4, onComplete: () => {
        document.getElementById('allergy-prompt').classList.add('hidden');
    }});

    gsap.killTweensOf('.plate');
    gsap.killTweensOf('.emoji-target');

    gsap.to('.plate', { x: 0, scale: 1, opacity: 1, borderColor: "#ecf0f1", duration: 0.6, ease: "power2.out" });
    gsap.to('.emoji-target', { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)", scale: 1, opacity: 1, duration: 0.6 });
}

function finishMeal() {
    guestData.dietary = document.getElementById('dietary').value.trim() || "NONE";
    gsap.to(window, { scrollTo: "#section-arrival", duration: 1.2 });
}

function setParking(val) {
    guestData.parking = val;
    document.getElementById('parkYes').classList.toggle('selected', val);
    document.getElementById('parkNo').classList.toggle('selected', !val);
}

function setAccommodation(val) {
    guestData.accommodation = val;
    document.getElementById('accYes').classList.toggle('selected', val);
    document.getElementById('accNo').classList.toggle('selected', !val);
}

function finishArrival() {
    if(guestData.parking === null || guestData.accommodation === null) return alert("Please complete declaration.");
    updateSummary();
    gsap.to(window, { scrollTo: "#section-summary", duration: 1.5 });
}

function updateSummary() {
    const totalPax = pax.adult + pax.kids;
    const mrzName = guestData.name.toUpperCase().replace(/\s/g, '<');
    
    const mrzLine1 = `P<SGP${mrzName}`.padEnd(44, '<').substring(0, 44).replace(/</g, '&lt;');
    const mrzLine2 = `WDF202706057<SGP<<<<<<<<<<<7ANIV<<<<<<<<<<<<`.substring(0, 44).replace(/</g, '&lt;');
    
    document.getElementById('finalSummary').innerHTML = `
        <div style="display: flex; gap: 10px; margin-bottom: 8px; align-items: center;">
            <div style="width: 45px; height: 55px; background: #e0e6ed; border: 1px solid #bdc3c7; display: flex; align-items: center; justify-content: center; font-size: 20px;">👤</div>
            <div style="font-family: 'Courier New', Courier, monospace;">
                <div style="font-size: 9px; color: #7f8c8d;">NAME</div>
                <div style="font-size: 13px; font-weight: bold; color: #192a56;">${guestData.name.toUpperCase()}</div>
            </div>
        </div>
        
        <div class="passport-field"><strong>LOCATION:</strong> <span>CROWNE PLAZA, T3 CHANGI AIRPORT<br>CAMELLIA ROOM, LEVEL 2</span></div>
        <div class="passport-field"><strong>ADDRESS:</strong> <span>75 AIRPORT BOULEVARD,<br>CHANGI AIRPORT TERMINAL 3, S819664</span></div>
        <div class="passport-field"><strong>DATE:</strong> <span>05 JUN 2027</span></div>
        <div class="passport-field"><strong>TIME:</strong> <span>11:00 AM (SOLEMNISATION)<br>12:30 PM (WEDDING LUNCH)</span></div>
        <hr style="border: 0; border-top: 1px dashed #ccc; margin: 6px 0;">
        <div class="passport-field"><strong>PARTY SIZE:</strong> <span>${totalPax} (${pax.adult} ADULT, ${pax.kids} CHILD)</span></div>
        <div class="passport-field"><strong>MEAL PREFERENCE:</strong> <span>${guestData.meal === 'Veg' ? 'Vegetarian' :
                                                                              guestData.meal === 'Non-Veg' ? 'Non-Vegetarian' :
                                                                              guestData.meal}</span></div>
        <div class="passport-field"><strong>REMARKS:</strong> <span>${guestData.dietary}</span></div>
        <div class="passport-field"><strong>PARKING:</strong> <span>${guestData.parking ? "ISSUED" : "NONE"}</span></div>
        <div class="passport-field"><strong>STAY:</strong> <span>${guestData.accommodation ? "REQUESTED" : "NONE"}</span></div>
        <div style="margin-top: 10px; font-family: 'Courier New', Courier, monospace; font-size: 11px; font-weight: bold; letter-spacing: 1.2px; color: #444; line-height: 1.3; word-break: break-all; text-align: justify;">
            ${mrzLine1}<br>${mrzLine2}
        </div>
    `;
}

function submitAllData() {
    console.log("Saving Final Data: ", guestData, pax);

    const btn = document.getElementById('btnFinalSubmit');
    const hint = document.getElementById('submitHint');
    
    gsap.fromTo(btn, { scale: 1.5, opacity: 0.5 }, { scale: 1, opacity: 1, rotation: 0, duration: 0.3, ease: "back.out" });
    btn.style.background = "#27ae60";
    btn.style.color = "white";
    btn.style.borderColor = "#27ae60";
    btn.innerHTML = "RSVP<br>CONFIRMED";
    btn.disabled = true;
    
    hint.innerText = "Thank you! Your attendance is confirmed.";

    const calendarSection = document.getElementById('postSubmitActions');
    calendarSection.classList.remove('hidden');
    gsap.fromTo(calendarSection, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.5 });

    const surpriseSec = document.getElementById('section-surprise');
    surpriseSec.classList.remove('hidden');
    ScrollTrigger.refresh();

    setTimeout(() => {
        gsap.to(window, { scrollTo: "#section-surprise", duration: 1.5, ease: "power2.inOut" });
        document.getElementById('giftBox').classList.add('wiggle');
    }, 2000);
}

// Updated Multi-Tier Staggered Reveal
// Interactive Gift Box Logic
function openGift() {
    const box = document.getElementById('giftBox');
    box.classList.remove('wiggle');
    box.onclick = null; // Disable clicking again

    // ─── PLAY SURPRISE MUSIC INSTANTLY ON TAP ──────────────────────
    const audio = document.getElementById('surpriseAudio');
    if (audio) {
        // Set volume if needed (0.0 to 1.0) -> e.g., audio.volume = 0.7;
        audio.play().catch(error => {
            console.log("Audio playback was prevented or failed:", error);
        });
    }
    // ───────────────────────────────────────────────────────────────

    // Gift opening shake and box expansion animation
    gsap.to(box, { 
        scale: 1.3, 
        rotation: 15, 
        yoyo: true, 
        repeat: 3, 
        duration: 0.1, 
        onComplete: () => {
            // Hide the gift box entirely to make room for photos
            box.style.display = 'none';
            
            const msgContainer = document.getElementById('surpriseMessage');
            msgContainer.classList.remove('hidden');
            
            // 1. Bring in the romantic text header
            gsap.fromTo(msgContainer, 
                { opacity: 0, scale: 0.8, y: 20 }, 
                { opacity: 1, scale: 1, y: 0, duration: 0.8, ease: "back.out(1.5)" }
            );
            
            // 2. Stagger ambient background layer photos (Cow, Mouse, House, Poster)
            gsap.to(".floating-ambient-layer .surprise-photo", {
                opacity: 1,
                duration: 0.8,
                stagger: 0.15,
                delay: 0.3,
                ease: "power2.out"
            });

            // 3. Stagger the tiny scattered Yippee Cats
            gsap.to(".tiny-cat", {
                opacity: 1,
                scale: 1,
                duration: 0.5,
                stagger: 0.1,
                delay: 0.6,
                ease: "back.out(1.5)"
            });

            // 4. Reveal the scaled up central photo grid (Walking & Whosetheboss images)
            gsap.to(".photo-center", {
                opacity: 1,
                scale: 1,
                duration: 0.6,
                stagger: 0.2,
                delay: 0.8,
                ease: "back.out(1.2)"
            });
        }
    });
}

function addToGoogle() {
    const baseUrl = "https://calendar.google.com/calendar/render?action=TEMPLATE";
    const title = "&text=Pang+Yong+%26+Rui+Mei%27s+Wedding+Lunch";
    const loc = "&location=Crowne+Plaza+Changi+Airport+T3,+Camellia+Room+Level+2,+75+Airport+Blvd,+S819664";
    const dates = "&dates=20270605T030000Z/20270605T080000Z"; 
    window.open(baseUrl + title + loc + dates, '_blank');
}

function addToApple() { alert("Calendar invitation active!"); }

gsap.utils.toArray(".animate-in").forEach(el => {
    ScrollTrigger.create({
        trigger: el, start: "top 85%",
        onEnter: () => gsap.to(el, { opacity: 1, y: 0, duration: 0.8 })
    });
});
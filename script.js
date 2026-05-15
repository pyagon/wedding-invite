gsap.registerPlugin(ScrollToPlugin, ScrollTrigger);

let pax = { adult: 1, kids: 0 };
let guestData = { name: "", parking: null, accommodation: null, meal: "", dietary: "" };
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
    renderPasses();
    gsap.to("#envelope", { rotationY: 180, duration: 0.8, ease: "back.inOut(1.2)" });
});

document.getElementById('btnReject').addEventListener('click', () => {
    gsap.to("#envelopeWrapper", { opacity: 0, scale: 0.8, duration: 0.5, onComplete: () => {
        document.getElementById('envelopeWrapper').classList.add('hidden');
        document.getElementById('reject-message').classList.remove('hidden');
    }});
});

function updatePax(type, val) {
    if (type === 'adult' && pax.adult + val < 1) return;
    if (type === 'kids' && pax.kids + val < 0) return;
    pax[type] += val;
    document.getElementById(type + 'Count').innerText = pax[type];
    
    // Slow blink on indicator
    const indicator = document.getElementById('kioskIndicator');
    indicator.classList.add('pulse-slow');
    setTimeout(() => indicator.classList.remove('pulse-slow'), 2500);

    gsap.fromTo("#passStackContainer", { backgroundColor: "#c8d6e5" }, { backgroundColor: "#e0e6ed", duration: 0.5 });
    renderPasses(true);
}

function renderPasses(animate = false) {
    const container = document.getElementById('passStackContainer');
    container.innerHTML = ''; 
    let count = 0;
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

function updateProgressBar(percentage) {
    const bar = document.getElementById('progressBar');
    bar.style.width = percentage + '%';
    const plane = document.querySelector('.plane-indicator');
    plane.style.opacity = percentage >= 95 ? '0' : '1';
}

document.getElementById('btnConfirmCheckIn').addEventListener('click', async () => {
    const total = pax.adult + pax.kids;
    const output = document.getElementById('physicalTicketOutput');
    const btn = document.getElementById('btnConfirmCheckIn');
    
    btn.disabled = true;
    btn.innerText = "Printing...";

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
    ScrollTrigger.refresh();
    setTimeout(() => updateProgressBar(33), 100);
    gsap.to(window, { scrollTo: "#section-meal", duration: 1.2 });
}

// Meal selection with Reselect capabilities
function handleMealSelection(type) {
    if(mealSelectedFlag) return;
    mealSelectedFlag = true;

    guestData.meal = type;
    const selectedPlate = document.getElementById(type === 'Veg' ? 'mealVeg' : 'mealNonVeg');
    const otherPlate = document.querySelector(`.plate:not(#${selectedPlate.id})`);
    const emoji = selectedPlate.querySelector('.emoji-target');
    const wrapper = document.getElementById('platesWrapper');
    
    // Hide other plate
    gsap.to(otherPlate, { opacity: 0, scale: 0, duration: 0.4 });
    
    // Move selected to center
    const containerCenter = wrapper.offsetWidth / 2;
    const plateCenter = selectedPlate.offsetLeft + (selectedPlate.offsetWidth / 2);
    const moveX = containerCenter - plateCenter;
    
    gsap.to(selectedPlate, { x: moveX, scale: 1.2, duration: 0.8, ease: "power2.inOut", borderColor: "#3498db" });

    // Bite Animation (3 chunks using polygon clip-path)
    const tl = gsap.timeline({ delay: 1 });
    tl.to(emoji, { clipPath: "polygon(0% 0%, 100% 0%, 100% 70%, 70% 70%, 70% 100%, 0% 100%)", duration: 0.2 }) // Bite 1
      .to(emoji, { clipPath: "polygon(0% 0%, 100% 0%, 100% 40%, 40% 40%, 40% 100%, 0% 100%)", duration: 0.2, delay: 0.4 }) // Bite 2
      .to(emoji, { opacity: 0, scale: 0.5, duration: 0.2, delay: 0.4 }); // Eaten!

    // Slowly reveal Napkin
    document.getElementById('allergy-prompt').classList.remove('hidden');
    gsap.fromTo("#allergy-prompt", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.5, delay: 2.2, ease: "power2.out" });
}

// Reverses the plate animation to let users choose again
function resetMealSelection() {
    mealSelectedFlag = false;
    guestData.meal = "";

    gsap.to("#allergy-prompt", { opacity: 0, y: 20, duration: 0.4, onComplete: () => {
        document.getElementById('allergy-prompt').classList.add('hidden');
    }});

    // Reset plate styling and position
    gsap.killTweensOf('.plate');
    gsap.killTweensOf('.emoji-target');

    gsap.to('.plate', { x: 0, scale: 1, opacity: 1, borderColor: "#ecf0f1", duration: 0.6, ease: "power2.out" });
    gsap.to('.emoji-target', { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)", scale: 1, opacity: 1, duration: 0.6 });
}

function finishMeal() {
    guestData.dietary = document.getElementById('dietary').value.trim() || "NONE";
    updateProgressBar(66);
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
    updateProgressBar(100);
    gsap.to(window, { scrollTo: "#section-summary", duration: 1.5 });
}

function updateSummary() {
    const totalPax = pax.adult + pax.kids;
    const passCode = `SGP<<${guestData.name.toUpperCase().replace(/\s/g, '<')}<<<<<<<<<<<<<<<<<<`.substring(0, 34);
    
    // Using reduced height styling blocks
    document.getElementById('finalSummary').innerHTML = `
        <div style="display: flex; gap: 15px; margin-bottom: 15px; align-items: center;">
            <div style="width: 60px; height: 80px; background: #e0e6ed; border: 1px solid #bdc3c7; display: flex; align-items: center; justify-content: center; font-size: 30px;">👤</div>
            <div style="font-family: 'Courier New', Courier, monospace;">
                <div style="font-size: 10px; color: #7f8c8d;">NAME</div>
                <div style="font-size: 16px; font-weight: bold; color: #192a56;">${guestData.name.toUpperCase()}</div>
            </div>
        </div>
        
        <div class="passport-field"><strong>LOCATION:</strong> <span>CROWNE PLAZA, T3 CHANGI AIRPORT<br>Camellia Room, Level 2</span></div>
        <div class="passport-field"><strong>ADDRESS:</strong> <span>75 Airport Boulevard,<br>Terminal 3, S819664</span></div>
        <div class="passport-field"><strong>DATE:</strong> <span>05 JUN 2027</span></div>
        <div class="passport-field"><strong>TIME:</strong> <span>11:00 AM (Solemnisation)<br>12:30 PM (Wedding Lunch)</span></div>
        <hr style="border: 0; border-top: 1px dashed #ccc; margin: 10px 0;">
        <div class="passport-field"><strong>PARTY SIZE:</strong> <span>${totalPax} (${pax.adult} Adult, ${pax.kids} Child)</span></div>
        <div class="passport-field"><strong>MEAL PREF:</strong> <span>${guestData.meal}</span></div>
        <div class="passport-field"><strong>REMARKS:</strong> <span>${guestData.dietary}</span></div>
        <div class="passport-field"><strong>PARKING:</strong> <span>${guestData.parking ? "ISSUED" : "N/A"}</span></div>
        <div class="passport-field"><strong>STAY:</strong> <span>${guestData.accommodation ? "REQUESTED" : "N/A"}</span></div>
        <div style="margin-top: 15px; font-family: monospace; font-size: 12px; letter-spacing: 1px; color: #555;">${passCode}</div>
    `;
}

function submitAllData() {
    // -> Insert your backend / database save logic here! <-
    console.log("Saving Final Data: ", guestData, pax);

    const btn = document.getElementById('btnFinalSubmit');
    const hint = document.getElementById('submitHint');
    
    // Stamp animation
    gsap.fromTo(btn, { scale: 1.5, opacity: 0.5 }, { scale: 1, opacity: 1, rotation: 0, duration: 0.3, ease: "back.out" });
    btn.style.background = "#27ae60";
    btn.style.color = "white";
    btn.style.borderColor = "#27ae60";
    btn.innerHTML = "RSVP<br>RECEIVED";
    btn.disabled = true; // Prevent duplicate submissions
    
    hint.innerText = "Thank you! Your attendance is confirmed.";

    // Reveal calendar buttons
    const calendarSection = document.getElementById('postSubmitActions');
    calendarSection.classList.remove('hidden');
    gsap.fromTo(calendarSection, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.5 });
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
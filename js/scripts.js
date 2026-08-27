const cursorBall = document.querySelector(".cursor-ball");
const hoverItems = document.querySelectorAll(
    "a, button, input, select, textarea, label, .hover-target, img"
);

const menuToggle = document.querySelector(".menu-toggle");
const menuOverlay = document.querySelector(".menu-overlay");
const connectItem = document.querySelector(".connect-item");
const menuLinks = document.querySelectorAll(".menu-overlay a");

const header = document.querySelector("header");
const artistsSection = document.querySelector(".artists-section");
const footerSequence = document.querySelector(".footer-section");

const eventDate = document.getElementById("eventDate");
const eventTime = document.getElementById("eventTime");

const mobileMenuOverlay = document.querySelector(".mobile-menu-overlay");
const mobileMenuLinks = document.querySelectorAll(".mobile-menu-overlay a");

const logoRow = document.querySelector(".logo-row");
const menuList = document.querySelector(".menu-list");
const mobileMenuToggle = document.querySelector(".mobile-menu-toggle");

const imageItems = document.querySelectorAll("img");

const recordShelf = document.querySelector(".record-shelf");
const recordItems = document.querySelectorAll(".record-item");

const reservationForm = document.getElementById("reservation-form");


let activeAudio = null;
let activeRecord = null;

/* HELPERS */

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function getProgress(section) {
    if (!section) return 0;

    const rect = section.getBoundingClientRect();
    const scrollLength = section.offsetHeight - window.innerHeight;

    if (scrollLength <= 0) return 0;

    return clamp(-rect.top / scrollLength, 0, 1);
}

/* CURSOR */

let mouseX = 0;
let mouseY = 0;
let ballX = 0;
let ballY = 0;

window.addEventListener("mousemove", e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

function animateCursor() {
    if (!cursorBall) return;

    ballX += (mouseX - ballX) * 0.18;
    ballY += (mouseY - ballY) * 0.18;

    cursorBall.style.transform =
        `translate(${ballX}px, ${ballY}px) translate(-50%, -50%)`;

    requestAnimationFrame(animateCursor);
}

animateCursor();


if (cursorBall) {
    hoverItems.forEach(item => {
        item.addEventListener("mouseenter", () => {
            cursorBall.classList.add("active");

            if (item.tagName.toLowerCase() === "img") {
                cursorBall.classList.add("invert");
            }
        });

        item.addEventListener("mouseleave", () => {
            cursorBall.classList.remove("active");

            if (item.tagName.toLowerCase() === "img") {
                cursorBall.classList.remove("invert");
            }
        });
    });
}


function animateHeader() {
    if (!logoRow || !menuList) return;

    const progress = Math.min(window.scrollY / 120, 1);
    const isMobile = window.innerWidth <= 660;

    logoRow.style.transform = `translateY(${-120 * progress}%)`;
    logoRow.style.opacity = 1 - progress;

    if (isMobile) {
        menuList.style.transform = "none";

        const startTop = 180;
        const endTop = 20;
        const currentTop = startTop + (endTop - startTop) * progress;

        document.documentElement.style.setProperty(
            "--mobile-menu-top",
            `${currentTop}px`
        );
    } else {
        menuList.style.transform = `translateY(${-300 * progress}px)`;
    }
}

window.addEventListener("scroll", animateHeader);
window.addEventListener("resize", animateHeader);

animateHeader();

/* HEADER COLOR */


function sectionIsUnderHeader(section) {
    if (!section) return false;

    const rect = section.getBoundingClientRect();

    return rect.top <= 100 && rect.bottom > 100;
}

function updateHeaderColor() {
    if (!header) return;

    const lightHeader = sectionIsUnderHeader(footerSequence);

    header.classList.toggle("light", lightHeader);
}

function setMobileMenuText(text) {
    if (!mobileMenuToggle) return;

    mobileMenuToggle.innerHTML = "";

    text.split("").forEach((letter, index) => {
        mobileMenuToggle.innerHTML += `
            <span class="slot-letter" style="--i:${index}">
                <span>${letter}</span>
                <span>${letter}</span>
            </span>
        `;
    });
}

function closeMobileMenu() {
    if (!mobileMenuOverlay) return;

    mobileMenuOverlay.classList.remove("open");
    document.body.classList.remove("mobile-menu-is-open");
    setMobileMenuText("MENU");
}

if (mobileMenuToggle && mobileMenuOverlay) {
    mobileMenuToggle.addEventListener("click", () => {
        const isOpen = mobileMenuOverlay.classList.toggle("open");

        document.body.classList.toggle("mobile-menu-is-open", isOpen);

        setMobileMenuText(isOpen ? "CLOSE" : "MENU");
    });

    mobileMenuLinks.forEach(link => {
        link.addEventListener("click", closeMobileMenu);
    });

   const mobileBreakpoint = window.matchMedia("(max-width: 660px)");

    mobileBreakpoint.addEventListener("change", e => {
        if (!e.matches) {
            closeMobileMenu();
        }
    });
}

/* ===========================
   RECORD PLAYER
=========================== */

const player = document.querySelector(".record-player");

const playerTitle = document.getElementById("playerTitle");
const playerArtist = document.getElementById("playerArtist");
const playerAlbum = document.getElementById("playerAlbum");

const playerToggle = document.getElementById("playerToggle");

const currentTime = document.getElementById("currentTime");
const progressFill = document.querySelector(".progress-fill");

function updatePlayerInfo(record) {
    playerTitle.textContent = record.dataset.title;
    playerArtist.textContent = record.dataset.artist;
    playerAlbum.textContent = record.dataset.album;
}

function stopPreview() {

    if (activeAudio) {
        activeAudio.pause();
        activeAudio.currentTime = 0;
        activeAudio.ontimeupdate = null;
        targetSpeed = 0;
    }

    recordItems.forEach(record => {
        record.classList.remove("playing");
    });

    player.classList.remove("playing");

    progressFill.style.width = "0%";
    currentTime.textContent = "0:00";

    playerToggle.innerHTML = '<i class="fa-solid fa-play"></i>';

    activeAudio = null;
}

function selectRecord(record) {

    stopPreview();

    recordItems.forEach(item => {
        item.classList.remove("selected");
    });

    activeRecord = record;

    record.classList.add("selected");

    updatePlayerInfo(record);
}

recordItems.forEach(record => {

    const sleeve = record.querySelector(".record-sleeve");
    const audio = record.querySelector("audio");

    audio.src = record.dataset.preview;

    sleeve.addEventListener("click", () => {
        selectRecord(record);
    });

});

if (recordItems.length) {
    selectRecord(recordItems[0]);
}

playerToggle.addEventListener("click", () => {

    if (!activeRecord) return;

    const audio = activeRecord.querySelector("audio");

    if (activeAudio === audio && !audio.paused) {
        stopPreview();
        return;
    }

    stopPreview();

    activeAudio = audio;

    activeRecord.classList.add("playing");
    player.classList.add("playing");

    playerToggle.innerHTML = '<i class="fa-solid fa-stop"></i>';

    audio.play();
    targetSpeed = 4;

    audio.ontimeupdate = () => {

        if (!audio.duration) return;

        progressFill.style.width =
            `${(audio.currentTime / audio.duration) * 100}%`;

        const minutes = Math.floor(audio.currentTime / 60);
        const seconds = Math.floor(audio.currentTime % 60);

        currentTime.textContent =
            `${minutes}:${String(seconds).padStart(2, "0")}`;
    };

    audio.onended = stopPreview;

});

const vinyl = document.querySelector(".player-vinyl");

let rotation = 0;
let speed = 0;
let targetSpeed = 0;

function animateVinyl(){

    speed += (targetSpeed - speed) * 0.04;

    rotation += speed + Math.sin(rotation * 0.0015) * 0.4;

    vinyl.style.transform = `rotate(${rotation}deg)`;

    requestAnimationFrame(animateVinyl);
}

const slides = [
  {
    title: "A listening space for people who care about music.",
    text: "HINDO is a record store, listening bar and coffee shop built around intentional listening.",
    image: "img/about1.png"
  },
  {
    title: "A warm room for conversations and DJ sessions.",
    text: "Residents and guests share vinyl selections throughout the week.",
    image: "img/about2.png"
  },
  {
    title: "Curated records, not endless shelves.",
    text: "Japanese jazz, soul, house and underground culture.",
    image: "img/about3.png"
  },
  {
    title: "Coffee, records and slow afternoons.",
    text: "A space designed to make people stay a little longer.",
    image: "img/about4.png"
  }
];

let current = 0;

const disc = document.getElementById("aboutDisc");
const image = document.getElementById("aboutImage");

const title = document.getElementById("aboutTitle");
const text = document.getElementById("aboutText");
const indexEl = document.getElementById("aboutIndex");

function renderSlide(i){

    const slide = slides[i];

    title.textContent = slide.title;
    text.textContent = slide.text;
    image.src = slide.image;

    indexEl.textContent = String(i + 1).padStart(2, "0");
}

function nextSlide(){

    current = (current + 1) % slides.length;

    rotation += 360;

    disc.style.transform = `rotate(${rotation}deg)`;

    setTimeout(() => renderSlide(current), 350);
}

function prevSlide(){

    current = (current - 1 + slides.length) % slides.length;

    rotation -= 360;

    disc.style.transform = `rotate(${rotation}deg)`;

    setTimeout(() => renderSlide(current), 350);
}

document.querySelector(".about-next").addEventListener("click", nextSlide);
document.querySelector(".about-prev").addEventListener("click", prevSlide);

renderSlide(0); 

/* FORM DATE */

function setupDateInput() {

    if (!eventDate) return;

    const today = new Date();

    const oneYearLater = new Date();
    oneYearLater.setFullYear(today.getFullYear() + 1);

    const formatDate = date => {

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;

    };

    eventDate.addEventListener("focus", () => {

        eventDate.type = "date";
        eventDate.min = formatDate(today);
        eventDate.max = formatDate(oneYearLater);

    });

    eventDate.addEventListener("blur", () => {

        if (!eventDate.value) {
            eventDate.type = "text";
        }

    });

}

/* FORM TIME */

function setupTimeOptions() {
    if (!eventTime) return;

    for (let hour = 18; hour <= 23; hour++) {
        for (let min = 0; min < 60; min += 15) {
            if (hour === 23 && min > 0) break;

            const option = document.createElement("option");

            const time =
                String(hour).padStart(2, "0") +
                ":" +
                String(min).padStart(2, "0");

            option.value = time;
            option.textContent = time;

            eventTime.appendChild(option);
        }
    }
}

/* GLOBAL LOOP */

function animatePage() {
    updateHeaderColor();
}

window.addEventListener("scroll", animatePage);
window.addEventListener("resize", animatePage);

setupDateInput();
setupTimeOptions();
animatePage();
animateVinyl();
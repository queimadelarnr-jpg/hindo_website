const cursorBall = document.querySelector(".cursor-ball");
const hoverItems = document.querySelectorAll(
    "a, button, input, select, textarea, label, .hover-target, img, .about-prev, .about-next"
);

const menuOverlay = document.querySelector(".mobile-menu-overlay");
const header = document.querySelector("header");
const siteCredit = document.querySelector(".site-credit");

const eventDate = document.getElementById("eventDate");
const eventTime = document.getElementById("eventTime");

const mobileMenuOverlay = document.querySelector(".mobile-menu-overlay");
const mobileMenuLinks = document.querySelectorAll(".mobile-menu-overlay a");
const mobileMenuToggle = document.querySelector(".mobile-menu-toggle");

const recordItems = document.querySelectorAll(".record-item");
const recordShelf = document.querySelector(".record-shelf");
const touchLayout = window.matchMedia("(max-width: 1024px)");

let activeAudio = null;
let activeRecord = null;
let recordShelfResizeFrame = null;
let expPage = 0;
let expAnimating = false;

/* HELPERS */

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function prepareReservationFeedback() {
    document.querySelectorAll(".reservation-form.wpcf7-form").forEach(form => {
        const submitButton = form.querySelector(".wpcf7-submit");
        const spinner = form.querySelector(".wpcf7-spinner");
        const response = form.querySelector(".wpcf7-response-output");

        if (!submitButton) return;

        let submitArea = form.querySelector(".reservation-submit-area");
        let originalSubmitParent = null;

        if (!submitArea) {
            const originalParent = submitButton.parentElement;
            originalSubmitParent = originalParent;
            const insertionTarget =
                originalParent !== form && originalParent?.matches("p")
                    ? originalParent
                    : submitButton;

            submitArea = document.createElement("div");
            submitArea.className = "reservation-submit-area";
            insertionTarget.insertAdjacentElement("beforebegin", submitArea);
            submitArea.appendChild(submitButton);
        }

        if (spinner && spinner.parentElement !== submitButton) {
            submitButton.appendChild(spinner);
        }

        if (response && response.parentElement !== submitArea) {
            submitArea.appendChild(response);
        }

        if (
            originalSubmitParent?.matches("p") &&
            !originalSubmitParent.children.length &&
            !originalSubmitParent.textContent.trim()
        ) {
            originalSubmitParent.remove();
        }
    });
}

prepareReservationFeedback();
document.addEventListener("wpcf7submit", prepareReservationFeedback);

function updateRecordShelfPosition() {
    if (!recordShelf || !recordItems.length) return;

    const viewportWidth = document.documentElement.clientWidth;
    const shelfStyles = window.getComputedStyle(recordShelf);
    const gap = parseFloat(shelfStyles.columnGap || shelfStyles.gap) || 0;
    const spineWidth = recordItems[0].getBoundingClientRect().width;
    const rowWidth =
        (recordItems.length * spineWidth) +
        ((recordItems.length - 1) * gap);

    const mobileLeft = (viewportWidth * 0.05) + 55;
    const centeredLeft = Math.max(mobileLeft, (viewportWidth - rowWidth) / 2);

    let shelfLeft = mobileLeft;

    if (viewportWidth >= 1280) {
        shelfLeft = centeredLeft;
    } else if (viewportWidth > 1024) {
        const progress = (viewportWidth - 1024) / (1280 - 1024);
        const easedProgress = progress * progress * (3 - (2 * progress));
        shelfLeft = mobileLeft + ((centeredLeft - mobileLeft) * easedProgress);
    }

    recordShelf.style.setProperty("--record-shelf-left", `${shelfLeft}px`);
}

function queueRecordShelfPositionUpdate() {
    if (recordShelfResizeFrame) {
        cancelAnimationFrame(recordShelfResizeFrame);
    }

    recordShelfResizeFrame = requestAnimationFrame(() => {
        updateRecordShelfPosition();
        recordShelfResizeFrame = null;
    });
}

updateRecordShelfPosition();
window.addEventListener("resize", queueRecordShelfPositionUpdate, { passive: true });

/* Mouse drag fallback for testing the touch shelf on desktop browsers. */

let recordShelfDrag = null;
let suppressRecordClickUntil = 0;

if (recordShelf) {
    recordShelf.addEventListener("pointerdown", e => {
        if (!touchLayout.matches || "mouse" !== e.pointerType || 0 !== e.button) {
            return;
        }

        recordShelfDrag = {
            pointerId: e.pointerId,
            startX: e.clientX,
            startScrollLeft: recordShelf.scrollLeft,
            moved: false
        };
        recordShelf.setPointerCapture?.(e.pointerId);
    });

    recordShelf.addEventListener("pointermove", e => {
        if (!recordShelfDrag || recordShelfDrag.pointerId !== e.pointerId) return;

        const deltaX = e.clientX - recordShelfDrag.startX;
        if (Math.abs(deltaX) > 5) {
            recordShelfDrag.moved = true;
            recordShelf.classList.add("is-dragging");
        }

        if (recordShelfDrag.moved) {
            e.preventDefault();
            recordShelf.scrollLeft = recordShelfDrag.startScrollLeft - deltaX;
        }
    });

    function finishRecordShelfDrag(e) {
        if (!recordShelfDrag || recordShelfDrag.pointerId !== e.pointerId) return;

        if (recordShelfDrag.moved) {
            suppressRecordClickUntil = Date.now() + 450;
        }

        recordShelf.classList.remove("is-dragging");
        recordShelfDrag = null;
    }

    recordShelf.addEventListener("pointerup", finishRecordShelfDrag);
    recordShelf.addEventListener("pointercancel", finishRecordShelfDrag);
    recordShelf.addEventListener("click", e => {
        if (Date.now() >= suppressRecordClickUntil) return;
        e.preventDefault();
        e.stopImmediatePropagation();
    }, true);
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

/* LONG PRESS — touch equivalent for hover states */

const longPressSelector = [
    ".record-item",
    ".slot-word",
    ".about-nav button",
    ".slot-play",
    ".slot-submit",
    ".mobile-menu-nav a"
].join(", ");

let longPressState = null;
const suppressedLongPressClicks = new WeakSet();

function clearLongPressState(suppressClick = false) {
    if (!longPressState) return;

    clearTimeout(longPressState.timer);
    longPressState.target.classList.remove("touch-hover");

    if (suppressClick && longPressState.activated) {
        const target = longPressState.target;
        suppressedLongPressClicks.add(target);
        window.setTimeout(() => suppressedLongPressClicks.delete(target), 700);
    }

    longPressState = null;
}

document.addEventListener("pointerdown", e => {
    if (!touchLayout.matches || !e.isPrimary) return;
    if ("mouse" === e.pointerType && 0 !== e.button) return;

    const target = e.target.closest?.(longPressSelector);
    if (!target) return;

    clearLongPressState();

    longPressState = {
        target,
        startX: e.clientX,
        startY: e.clientY,
        activated: false,
        timer: window.setTimeout(() => {
            if (!longPressState || longPressState.target !== target) return;
            longPressState.activated = true;
            target.classList.add("touch-hover");
        }, 460)
    };
}, true);

document.addEventListener("pointermove", e => {
    if (!longPressState || !e.isPrimary) return;

    const distance = Math.hypot(
        e.clientX - longPressState.startX,
        e.clientY - longPressState.startY
    );

    if (distance > 12) {
        clearLongPressState(longPressState.activated);
    }
}, true);

document.addEventListener("pointerup", () => {
    clearLongPressState(true);
}, true);

document.addEventListener("pointercancel", () => {
    clearLongPressState();
}, true);

document.addEventListener("click", e => {
    const target = e.target.closest?.(longPressSelector);
    if (!target || !suppressedLongPressClicks.has(target)) return;

    suppressedLongPressClicks.delete(target);
    e.preventDefault();
    e.stopImmediatePropagation();
}, true);

document.addEventListener("contextmenu", e => {
    if (touchLayout.matches && e.target.closest?.(longPressSelector)) {
        e.preventDefault();
    }
});

touchLayout.addEventListener("change", e => {
    if (e.matches) return;

    clearLongPressState();
    document.querySelectorAll(".touch-hover").forEach(item => {
        item.classList.remove("touch-hover");
    });
});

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
   THE CRATE (record-flip navigation)
=========================== */

const sleeves = [...document.querySelectorAll(".crate > .flip-section")];
const totalSleeves = sleeves.length;

let cratePos = 0;          // continuous position: integer = current sleeve, fraction = flip progress
let crateState = "idle";   // "idle" | "dragging" | "snapping"
let crateSnapTarget = 0;
let crateIdleTimer = null;

const DRAG_SPEED = 0.0015;
const SNAP_SPEED = 0.18;
const SNAP_POINT = 0.35;
const IDLE_DELAY = 120;

const sectionIndex = {
    hero: 0,
    about: 1,
    artists: 2,
    exp: 3,
    connect: 4,
    legal: 5
};

let activeSectionIndex = sectionIndex.hero;

function hideExperienceCursor() {
    const arrowCursor = document.getElementById("pageArrowCursor");

    if (arrowCursor) {
        arrowCursor.classList.remove("visible", "disabled");
    }

    if (cursorBall) {
        cursorBall.classList.remove("suppressed");
    }
}

function updateActiveMenu(section) {
    document.querySelectorAll("header .menu a").forEach(link => {
        const isActive = hrefToIndex(link.getAttribute("href")) === section;

        link.classList.toggle("is-active", isActive);

        if (isActive) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });
}

sleeves.forEach((sleeve, i) => {
    sleeve.style.zIndex = totalSleeves - i;
});

function crateRender() {
    const current = Math.floor(cratePos);
    const progress = cratePos - current;

    sleeves.forEach((sleeve, i) => {
        let angle;

        if (i < current) {
            angle = -90;
        } else if (i === current) {
            angle = -progress * 90;
        } else {
            angle = 0;
        }

        sleeve.style.transform = `rotateX(${angle}deg)`;
    });

    const activeIndex = progress > 0.5
        ? Math.min(current + 1, totalSleeves - 1)
        : current;

    activeSectionIndex = activeIndex;
    updateActiveMenu(activeIndex);

    if (activeIndex !== sectionIndex.exp) {
        hideExperienceCursor();
    }

    const isDarkSection = sleeves[activeIndex].dataset.theme === "dark";

    if (header) {
        header.classList.toggle("light", isDarkSection);
    }

    if (siteCredit) {
        siteCredit.classList.toggle("on-dark", isDarkSection);
    }
    // reset the book back to its first page whenever we leave the experience section
    if (activeIndex !== sectionIndex.exp && expPage !== 0 && !expAnimating) {
        expPage = 0;
        renderBook();
    }
}

function crateStartSnap() {
    const current = Math.floor(cratePos);
    const progress = cratePos - current;

    crateSnapTarget = progress > SNAP_POINT
        ? Math.min(current + 1, totalSleeves - 1)
        : current;

    crateState = "snapping";
    crateAnimateSnap();
}

function crateAnimateSnap() {
    if (crateState !== "snapping") return;

    cratePos += (crateSnapTarget - cratePos) * SNAP_SPEED;

    if (Math.abs(crateSnapTarget - cratePos) < 0.002) {
        cratePos = crateSnapTarget;
        crateState = "idle";
        crateRender();
        return;
    }

    crateRender();
    requestAnimationFrame(crateAnimateSnap);
}

function goToSection(target) {
    clearTimeout(crateIdleTimer);
    crateSnapTarget = clamp(target, 0, totalSleeves - 1);
    crateState = "snapping";
    crateAnimateSnap();
}

/* SWIPE — section navigation on tablet and mobile */

const crate = document.querySelector(".crate");
const SECTION_SWIPE_DISTANCE = 52;
const SECTION_SWIPE_VELOCITY = 0.35;
let sectionSwipe = null;
let suppressExperienceClickUntil = 0;

function sectionGestureIsBlocked(target) {
    return Boolean(target.closest?.(
        "a, button, input, select, textarea, label, .record-shelf, .legal-scroll, .book-wrap, .mobile-menu-overlay"
    ));
}

function beginSectionSwipe(x, y, target, pointerId = null) {
    if (
        !touchLayout.matches ||
        !crate ||
        crateState === "snapping" ||
        document.body.classList.contains("mobile-menu-is-open") ||
        sectionGestureIsBlocked(target)
    ) {
        return false;
    }

    sectionSwipe = {
        startX: x,
        startY: y,
        currentX: x,
        currentY: y,
        startTime: performance.now(),
        origin: Math.round(cratePos),
        axis: null,
        moved: false,
        pointerId
    };

    return true;
}

function moveSectionSwipe(x, y, event) {
    if (!sectionSwipe) return;

    sectionSwipe.currentX = x;
    sectionSwipe.currentY = y;

    const deltaX = x - sectionSwipe.startX;
    const deltaY = y - sectionSwipe.startY;

    if (!sectionSwipe.axis && Math.max(Math.abs(deltaX), Math.abs(deltaY)) >= 8) {
        sectionSwipe.axis = Math.abs(deltaY) >= Math.abs(deltaX)
            ? "vertical"
            : "horizontal";
    }

    if ("vertical" !== sectionSwipe.axis) return;

    sectionSwipe.moved = true;
    if (event.cancelable) event.preventDefault();

    crateState = "dragging";
    cratePos = clamp(
        sectionSwipe.origin - (deltaY / Math.max(window.innerHeight * 0.62, 320)),
        0,
        totalSleeves - 1
    );
    crateRender();
}

function finishSectionSwipe(x, y, cancelled = false) {
    if (!sectionSwipe) return;

    const swipe = sectionSwipe;
    sectionSwipe = null;

    if (cancelled || "vertical" !== swipe.axis) {
        if ("dragging" === crateState) {
            goToSection(swipe.origin);
        }
        return;
    }

    const distance = swipe.startY - y;
    const duration = Math.max(performance.now() - swipe.startTime, 1);
    const velocity = Math.abs(distance) / duration;
    const changesSection =
        Math.abs(distance) >= SECTION_SWIPE_DISTANCE ||
        velocity >= SECTION_SWIPE_VELOCITY;
    const direction = changesSection ? Math.sign(distance) : 0;
    const target = clamp(swipe.origin + direction, 0, totalSleeves - 1);

    suppressExperienceClickUntil = Date.now() + 500;
    goToSection(target);
}

if (crate) {
    crate.addEventListener("touchstart", e => {
        if (1 !== e.touches.length) return;
        const touch = e.touches[0];
        beginSectionSwipe(touch.clientX, touch.clientY, e.target);
    }, { passive: true });

    crate.addEventListener("touchmove", e => {
        if (!sectionSwipe || 1 !== e.touches.length) return;
        const touch = e.touches[0];
        moveSectionSwipe(touch.clientX, touch.clientY, e);
    }, { passive: false });

    crate.addEventListener("touchend", e => {
        const touch = e.changedTouches[0];
        finishSectionSwipe(
            touch?.clientX ?? sectionSwipe?.currentX ?? 0,
            touch?.clientY ?? sectionSwipe?.currentY ?? 0
        );
    }, { passive: true });

    crate.addEventListener("touchcancel", () => {
        finishSectionSwipe(
            sectionSwipe?.currentX ?? 0,
            sectionSwipe?.currentY ?? 0,
            true
        );
    }, { passive: true });

    crate.addEventListener("pointerdown", e => {
        if ("mouse" !== e.pointerType || 0 !== e.button) return;
        if (beginSectionSwipe(e.clientX, e.clientY, e.target, e.pointerId)) {
            crate.setPointerCapture?.(e.pointerId);
        }
    });

    crate.addEventListener("pointermove", e => {
        if (
            "mouse" !== e.pointerType ||
            !sectionSwipe ||
            sectionSwipe.pointerId !== e.pointerId
        ) {
            return;
        }
        moveSectionSwipe(e.clientX, e.clientY, e);
    });

    crate.addEventListener("pointerup", e => {
        if (
            "mouse" !== e.pointerType ||
            !sectionSwipe ||
            sectionSwipe.pointerId !== e.pointerId
        ) {
            return;
        }
        finishSectionSwipe(e.clientX, e.clientY);
    });

    crate.addEventListener("pointercancel", e => {
        if (
            "mouse" === e.pointerType &&
            sectionSwipe?.pointerId === e.pointerId
        ) {
            finishSectionSwipe(e.clientX, e.clientY, true);
        }
    });
}

function legalScrollerConsumesWheel(e) {
    const scroller = e.target.closest?.(".legal-scroll");
    if (!scroller) return false;

    const maxScroll = scroller.scrollHeight - scroller.clientHeight;
    if (maxScroll <= 1) return false;

    if (e.deltaY > 0) return scroller.scrollTop < maxScroll - 1;
    if (e.deltaY < 0) return scroller.scrollTop > 1;
    return false;
}

document.querySelectorAll(".legal-scroll").forEach(scroller => {
    scroller.addEventListener("wheel", e => {
        const maxScroll = scroller.scrollHeight - scroller.clientHeight;
        const canScrollDown = e.deltaY > 0 && scroller.scrollTop < maxScroll - 1;
        const canScrollUp = e.deltaY < 0 && scroller.scrollTop > 1;

        if (!canScrollDown && !canScrollUp) return;

        e.preventDefault();
        e.stopPropagation();
        scroller.scrollTop += e.deltaY;
    }, { passive: false });

    let legalDrag = null;

    scroller.addEventListener("pointerdown", e => {
        if (!touchLayout.matches || "mouse" !== e.pointerType || 0 !== e.button) {
            return;
        }

        legalDrag = {
            pointerId: e.pointerId,
            startY: e.clientY,
            startScrollTop: scroller.scrollTop,
            moved: false
        };
        scroller.setPointerCapture?.(e.pointerId);
    });

    scroller.addEventListener("pointermove", e => {
        if (!legalDrag || legalDrag.pointerId !== e.pointerId) return;

        const deltaY = e.clientY - legalDrag.startY;
        if (Math.abs(deltaY) > 5) {
            legalDrag.moved = true;
        }

        if (legalDrag.moved) {
            e.preventDefault();
            scroller.scrollTop = legalDrag.startScrollTop - deltaY;
        }
    });

    function finishLegalDrag(e) {
        if (!legalDrag || legalDrag.pointerId !== e.pointerId) return;
        legalDrag = null;
    }

    scroller.addEventListener("pointerup", finishLegalDrag);
    scroller.addEventListener("pointercancel", finishLegalDrag);
});

window.addEventListener("wheel", e => {
    if (legalScrollerConsumesWheel(e)) return;

    e.preventDefault();

    if (crateState === "snapping") return;

    crateState = "dragging";
    cratePos += e.deltaY * DRAG_SPEED;
    cratePos = clamp(cratePos, 0, totalSleeves - 1);

    crateRender();

    clearTimeout(crateIdleTimer);
    crateIdleTimer = setTimeout(crateStartSnap, IDLE_DELAY);
}, { passive: false });

// nav links (desktop + mobile) jump straight to a section
function hrefToIndex(href) {
    if (!href) return 0;
    if (href.includes("about")) return sectionIndex.about;
    if (href.includes("artists")) return sectionIndex.artists;
    if (href.includes("exp")) return sectionIndex.exp;
    if (href.includes("connect")) return sectionIndex.connect;
    if (href.includes("legal")) return sectionIndex.legal;
    return sectionIndex.hero;
}

document.querySelectorAll("header .menu a, .mobile-menu-nav a").forEach(link => {
    link.addEventListener("click", e => {
        e.preventDefault();
        goToSection(hrefToIndex(link.getAttribute("href")));
        closeMobileMenu();
    });
});

crateRender();
/* ===========================
   HERO - BANNERS
=========================== */
const heroBanners = document.querySelector(".hero-banners");

const bannerColours = {
    1: "#061010",
    2: "#A71111",
    3: "#B91313",
    4: "#C91515",
    5: "#D31717",
    6: "#E01A1A"
};

const bannerLayout = [
    { x: 0.025, width: 56, height: 75, z: 2 },
    { x: 0.10, width: 76, height: 84, z: 5 },
    { x: 0.20, width: 62, height: 76, z: 2 },
    { x: 0.33, width: 88, height: 80, z: 6 },
    { x: 0.47, width: 54, height: 76, z: 3 },
    { x: 0.58, width: 72, height: 78, z: 5 },
    { x: 0.69, width: 60, height: 76, z: 2 },
    { x: 0.79, width: 82, height: 80, z: 4 },
    { x: 0.89, width: 58, height: 78, z: 2 },
    { x: 0.97, width: 74, height: 80, z: 3 }
];

const kanji = [
    "東京",
    "音楽",
    "文化",
    "静寂",
    "珈琲",
    "夜更け",
    "日本",
    "旅路",
    "居場所",
    "喫茶"
];

const banners = [];

bannerLayout.forEach((data, index) => {

    const banner = document.createElement("div");
    banner.className = "hero-banner";

    const top = document.createElement("div");
    top.className = "banner-segment seg-top";

    const middle = document.createElement("div");
    middle.className = "banner-segment seg-middle";

    const bottom = document.createElement("div");
    bottom.className = "banner-segment seg-bottom";

    const text = document.createElement("span");
    text.className = "banner-text";
    text.textContent = kanji[index % kanji.length];

    // Put the text inside the bottom fabric section
    bottom.appendChild(text);

    // Assemble banner
    banner.append(top, middle, bottom);

    // Size
    banner.style.setProperty("--width", `${data.width}px`);
    banner.style.setProperty("--height", `${data.height}vh`);

    // Position
    banner.style.left = `${data.x * 100}%`;
    banner.style.zIndex = data.z;

    // Colour
    top.style.background = bannerColours[data.z];
    middle.style.background = bannerColours[data.z];
    bottom.style.background = bannerColours[data.z];

    heroBanners.appendChild(banner);

    banners.push({
        element: banner,
        top,
        middle,
        bottom,
        text,
        angle: 0,
        velocity: 0
    });

});

function animateBanners() {

    banners.forEach(banner => {

        const rect = banner.element.getBoundingClientRect();

        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height;

        const dx = centerX - mouseX;
        const dy = centerY - mouseY;

        const distance = Math.hypot(dx, dy);

        if (distance < 250) {

            const force = (250 - distance) / 250;

            banner.velocity += (dx / distance) * force * 0.35;

        }

        // Spring
        banner.velocity += -banner.angle * 0.05;

        // Damping
        banner.velocity *= 0.92;

        // Update
        banner.angle += banner.velocity;

        // Clamp
        banner.angle = Math.max(-4, Math.min(4, banner.angle));

        // Segment angles
        const topAngle = banner.angle * 0.20;
        const midAngle = topAngle + banner.angle * 0.35;
        const bottomAngle = midAngle + banner.angle * 0.45;

        // Taper
        const topScale = 1 - Math.abs(topAngle) * 0.01;
        const midScale = 1 - Math.abs(midAngle) * 0.015;
        const bottomScale = 1 - Math.abs(bottomAngle) * 0.02;

        banner.top.style.transform =
            `rotate(${topAngle}deg) scaleX(${topScale})`;

        banner.middle.style.transform =
            `rotate(${midAngle}deg) scaleX(${midScale})`;

        banner.bottom.style.transform =
            `rotate(${bottomAngle}deg) scaleX(${bottomScale})`;

    });

    requestAnimationFrame(animateBanners);

}

animateBanners();




/* ===========================
   EXPERIENCE — BOOK FLIP
=========================== */

const expSection = document.querySelector(".experience-section");
const bookPages = [...document.querySelectorAll(".book-page")];
const expDotsWrap = document.getElementById("expDots");
const pageArrowCursor = document.getElementById("pageArrowCursor");

bookPages.forEach((_, i) => {
    const dot = document.createElement("span");
    if (i === 0) dot.classList.add("active");
    if (expDotsWrap) expDotsWrap.appendChild(dot);
});

const expDots = expDotsWrap ? [...expDotsWrap.children] : [];

// how far above the book each waiting page sits before it drops (px,
// relative to its own resting box — comfortably clears any book height)
const OFFSCREEN_Y = -900;

// each landed page settles slightly off-center and slightly rotated,
// so the pile looks tossed rather than stacked perfectly straight
const pageOffsets = [
    { x: 0,   y: 0,   r: -3 },
    { x: 18,  y: -10, r: 6 },
    { x: -16, y: 12,  r: -7 }
];

// big rotation each page spins through while falling in
const spinAngles = [-680, 640, -760];

function getOffset(i) {
    return pageOffsets[i] || { x: 0, y: 0, r: 0 };
}

function getSpinStart(i) {
    return spinAngles[i] !== undefined ? spinAngles[i] : (i % 2 === 0 ? -700 : 700);
}

function bounceOut(t) {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
}

function renderBook() {
    bookPages.forEach((page, i) => {
        const o = getOffset(i);

        // stack order simply follows page order: page 0 landed first,
        // so it's at the bottom; whichever page is on top gets the
        // highest z-index automatically
        page.style.zIndex = i + 1;

        if (i <= expPage) {
            // landed, resting in the pile
            page.style.transform = `translate(${o.x}px, ${o.y}px) rotate(${o.r}deg)`;
        } else {
            // still waiting above the frame
            page.style.transform = `translateY(${OFFSCREEN_Y}px) rotate(${getSpinStart(i)}deg)`;
        }
    });

    expDots.forEach((dot, i) => {
        dot.classList.toggle("active", i === expPage);
    });
}

renderBook();

function turnPage(dir) {
    if (expAnimating) return;

    const target = expPage + dir;

    if (target < 0 || target > bookPages.length - 1) return;

    expAnimating = true;

    // forward: the next page (currently waiting) drops onto the pile
    // backward: the current top page flies back up off-screen
    const animIndex = dir > 0 ? target : expPage;
    const page = bookPages[animIndex];
    const rest = getOffset(animIndex);
    const spinStart = getSpinStart(animIndex);

    const from = dir > 0
        ? { y: OFFSCREEN_Y, r: spinStart }
        : { y: rest.y,      r: rest.r };

    const to = dir > 0
        ? { y: rest.y,      r: rest.r }
        : { y: OFFSCREEN_Y, r: -spinStart };

    const duration = 700;
    let start = null;

    function step(ts) {
        if (!start) start = ts;

        const t = Math.min((ts - start) / duration, 1);

        // falling in gets a little bounce as it "lands"; flying out
        // just eases away quickly
        const eased = dir > 0 ? bounceOut(t) : 1 - Math.pow(1 - t, 3);

        const y = from.y + (to.y - from.y) * eased;
        const r = from.r + (to.r - from.r) * eased;

        page.style.transform = `translate(${rest.x}px, ${y}px) rotate(${r}deg)`;

        if (t < 1) {
            requestAnimationFrame(step);
        } else {
            expPage = target;
            expAnimating = false;
            renderBook();
        }
    }

    requestAnimationFrame(step);
}

let experienceSwipe = null;

function beginExperienceSwipe(x, y, target, pointerId = null) {
    if (
        activeSectionIndex !== sectionIndex.exp ||
        !target.closest?.(".book-wrap")
    ) {
        return false;
    }

    experienceSwipe = {
        startX: x,
        startY: y,
        currentX: x,
        currentY: y,
        axis: null,
        pointerId
    };
    return true;
}

function moveExperienceSwipe(x, y, event) {
    if (!experienceSwipe) return;

    experienceSwipe.currentX = x;
    experienceSwipe.currentY = y;

    const deltaX = x - experienceSwipe.startX;
    const deltaY = y - experienceSwipe.startY;

    if (
        !experienceSwipe.axis &&
        Math.max(Math.abs(deltaX), Math.abs(deltaY)) >= 8
    ) {
        experienceSwipe.axis = Math.abs(deltaX) > Math.abs(deltaY)
            ? "horizontal"
            : "vertical";
    }

    if ("horizontal" === experienceSwipe.axis && event.cancelable) {
        event.preventDefault();
    }
}

function finishExperienceSwipe(x, y, cancelled = false) {
    if (!experienceSwipe) return;

    const swipe = experienceSwipe;
    experienceSwipe = null;

    if (cancelled || "horizontal" !== swipe.axis) return;

    const distance = x - swipe.startX;
    if (Math.abs(distance) < 46) return;

    suppressExperienceClickUntil = Date.now() + 500;
    turnPage(distance < 0 ? 1 : -1);
}

if (expSection) {
    expSection.addEventListener("touchstart", e => {
        if (1 !== e.touches.length) return;
        const touch = e.touches[0];
        beginExperienceSwipe(touch.clientX, touch.clientY, e.target);
    }, { passive: true });

    expSection.addEventListener("touchmove", e => {
        if (!experienceSwipe || 1 !== e.touches.length) return;
        const touch = e.touches[0];
        moveExperienceSwipe(touch.clientX, touch.clientY, e);
    }, { passive: false });

    expSection.addEventListener("touchend", e => {
        const touch = e.changedTouches[0];
        finishExperienceSwipe(
            touch?.clientX ?? experienceSwipe?.currentX ?? 0,
            touch?.clientY ?? experienceSwipe?.currentY ?? 0
        );
    }, { passive: true });

    expSection.addEventListener("touchcancel", () => {
        finishExperienceSwipe(
            experienceSwipe?.currentX ?? 0,
            experienceSwipe?.currentY ?? 0,
            true
        );
    }, { passive: true });

    expSection.addEventListener("pointerdown", e => {
        if ("mouse" !== e.pointerType || 0 !== e.button) return;
        if (beginExperienceSwipe(e.clientX, e.clientY, e.target, e.pointerId)) {
            expSection.setPointerCapture?.(e.pointerId);
        }
    });

    expSection.addEventListener("pointermove", e => {
        if (
            "mouse" !== e.pointerType ||
            !experienceSwipe ||
            experienceSwipe.pointerId !== e.pointerId
        ) {
            return;
        }
        moveExperienceSwipe(e.clientX, e.clientY, e);
    });

    expSection.addEventListener("pointerup", e => {
        if (
            "mouse" !== e.pointerType ||
            !experienceSwipe ||
            experienceSwipe.pointerId !== e.pointerId
        ) {
            return;
        }
        finishExperienceSwipe(e.clientX, e.clientY);
    });

    expSection.addEventListener("pointercancel", e => {
        if (
            "mouse" === e.pointerType &&
            experienceSwipe?.pointerId === e.pointerId
        ) {
            finishExperienceSwipe(e.clientX, e.clientY, true);
        }
    });
}

if (expSection && pageArrowCursor) {

    expSection.addEventListener("mousemove", e => {
    if (activeSectionIndex !== sectionIndex.exp) {
        hideExperienceCursor();
        return;
    }

    const rect = expSection.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const half = rect.width / 2;

    pageArrowCursor.style.left = `${e.clientX}px`;
    pageArrowCursor.style.top = `${e.clientY}px`;
    pageArrowCursor.classList.add("visible");

    const isRightHalf = x > half;

    if (pageArrowCursor) {
        pageArrowCursor.style.transform = isRightHalf
            ? "rotate(0deg)"
            : "rotate(180deg)";
    }

    pageArrowCursor.classList.toggle(
        "disabled",
        isRightHalf ? expPage >= bookPages.length - 1 : expPage <= 0
    );

});


    expSection.addEventListener("mouseenter", () => {
        if (cursorBall) cursorBall.classList.add("suppressed");
    });

    expSection.addEventListener("mouseleave", () => {
        hideExperienceCursor();
    });

    expSection.addEventListener("click", e => {
        if (Date.now() < suppressExperienceClickUntil) return;

        const rect = expSection.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const half = rect.width / 2;

        if (x > half) turnPage(1);
        else turnPage(-1);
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

    if (player) player.classList.remove("playing");

    if (progressFill) progressFill.style.width = "0%";
    if (currentTime) currentTime.textContent = "0:00";

    if (playerToggle) playerToggle.innerHTML = '<i class="fa-solid fa-play"></i>';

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

if (playerToggle) {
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
        if (player) player.classList.add("playing");

        playerToggle.innerHTML = '<i class="fa-solid fa-stop"></i>';

        audio.play();
        targetSpeed = 4;

        audio.ontimeupdate = () => {

            if (!audio.duration) return;

            if (progressFill) {
                progressFill.style.width =
                    `${(audio.currentTime / audio.duration) * 100}%`;
            }

            const minutes = Math.floor(audio.currentTime / 60);
            const seconds = Math.floor(audio.currentTime % 60);

            if (currentTime) {
                currentTime.textContent =
                    `${minutes}:${String(seconds).padStart(2, "0")}`;
            }
        };

        audio.onended = stopPreview;

    });
}

const vinyl = document.querySelector(".player-vinyl");

let rotation = 0;
let speed = 0;
let targetSpeed = 0;

function animateVinyl() {

    speed += (targetSpeed - speed) * 0.04;

    rotation += speed + Math.sin(rotation * 0.0015) * 0.4;

    if (vinyl) vinyl.style.transform = `rotate(${rotation}deg)`;

    requestAnimationFrame(animateVinyl);
}

/* ===========================
   ABOUT CAROUSEL (vinyl-mask transition)
=========================== */

const slides = window.hindoTheme?.aboutSlides || [];

let current = 0;

const disc = document.getElementById("aboutDisc");
const image = document.getElementById("aboutImage");

const title = document.getElementById("aboutTitle");
const text = document.getElementById("aboutText");
const pretitle = document.getElementById("aboutPretitle");
const indexEl = document.getElementById("aboutIndex");

let discRotation = 0;

function renderSlide(i) {
    const slide = slides[i];
    if (!slide || !title || !text || !image || !indexEl) return;

    title.textContent = slide.title;
    text.textContent = slide.text;
    image.src = slide.image;
    image.alt = slide.title || "HINDO";
    if (pretitle) pretitle.textContent = slide.pretitle || "ABOUT HINDO";

    indexEl.textContent = String(i + 1).padStart(2, "0");
}

function nextSlide() {
    if (!slides.length || !disc) return;
    current = (current + 1) % slides.length;

    discRotation += 360;

    disc.style.transform = `rotate(${discRotation}deg)`;

    setTimeout(() => renderSlide(current), 350);
}

function prevSlide() {
    if (!slides.length || !disc) return;
    current = (current - 1 + slides.length) % slides.length;

    discRotation -= 360;

    disc.style.transform = `rotate(${discRotation}deg)`;

    setTimeout(() => renderSlide(current), 350);
}

const aboutNextBtn = document.querySelector(".about-next");
const aboutPrevBtn = document.querySelector(".about-prev");

if (aboutNextBtn) aboutNextBtn.addEventListener("click", nextSlide);
if (aboutPrevBtn) aboutPrevBtn.addEventListener("click", prevSlide);

if (slides.length) renderSlide(0);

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

setupDateInput();
setupTimeOptions();
animateVinyl();

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

$("#year").textContent = new Date().getFullYear();

/* Toast helper */
const toast = $("#toast");
let toastTimer;
function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

/* Copy email */
$$("[data-email]").forEach(btn => {
    btn.addEventListener("click", async () => {
        const email = btn.dataset.email;
        try {
            await navigator.clipboard.writeText(email);
            showToast(`Copied ${email}`);
        } catch {
            showToast(email);
        }
    });
});

/* Spotlight glow on surfaces */
$$(".spotlight").forEach(el => {
    el.addEventListener("mousemove", e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
});

/* Smooth magnetic pull on fine pointers */
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
if (finePointer) {
    $$(".magnetic").forEach(el => {
        el.addEventListener("mousemove", e => {
            const r = el.getBoundingClientRect();
            const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
            const dy = (e.clientY - (r.top + r.height / 2)) * 0.16;
            el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
        });
        el.addEventListener("mouseleave", () => {
            el.style.transform = "";
        });
    });

    /* Custom lerp pointer */
    const ring = $("#cursorRing");
    const dot = $("#cursorDot");
    if (ring && dot) {
        document.body.classList.add("pointer-ready");
        let tx = -100, ty = -100, rx = -100, ry = -100, active = false;

        window.addEventListener("mousemove", e => {
            tx = e.clientX;
            ty = e.clientY;
            dot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
            if (!active) { rx = tx; ry = ty; active = true; }
        }, { passive: true });

        document.addEventListener("mouseover", e => {
            const target = e.target;
            ring.classList.toggle("is-hover", !!target.closest("a, button, .chips li, .tab"));
            ring.classList.toggle("is-text", !!target.closest("input, textarea"));
        });

        (function loop() {
            rx += (tx - rx) * 0.18;
            ry += (ty - ry) * 0.18;
            ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
            requestAnimationFrame(loop);
        })();
    }
}

/* Scroll progress & active nav */
const progress = $("#scrollProgress");
const navLinks = $$(".nav-links a");
const sections = $$("main section[id]");

function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = `${max > 0 ? (y / max) * 100 : 0}%`;

    let current = "";
    sections.forEach(sec => {
        if (y >= sec.offsetTop - 190) current = sec.id;
    });
    navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === `#${current}`));
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* Mobile nav */
const navList = $("#navLinks");
const menuBtn = $("#menuBtn");
menuBtn?.addEventListener("click", () => {
    const open = navList?.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(!!open));
});
navLinks.forEach(a => a.addEventListener("click", () => {
    navList?.classList.remove("open");
    menuBtn?.setAttribute("aria-expanded", "false");
}));

/* Project category filter */
const tabs = $$(".filter-tabs .tab");
const projectCards = $$(".projects-grid .project-card");
tabs.forEach(tab => {
    tab.addEventListener("click", () => {
        const filter = tab.dataset.filter;
        tabs.forEach(t => {
            const isActive = t === tab;
            t.classList.toggle("active", isActive);
            t.setAttribute("aria-selected", String(isActive));
        });
        projectCards.forEach(card => {
            const match = filter === "all" || card.dataset.category === filter;
            card.classList.toggle("is-hidden", !match);
        });
    });
});

/* Reveal on scroll */
const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("show");
        io.unobserve(entry.target);
    });
}, { threshold: 0.1 });
$$(".reveal").forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 50}ms`;
    io.observe(el);
});

/* Theme toggle */
const root = document.documentElement;
const themeBtn = $("#themeBtn");
const metaTheme = $('meta[name="theme-color"]');

function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeBtn) themeBtn.innerHTML = theme === "light" ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    metaTheme?.setAttribute("content", theme === "light" ? "#f6f7fb" : "#06070a");
}
function toggleTheme() {
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    applyTheme(next);
    try { localStorage.setItem("theme", next); } catch {}
}
applyTheme(root.getAttribute("data-theme") || "dark");
themeBtn?.addEventListener("click", toggleTheme);

/* Command palette */
const palette = $("#palette");
const pInput = $("#paletteInput");
const pList = $("#paletteList");
const commands = [
    { label: "Home", target: "#home", icon: "fa-house" },
    { label: "About & Overview", target: "#about", icon: "fa-user" },
    { label: "Core Stack", target: "#stack", icon: "fa-layer-group" },
    { label: "Projects & Case Studies", target: "#projects", icon: "fa-folder-open" },
    { label: "Experience", target: "#experience", icon: "fa-briefcase" },
    { label: "Contact", target: "#contact", icon: "fa-envelope" },
    { label: "Download Resume", target: "assets/resume.pdf", icon: "fa-file-arrow-down", download: true },
    { label: "Copy Email Address", icon: "fa-copy", action: () => {
        navigator.clipboard?.writeText("jp0607523@gmail.com");
        showToast("Copied jp0607523@gmail.com");
    }},
    { label: "Toggle Dark / Light Theme", icon: "fa-circle-half-stroke", action: toggleTheme }
];
let filtered = commands, sel = 0, prevFocus = null;

function renderPalette() {
    if (!pList) return;
    pList.innerHTML = filtered.length
        ? filtered.map((c, i) => `<li class="${i === sel ? "sel" : ""}" data-i="${i}"><i class="fas ${c.icon}"></i>${c.label}</li>`).join("")
        : "<li>No matching actions</li>";
}
function openPalette() {
    if (!palette || !pInput) return;
    prevFocus = document.activeElement;
    palette.classList.add("open");
    palette.setAttribute("aria-hidden", "false");
    pInput.value = ""; filtered = commands; sel = 0;
    renderPalette(); pInput.focus();
}
function closePalette() {
    if (!palette) return;
    palette.classList.remove("open");
    palette.setAttribute("aria-hidden", "true");
    prevFocus?.focus();
}
function runCommand(cmd) {
    if (!cmd) return;
    closePalette();
    if (cmd.action) cmd.action();
    else if (cmd.download) {
        const a = document.createElement("a");
        a.href = cmd.target; a.download = ""; a.click();
    } else {
        $(cmd.target)?.scrollIntoView({ behavior: "smooth" });
    }
}

$("#openPalette")?.addEventListener("click", openPalette);
palette?.addEventListener("click", e => { if (e.target === palette) closePalette(); });
pList?.addEventListener("click", e => {
    const li = e.target.closest("li[data-i]");
    if (li) runCommand(filtered[+li.dataset.i]);
});
pInput?.addEventListener("input", () => {
    const q = pInput.value.trim().toLowerCase();
    filtered = commands.filter(c => c.label.toLowerCase().includes(q));
    sel = 0; renderPalette();
});
document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        palette?.classList.contains("open") ? closePalette() : openPalette();
        return;
    }
    if (!palette?.classList.contains("open")) return;
    if (e.key === "Escape") closePalette();
    if (e.key === "ArrowDown" && filtered.length) { e.preventDefault(); sel = (sel + 1) % filtered.length; renderPalette(); }
    if (e.key === "ArrowUp" && filtered.length) { e.preventDefault(); sel = (sel - 1 + filtered.length) % filtered.length; renderPalette(); }
    if (e.key === "Enter") runCommand(filtered[sel]);
});

/* Contact form */
const form = $("#contactForm");
const formError = $("#formError");
form?.addEventListener("submit", e => {
    e.preventDefault();
    const name = $("#cfName").value.trim();
    const email = $("#cfEmail").value.trim();
    const message = $("#cfMessage").value.trim();

    if (!name || !message) { formError.textContent = "Please enter your name and message."; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { formError.textContent = "Please enter a valid email address."; return; }

    formError.textContent = "";
    const subject = encodeURIComponent(`Portfolio inquiry from ${name}`);
    const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
    window.location.href = `mailto:jp0607523@gmail.com?subject=${subject}&body=${body}`;
    showToast("Opening email client...");
});
/* Photo fallback if path/file is missing */
const portraitWrap = $("#portraitWrap");
const profilePhoto = $("#profilePhoto");
if (profilePhoto && portraitWrap) {
    const showFallback = () => portraitWrap.classList.add("is-fallback");
    profilePhoto.addEventListener("error", showFallback);
    if (profilePhoto.complete && profilePhoto.naturalWidth === 0) showFallback();
}

/* Resume PDF preview modal */
const resumeModal = $("#resumeModal");
const resumeFrame = $("#resumeFrame");
function openResumeModal() {
    if (!resumeModal || !resumeFrame) return;
    if (!resumeFrame.src) resumeFrame.src = "assets/resume.pdf";
    resumeModal.classList.add("open");
    resumeModal.setAttribute("aria-hidden", "false");
}
function closeResumeModal() {
    if (!resumeModal) return;
    resumeModal.classList.remove("open");
    resumeModal.setAttribute("aria-hidden", "true");
}
$("#openResumeModal")?.addEventListener("click", openResumeModal);
$("#closeResumeModal")?.addEventListener("click", closeResumeModal);
resumeModal?.addEventListener("click", e => { if (e.target === resumeModal) closeResumeModal(); });
document.addEventListener("keydown", e => {
    if (e.key === "Escape" && resumeModal?.classList.contains("open")) closeResumeModal();
});

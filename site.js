(function () {
  "use strict";

  const WHATSAPP_NUMBER = "919826418555";
  const STORAGE_KEY = "tvacha_booking_v1";
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- 1. Pixel-Art ECG Trace (1514u grid, 4 heartbeat spikes) ----------
  const ecgField = document.getElementById("ecgField");

  function buildEcgTrace() {
    if (!ecgField) return;
    ecgField.innerHTML = "";

    const cols = 158; // 1514 / 9.6 ≈ 158 columns
    const grid = 9.6;
    const midY = 60 + 9; // baseline 9u below center

    // Heartbeat centers in reference px relative to 757
    const beats = [-462, -225, 231, 468];

    // Waveform height offset (positive = upward spike in SVG/CSS, so subtract from Y)
    function waveOffset(dx) {
      // P bump
      if (dx >= -56 && dx <= -36) return Math.round(10 * Math.sin(((dx + 56) / 20) * Math.PI));
      // Q dip
      if (dx >= -20 && dx <= -10) return -Math.round(11 * Math.sin(((dx + 20) / 10) * Math.PI));
      // R tall spike (~60u up)
      if (dx > -10 && dx <= 6) return Math.round(60 * (1 - Math.abs(dx + 2) / 8));
      // S drop (~47u down)
      if (dx > 6 && dx <= 20) return -Math.round(47 * (1 - Math.abs(dx - 13) / 7));
      // T bump
      if (dx >= 34 && dx <= 64) return Math.round(15 * Math.sin(((dx - 34) / 30) * Math.PI));
      return 0;
    }

    function addPx(col, yOffset, isBase) {
      const px = document.createElement("span");
      px.className = isBase ? "ecg-px ecg-px--base" : "ecg-px";
      const leftPct = (col / cols) * 100;
      const topPx = Math.round(55 - yOffset * 0.72);
      px.style.left = `${leftPct.toFixed(3)}%`;
      px.style.top = `${topPx}px`;
      px.style.setProperty("--t", (col / cols).toFixed(4));
      ecgField.appendChild(px);
    }

    let prevOffset = 0;
    for (let c = 0; c < cols; c++) {
      const xRef = c * grid - 757;
      const edgeDist = Math.min(c, cols - 1 - c);

      // Sparse fading edges
      if (edgeDist < 12 && c % 3 !== 0) continue;
      if (edgeDist < 22 && c % 2 !== 0) continue;

      let offset = 0;
      for (const b of beats) {
        const off = waveOffset(xRef - b);
        if (off !== 0) {
          offset = off;
          break;
        }
      }

      // Draw vertical pixel staircase between prevOffset and offset
      const step = grid;
      const minO = Math.min(prevOffset, offset);
      const maxO = Math.max(prevOffset, offset);
      for (let o = Math.round(minO / step) * step; o <= maxO; o += step) {
        addPx(c, o, offset === 0 && o === 0);
      }
      prevOffset = offset;
    }
  }

  buildEcgTrace();

  // ---------- 2. Patient Loop Video Lazy-Start ----------
  const portraitVideo = document.getElementById("portraitVideo");
  if (portraitVideo && !reduceMotion) {
    const src = portraitVideo.dataset.src;
    if (src) {
      portraitVideo.src = src;
      portraitVideo.addEventListener("playing", () => {
        portraitVideo.classList.add("is-playing");
      });
      portraitVideo.play().catch(() => {});
    }
  }

  // ---------- 3. Mobile Swipeable Panel Strip Dots ----------
  const panelStrip = document.getElementById("panelStrip");
  const stripDots = Array.from(document.querySelectorAll("#stripDots .strip-dot"));

  if (panelStrip && stripDots.length) {
    stripDots.forEach((dot, idx) => {
      dot.addEventListener("click", () => {
        const target = panelStrip.children[idx];
        if (target) {
          target.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        }
      });
    });

    panelStrip.addEventListener(
      "scroll",
      () => {
        const center = panelStrip.scrollLeft + panelStrip.clientWidth / 2;
        let closestIdx = 0;
        let bestDist = Infinity;
        Array.from(panelStrip.children).forEach((card, i) => {
          const cardCenter = card.offsetLeft + card.offsetWidth / 2;
          const dist = Math.abs(center - cardCenter);
          if (dist < bestDist) {
            bestDist = dist;
            closestIdx = i;
          }
        });
        stripDots.forEach((d, i) => d.classList.toggle("is-active", i === closestIdx));
      },
      { passive: true }
    );
  }

  // ---------- 4. Web Animations Entrance Timeline (with Failsafe) ----------
  function runEntrance() {
    const root = document.documentElement;
    if (reduceMotion || typeof Element.prototype.animate !== "function") {
      root.classList.remove("entry-pending");
      return;
    }

    const failsafe = setTimeout(() => root.classList.remove("entry-pending"), 1800);
    const ease = "cubic-bezier(0.22, 1, 0.36, 1)";

    const anims = [];
    const rise = (el, delay, dy = 14, dur = 420) => {
      if (!el) return;
      anims.push(
        el.animate(
          [
            { opacity: 0, transform: `translateY(${dy}px)` },
            { opacity: 1, transform: "translateY(0)" }
          ],
          { duration: dur, delay, easing: ease, fill: "both" }
        )
      );
    };

    rise(document.querySelector('[data-entry="bar"]'), 40, 8, 320);
    rise(document.querySelector('[data-entry="logo"]'), 80, 10, 340);
    document.querySelectorAll('[data-entry="nav"]').forEach((el, i) => rise(el, 110 + i * 55, 10, 340));
    rise(document.querySelector('[data-entry="demo"]'), 220, 10, 340);

    // Clip-mask headline lines
    [document.querySelector('[data-entry="h1-1"]'), document.querySelector('[data-entry="h1-2"]')].forEach((el, idx) => {
      if (!el) return;
      anims.push(
        el.animate(
          [
            { opacity: 0, transform: "translateY(105%)" },
            { opacity: 1, transform: "translateY(0)" }
          ],
          { duration: 540, delay: 160 + idx * 90, easing: ease, fill: "both" }
        )
      );
    });

    rise(document.querySelector('[data-entry="sub"]'), 220, 12, 380);
    rise(document.querySelector('[data-entry="ring"]'), 260, 8, 360);
    rise(document.querySelector('[data-entry="btn"]'), 290, 10, 360);
    rise(document.querySelector('[data-entry="metric"]'), 240, 16, 420);
    rise(document.querySelector('[data-entry="peony"]'), 280, 16, 420);

    // Chart ticks & stroke-dashoffset draw-in
    document.querySelectorAll(".chart-ticks line").forEach((line, i) => {
      anims.push(
        line.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 180,
          delay: 280 + i * 20,
          fill: "both"
        })
      );
    });

    ["chartViolet", "chartCoral"].forEach((id, idx) => {
      const path = document.getElementById(id);
      if (!path || typeof path.getTotalLength !== "function") return;
      const len = path.getTotalLength();
      path.style.strokeDasharray = String(len);
      anims.push(
        path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], {
          duration: 380,
          delay: 300 + idx * 60,
          easing: ease,
          fill: "both"
        })
      );
    });

    document.querySelectorAll(".chart-dot").forEach((dot, idx) => {
      anims.push(
        dot.animate(
          [
            { opacity: 0, transform: "scale(0.5)" },
            { opacity: 1, transform: "scale(1)" }
          ],
          { duration: 200, delay: 560 + idx * 50, easing: ease, fill: "both" }
        )
      );
    });

    // Symmetric bar-wave opening from center
    const bars = Array.from(document.querySelectorAll("#barWave span"));
    const mid = Math.floor(bars.length / 2);
    bars.forEach((bar, i) => {
      const dist = Math.abs(i - mid);
      anims.push(
        bar.animate(
          [
            { opacity: 0, transform: "scaleY(0.15)" },
            { opacity: 1, transform: "scaleY(1)" }
          ],
          { duration: 260, delay: 380 + dist * 45, easing: ease, fill: "both" }
        )
      );
    });

    root.classList.remove("entry-pending");
    Promise.all(anims.map((a) => a.finished)).finally(() => clearTimeout(failsafe));
  }

  runEntrance();

  // ---------- 5. Treatments Rail -> Pre-fill WhatsApp Booking ----------
  const treatCards = Array.from(document.querySelectorAll(".treat-card"));
  const concernSelect = document.getElementById("concernSelect");
  const bookingForm = document.getElementById("bookingForm");
  const bookingFormWrap = document.getElementById("bookingFormWrap");
  const bookingConfirmWrap = document.getElementById("bookingConfirmWrap");
  const slipSummary = document.getElementById("slipSummary");
  const waReopenBtn = document.getElementById("waReopenBtn");
  const editBookingBtn = document.getElementById("editBookingBtn");

  treatCards.forEach((card) => {
    const btn = card.querySelector(".treat-btn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      treatCards.forEach((c) => c.classList.remove("is-selected"));
      card.classList.add("is-selected");
      const concern = card.dataset.concern || "General Consultation";
      if (concernSelect) {
        concernSelect.value = concern;
      }
      document.getElementById("visit")?.scrollIntoView({ behavior: "smooth" });
    });

    card.addEventListener("focusin", () => {
      card.scrollIntoView({ block: "nearest", inline: "center" });
    });
  });

  // ---------- 6. Act 4 Peak: 25-Minute Protocol Dial Synced to --sc-p ----------
  const protocolAct = document.getElementById("approach");
  const protocolArc = document.getElementById("protocolArc");
  const protocolDot = document.getElementById("protocolDot");
  const protocolTag = document.getElementById("protocolTag");
  const protocolMinute = document.getElementById("protocolMinute");
  const protocolTabs = Array.from(document.querySelectorAll(".protocol-tab"));

  const PROTOCOL_STEPS = [
    { tag: "Listen", mins: "Minute 00 to 08", p: 0.12 },
    { tag: "Diagnose", mins: "Minute 08 to 16", p: 0.38 },
    { tag: "Tailor Plan", mins: "Minute 16 to 25", p: 0.62 },
    { tag: "Follow Through", mins: "Between Visits", p: 0.86 }
  ];

  const arcLen = 2 * Math.PI * 88;
  if (protocolArc) {
    protocolArc.style.strokeDasharray = String(arcLen);
  }

  function updateProtocolDial(p) {
    const clamped = Math.max(0, Math.min(1, p));
    const idx = Math.min(3, Math.floor(clamped * 4));
    const step = PROTOCOL_STEPS[idx];

    if (protocolArc) {
      protocolArc.style.strokeDashoffset = String(arcLen * (1 - clamped));
    }
    if (protocolDot) {
      const angle = (clamped * 360 - 90) * (Math.PI / 180);
      protocolDot.setAttribute("cx", (110 + 88 * Math.cos(angle)).toFixed(1));
      protocolDot.setAttribute("cy", (110 + 88 * Math.sin(angle)).toFixed(1));
    }
    if (protocolTag) protocolTag.textContent = step.tag;
    if (protocolMinute) protocolMinute.textContent = step.mins;
    protocolTabs.forEach((tab, i) => tab.classList.toggle("is-active", i === idx));
  }

  function syncProtocolScroll() {
    if (!protocolAct) return;
    const rawP = parseFloat(getComputedStyle(protocolAct).getPropertyValue("--sc-p")) || 0;
    updateProtocolDial(rawP);
  }

  let rafScroll = false;
  window.addEventListener(
    "scroll",
    () => {
      if (rafScroll) return;
      rafScroll = true;
      requestAnimationFrame(() => {
        rafScroll = false;
        syncProtocolScroll();
      });
    },
    { passive: true }
  );

  protocolTabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => {
      if (!protocolAct) return;
      const rect = protocolAct.getBoundingClientRect();
      const top = window.scrollY + rect.top;
      const travel = Math.max(protocolAct.offsetHeight - window.innerHeight, 1);
      window.scrollTo({
        top: Math.round(top + travel * PROTOCOL_STEPS[idx].p),
        behavior: "smooth"
      });
    });
  });

  syncProtocolScroll();

  // ---------- 7. WhatsApp Consultation Form ----------
  function buildWhatsAppLink(data) {
    const msg = [
      "Hi TVACHA CLINIC,",
      "I would like to book a consultation with Dr. Sneha Panwar:",
      `Reference: ${data.ref}`,
      `Name: ${data.name}`,
      `Phone: ${data.phone}`,
      `Concern: ${data.concern}`
    ].join("\n");
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  }

  function renderConfirmation(data) {
    if (!slipSummary || !bookingFormWrap || !bookingConfirmWrap) return;
    slipSummary.innerHTML = "";
    [
      ["Reference", data.ref],
      ["Patient", data.name],
      ["Phone", data.phone],
      ["Concern", data.concern]
    ].forEach(([k, v]) => {
      const row = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = `${k}: `;
      const span = document.createElement("span");
      span.textContent = v;
      row.appendChild(strong);
      row.appendChild(span);
      slipSummary.appendChild(row);
    });
    if (waReopenBtn) waReopenBtn.href = buildWhatsAppLink(data);
    bookingFormWrap.classList.add("hidden");
    bookingConfirmWrap.classList.remove("hidden");
  }

  if (bookingForm) {
    bookingForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("patientName").value.trim();
      const phone = document.getElementById("patientPhone").value.trim();
      const concern = concernSelect ? concernSelect.value : "General Consultation";
      if (!name || !phone) return;

      const data = {
        ref: `TVC-${Math.floor(1000 + Math.random() * 9000)}`,
        name,
        phone,
        concern
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (_) {}
      renderConfirmation(data);
      window.open(buildWhatsAppLink(data), "_blank", "noopener,noreferrer");
    });
  }

  if (editBookingBtn) {
    editBookingBtn.addEventListener("click", () => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (_) {}
      bookingConfirmWrap.classList.add("hidden");
      bookingFormWrap.classList.remove("hidden");
    });
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) renderConfirmation(JSON.parse(saved));
  } catch (_) {}
})();

/* ==========================================================================
   WEDDING INVITATION - FULL JAVASCRIPT LOGIC (CLEANED & FIXED)
   ========================================================================== */

// --------------------------------------------------------------------------
// 1. CONFIGURATION & CONSTANTS
// --------------------------------------------------------------------------
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw_L-dry24PZgiybaQ-pxcMRQXItQ70D5l85dUevjrnjmyVs-O9PvDa5jC0yO0tvAFi/exec';

const VALID_EMAIL_PROVIDERS = [
  'gmail.com', 'yahoo.com', 'yahoo.co.id', 'outlook.com',
  'hotmail.com', 'icloud.com', 'live.com', 'zoho.com'
];

const WEDDING_TARGET_DATE = new Date('December 27, 2026 11:00:00').getTime();
const GUEST_SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQWknVavjHAE-CCKGtyDyeAyu_GmE4rt3Gkhsw7m31nPYk04CBOckJrNWh06kAqA9lj6EU5FNY1uNBI/pub?gid=0&single=true&output=csv';

// --------------------------------------------------------------------------
// 2. HELPER FUNCTIONS
// --------------------------------------------------------------------------

function validateStrictEmail(email) {
  const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!re.test(String(email).toLowerCase())) {
    return { valid: false, message: 'Invalid Email' };
  }

  const domain = email.split('@')[1].toLowerCase();

  if (domain.endsWith('.con') || domain.endsWith('.co.i') || domain.endsWith('.com.i')) {
    return { valid: false, message: 'Typo domain! Do you mean .com or .co.id?' };
  }

  const isKnownProvider = VALID_EMAIL_PROVIDERS.some(provider => domain === provider);
  if (!isKnownProvider && !domain.endsWith('.ac.id') && !domain.endsWith('.go.id') && !domain.endsWith('.co.id') && !domain.endsWith('.com')) {
    return { valid: false, message: 'Use a valid email address (example: @gmail.com).' };
  }

  return { valid: true };
}

function copyToClipboard(elementId, btnElement) {
  const textElement = document.getElementById(elementId);
  if (!textElement) return;

  const textToCopy = textElement.textContent;
  navigator.clipboard.writeText(textToCopy).then(() => {
    const originalText = btnElement.textContent;
    btnElement.textContent = 'Copied!';
    btnElement.style.backgroundColor = '#00880c';

    setTimeout(() => {
      btnElement.textContent = originalText;
      btnElement.style.backgroundColor = '#2b2321';
    }, 2000);
  }).catch(err => {
    console.error('Failed to copy text: ', err);
  });
}

function changeMainImage(imageSrc, clickedThumb) {
  const mainImg = document.getElementById('mainGalleryImg');
  const allThumbs = document.querySelectorAll('.thumb-item');

  if (!mainImg) return;

  mainImg.style.opacity = '0.3';

  setTimeout(() => {
    mainImg.src = imageSrc;
    mainImg.style.opacity = '1';
  }, 150);

  allThumbs.forEach(thumb => thumb.classList.remove('active'));
  if (clickedThumb) {
    clickedThumb.classList.add('active');
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.innerText = text;
  return div.innerHTML;
}

// --------------------------------------------------------------------------
// 3. MAIN INITIALIZATION (SINGLE DOM CONTENT LOADED)
// --------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {

  /* ==========================================================================
     HERO SECTION & AUDIO LOGIC (MOBILE-FRIENDLY)
     ========================================================================== */
  const openBtn = document.getElementById("btnOpen");
  const mainContent = document.getElementById("main-content");
  const insertQuoteSection = document.getElementById("insert-quote");
  const bgMusic = document.getElementById("bg-music");
  const musicControl = document.getElementById("music-control");

  // Dinamisasi & Validasi Nama Tamu dari Google Sheets
  async function initGuestName() {
    const urlParams = new URLSearchParams(window.location.search);
    const rawParam = urlParams.get('to') || decodeURIComponent(window.location.hash.replace('#', ''));
    const guestNameElement = document.getElementById('guestName');

    if (!rawParam || !guestNameElement) return;

    const requestedGuest = decodeURIComponent(rawParam.replace(/\+/g, ' ')).trim();
    if (!requestedGuest) return;

    guestNameElement.textContent = requestedGuest;

    try {
      const response = await fetch(GUEST_SHEET_CSV_URL);
      const csvText = await response.text();

      const guestList = csvText
        .split(/\r?\n/)
        .map(row => row.replace(/^"|"$/g, '').trim())
        .filter(name => name && name.toLowerCase() !== 'nama tamu');

      const matchedGuest = guestList.find(
        name => name.toLowerCase() === requestedGuest.toLowerCase()
      );

      if (matchedGuest) {
        guestNameElement.textContent = matchedGuest;

        const greetingsNameInput = document.getElementById('greetingsName');
        const rsvpNameInput = document.getElementById('rsvpName');
        if (greetingsNameInput) greetingsNameInput.value = matchedGuest;
        if (rsvpNameInput) rsvpNameInput.value = matchedGuest;
      } else {
        guestNameElement.textContent = 'Dear Guest';
      }
    } catch (error) {
      console.warn('Gagal memvalidasi daftar tamu dari Sheets:', error);
    }
  }

  initGuestName();

  // Fungsi eksplisit Play & Pause agar status tidak pernah tertukar
  function playMusic() {
    if (!bgMusic) return;
    bgMusic.muted = false;
    const playPromise = bgMusic.play();

    if (playPromise !== undefined) {
      playPromise.then(() => {
        if (musicControl) musicControl.classList.add("playing");
      }).catch((error) => {
        console.warn("Playback tertahan browser:", error);
        if (musicControl) musicControl.classList.remove("playing");
      });
    }
  }

  function pauseMusic() {
    if (!bgMusic) return;
    bgMusic.pause();
    if (musicControl) musicControl.classList.remove("playing");
  }

  function toggleMusic() {
    if (!bgMusic) return;
    if (bgMusic.paused) {
      playMusic();
    } else {
      pauseMusic();
    }
  }

  if (musicControl) {
    musicControl.addEventListener("click", toggleMusic);
  }

  /* ==========================================================================
     COUNTDOWN TIMER LOGIC
     ========================================================================== */
  function initCountdown() {
    const cdMonths = document.getElementById('cd-months');
    const cdWeeks = document.getElementById('cd-weeks');
    const cdDays = document.getElementById('cd-days');
    const cdHours = document.getElementById('cd-hours');

    if (!cdMonths || !cdWeeks || !cdDays || !cdHours) return;

    function updateTimer() {
      const now = new Date().getTime();
      const difference = WEDDING_TARGET_DATE - now;

      if (difference < 0) {
        cdMonths.textContent = '00';
        cdWeeks.textContent = '00';
        cdDays.textContent = '00';
        cdHours.textContent = '00';
        return;
      }

      const totalDays = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

      const months = Math.floor(totalDays / 30);
      const remainingDaysAfterMonths = totalDays % 30;
      const weeks = Math.floor(remainingDaysAfterMonths / 7);
      const days = remainingDaysAfterMonths % 7;

      cdMonths.textContent = String(months).padStart(2, '0');
      cdWeeks.textContent = String(weeks).padStart(2, '0');
      cdDays.textContent = String(days).padStart(2, '0');
      cdHours.textContent = String(hours).padStart(2, '0');
    }

    updateTimer();
    setInterval(updateTimer, 1000);
  }
  initCountdown();

  /* ==========================================================================
     STORY SLIDESHOW LOGIC
     ========================================================================== */
  function initStorySlideshow() {
    const slides = document.querySelectorAll('.story-right .slide');
    if (slides.length === 0) return;

    let currentSlide = 0;
    const slideInterval = 3500;

    setInterval(() => {
      slides[currentSlide].classList.remove('active');
      currentSlide = (currentSlide + 1) % slides.length;
      slides[currentSlide].classList.add('active');
    }, slideInterval);
  }
  initStorySlideshow();

  /* ==========================================================================
     SECTION 5 & 6: UCAPAN LOGIC (LOCALSTORAGE PERMANEN & FITUR HAPUS)
     ========================================================================== */
  const greetingsText = document.getElementById('greetingsText');
  const greetingsName = document.getElementById('greetingsName');
  const charCounter = document.getElementById('charCounter');
  const btnSendGreetings = document.getElementById('btnSendGreetings');
  const greetingsSection = document.getElementById('greetingsSection');
  const greetingsTrack = document.getElementById('greetingsTrack');

  if (greetingsText && charCounter) {
    greetingsText.addEventListener('input', () => {
      const remaining = 150 - greetingsText.value.length;
      charCounter.textContent = remaining;
    });
  }

  function loadWishes() {
    if (!greetingsTrack || !greetingsSection) return;

    const savedWishes = JSON.parse(localStorage.getItem('wedding_wishes_list')) || [];

    if (savedWishes.length > 0) {
      greetingsSection.style.display = 'block';
    } else {
      greetingsSection.style.display = 'none';
    }

    greetingsTrack.innerHTML = '';

    savedWishes.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'greeting-card';
      card.style.position = 'relative';

      card.innerHTML = `
        <h3 class="greeting-card-name">${escapeHtml(item.nama)}</h3>
        <p class="greeting-card-text">${escapeHtml(item.pesan)}</p>
        <button class="btn-delete-wish" data-index="${index}" 
          style="position: absolute; top: 15px; right: 15px; background: #ff4d4d; color: white; border: none; border-radius: 6px; padding: 4px 10px; cursor: pointer; font-size: 11px; font-weight: bold;">
          Delete
        </button>
      `;

      greetingsTrack.appendChild(card);
    });

    document.querySelectorAll('.btn-delete-wish').forEach(btn => {
      btn.addEventListener('click', function () {
        const idx = parseInt(this.getAttribute('data-index'));
        deleteWish(idx);
      });
    });
  }

  function deleteWish(index) {
    let savedWishes = JSON.parse(localStorage.getItem('wedding_wishes_list')) || [];
    savedWishes.splice(index, 1);
    localStorage.setItem('wedding_wishes_list', JSON.stringify(savedWishes));

    if (savedWishes.length === 0) {
      localStorage.removeItem('hasSentGreeting');
      if (btnSendGreetings) {
        btnSendGreetings.textContent = 'Send';
        btnSendGreetings.disabled = false;
        btnSendGreetings.style.opacity = '1';
        btnSendGreetings.style.cursor = 'pointer';
      }
    }

    loadWishes();
  }

  if (localStorage.getItem('hasSentGreeting') === 'true' && btnSendGreetings) {
    btnSendGreetings.textContent = 'Message Sent';
    btnSendGreetings.disabled = true;
    btnSendGreetings.style.opacity = '0.6';
    btnSendGreetings.style.cursor = 'not-allowed';
  }

  if (btnSendGreetings) {
    btnSendGreetings.addEventListener('click', () => {
      if (localStorage.getItem('hasSentGreeting') === 'true') {
        alert('Your message has already been sent.');
        return;
      }

      const nameVal = greetingsName.value.trim();
      const textVal = greetingsText.value.trim();

      if (!nameVal || !textVal) {
        alert('Please fill in your name and greeting first.');
        return;
      }

      const savedWishes = JSON.parse(localStorage.getItem('wedding_wishes_list')) || [];
      savedWishes.unshift({ nama: nameVal, pesan: textVal });
      localStorage.setItem('wedding_wishes_list', JSON.stringify(savedWishes));
      localStorage.setItem('hasSentGreeting', 'true');

      greetingsName.value = '';
      greetingsText.value = '';
      if (charCounter) charCounter.textContent = '150';

      btnSendGreetings.textContent = 'Message Sent!';
      btnSendGreetings.disabled = true;
      btnSendGreetings.style.opacity = '0.6';
      btnSendGreetings.style.cursor = 'not-allowed';

      loadWishes();
    });
  }

  loadWishes();

  /* ==========================================================================
     FLOATING MODAL RSVP LOGIC
     ========================================================================== */
  const rsvpModal = document.getElementById('rsvpModal');
  const btnOpenRsvp = document.getElementById('btnOpenRsvp');
  const btnCloseRsvp = document.getElementById('btnCloseRsvp');
  const rsvpForm = document.getElementById('rsvpForm');
  const rsvpEmailInput = document.getElementById('rsvpEmail');
  const emailError = document.getElementById('emailError');
  const rsvpAlert = document.getElementById('rsvpAlert');
  const btnSubmitRsvp = document.getElementById('btnSubmitRsvp');

  if (btnOpenRsvp && rsvpModal) {
    btnOpenRsvp.addEventListener('click', () => {
      rsvpModal.classList.add('active');
      if (rsvpAlert) rsvpAlert.style.display = 'none';
    });
  }

  if (btnCloseRsvp && rsvpModal) {
    btnCloseRsvp.addEventListener('click', () => {
      rsvpModal.classList.remove('active');
    });
  }

  if (rsvpEmailInput && emailError) {
    rsvpEmailInput.addEventListener('input', () => {
      const check = validateStrictEmail(rsvpEmailInput.value);
      if (!check.valid && rsvpEmailInput.value.length > 0) {
        emailError.textContent = check.message;
        emailError.style.display = 'block';
      } else {
        emailError.style.display = 'none';
      }
    });
  }

  if (rsvpForm) {
    rsvpForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const emailVal = rsvpEmailInput.value.trim().toLowerCase();
      const emailCheck = validateStrictEmail(emailVal);

      if (!emailCheck.valid) {
        if (rsvpAlert) {
          rsvpAlert.className = 'rsvp-alert error';
          rsvpAlert.textContent = emailCheck.message;
          rsvpAlert.style.display = 'block';
        }
        return;
      }

      const confirmedEmails = JSON.parse(localStorage.getItem('confirmedRSVPEmails') || '[]');
      if (confirmedEmails.includes(emailVal)) {
        if (rsvpAlert) {
          rsvpAlert.className = 'rsvp-alert warning';
          rsvpAlert.textContent = 'You Are Confirmed!';
          rsvpAlert.style.display = 'block';
        }
        return;
      }

      const formData = new FormData(rsvpForm);
      if (btnSubmitRsvp) {
        btnSubmitRsvp.textContent = 'Checking...';
        btnSubmitRsvp.disabled = true;
      }

      fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        body: formData
      })
        .then(res => res.json())
        .then(data => {
          if (data.status === 'EXISTS') {
            if (rsvpAlert) {
              rsvpAlert.className = 'rsvp-alert warning';
              rsvpAlert.textContent = 'You Are Confirmed!';
              rsvpAlert.style.display = 'block';
            }
            if (!confirmedEmails.includes(emailVal)) {
              confirmedEmails.push(emailVal);
              localStorage.setItem('confirmedRSVPEmails', JSON.stringify(confirmedEmails));
            }
          } else {
            if (rsvpAlert) {
              rsvpAlert.className = 'rsvp-alert success';
              rsvpAlert.textContent = 'Thank you! Your attendance has been confirmed.';
              rsvpAlert.style.display = 'block';
            }
            confirmedEmails.push(emailVal);
            localStorage.setItem('confirmedRSVPEmails', JSON.stringify(confirmedEmails));
            rsvpForm.reset();
          }
        })
        .catch(() => {
          if (confirmedEmails.includes(emailVal)) {
            if (rsvpAlert) {
              rsvpAlert.className = 'rsvp-alert warning';
              rsvpAlert.textContent = 'You Are Confirmed!';
            }
          } else {
            if (rsvpAlert) {
              rsvpAlert.className = 'rsvp-alert success';
              rsvpAlert.textContent = '[Mode Local] You Are Confirmed!';
            }
            confirmedEmails.push(emailVal);
            localStorage.setItem('confirmedRSVPEmails', JSON.stringify(confirmedEmails));
            rsvpForm.reset();
          }
          if (rsvpAlert) rsvpAlert.style.display = 'block';
        })
        .finally(() => {
          if (btnSubmitRsvp) {
            btnSubmitRsvp.textContent = 'Send Confirmation';
            btnSubmitRsvp.disabled = false;
          }
        });
    });
  }

  /* ==========================================================================
     SCROLL REVEAL ANIMATIONS (INTERSECTION OBSERVER)
     ========================================================================== */
  function initScrollAnimations() {
    const animationGroups = [
      {
        selectors: ['.quote'],
        type: 'reveal-fade-left',
        staggerStep: 0
      },
      {
        selectors: ['.invitation-label', '#guestName', '#btnOpen'],
        type: 'reveal-fade',
        staggerStep: 180
      },
      {
        selectors: ['.groom-info', '.ampersand-divider', '.bride-info', '.verse-box'],
        type: 'reveal-fade',
        staggerStep: 200
      },
      {
        selectors: [
          '.event-subtitle',
          '.date-num',
          '.date-month',
          '.date-year',
          '.event-time-location',
          '.action-buttons'
        ],
        type: 'reveal-fade',
        staggerStep: 160,
        baseDelay: 350
      },
      {
        selectors: ['.story-left'],
        type: 'reveal-fade-left',
        staggerStep: 0
      },
      {
        selectors: ['.thumbnail-grid .thumb-item'],
        type: 'reveal-zoom',
        staggerStep: 100
      }
    ];

    const allTargets = [];

    animationGroups.forEach(group => {
      let orderIndex = 0;
      const baseDelay = group.baseDelay || 0;

      group.selectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(el => {
          if (el.dataset.revealReady) return;
          el.dataset.revealReady = 'true';

          el.classList.add('reveal-item', group.type);
          el.style.setProperty('--anim-delay', `${baseDelay + (orderIndex * group.staggerStep)}ms`);
          allTargets.push(el);
          orderIndex++;
        });
      });
    });

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -40px 0px'
    });

    allTargets.forEach(el => observer.observe(el));
  }

  // SINGLE OPEN INVITATION LISTENER (Tidak lagi ganda!)
  if (openBtn && mainContent) {
    openBtn.addEventListener("click", function () {
      // 1. Putar musik langsung di awal interaksi klik (wajib untuk mobile browser)
      playMusic();

      // 2. Tampilkan konten utama & tombol musik
      mainContent.classList.remove("hidden");
      openBtn.style.display = "none";

      if (musicControl) {
        musicControl.classList.remove("hidden");
      }

      // 3. Jalankan observer animasi scroll untuk konten yang baru muncul
      initScrollAnimations();

      // 4. Scroll halus ke section pertama
      setTimeout(() => {
        const targetElement = insertQuoteSection || mainContent;
        targetElement.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      }, 100);
    });
  }

  // Jalankan animasi awal untuk Hero Section
  initScrollAnimations();
});
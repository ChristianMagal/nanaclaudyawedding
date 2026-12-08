/* ==========================================================================
   WEDDING INVITATION - FULL JAVASCRIPT LOGIC (FINAL & CLEANED)
   ========================================================================== */

// 1. TEMPEL URL WEB APP APPS SCRIPT BARU ANDA DI BAWAH INI:
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzYR0jxoNMiNGyAJD4dwO0Ew8FGiOon2FzWuoiFplWucYUpJvWzlidqxzCdmrKiS61P_w/exec';

const VALID_EMAIL_PROVIDERS = [
  'gmail.com', 'yahoo.com', 'yahoo.co.id', 'outlook.com',
  'hotmail.com', 'icloud.com', 'live.com', 'zoho.com'
];

const WEDDING_TARGET_DATE = new Date('December 27, 2026 11:00:00').getTime();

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

  navigator.clipboard.writeText(textElement.textContent).then(() => {
    const originalText = btnElement.textContent;
    btnElement.textContent = 'Copied!';
    btnElement.style.backgroundColor = '#00880c';

    setTimeout(() => {
      btnElement.textContent = originalText;
      btnElement.style.backgroundColor = '#2b2321';
    }, 2000);
  }).catch(err => console.error('Failed to copy text: ', err));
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
  if (clickedThumb) clickedThumb.classList.add('active');
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.innerText = text;
  return div.innerHTML;
}

// --------------------------------------------------------------------------
// 3. MAIN INITIALIZATION
// --------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  const openBtn = document.getElementById("btnOpen");
  const mainContent = document.getElementById("main-content");
  const insertQuoteSection = document.getElementById("insert-quote");
  const bgMusic = document.getElementById("bg-music");
  const musicControl = document.getElementById("music-control");

  let currentGuestKey = 'default_guest';

  function getGuestStorageKey(guestName) {
    const cleanName = (guestName || 'default_guest')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_');
    return `hasSentGreeting_${cleanName}`;
  }

  function syncGreetingFormState() {
    const btnSend = document.getElementById('btnSendGreetings');
    if (!btnSend) return;

    if (localStorage.getItem(currentGuestKey) === 'true') {
      btnSend.textContent = 'Message Sent';
      btnSend.disabled = true;
      btnSend.style.opacity = '0.6';
      btnSend.style.cursor = 'not-allowed';
    } else {
      btnSend.textContent = 'Send';
      btnSend.disabled = false;
      btnSend.style.opacity = '1';
      btnSend.style.cursor = 'pointer';
    }
  }

  // Ambil & Validasi Nama Tamu dari Tab "Tamu" di Google Sheets
  async function initGuestName() {
    const urlParams = new URLSearchParams(window.location.search);
    const rawParam = urlParams.get('to') || decodeURIComponent(window.location.hash.replace('#', ''));
    const guestNameElement = document.getElementById('guestName');

    if (!rawParam || !guestNameElement) {
      syncGreetingFormState();
      return;
    }

    const requestedGuest = decodeURIComponent(rawParam.replace(/\+/g, ' ')).trim();
    if (!requestedGuest) {
      syncGreetingFormState();
      return;
    }

    guestNameElement.textContent = requestedGuest;
    currentGuestKey = getGuestStorageKey(requestedGuest);
    syncGreetingFormState();

    try {
      const response = await fetch(`${GOOGLE_SCRIPT_URL}?action=getGuests`);
      const result = await response.json();

      if (result.status === 'OK' && Array.isArray(result.data)) {
        const matchedGuest = result.data.find(
          name => name.toLowerCase() === requestedGuest.toLowerCase()
        );

        if (matchedGuest) {
          guestNameElement.textContent = matchedGuest;
          currentGuestKey = getGuestStorageKey(matchedGuest);

          const greetingsNameInput = document.getElementById('greetingsName');
          const rsvpNameInput = document.getElementById('rsvpName');
          if (greetingsNameInput) greetingsNameInput.value = matchedGuest;
          if (rsvpNameInput) rsvpNameInput.value = matchedGuest;
        } else {
          guestNameElement.textContent = 'Dear Guest';
          currentGuestKey = getGuestStorageKey('Dear Guest');
        }
      }
    } catch (error) {
      console.warn('Gagal memvalidasi daftar tamu dari Sheets:', error);
    }

    syncGreetingFormState();
  }

  initGuestName();

  // Audio Control (Mobile Safe)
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
    bgMusic.paused ? playMusic() : pauseMusic();
  }

  if (musicControl) {
    musicControl.addEventListener("click", toggleMusic);
  }

  // Countdown Timer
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
        cdMonths.textContent = cdWeeks.textContent = cdDays.textContent = cdHours.textContent = '00';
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

  // Story Slideshow
  function initStorySlideshow() {
    const slides = document.querySelectorAll('.story-right .slide');
    if (slides.length === 0) return;
    let currentSlide = 0;
    setInterval(() => {
      slides[currentSlide].classList.remove('active');
      currentSlide = (currentSlide + 1) % slides.length;
      slides[currentSlide].classList.add('active');
    }, 3500);
  }
  initStorySlideshow();

  // Ucapan / Wishes (Terkoneksi ke Tab "Wishes" Google Sheets)
  const greetingsText = document.getElementById('greetingsText');
  const greetingsName = document.getElementById('greetingsName');
  const charCounter = document.getElementById('charCounter');
  const btnSendGreetings = document.getElementById('btnSendGreetings');
  const greetingsSection = document.getElementById('greetingsSection');
  const greetingsTrack = document.getElementById('greetingsTrack');

  if (greetingsText && charCounter) {
    greetingsText.addEventListener('input', () => {
      charCounter.textContent = 150 - greetingsText.value.length;
    });
  }

  function renderWishCards(wishesList) {
    if (!greetingsTrack || !greetingsSection) return;
    greetingsSection.style.display = (wishesList && wishesList.length > 0) ? 'block' : 'none';
    greetingsTrack.innerHTML = '';

    wishesList.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'greeting-card';
      card.style.position = 'relative';
      card.innerHTML = `
        <h3 class="greeting-card-name">${escapeHtml(item.nama)}</h3>
        <p class="greeting-card-text">${escapeHtml(item.pesan)}</p>
        <button class="btn-delete-wish" data-id="${escapeHtml(item.id)}" 
          style="position: absolute; top: 15px; right: 15px; background: #ff4d4d; color: white; border: none; border-radius: 6px; padding: 4px 10px; cursor: pointer; font-size: 11px; font-weight: bold;">
          Delete
        </button>
      `;
      greetingsTrack.appendChild(card);
    });

    document.querySelectorAll('.btn-delete-wish').forEach(btn => {
      btn.addEventListener('click', function () {
        deleteWishFromSheet(this.getAttribute('data-id'), this);
      });
    });
  }

  async function loadWishes() {
    if (!greetingsTrack || !greetingsSection) return;
    try {
      const response = await fetch(`${GOOGLE_SCRIPT_URL}?action=getWishes`);
      const result = await response.json();
      if (result.status === 'OK' && Array.isArray(result.data)) {
        localStorage.setItem('wedding_wishes_cache', JSON.stringify(result.data));
        renderWishCards(result.data);
      }
    } catch (error) {
      const cached = JSON.parse(localStorage.getItem('wedding_wishes_cache')) || [];
      renderWishCards(cached);
    }
  }

  async function deleteWishFromSheet(wishId, btnElement) {
    const pin = prompt('Masukkan PIN Admin untuk menghapus ucapan ini:');
    if (!pin) return;

    const originalText = btnElement.textContent;
    btnElement.textContent = '...';
    btnElement.disabled = true;

    try {
      const payload = new URLSearchParams();
      payload.append('action', 'deleteWish');
      payload.append('id', wishId);
      payload.append('pin', pin);

      const response = await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        body: payload
      });
      const result = await response.json();

      if (result.status === 'DELETED') {
        await loadWishes();
      } else if (result.status === 'UNAUTHORIZED') {
        alert('PIN salah. Ucapan tidak dihapus.');
        btnElement.textContent = originalText;
        btnElement.disabled = false;
      } else {
        await loadWishes();
      }
    } catch (error) {
      alert('Gagal terhubung ke server.');
      btnElement.textContent = originalText;
      btnElement.disabled = false;
    }
  }

  if (btnSendGreetings) {
    btnSendGreetings.addEventListener('click', async () => {
      if (localStorage.getItem(currentGuestKey) === 'true') {
        alert('Your message has already been sent.');
        return;
      }

      const nameVal = greetingsName.value.trim();
      const textVal = greetingsText.value.trim();
      if (!nameVal || !textVal) {
        alert('Please fill in your name and greeting first.');
        return;
      }

      btnSendGreetings.textContent = 'Sending...';
      btnSendGreetings.disabled = true;

      try {
        const payload = new URLSearchParams();
        payload.append('action', 'addWish');
        payload.append('nama', nameVal);
        payload.append('pesan', textVal);

        const response = await fetch(GOOGLE_SCRIPT_URL, {
          method: 'POST',
          body: payload
        });
        const result = await response.json();

        if (result.status === 'SUCCESS') {
          localStorage.setItem(currentGuestKey, 'true');
          localStorage.setItem(getGuestStorageKey(nameVal), 'true');
          greetingsText.value = '';
          if (charCounter) charCounter.textContent = '150';
          btnSendGreetings.textContent = 'Message Sent!';
          btnSendGreetings.style.opacity = '0.6';
          btnSendGreetings.style.cursor = 'not-allowed';
          await loadWishes();
        } else {
          throw new Error(result.message || 'Server response error');
        }
      } catch (error) {
        alert('Gagal mengirim ucapan. Periksa koneksi internet Anda.');
        btnSendGreetings.textContent = 'Send';
        btnSendGreetings.disabled = false;
      }
    });
  }

  loadWishes();

  // Floating Modal RSVP (Terkoneksi ke Tab "RSVP" Google Sheets)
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

      const payload = new URLSearchParams(new FormData(rsvpForm));
      payload.append('action', 'rsvp');

      if (btnSubmitRsvp) {
        btnSubmitRsvp.textContent = 'Checking...';
        btnSubmitRsvp.disabled = true;
      }

      fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        body: payload
      })
        .then(res => res.json())
        .then(data => {
          if (data.status === 'EXISTS') {
            if (rsvpAlert) {
              rsvpAlert.className = 'rsvp-alert warning';
              rsvpAlert.textContent = 'You Are Confirmed!';
              rsvpAlert.style.display = 'block';
            }
          } else if (data.status === 'SUCCESS') {
            if (rsvpAlert) {
              rsvpAlert.className = 'rsvp-alert success';
              rsvpAlert.textContent = 'Thank you! Your attendance has been confirmed.';
              rsvpAlert.style.display = 'block';
            }
            rsvpForm.reset();
          } else {
            throw new Error(data.message || 'RSVP error');
          }

          if (!confirmedEmails.includes(emailVal)) {
            confirmedEmails.push(emailVal);
            localStorage.setItem('confirmedRSVPEmails', JSON.stringify(confirmedEmails));
          }
        })
        .catch(() => {
          if (rsvpAlert) {
            rsvpAlert.className = 'rsvp-alert error';
            rsvpAlert.textContent = 'Failed to connect. Please try again.';
            rsvpAlert.style.display = 'block';
          }
        })
        .finally(() => {
          if (btnSubmitRsvp) {
            btnSubmitRsvp.textContent = 'Send Confirmation';
            btnSubmitRsvp.disabled = false;
          }
        });
    });
  }

  // Scroll Reveal Animations
  function initScrollAnimations() {
    const animationGroups = [
      { selectors: ['.quote'], type: 'reveal-fade-left', staggerStep: 0 },
      { selectors: ['.invitation-label', '#guestName', '#btnOpen'], type: 'reveal-fade', staggerStep: 180 },
      { selectors: ['.groom-info', '.ampersand-divider', '.bride-info', '.verse-box'], type: 'reveal-fade', staggerStep: 200 },
      { selectors: ['.event-subtitle', '.date-num', '.date-month', '.date-year', '.event-time-location', '.action-buttons'], type: 'reveal-fade', staggerStep: 160, baseDelay: 350 },
      { selectors: ['.story-left'], type: 'reveal-fade-left', staggerStep: 0 },
      { selectors: ['.thumbnail-grid .thumb-item'], type: 'reveal-zoom', staggerStep: 100 }
    ];

    const allTargets = [];
    animationGroups.forEach(group => {
      let orderIndex = 0;
      const baseDelay = group.baseDelay || 0;
      group.selectors.forEach(selector => {
        document.querySelectorAll(selector).forEach(el => {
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
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    allTargets.forEach(el => observer.observe(el));
  }

  // Single Open Invitation Click Handler
  if (openBtn && mainContent) {
    openBtn.addEventListener("click", function () {
      playMusic();
      mainContent.classList.remove("hidden");
      openBtn.style.display = "none";
      if (musicControl) musicControl.classList.remove("hidden");
      initScrollAnimations();
      setTimeout(() => {
        const targetElement = insertQuoteSection || mainContent;
        targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    });
  }

  initScrollAnimations();
});

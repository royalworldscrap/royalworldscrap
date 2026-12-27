/**
 * ROYAL WORLD SCRAPS – CLIENT JAVASCRIPT
 * Handles mobile navigation, dynamic "Show More" toggles, Indian mobile validation,
 * asynchronous enquiry submission.
 */

let advertisingAllowed = false;

function trackAdvertisingLead() {
  if (advertisingAllowed) window.fbq?.('track', 'Lead');
}

function enableAdvertisingTracking() {
  if (window.fbq) return;

  const pixel = function () {
    if (pixel.callMethod) {
      pixel.callMethod.apply(pixel, arguments);
    } else {
      pixel.queue.push(arguments);
    }
  };
  window.fbq = window._fbq = pixel;
  pixel.push = pixel;
  pixel.loaded = true;
  pixel.version = '2.0';
  pixel.queue = [];

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.append(script);

  pixel('init', '1195707812976023');
  pixel('track', 'PageView');
}

function setupCookieSettings() {
  const settingsButton = document.querySelector('[data-cookie-settings]');
  if (!settingsButton) return;

  const preferenceKey = 'royal-world-advertising';
  let preference;
  try {
    preference = localStorage.getItem(preferenceKey);
  } catch {
    // The choice can still apply to this page if browser storage is blocked.
  }

  const panel = document.createElement('section');
  panel.className = 'cookie-panel';
  panel.setAttribute('aria-labelledby', 'cookie-panel-title');
  panel.innerHTML = `
    <h2 id="cookie-panel-title">Cookie preferences</h2>
    <p>With your permission, we use Meta Pixel to measure visits and enquiries from our ads. You can use the site either way. <a href="privacy-policy.html#cookies">Privacy Policy</a></p>
    <div class="cookie-panel-actions">
      <button type="button" data-choice="denied">Reject</button>
      <button type="button" data-choice="allowed">Accept</button>
    </div>
  `;
  document.body.prepend(panel);
  settingsButton.hidden = false;
  let openedFromFooter = false;

  function applyPreference(value) {
    panel.hidden = value === 'allowed' || value === 'denied';
    advertisingAllowed = value === 'allowed';
    if (window.fbq) {
      window.fbq('consent', advertisingAllowed ? 'grant' : 'revoke');
    } else if (advertisingAllowed) {
      enableAdvertisingTracking();
    }
  }

  applyPreference(preference);
  settingsButton.addEventListener('click', () => {
    openedFromFooter = true;
    panel.hidden = false;
    panel.querySelector('button').focus({ preventScroll: true });
  });

  panel.addEventListener('click', event => {
    const button = event.target.closest('[data-choice]');
    if (!button) return;
    const choice = button.dataset.choice;
    try {
      localStorage.setItem(preferenceKey, choice);
    } catch {
      // Storage may be unavailable. Respect the choice for this page.
    }
    applyPreference(choice);
    if (openedFromFooter) settingsButton.focus({ preventScroll: true });
    openedFromFooter = false;
  });

  window.addEventListener('storage', event => {
    if (event.storageArea !== localStorage) return;
    if (event.key === preferenceKey || event.key === null) {
      applyPreference(event.newValue);
      openedFromFooter = false;
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {

  // Preserve existing links that specify a custom accent colour.
  const accent = new URLSearchParams(location.search).get('accent')?.replace(/^#/, '');
  if (accent && /^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(accent)) {
    document.documentElement.style.setProperty('--jade', '#' + accent);
  }
  setupCookieSettings();

  // Track phone and WhatsApp contact clicks as lead actions across all pages.
  document.addEventListener('click', (event) => {
    const contactLink = event.target.closest('a[href^="tel:"], a[href*="wa.me/"]');
    if (contactLink) trackAdvertisingLead();
  });

  const menu = document.getElementById('mobileNav');
  const toggle = document.getElementById('menuToggle');
  const backdrop = document.getElementById('mobileNavBackdrop');
  function setOpen(open) {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    backdrop.hidden = !open;
  }
  toggle.addEventListener('click', () => setOpen(backdrop.hidden));
  menu.addEventListener('click', () => setOpen(false));
  backdrop.addEventListener('click', () => setOpen(false));
  matchMedia('(max-width:1023px)').addEventListener('change', () => setOpen(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !backdrop.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });

  function revealAnswer() {
    const answer = document.getElementById(location.hash.slice(1));
    if (answer?.matches('details')) answer.open = true;
  }
  revealAnswer();
  window.addEventListener('hashchange', revealAnswer);

  const mobile = matchMedia('(max-width:767px)');
  const moreAC = document.getElementById('moreAC');
  const moreClients = document.getElementById('showMoreClientsBtn');
  function setExpanded(button, expanded) {
    if (!button) return;
    button.hidden = !mobile.matches;
    button.setAttribute('aria-expanded', String(expanded));
    const target = document.getElementById(button.getAttribute('aria-controls'));
    if (button === moreAC) {
      target.classList.toggle('collapsed', !expanded);
      button.textContent = expanded ? 'Show fewer AC types' : 'Show More AC Types';
    } else {
      target.hidden = !expanded;
      button.textContent = expanded ? 'Show less' : 'Show more';
    }
  }
  for (const button of [moreAC, moreClients]) {
    if (!button) continue;
    setExpanded(button, !mobile.matches);
    mobile.addEventListener('change', () => setExpanded(button, !mobile.matches));
    button.addEventListener('click', () => setExpanded(button, button.getAttribute('aria-expanded') !== 'true'));
  }
  document.querySelectorAll('.callback').forEach(setupCallback);
});

function setupCallback(form) {
  const {fullName, mobileNumber, category, message, consent} = form.elements;
  const submit = form.querySelector('[type="submit"]');
  const panel = form.parentElement;
  const success = form.nextElementSibling;
  const original = [...panel.children].filter(child => child !== success);

  function showConfirmation(sent) {
    const height = panel.offsetHeight;
    panel.replaceChildren(...(sent ? [success] : original));
    success.hidden = !sent;
    panel.classList.toggle('sent', sent);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      panel.animate([{height: height + 'px'}, {height: panel.offsetHeight + 'px'}],
        {duration: 300, easing: 'ease-out'});
    }
  }
  const error = form.querySelector('.errors span:last-child');
  for (const input of [fullName, mobileNumber]) {
    input.addEventListener('input', () => input.setCustomValidity(''));
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    error.textContent = '';
    const number = mobileNumber.value.replace(/[() +\s-]/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
    fullName.setCustomValidity(fullName.value.trim().length < 2 ? 'Enter your full name.' : '');
    mobileNumber.setCustomValidity(/^[6-9]\d{9}$/.test(number) ? '' : 'Enter a valid 10-digit Indian mobile number.');
    if (!form.reportValidity()) return;

    // Preserve the deployed Apps Script's four fields for both callback forms.
    const payload = {
      fullName: fullName.value.trim(),
      mobileNumber: number,
      additionalMessage: [category.value, message?.value.trim()].filter(Boolean).join(' | '),
      consent: consent.checked
    };
    submit.disabled = true;
    submit.textContent = 'Sending…';
    try {
      await fetch('https://script.google.com/macros/s/AKfycbzxAS4lCKlfx4_JlzIbY3oIYXvpZ_W_TL-SOEdW9cck7GnHE3gYKBGsoMKcNDIwPRXb/exec', {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify(payload)
      });
      // The existing no-cors endpoint does not expose its response body.
      showConfirmation(true);
      success.focus();
      trackAdvertisingLead();
    } catch {
      error.textContent = 'Could not send your request. Please retry or call +91 95943 88214.';
    } finally {
      submit.disabled = false;
      submit.textContent = 'Request a Callback';
    }
  });
  success.querySelector('button').addEventListener('click', () => {
    form.reset();
    showConfirmation(false);
    fullName.focus();
  });
}

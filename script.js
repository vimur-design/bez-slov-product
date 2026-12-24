(() => {
  'use strict';

  const config = window.BEZ_SLOV_CONFIG || {};
  const nav = document.querySelector('.main-nav');
  const menuButton = document.querySelector('.menu-toggle');
  const signup = document.querySelector('#signup-dialog');
  const info = document.querySelector('#info-dialog');
  const bella = document.querySelector('#bella-dialog');
  const signupEnabled = Boolean(config.signupEndpoint);
  const form = document.querySelector('#signup-form');
  const emailInput = document.querySelector('#signup-email');
  const consent = document.querySelector('#signup-consent');
  const consentError = document.querySelector('#consent-error');
  const error = document.querySelector('#signup-error');
  const submit = form.querySelector('[type="submit"]');
  const formView = document.querySelector('#signup-form-view');
  const successView = document.querySelector('#signup-success-view');
  let signupTrigger;
  let submitting = false;
  let submitted = false;
  let requestId;
  let requestEmail;

  const counterId = Number(config.metrikaId);
  let analyticsActive = false;

  function startAnalytics() {
    if (analyticsActive) return;
    analyticsActive = true;
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = window.ym.l || Date.now();
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + counterId;
    document.head.appendChild(tag);
    window.ym(counterId, 'init', {
      clickmap: false,
      trackLinks: false,
      accurateTrackBounce: true,
      webvisor: false,
      ecommerce: false,
      params: { project: 'bez-slov-product' }
    });
  }

  function setupAnalyticsChoice() {
    if (!Number.isSafeInteger(counterId) || counterId <= 0) return;
    const notice = document.querySelector('#analytics-notice');
    const settings = document.querySelector('[data-cookie-settings]');
    const choices = notice.querySelectorAll('[data-analytics-choice]');
    // Dismissing the old informational notice did not grant consent.
    const key = 'bez-slov-product:analytics-consent:v1';
    let choice;
    let openedFromFooter = false;
    try { choice = localStorage.getItem(key); } catch (_) { /* No persistent storage. */ }

    function showNotice(show) {
      notice.hidden = !show;
      settings.setAttribute('aria-expanded', String(show));
      for (const button of choices) {
        button.setAttribute('aria-pressed', String(button.dataset.analyticsChoice === choice));
      }
    }

    function applyChoice(value) {
      choice = value;
      showNotice(value !== 'yes' && value !== 'no');
      if (value === 'yes') {
        startAnalytics();
      } else if (analyticsActive) {
        // Unload the third-party script, including timers and automatic listeners.
        analyticsActive = false;
        location.reload();
      }
    }

    settings.hidden = false;
    settings.addEventListener('click', () => {
      openedFromFooter = true;
      showNotice(true);
      (notice.querySelector('[aria-pressed="true"]') || choices[0]).focus();
    });
    for (const button of choices) {
      button.addEventListener('click', () => {
        const value = button.dataset.analyticsChoice;
        try { localStorage.setItem(key, value); } catch (_) { /* This page only. */ }
        applyChoice(value);
        if (openedFromFooter) settings.focus({ preventScroll: true });
        openedFromFooter = false;
      });
    }
    window.addEventListener('storage', event => {
      if (event.key === key || event.key === null) applyChoice(event.newValue);
    });
    window.addEventListener('pageshow', event => {
      if (!event.persisted) return;
      try { applyChoice(localStorage.getItem(key)); } catch (_) { applyChoice(null); }
    });
    applyChoice(choice);
    if (location.hash === '#cookie-settings') {
      history.replaceState(null, '', location.pathname + location.search);
      settings.click();
    }
  }

  setupAnalyticsChoice();

  function track(name, detail = {}) {
    document.dispatchEvent(new CustomEvent('bezslov:' + name, { detail }));
    if (analyticsActive && typeof window.ym === 'function') {
      window.ym(counterId, 'reachGoal', name);
    }
  }

  function closeMenu() {
    nav.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Открыть меню');
  }

  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    nav.classList.toggle('is-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('click', event => {
    if (!nav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });
  window.matchMedia('(min-width: 901px)').addEventListener('change', closeMenu);

  function setupExclusiveAccordion(groupSelector, rowSelector, bodySelector) {
    const group = document.querySelector(groupSelector);
    if (!group) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const states = [...group.querySelectorAll(`:scope > ${rowSelector}`)].map(row => ({
      row,
      summary: row.querySelector(':scope > summary'),
      body: row.querySelector(`:scope > ${bodySelector}`),
      targetOpen: row.open,
      animation: null,
      resolve: null,
    })).filter(state => state.summary && state.body);
    let active = states.find(state => state.targetOpen) || null;
    let interaction = 0;
    let scrollIntent = 0;

    states.forEach(state => {
      state.targetOpen = state === active;
      state.row.open = state.targetOpen;
      state.body.inert = !state.targetOpen;
    });

    function settle(state) {
      state.row.open = state.targetOpen;
      state.body.inert = !state.targetOpen;
      state.row.style.removeProperty('height');
      state.row.classList.remove('is-animating');
      state.animation = null;
      state.resolve?.();
      state.resolve = null;
    }

    function setExpanded(state, expanded) {
      if (state.targetOpen === expanded && !state.animation && state.row.open === expanded) return Promise.resolve();
      const startHeight = state.row.getBoundingClientRect().height;
      if (state.animation) {
        const previous = state.animation;
        state.animation = null;
        previous.onfinish = null;
        previous.oncancel = null;
        previous.cancel();
        state.resolve?.();
        state.resolve = null;
      }
      state.targetOpen = expanded;
      state.body.inert = !expanded;
      state.row.style.removeProperty('height');
      state.row.open = expanded;
      const endHeight = state.row.getBoundingClientRect().height;
      if (reducedMotion.matches || typeof state.row.animate !== 'function' || Math.abs(endHeight - startHeight) < 1) {
        settle(state);
        return Promise.resolve();
      }

      // Keep the content rendered while closing; native details hides it at the end.
      state.row.open = true;
      state.row.style.height = `${endHeight}px`;
      state.row.classList.add('is-animating');
      return new Promise(resolve => {
        state.resolve = resolve;
        const animation = state.row.animate(
          { height: [`${startHeight}px`, `${endHeight}px`] },
          { duration: Math.min(360, Math.max(200, Math.abs(endHeight - startHeight) * .65)), easing: 'cubic-bezier(.2,.7,.2,1)' }
        );
        state.animation = animation;
        animation.onfinish = () => { if (state.animation === animation) settle(state); };
        animation.oncancel = () => { if (state.animation === animation) settle(state); };
      });
    }

    states.forEach(state => {
      state.summary.addEventListener('click', event => {
        if (event.button !== 0) return;
        event.preventDefault();
        const expanded = !state.targetOpen;
        const currentInteraction = ++interaction;
        const initialScrollIntent = scrollIntent;
        active = expanded ? state : null;
        const changes = states.map(item => setExpanded(item, item === active));
        Promise.all(changes).then(() => {
          if (!expanded || currentInteraction !== interaction || initialScrollIntent !== scrollIntent) return;
          // Closing an earlier panel can move the chosen heading above the viewport.
          const bounds = state.summary.getBoundingClientRect();
          const header = document.querySelector('.site-header');
          const topClearance = Math.max(24, (header?.getBoundingClientRect().bottom || 0) + 16);
          if (bounds.top < topClearance || bounds.bottom > window.innerHeight - 24) {
            state.summary.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
          }
        });
      });
    });

    const noteScrollIntent = () => { scrollIntent += 1; };
    window.addEventListener('wheel', noteScrollIntent, { passive: true });
    window.addEventListener('touchstart', noteScrollIntent, { passive: true });
    window.addEventListener('keydown', event => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) noteScrollIntent();
    });
    const finishAnimations = () => states.forEach(state => state.animation?.finish());
    window.addEventListener('resize', finishAnimations, { passive: true });
    reducedMotion.addEventListener('change', finishAnimations);
  }

  setupExclusiveAccordion('.steps', '.step-row', '.step-answer');
  setupExclusiveAccordion('.faq-list', '.faq-item', '.faq-answer');

  function setupPageMotion() {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (preference.matches || !('IntersectionObserver' in window)) return;
    const pending = new Set();
    let observer;
    const reveal = (element, immediately = false) => {
      if (immediately) element.classList.add('motion-instant');
      element.classList.remove('motion-pending');
      pending.delete(element);
      observer?.unobserve(element);
    };
    const revealAll = () => {
      pending.forEach(element => reveal(element, true));
      observer?.disconnect();
    };
    const revealTarget = target => {
      if (!target) return;
      pending.forEach(element => {
        if (element.contains(target) || target.contains(element)) reveal(element, true);
      });
    };
    const revealHash = hash => {
      try { revealTarget(document.getElementById(decodeURIComponent(hash.slice(1)))); }
      catch { /* A malformed hash must not interrupt navigation. */ }
    };
    try {
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting || entry.boundingClientRect.bottom <= 0) reveal(entry.target);
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
      const selector = '.section-heading, .section-title, .situation-card, .start-card, .evidence-card, .benefit-card, .product-preview, .story-illustration, .hero-kitten';
      document.querySelectorAll(selector).forEach(element => {
        if (!element.closest('main') || element.closest('.steps, .faq-list, dialog, .site-header, .analytics-notice')) return;
        if (element.getBoundingClientRect().bottom <= 0) return;
        pending.add(element);
        element.classList.add('motion-reveal', 'motion-pending');
        observer.observe(element);
      });
      revealHash(window.location.hash);
      document.addEventListener('focusin', event => revealTarget(event.target));
      document.addEventListener('click', event => {
        const anchor = event.target.closest('a[href^="#"]');
        if (anchor) revealHash(anchor.getAttribute('href'));
      }, true);
      window.addEventListener('hashchange', () => revealHash(window.location.hash));
      window.addEventListener('beforeprint', revealAll);
      preference.addEventListener('change', event => { if (event.matches) revealAll(); });
    } catch {
      revealAll();
    }
  }
  setupPageMotion();

  function updateScrollLock() {
    document.body.classList.toggle('modal-open', signup.open || info.open || bella.open);
  }

  document.querySelectorAll('[data-bella]').forEach(button => {
    button.addEventListener('click', () => {
      const id = 'bella-' + button.dataset.bella;
      bella.querySelectorAll('article').forEach(panel => {
        panel.hidden = panel.id !== id;
      });
      bella.setAttribute('aria-labelledby', id + '-title');
      if (!bella.open) bella.showModal();
      updateScrollLock();
      bella.scrollTop = 0;
      bella.querySelector('article:not([hidden]) h2').focus({ preventScroll: true });
    });
  });
  bella.querySelector('.dialog-close').addEventListener('click', () => bella.close());
  bella.addEventListener('close', updateScrollLock);

  function setError(message, invalidField = true) {
    error.textContent = message;
    emailInput.setAttribute('aria-invalid', message && invalidField ? 'true' : 'false');
  }

  function setConsentError(message) {
    consentError.textContent = message;
    consent.setAttribute('aria-invalid', String(Boolean(message)));
  }
  consent.addEventListener('change', () => setConsentError(''));

  document.querySelectorAll('[data-signup]').forEach(button => {
    button.addEventListener('click', () => {
      signupTrigger = button;
      if (button.dataset.signup === 'create-diary') track('create_diary_click');
      closeMenu();
      signup.showModal();
      updateScrollLock();
      track('signup_open', { location: button.closest('section, header, footer')?.id || 'page' });
      if (!submitted) emailInput.focus();
      else successView.querySelector('button').focus();
    });
  });

  document.querySelectorAll('[data-close-dialog]').forEach(button => {
    button.addEventListener('click', () => signup.close());
  });
  signup.addEventListener('close', () => {
    if (!submitting && !submitted) {
      form.reset();
      setError('');
      setConsentError('');
    }
    updateScrollLock();
    signupTrigger?.focus({ preventScroll: true });
  });
  for (const dialog of [signup, info, bella]) {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }

  const information = {
    about: {
      title: 'О\u00a0проекте',
      paragraphs: [
        '«Без\u00a0слов»\u00a0— история заботы о\u00a0вашем питомце: привычки, наблюдения и\u00a0инструкции, к\u00a0которым можно вернуться в\u00a0нужный момент.',
        'Сейчас мы готовим первую версию и\u00a0приглашаем владельцев кошек и\u00a0собак на\u00a0тестирование. Форма на\u00a0сайте\u00a0— запись в\u00a0список участников. Готовый дневник пока недоступен.'
      ]
    },
    terms: {
      title: 'О\u00a0тестировании',
      paragraphs: [
        'Оставляя почту, вы записываетесь в\u00a0список желающих протестировать «Без\u00a0слов». Запись бесплатная и\u00a0не\u00a0обязывает пользоваться будущим продуктом.',
        'Когда тестирование будет готово, команда отправит приглашение. Условия участия и\u00a0возможности первой версии сообщим в\u00a0письме.',
        'Сервис предназначен для\u00a0сохранения и\u00a0упорядочивания наблюдений. Диагностика и\u00a0лечение в\u00a0его возможности не\u00a0входят.'
      ]
    },
    privacy: {
      title: 'Как используем почту',
      paragraphs: [
        'Сохраняем адрес электронной почты, дату записи и\u00a0технический номер заявки в\u00a0закрытой Google-таблице команды «Без\u00a0слов».',
        'Используем адрес для\u00a0приглашения на\u00a0тестирование и\u00a0общения о\u00a0нём. Не\u00a0публикуем адреса и\u00a0не\u00a0используем их для\u00a0рекламных рассылок.',
        'Если передумаете участвовать, ответьте на\u00a0приглашение с\u00a0просьбой удалить адрес. Не\u00a0вводите в\u00a0эту форму сведения о\u00a0здоровье или\u00a0другие личные данные.',
        'Для\u00a0статистики посещений и\u00a0действий на\u00a0сайте используем Яндекс Метрику. Адрес почты из\u00a0формы в\u00a0Метрику не\u00a0передаём. Запись сеансов Вебвизора на\u00a0этом лендинге отключена.'
      ]
    },
    support: {
      title: 'Остаёмся на\u00a0связи',
      paragraphs: [
        'Оставьте почту в\u00a0форме записи. Когда начнётся тестирование, в\u00a0приглашении будет адрес команды, на\u00a0который можно отправить вопросы и\u00a0обратную связь.'
      ]
    }
  };

  if (!signupEnabled) {
    document.querySelector('#signup-description').textContent = 'Это демоформа. Мы проверим формат адреса в\u00a0вашем браузере и\u00a0сразу очистим поле.';
    document.querySelector('#signup-note span').textContent = 'Почта не\u00a0сохраняется.';
    submit.querySelector('span').textContent = 'Завершить заполнение';
    document.querySelector('#signup-success-description').textContent = 'Вы заполнили демоформу. Мы очистили поле и\u00a0не\u00a0сохранили адрес.';
    information.privacy.paragraphs = [
      'Почта нужна только для\u00a0проверки формата адреса в\u00a0браузере. После\u00a0нажатия на\u00a0кнопку мы очищаем поле. Сам адрес никуда не\u00a0отправляется.',
      'Если вы разрешили аналитику, Яндекс Метрика учитывает открытие и\u00a0заполнение формы без\u00a0адреса почты. Галочка в\u00a0форме не\u00a0включает аналитику.'
    ];
  }

  document.querySelectorAll('[data-info]').forEach(button => {
    button.addEventListener('click', () => {
      const item = information[button.dataset.info];
      if (!item) return;
      document.querySelector('#info-title').textContent = item.title;
      const body = document.querySelector('#info-content');
      body.replaceChildren(...item.paragraphs.map(text => {
        const paragraph = document.createElement('p');
        paragraph.textContent = text;
        return paragraph;
      }));
      info.showModal();
      updateScrollLock();
    });
  });
  document.querySelector('[data-close-info]').addEventListener('click', () => info.close());
  info.addEventListener('close', updateScrollLock);
  emailInput.addEventListener('input', () => { if (error.textContent) setError(''); });

  function getReceipt(endpoint, id) {
    return new Promise((resolve, reject) => {
      const callback = 'bezSlovReceipt_' + crypto.randomUUID().replaceAll('-', '');
      const script = document.createElement('script');
      const url = new URL(endpoint);
      url.searchParams.set('action', 'receipt');
      url.searchParams.set('id', id);
      url.searchParams.set('callback', callback);
      const cleanUp = () => {
        clearTimeout(timer);
        script.remove();
        delete window[callback];
      };
      const timer = setTimeout(() => { cleanUp(); reject(new Error('receipt_timeout')); }, 10000);
      window[callback] = result => { cleanUp(); resolve(result); };
      script.onerror = () => { cleanUp(); reject(new Error('receipt_network')); };
      script.src = url.href;
      document.head.appendChild(script);
    });
  }

  async function saveSignup(data) {
    if (!config.signupEndpoint) throw new Error('not_configured');
    const endpoint = new URL(config.signupEndpoint);
    if (endpoint.protocol !== 'https:' && location.hostname !== 'localhost') throw new Error('invalid_endpoint');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      if (config.signupTransport === 'apps-script') {
        // The cross-origin POST is opaque. Only a separate server receipt proves storage.
        await fetch(endpoint.href, {
          method: 'POST', mode: 'no-cors', redirect: 'follow',
          body: new URLSearchParams(data), signal: controller.signal,
          credentials: 'omit', referrerPolicy: 'no-referrer'
        });
        for (let attempt = 0; attempt < 4; attempt += 1) {
          const receipt = await getReceipt(endpoint.href, data.requestId);
          if (receipt?.ok === true && receipt?.saved === true) return receipt;
          if (receipt?.ok === false && receipt?.error) throw new Error(receipt.error);
          await new Promise(resolve => setTimeout(resolve, 800 * (attempt + 1)));
        }
        throw new Error('storage_unconfirmed');
      }
      const response = await fetch(endpoint.href, {
        method: 'POST', body: new URLSearchParams(data), signal: controller.signal,
        credentials: 'omit', referrerPolicy: 'no-referrer'
      });
      if (!response.ok) throw new Error('server_error');
      const result = await response.json();
      if (result?.ok !== true || result?.saved !== true) throw new Error('storage_unconfirmed');
      return result;
    } finally {
      clearTimeout(timeout);
    }
  }

  function showThanks() {
    submitted = true;
    form.reset();
    requestEmail = requestId = undefined;
    formView.hidden = true;
    successView.hidden = false;
    signup.setAttribute('aria-labelledby', 'signup-success-title');
    signup.setAttribute('aria-describedby', 'signup-success-description');
    signup.scrollTop = 0;
    if (signup.open) successView.querySelector('button').focus({ preventScroll: true });
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitting || submitted) return;
    emailInput.value = emailInput.value.trim();
    if (!emailInput.value) { setError('Укажите адрес электронной почты.'); emailInput.focus(); return; }
    if (!emailInput.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value)) {
      setError('Проверьте адрес: например, name@example.ru.'); emailInput.focus(); return;
    }
    setError('');
    if (!consent.checked) {
      setConsentError('Подтвердите согласие на\u00a0обработку данных.');
      consent.focus();
      return;
    }
    setConsentError('');
    if (!signupEnabled) {
      showThanks();
      track('signup_interest');
      return;
    }
    submitting = true;
    form.classList.add('is-submitting');
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    submit.querySelector('span').textContent = 'Сохраняем почту…';
    const currentEmail = emailInput.value;
    if (!requestId || requestEmail !== currentEmail) requestId = crypto.randomUUID();
    requestEmail = currentEmail;
    try {
      await saveSignup({
        email: currentEmail,
        website: form.elements.website.value,
        requestId,
        source: 'product-landing',
        consent: 'yes',
        privacyVersion: config.privacyVersion
      });
      showThanks();
      track('signup_saved');
    } catch (cause) {
      setError(cause.message === 'not_configured'
        ? 'Запись скоро откроется. Пожалуйста, попробуйте позже.'
        : 'Не\u00a0удалось подтвердить запись. Проверьте соединение и\u00a0попробуйте ещё раз.', false);
      track('signup_error', { reason: cause.name === 'AbortError' ? 'timeout' : cause.message });
    } finally {
      submitting = false;
      form.classList.remove('is-submitting');
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
      submit.querySelector('span').textContent = 'Записаться на\u00a0тестирование';
    }
  });
})();

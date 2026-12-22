(() => {
  'use strict';

  const config = window.BEZ_SLOV_CONFIG || {};
  const nav = document.querySelector('.main-nav');
  const menuButton = document.querySelector('.menu-toggle');
  const signup = document.querySelector('#signup-dialog');
  const info = document.querySelector('#info-dialog');
  const form = document.querySelector('#signup-form');
  const emailInput = document.querySelector('#signup-email');
  const error = document.querySelector('#signup-error');
  const submit = form.querySelector('[type="submit"]');
  const formView = document.querySelector('#signup-form-view');
  const successView = document.querySelector('#signup-success-view');
  let signupTrigger;
  let submitting = false;
  let submitted = false;
  let requestId;
  let requestEmail;

  function track(name, detail = {}) {
    document.dispatchEvent(new CustomEvent('bezslov:' + name, { detail }));
    if (config.metrikaId && typeof window.ym === 'function') {
      window.ym(config.metrikaId, 'reachGoal', name);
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

  function updateScrollLock() {
    document.body.classList.toggle('modal-open', signup.open || info.open);
  }

  function setError(message) {
    error.textContent = message;
    emailInput.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  document.querySelectorAll('[data-signup]').forEach(button => {
    button.addEventListener('click', () => {
      signupTrigger = button;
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
    updateScrollLock();
    signupTrigger?.focus({ preventScroll: true });
  });
  for (const dialog of [signup, info]) {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  }

  const information = {
    about: {
      title: 'О проекте',
      paragraphs: [
        '«Без слов» — история заботы о вашем питомце: привычки, наблюдения и инструкции, к которым можно вернуться в нужный момент.',
        'Сейчас мы готовим первую версию и приглашаем владельцев кошек и собак на тестирование. Форма на сайте — запись в список участников. Готовый дневник пока недоступен.'
      ]
    },
    terms: {
      title: 'О тестировании',
      paragraphs: [
        'Оставляя почту, вы записываетесь в список желающих протестировать «Без слов». Запись бесплатная и не обязывает пользоваться будущим продуктом.',
        'Когда тестирование будет готово, команда отправит приглашение. Условия участия и возможности первой версии сообщим в письме.',
        'Сервис предназначен для сохранения и упорядочивания наблюдений. Диагностика и лечение в его возможности не входят.'
      ]
    },
    privacy: {
      title: 'Как используем почту',
      paragraphs: [
        'Сохраняем адрес электронной почты, дату записи и технический номер заявки в закрытой Google-таблице команды «Без слов».',
        'Используем адрес для приглашения на тестирование и общения о нём. Не публикуем адреса и не используем их для рекламных рассылок.',
        'Если передумаете участвовать, ответьте на приглашение с просьбой удалить адрес. Не вводите в эту форму сведения о здоровье или другие личные данные.'
      ]
    },
    support: {
      title: 'Остаёмся на связи',
      paragraphs: [
        'Оставьте почту в форме записи. Когда начнётся тестирование, в приглашении будет адрес команды, на который можно отправить вопросы и обратную связь.'
      ]
    }
  };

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

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitting || submitted) return;
    emailInput.value = emailInput.value.trim();
    if (!emailInput.value) { setError('Укажите почту, на которую отправить приглашение.'); emailInput.focus(); return; }
    if (!emailInput.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value)) {
      setError('Проверьте адрес: например, name@example.ru.'); emailInput.focus(); return;
    }
    setError('');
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
        privacyVersion: config.privacyVersion || '2026-12-22'
      });
      submitted = true;
      formView.hidden = true;
      successView.hidden = false;
      signup.setAttribute('aria-labelledby', 'signup-success-title');
      successView.querySelector('h2').id = 'signup-success-title';
      signup.setAttribute('aria-describedby', 'signup-success-description');
      successView.querySelector('button').focus();
      emailInput.value = '';
      track('signup_saved');
    } catch (cause) {
      setError(cause.message === 'not_configured'
        ? 'Запись скоро откроется. Пожалуйста, попробуйте позже.'
        : 'Не удалось подтвердить запись. Проверьте соединение и попробуйте ещё раз.');
      track('signup_error', { reason: cause.name === 'AbortError' ? 'timeout' : cause.message });
    } finally {
      submitting = false;
      form.classList.remove('is-submitting');
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
      submit.querySelector('span').textContent = 'Записаться на тестирование';
    }
  });
})();

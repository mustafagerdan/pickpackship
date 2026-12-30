// Chat box on the homepage and landing pages, answered by our AI assistant with the team following up. Mounts into #pps-assistant.
(function () {
  'use strict';

  // Public address of the chat backend. If this is empty, the live site shows no chat box.
  var PRODUCTION_API = 'https://pickpackship-admin.fly.dev/public/chat';
  var API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:4400/public/chat' : PRODUCTION_API;
  if (!API) return;

  var PLACEHOLDER = 'Ask us anything about your orders…';
  var LANGS = ['English', 'Español', '中文', 'Türkçe', 'العربية', 'Français', 'Português', 'हिन्दी'];
  var BALLOON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-4-.9L3 20l1.3-4.4a8.4 8.4 0 1 1 16.7-4.1z"/></svg>';
  var PHOTO = '/team.jpg'; // until the file exists, the site icon shows instead
  var ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';

  var CSS = [
    '#pps-assistant{max-width:680px;margin:30px auto 0;font-family:Inter,system-ui,sans-serif;text-align:center}',
    '.ppsa-label{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 9px;margin-bottom:14px;font-size:19px;font-weight:600;line-height:1.35;color:#1d1d1f}',
    '.ppsa-label svg,.ppsa-label em{color:#d56062}',
    '.ppsa-label em{font-style:normal}',
    '.ppsa-open{display:flex;align-items:center;gap:12px;width:100%;padding:10px 10px 10px 12px;border:2px solid #d56062;border-radius:999px;background:#fff;box-shadow:0 0 0 6px rgba(213,96,98,.12),0 18px 44px rgba(213,96,98,.22);font:400 17px/1.4 Inter,system-ui,sans-serif;color:#6e6e73;text-align:left;cursor:text;animation:ppsaGlow 2.6s ease-in-out infinite}',
    '.ppsa-open:hover{box-shadow:0 0 0 9px rgba(213,96,98,.16),0 18px 44px rgba(213,96,98,.26);animation:none}',
    '@keyframes ppsaGlow{50%{box-shadow:0 0 0 11px rgba(213,96,98,.06),0 18px 44px rgba(213,96,98,.22)}}',
    '.ppsa-send{flex:none;display:flex;align-items:center;justify-content:center;gap:6px;height:42px;padding:0 18px;border-radius:999px;background:#d56062;color:#fff;font-size:15px;font-weight:600}',
    '.ppsa-send svg{color:#fff}',
    '.ppsa-langs{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:18px}',
    '.ppsa-langs span{padding:4px 9px;border:1px solid #e6e6eb;border-radius:999px;background:#fff;font-size:13.5px;line-height:1.4;color:#1d1d1f}',
    '.ppsa-langs .more{border-color:#f0cfd0;background:#fdf2f2;color:#a12c30;font-weight:600}',
    '.cgw #pps-assistant{max-width:none}',
    '#pps-assistant .ppsa-ai{margin:10px 0 0;font-size:12.5px;line-height:1.5;color:#6e6e73}',
    '.ppsa-face{flex:none;width:40px;height:40px;border-radius:50%;object-fit:cover;background:#f5f5f7}',
    '.ppsa-open span.t{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ppsa-go{flex:none;display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:#d56062;color:#fff;border:0;cursor:pointer}',
    '.ppsa-open .ppsa-go svg{color:#fff}',
    '.ppsa-go:disabled{opacity:.45;cursor:default}',
    '.ppsa-dialog{position:fixed;inset:0;margin:auto;width:min(680px,calc(100vw - 32px));height:min(720px,calc(100dvh - 48px));max-width:none;max-height:none;padding:0;border:0;border-radius:24px;background:#fff;color:#1d1d1f;box-shadow:0 40px 90px rgba(0,0,0,.3);font:400 15px/1.55 Inter,system-ui,sans-serif;overflow:hidden}',
    '.ppsa-dialog[open]{display:flex;flex-direction:column;animation:ppsaIn .24s ease-out}',
    '.ppsa-dialog::backdrop{background:rgba(23,25,35,.5);backdrop-filter:blur(6px)}',
    '@keyframes ppsaIn{from{opacity:0;transform:scale(.96) translateY(10px)}}',
    '@media (prefers-reduced-motion:reduce){.ppsa-dialog[open]{animation:none}}',
    '.ppsa-head{display:flex;align-items:center;gap:10px;padding:16px 20px;border-bottom:1px solid #e6e6eb}',
    '.ppsa-who{flex:1;min-width:0}',
    '.ppsa-head h2{margin:0;font-size:16px;font-weight:600;letter-spacing:-.01em}',
    '.ppsa-who p{margin:0;font-size:12px;color:#6e6e73}',
    '.ppsa-x{width:34px;height:34px;border-radius:50%;border:0;background:#f5f5f7;color:#6e6e73;font-size:20px;line-height:1;cursor:pointer}',
    '.ppsa-log{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:20px;display:flex;flex-direction:column;gap:10px}',
    '.ppsa-msg{max-width:85%;padding:10px 14px;border-radius:18px;white-space:pre-wrap;overflow-wrap:anywhere;text-align:left}',
    '.ppsa-bot{align-self:flex-start;background:#f5f5f7}',
    '.ppsa-me{align-self:flex-end;background:#d56062;color:#fff}',
    '.ppsa-foot{border-top:1px solid #e6e6eb;padding:12px 16px max(12px,env(safe-area-inset-bottom))}',
    '.ppsa-form{display:flex;align-items:flex-end;gap:10px}',
    '.ppsa-form textarea{flex:1;min-width:0;resize:none;max-height:120px;padding:10px 16px;border:1px solid #e6e6eb;border-radius:22px;font:inherit;font-size:16px;color:inherit;background:#fbfbfd}',
    '.ppsa-note{margin:8px 4px 0;font-size:12px;color:#6e6e73;text-align:center}',
    '.ppsa-note a{color:inherit}',
    '@media (prefers-reduced-motion:reduce){.ppsa-open{animation:none}}',
    '@media (max-width:600px){.ppsa-dialog{width:100vw;height:100dvh;border-radius:0}.ppsa-label{font-size:17px}.ppsa-label .dash{display:none}.ppsa-label em{flex-basis:100%}.ppsa-open{font-size:15px;gap:10px}.ppsa-send{width:42px;padding:0}.ppsa-send b{display:none}}'
  ].join('\n');

  var STORE = 'ppsa';
  var state = { conversation: null, messages: [], busy: false };
  try { Object.assign(state, JSON.parse(sessionStorage.getItem(STORE)), { busy: false }); } catch (e) {}
  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify({ conversation: state.conversation, messages: state.messages })); } catch (e) {}
  }

  function el(tag, props) {
    var node = document.createElement(tag);
    Object.assign(node, props || {});
    for (var i = 2; i < arguments.length; i++) node.append(arguments[i]);
    return node;
  }

  var dialog, log, input, send;

  function bubble(role, text) {
    var node = el('div', { className: 'ppsa-msg ' + (role === 'user' ? 'ppsa-me' : 'ppsa-bot'), textContent: text });
    log.append(node);
    log.scrollTop = log.scrollHeight;
    return node;
  }

  function face() {
    var img = el('img', { className: 'ppsa-face', src: PHOTO, alt: '' });
    img.addEventListener('error', function () { img.src = '/favicon.png'; }, { once: true });
    return img;
  }

  async function submit() {
    var text = input.value.trim();
    if (!text || state.busy) return;
    state.busy = true;
    send.disabled = true;
    input.value = '';
    input.style.height = '';
    bubble('user', text);
    var pending = bubble('bot', 'Typing…');
    try {
      var res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, conversation: state.conversation }),
        signal: AbortSignal.timeout(60000)
      });
      var out = await res.json();
      if (!res.ok) throw new Error(out.error);
      state.conversation = out.conversation;
      state.messages.push({ role: 'user', text: text }, { role: 'bot', text: out.reply });
      pending.textContent = out.reply;
      save();
    } catch (e) {
      pending.textContent = 'Sorry, I could not send that. Please try again, or email support@pickpackship.us.';
      input.value = text;
    }
    state.busy = false;
    send.disabled = false;
    log.scrollTop = log.scrollHeight;
    input.focus();
  }

  function build() {
    var close = el('button', { type: 'button', className: 'ppsa-x', textContent: '×', onclick: function () { dialog.close(); } });
    close.setAttribute('aria-label', 'Close chat');
    var head = el('div', { className: 'ppsa-head' });
    head.append(face(), el('div', { className: 'ppsa-who' },
      el('h2', { id: 'ppsa-title', textContent: 'Chat with PickPackShip' }),
      el('p', { textContent: 'Write in any language · Escríbenos en tu idioma · Her dilde yazabilirsiniz' })), close);

    log = el('div', { className: 'ppsa-log' });
    log.setAttribute('role', 'log');
    log.setAttribute('aria-live', 'polite');

    input = el('textarea', { rows: 1, maxLength: 1500, placeholder: 'Type your question…' });
    input.setAttribute('aria-label', 'Your message');
    input.addEventListener('input', function () { input.style.height = 'auto'; input.style.height = input.scrollHeight + 2 + 'px'; });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); }
    });
    send = el('button', { type: 'submit', className: 'ppsa-go' });
    send.innerHTML = ARROW;
    send.setAttribute('aria-label', 'Send');
    var form = el('form', { className: 'ppsa-form', onsubmit: function (e) { e.preventDefault(); submit(); } }, input, send);
    var note = el('p', { className: 'ppsa-note' }, 'Instant replies come from our AI assistant and can be wrong; our team follows up and confirms quotes. Chats are saved. ',
      el('a', { href: '/privacy-policy.html', textContent: 'Privacy' }));

    dialog = el('dialog', { className: 'ppsa-dialog' }, head, log, el('div', { className: 'ppsa-foot' }, form, note));
    dialog.setAttribute('aria-labelledby', 'ppsa-title');
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', function () { document.documentElement.style.overflow = ''; });
    document.body.append(dialog);

    bubble('bot', 'Hi, thanks for stopping by! How can we help with pricing, storage or fulfillment? Write to us in whichever language you like.');
    state.messages.forEach(function (m) { bubble(m.role, m.text); });
  }

  function open() {
    if (!dialog || !dialog.isConnected) build();
    dialog.showModal();
    document.documentElement.style.overflow = 'hidden';
    log.scrollTop = log.scrollHeight;
    input.focus();
  }

  function mount(slot) {
    if (slot.firstChild) return;
    if (!document.getElementById('ppsa-css')) document.head.append(el('style', { id: 'ppsa-css', textContent: CSS }));
    var label = el('div', { className: 'ppsa-label' });
    label.innerHTML = BALLOON + '<span>Message us right here<span class="dash"> —</span></span> <em>in any language</em>';
    var trigger = el('button', { type: 'button', className: 'ppsa-open' });
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.innerHTML = '<span class="t"></span><span class="ppsa-send"><b>Send</b>' + ARROW + '</span>';
    trigger.querySelector('.t').textContent = PLACEHOLDER;
    trigger.prepend(face());
    var langs = el('div', { className: 'ppsa-langs' });
    LANGS.forEach(function (name) { langs.append(el('span', { textContent: name })); });
    langs.append(el('span', { className: 'more', textContent: '+ any other' }));
    slot.append(label, trigger, langs, el('p', { className: 'ppsa-ai', textContent: 'Instant replies from our AI assistant; our team follows up.' }));
  }

  // The page re-creates these nodes while rendering, which drops their own listeners,
  // so the click is handled on the document.
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.ppsa-open')) open();
  });

  var slot = document.getElementById('pps-assistant');
  if (slot) mount(slot);
})();

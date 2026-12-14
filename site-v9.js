/* Burger House v9: live Flann assistant in the guide panel + floating-button spacing.
 * Answers come from Flann's website chat (account: burger-house-misurata). The API only
 * accepts the https origin registered in Flann, so a local preview shows the call fallback. */
(() => {
  'use strict';
  const API = 'https://getflann.com/api/site-chat';
  const SITE = 'burger-house-misurata';
  const PHONE = '+218914391000', PHONE_LABEL = '091 439 1000';
  const IG = 'https://www.instagram.com/burger.house.misurata/';
  const en = document.documentElement.lang === 'en';
  const T = en ? {
    hello: 'Welcome to Burger House 👋\nAsk about the menu, prices, opening hours or how to find us.',
    placeholder: 'Type your question…', send: 'Send', team: 'I want to contact the team',
    call: 'Call the team', insta: 'Message us on Instagram', typing: 'Typing',
    down: "The assistant can't be reached right now. Call the team on 091 439 1000.",
    rate: 'Too many messages in a row. Please wait a little and try again.',
    note: 'AI assistant by Flann. Prices and availability are confirmed by the team.',
  } : {
    hello: 'أهلاً بيك في برجر هاوس 👋\nاسألنا على المنيو، الأسعار، المواعيد أو المكان.',
    placeholder: 'اكتب سؤالك…', send: 'إرسال', team: 'نبي نتواصل مع الفريق',
    call: 'اتصل بالفريق', insta: 'راسلنا على انستغرام', typing: 'جاري الرد',
    down: 'المساعد مش متاح توا. تقدر تتصل بالفريق على 091 439 1000.',
    rate: 'وصلت رسائل كثيرة ورا بعض. استنّى شوية وجرّب من جديد.',
    note: 'مساعد ذكي من Flann. السعر والتوفر يأكدهم الفريق.',
  };

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // Links in replies become anchors without ever parsing reply text as HTML.
  function richText(node, text) {
    const re = /(https?:\/\/[^\s]+)|(\b0\d{2} ?\d{3} ?\d{4}\b)/g;
    let last = 0, m;
    while ((m = re.exec(text))) {
      node.append(text.slice(last, m.index));
      const a = el('a', null, m[0]);
      if (m[1]) { a.href = m[1]; a.target = '_blank'; a.rel = 'noopener'; }
      else { a.href = 'tel:+218' + m[0].replace(/\D/g, '').slice(1); a.dir = 'ltr'; }
      node.append(a);
      last = m.index + m[0].length;
    }
    node.append(text.slice(last));
  }

  function setupChat() {
    const dialog = document.getElementById('guideDialog');
    if (!dialog) return;
    const head = dialog.querySelector('.guide-head');
    const chips = [...dialog.querySelectorAll('[data-guide]')].map(b => b.textContent.trim()).filter(Boolean);
    [...dialog.children].forEach(c => { if (c !== head) c.remove(); });
    dialog.classList.add('flann-chat');

    const thread = el('div', 'fc-thread');
    thread.setAttribute('aria-live', 'polite');
    const chipRow = el('div', 'fc-chips');
    const contact = el('div', 'fc-contact');
    contact.hidden = true;
    const call = el('a', 'fc-contact-call', T.call + ' · ' + PHONE_LABEL);
    call.href = 'tel:' + PHONE;
    const insta = el('a', 'fc-contact-ig', T.insta);
    insta.href = IG; insta.target = '_blank'; insta.rel = 'noopener';
    contact.append(call, insta);
    const form = el('form', 'fc-form');
    const input = el('input');
    Object.assign(input, { type: 'text', placeholder: T.placeholder, maxLength: 1000, autocomplete: 'off', enterKeyHint: 'send' });
    input.setAttribute('aria-label', T.placeholder);
    const send = el('button', 'fc-send');
    send.type = 'submit';
    send.setAttribute('aria-label', T.send);
    send.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 19V5m0 0-6 6m6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    form.append(input, send);
    const note = el('p', 'fc-note', T.note);
    dialog.append(thread, chipRow, contact, form, note);

    const key = 'bh-flann-chat-v9';
    let state;
    try { state = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch { state = null; }
    if (!state || !/^[0-9a-f-]{36}$/.test(state.thread || '')) {
      state = { thread: crypto.randomUUID(), log: [] };
    }
    const save = () => { try { sessionStorage.setItem(key, JSON.stringify({ thread: state.thread, log: state.log.slice(-30) })); } catch {} };

    function bubble(role, text) {
      const b = el('div', 'fc-msg fc-' + role);
      b.dir = 'auto';
      richText(b, text);
      thread.append(b);
      thread.scrollTop = thread.scrollHeight;
      return b;
    }
    bubble('bot', T.hello);
    state.log.forEach(m => bubble(m.role, m.text));

    const teamChip = el('button', 'fc-chip fc-chip-team', T.team);
    teamChip.type = 'button';
    teamChip.addEventListener('click', () => { contact.hidden = !contact.hidden; thread.scrollTop = thread.scrollHeight; });
    chips.forEach(q => {
      const c = el('button', 'fc-chip', q);
      c.type = 'button';
      c.addEventListener('click', () => ask(q));
      chipRow.append(c);
    });
    chipRow.append(teamChip);

    let busy = false;
    async function ask(text) {
      text = text.trim();
      if (!text || busy) return;
      busy = true; send.disabled = true;
      bubble('user', text);
      state.log.push({ role: 'user', text }); save();
      const typing = el('div', 'fc-msg fc-bot fc-typing');
      typing.setAttribute('aria-label', T.typing);
      typing.append(el('i'), el('i'), el('i'));
      thread.append(typing); thread.scrollTop = thread.scrollHeight;
      let reply = T.down, handoff = true, options = [];
      try {
        const res = await fetch(API, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ site: SITE, message: text, thread: state.thread }),
          signal: AbortSignal.timeout(30000),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok && data.reply) { reply = data.reply; handoff = !!data.handoff; options = Array.isArray(data.options) ? data.options.slice(0, 4) : []; }
        else if (res.status === 429) { reply = T.rate; handoff = false; }
      } catch { /* network, CORS on an unregistered host, or timeout: fall through to the call prompt */ }
      typing.remove();
      bubble('bot', reply);
      state.log.push({ role: 'bot', text: reply }); save();
      thread.querySelectorAll('.fc-options').forEach(n => n.remove());
      if (options.length) {
        const row = el('div', 'fc-options');
        options.forEach(o => {
          if (typeof o !== 'string' || !o.trim()) return;
          const b = el('button', 'fc-chip', o.trim());
          b.type = 'button';
          b.addEventListener('click', () => { row.remove(); ask(o); });
          row.append(b);
        });
        thread.append(row);
      }
      if (handoff) contact.hidden = false;
      thread.scrollTop = thread.scrollHeight;
      busy = false; send.disabled = false;
    }

    form.addEventListener('submit', e => { e.preventDefault(); const t = input.value; input.value = ''; ask(t); });
    new MutationObserver(() => {
      if (dialog.open) {
        thread.scrollTop = thread.scrollHeight;
        if (matchMedia('(min-width: 760px)').matches) input.focus();
      }
    }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  }

  // The discount pill waits until the hero has scrolled away, so it never sits on the tour button.
  function setupFloating() {
    const hero = document.querySelector('.hero');
    if (!hero || !('IntersectionObserver' in window)) { document.body.classList.add('past-hero'); return; }
    new IntersectionObserver(([e]) => document.body.classList.toggle('past-hero', !e.isIntersecting), { rootMargin: '-35% 0px 0px 0px' }).observe(hero);
  }

  const start = () => { setupChat(); setupFloating(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

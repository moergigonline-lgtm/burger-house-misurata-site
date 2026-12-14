(() => {
  'use strict';
  const ar = document.body.dataset.language === 'ar';
  const tr = (a, e) => ar ? a : e;
  const $ = id => document.getElementById(id);
  const menu = JSON.parse($('menu-data')?.textContent || '[]');
  const normalize = s => s.toLocaleLowerCase().normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا');
  function wire(dialog, close) {
    if (!dialog) return;
    close?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => dialog._previousFocus?.focus());
  }
  function open(dialog, focus) {
    if (!dialog || dialog.open) return;
    dialog._previousFocus = document.activeElement;
    dialog.showModal();
    requestAnimationFrame(() => focus?.focus());
  }
  wire($('navDialog'), $('navClose'));
  $('menuToggle')?.addEventListener('click', () => {
    open($('navDialog'), $('navClose'));
    $('menuToggle').setAttribute('aria-expanded', 'true');
  });
  $('navDialog')?.addEventListener('close', () => $('menuToggle')?.setAttribute('aria-expanded', 'false'));
  const header = document.querySelector('.site-header');
  const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 40);
  updateHeader();
  window.addEventListener('scroll', updateHeader, {passive:true});
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const video = $('heroVideo');
  const videoButton = $('videoToggle');
  if (video && videoButton) {
    const label = () => {
      videoButton.textContent = video.paused ? tr('شغّل الجولة','Play tour') : tr('إيقاف الجولة','Pause tour');
      videoButton.setAttribute('aria-pressed', String(video.paused));
      videoButton.setAttribute('aria-label', videoButton.textContent);
    };
    if (reduced.matches) { video.removeAttribute('autoplay'); video.pause(); }
    video.addEventListener('play', label); video.addEventListener('pause', label);
    videoButton.addEventListener('click', async () => { if(video.paused) {try { await video.play(); } catch { label(); }} else video.pause(); });
    reduced.addEventListener('change', () => { if (reduced.matches) video.pause(); });
    label();
  }
  let category = 'all';
  function filterMenu() {
    if (!$('menuSearch')) return;
    const query = normalize($('menuSearch').value.trim());
    let count = 0;
    document.querySelectorAll('[data-group]').forEach(group => {
      let shown = 0;
      group.querySelectorAll('[data-item]').forEach(row => {
        const match = (category === 'all' || group.dataset.group === category) && normalize(row.dataset.search).includes(query);
        row.hidden = !match;
        if (match) { shown++; count++; }
      });
      group.hidden = !shown;
    });
    $('menuCount').textContent = tr(`${count} صنف في القائمة`, `${count} menu items`);
    $('menuEmpty').hidden = count > 0;
  }
  $('menuSearch')?.addEventListener('input', filterMenu);
  document.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
    category = button.dataset.category;
    document.querySelectorAll('[data-category]').forEach(x => x.setAttribute('aria-pressed', String(x === button)));
    filterMenu();
  }));
  filterMenu();
  /* Finder v9: real price tiers per section, every match listed cheapest first,
     and a running total so guests can see roughly what their order costs. */
  const lyd = n => `${n} ${tr('د.ل','LYD')}`;
  const items = n => ar ? (n === 1 ? 'صنف واحد' : n === 2 ? 'صنفين' : n <= 10 ? `${n} أصناف` : `${n} صنف`) : `${n} ${n === 1 ? 'item' : 'items'}`;
  let order = [];
  try {
    const raw = JSON.parse(localStorage.getItem('burger-house-order-v9') || '[]');
    order = raw.filter(x => x && menu.some(i => i.id === x.id)).map(x => ({ id: x.id, qty: Math.max(1, Math.min(20, Number(x.qty) || 1)) }));
  } catch { order = []; }
  const persist = () => { try { localStorage.setItem('burger-house-order-v9', JSON.stringify(order)); } catch {} };
  const byId = id => menu.find(i => i.id === id);
  const name = i => ar ? i.ar : i.en;
  const catName = i => ar ? i.categoryAr : i.categoryEn;
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function refreshAddButtons() {
    document.querySelectorAll('[data-add]').forEach(b => {
      const inOrder = order.some(x => x.id === b.dataset.add);
      b.setAttribute('aria-pressed', String(inOrder));
      b.textContent = inOrder ? tr('✓ مضاف', '✓ Added') : tr('+ أضف', '+ Add');
    });
  }
  function renderOrder() {
    const box = $('finderShortlist'); if (!box) return;
    box.replaceChildren();
    box.classList.add('finder-shortlist');
    box.classList.toggle('bf-order-empty', !order.length);
    if (!order.length) return;
    const head = el('div', 'bf-order-head');
    head.append(el('h3', null, tr('طلبك المبدئي', 'Your provisional order')), el('span', 'bf-order-count', items(order.reduce((s, x) => s + x.qty, 0))));
    const list = el('ul', 'bf-order-list');
    order.forEach(entry => {
      const item = byId(entry.id);
      const li = el('li', 'bf-order-row');
      const label = el('span', 'bf-order-name', name(item));
      const qty = el('div', 'bf-qty');
      const minus = el('button', null, '−'); minus.type = 'button'; minus.setAttribute('aria-label', tr(`نقّص واحد من ${name(item)}`, `Remove one ${name(item)}`));
      const count = el('output', null, String(entry.qty));
      const plus = el('button', null, '+'); plus.type = 'button'; plus.setAttribute('aria-label', tr(`زيد واحد من ${name(item)}`, `Add one ${name(item)}`));
      minus.addEventListener('click', () => { entry.qty -= 1; if (entry.qty < 1) order = order.filter(x => x !== entry); persist(); renderOrder(); refreshAddButtons(); });
      plus.addEventListener('click', () => { entry.qty = Math.min(20, entry.qty + 1); persist(); renderOrder(); });
      qty.append(minus, count, plus);
      li.append(label, qty, el('span', 'bf-order-price', lyd(item.price * entry.qty)));
      list.append(li);
    });
    const total = order.reduce((s, x) => s + byId(x.id).price * x.qty, 0);
    const totalRow = el('div', 'bf-total');
    totalRow.append(el('span', null, tr('المجموع التقريبي', 'Estimated total')), el('strong', null, lyd(total)));
    const note = el('p', 'bf-note', tr('المجموع حسب أسعار المنيو المنشورة. هذا مش طلب مؤكّد؛ السعر والتوفر يأكدهم الفريق.', 'Based on published menu prices. This is not a confirmed order; check prices and availability with the team.'));
    const actions = el('div', 'bf-order-actions');
    const call = el('a', 'button', tr('اسأل الفريق عن اختياراتك', 'Ask the team about your choices')); call.href = 'tel:+218914391000';
    const clear = el('button', 'bf-link', tr('امسح الاختيارات', 'Clear shortlist')); clear.type = 'button';
    clear.addEventListener('click', () => { order = []; persist(); renderOrder(); refreshAddButtons(); });
    actions.append(call, clear);
    box.append(head, list, totalRow, note, actions);
  }
  function toggleItem(id) {
    order = order.some(x => x.id === id) ? order.filter(x => x.id !== id) : [...order, { id, qty: 1 }];
    persist(); renderOrder(); refreshAddButtons();
  }
  const finderForm = $('dishFinder');
  if (finderForm) {
    const fields = finderForm.querySelector('.finder-fields');
    const catSelect = finderForm.elements.category;
    const sections = [...catSelect.options].map(o => o.value).filter(v => v !== 'any');
    const pool = cat => menu.filter(i => cat === 'any' ? sections.includes(i.category) : i.category === cat).sort((a, b) => a.price - b.price);
    // Budget tiers come from the section's own prices, so every tier has dishes in it.
    function tiers(cat) {
      const prices = pool(cat).map(i => i.price);
      if (!prices.length) return [];
      const at = q => Math.ceil(prices[Math.min(prices.length - 1, Math.floor(q * (prices.length - 1)))] / 5) * 5;
      const caps = [...new Set([at(.25), at(.6)])].filter(c => c < prices[prices.length - 1]);
      return [...caps.map(c => ({ cap: c, count: prices.filter(p => p <= c).length })), { cap: null, count: prices.length }];
    }
    const quiz = el('div', 'choice-quiz');
    finderForm.classList.add('quiz-enhanced', 'bf-enhanced');
    finderForm.insertBefore(quiz, fields); fields.hidden = true;
    finderForm.querySelectorAll(':scope > button').forEach(b => { b.hidden = true; });
    let chosen = catSelect.value || 'any';
    function stepCategory() {
      quiz.replaceChildren();
      quiz.append(el('div', 'choice-progress', tr('1 من 2', '1 OF 2')), el('h3', null, tr('شن القسم اللي تبيه؟', 'Which section would you like?')));
      const options = el('div', 'bf-chips'); options.setAttribute('role', 'group');
      [...catSelect.options].forEach(option => {
        const b = el('button', 'bf-chip' + (option.value === 'any' ? ' bf-chip-wide' : ''), option.textContent);
        b.type = 'button'; b.setAttribute('aria-pressed', String(chosen === option.value));
        b.addEventListener('click', () => { chosen = option.value; catSelect.value = chosen; stepBudget(); });
        options.append(b);
      });
      quiz.append(options);
    }
    function stepBudget() {
      quiz.replaceChildren();
      const label = chosen === 'any' ? tr('كل الأقسام', 'All sections') : catSelect.selectedOptions[0].textContent;
      quiz.append(el('div', 'choice-progress', tr(`2 من 2 · ${label}`, `2 OF 2 · ${label}`)), el('h3', null, tr('شن ميزانيتك للصنف؟', 'What is your budget per item?')));
      const options = el('div', 'bf-budgets'); options.setAttribute('role', 'group');
      tiers(chosen).forEach(t => {
        const b = el('button', 'bf-budget'); b.type = 'button';
        b.append(el('strong', null, t.cap ? tr(`حتى ${t.cap} د.ل`, `Up to ${t.cap} LYD`) : tr('أي سعر', 'Any price')), el('span', null, items(t.count)));
        b.addEventListener('click', () => showResults(t.cap));
        options.append(b);
      });
      const back = el('button', 'bf-link', tr('رجوع', 'Back')); back.type = 'button'; back.addEventListener('click', stepCategory);
      quiz.append(options, back);
    }
    function showResults(cap) {
      const box = $('finderResults'); box.replaceChildren();
      let matches = pool(chosen).filter(i => cap == null || i.price <= cap);
      const any = chosen === 'any';
      if (any) { const seen = new Set(); matches = matches.filter(i => !seen.has(i.category) && seen.add(i.category)); }
      const panel = el('div', 'bf-results');
      const head = el('div', 'bf-results-head');
      const label = any ? tr('اقتراح من كل قسم', 'One pick from each section') : catSelect.selectedOptions[0].textContent;
      head.append(el('h3', null, label), el('span', null, [cap ? tr(`حتى ${cap} د.ل`, `Up to ${cap} LYD`) : tr('أي سعر', 'Any price'), items(matches.length)].join(' · ')));
      panel.append(head);
      if (!matches.length) {
        panel.append(el('p', 'finder-empty', tr('ما لقيناش صنف يناسب اختياراتك. جرّب قسم ثاني أو غيّر الميزانية.', 'No items match your choices. Try another section or budget.')));
      } else {
        const list = el('ul', 'bf-list');
        matches.slice(0, 8).forEach(item => {
          const li = el('li', 'bf-row');
          const text = el('div', 'bf-row-text');
          text.append(el('span', 'bf-row-name', name(item)));
          if (any) text.append(el('span', 'bf-row-cat', catName(item)));
          const add = el('button', 'bf-add'); add.type = 'button'; add.dataset.add = item.id;
          add.addEventListener('click', () => toggleItem(item.id));
          li.append(text, el('span', 'bf-row-price', lyd(item.price)), add);
          list.append(li);
        });
        panel.append(list);
        if (matches.length > 8) {
          const more = el('a', 'bf-more', tr(`شوف ${items(matches.length - 8)} زيادة في المنيو ↗`, `See ${matches.length - 8} more on the menu ↗`)); more.href = 'menu.html';
          panel.append(more);
        }
      }
      const again = el('button', 'bf-link', tr('غيّر اختياراتك', 'Change your choices')); again.type = 'button';
      again.addEventListener('click', () => { box.replaceChildren(); stepCategory(); finderForm.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' }); });
      panel.append(again);
      box.append(panel);
      refreshAddButtons();
      stepCategory();
      box.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
    }
    finderForm.addEventListener('submit', e => { e.preventDefault(); showResults(null); });
    stepCategory();
  }
  renderOrder();
  wire($('tourDialog'),$('tourClose'));
  $('tourOpen')?.addEventListener('click',()=>{open($('tourDialog'),$('tourClose'));$('tourVideo')?.play().catch(()=>{});});
  $('tourDialog')?.addEventListener('close',()=>$('tourVideo')?.pause());
  wire($('guideDialog'),$('guideClose'));
  $('guideOpen')?.addEventListener('click',()=>open($('guideDialog'),$('guideClose')));
  const answers={
    menu:tr('عندنا برجر، ساندوتشات، راب، وجبات، مقبلات وسلطات، ومعاها قهوة ساخنة وباردة ومشروبات. افتح صفحة القائمة للأسعار والأصناف.','Explore burgers, sandwiches, wraps, meals, sides and salads, plus hot and iced coffee and drinks. The menu page has dishes and prices.'),
    hours:tr('السبت إلى الخميس: 7 صباحاً إلى منتصف الليل. الجمعة: 4 مساءً إلى منتصف الليل، حسب الموقع الحالي. تأكد من الفريق في المناسبات.','Saturday–Thursday: 7am–midnight. Friday: 4pm–midnight, according to the current official site. Check holiday hours with the team.'),
    location:tr('تلقانا في مصراتة، شارع طرابلس. صفحة «زورونا» فيها الاتجاهات ورقم التواصل.','Find us on Tripoli Street in Misrata. The Visit us page has directions and contact details.'),
    allergens:tr('للتأكد من المكونات أو الحساسية، اتصل بالفريق قبل الطلب. أسماء الأصناف والاقتراحات وحدها ما تؤكدش ملاءمة الأكل للحساسية.','For ingredients or allergies, call the team before ordering. Dish names and finder matches do not establish allergy suitability.')
  };
  document.querySelectorAll('[data-guide]').forEach(button=>button.addEventListener('click',()=>{$('guideAnswer').textContent=answers[button.dataset.guide];}));
  wire($('galleryDialog'),$('galleryClose'));
  document.querySelectorAll('[data-gallery]').forEach(button=>button.addEventListener('click',()=>{
    $('galleryImage').src=button.dataset.gallery;$('galleryImage').alt=button.querySelector('img').alt;$('galleryCaption').textContent=button.querySelector('span').textContent;open($('galleryDialog'),$('galleryClose'));
  }));
})();

// Homepage menu uses the same verified snapshot as the full menu.
(() => { document.querySelectorAll('[data-home-category]').forEach(button => button.addEventListener('click', () => {
document.querySelectorAll('[data-home-category]').forEach(b => b.setAttribute('aria-pressed',String(b === button)));
document.querySelectorAll('[data-home-panel]').forEach(panel => panel.hidden = panel.dataset.homePanel !== button.dataset.homeCategory);
})); })();

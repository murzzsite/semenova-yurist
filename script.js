const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/JN6T3CNF2E';

// Add the label of the published link, never raw visitor parameters.
function withChecklistSource(lead) {
  if (typeof URLSearchParams !== 'function') return lead;
  const params = new URLSearchParams(location.search);
  const one = key => params.getAll(key).length === 1 ? params.get(key) : '';
  if (one('utm_campaign') !== 'start27') return lead;
  const labels = new Map([
    ["max_1/channel", "MAX · Клуб директоров: бизнес, маркетинг и менеджмент"],
    ["max_2/channel", "MAX · Счёт и отчёт"],
    ["max_3/channel", "MAX · Малое дело"],
    ["max_4/channel", "MAX · Сообщество предпринимателей"],
    ["qr/offline", "QR-код"],
    ["vk/post", "ВКонтакте"],
    ["partner/referral", "Партнёр"],
    ["maps/profile", "Карты"],
    ["message/reply", "Личное сообщение"],
    ["checklist/referral", "Памятка без метки площадки"]
  ]);
  const channel = labels.get(one('utm_source') + '/' + one('utm_medium'));
  return channel ? { ...lead, 'Метка источника': channel } : lead;
}

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const burger = $('#burger'), nav = $('#nav');
  const setNav = open => { nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setNav(false)));

  /* вкладки «с чем приходят» и регион суда */
  $$('[data-tab]').forEach(b => b.addEventListener('click', () => {
    $$('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== b.dataset.tab; });
  }));
  $$('[data-reg]').forEach(b => b.addEventListener('click', () => {
    $$('[data-p]').forEach(d => { d.textContent = 'от ' + d.dataset.p.split('|')[+b.dataset.reg] + ' ₽'; });
  }));

  /* сцена: лупа уезжает назад по линейке времени */
  const back = $('#back'), track = $('#track'), when = $('#when');
  const events = $$('.events li');
  const MARKS = [0, 3, 6, 36];
  const LABELS = ['День заявления', 'Несколько месяцев назад', 'До 6 месяцев назад', 'До 3 лет назад'];
  // шаг линейки: первые полгода крупнее, дальше плотнее
  const pos = m => m <= 6 ? m * 56 : 6 * 56 + (m - 6) * 24;
  let html = `<i class="zone" style="left:${-pos(36)}px;width:${pos(36)}px;opacity:.55"></i><i class="zone" style="left:${-pos(6)}px;width:${pos(6)}px"></i>`;
  const NAMES = { 0: 'заявление', 6: '6 месяцев', 12: '1 год', 24: '2 года', 36: '3 года' };
  for (let m = -6; m <= 42; m++) {
    const cls = MARKS.includes(m) ? ' tick--hit' : (m % 6 === 0 ? ' tick--big' : '');
    html += `<span class="tick${cls}" style="left:${-pos(m)}px">${NAMES[m] ? `<b>${NAMES[m]}</b>` : ''}</span>`;
  }
  track.innerHTML = html;

  let active = -1, ticking = false;
  const setActive = i => {
    if (i === active) return;
    active = i;
    events.forEach((e, n) => e.classList.toggle('on', n === i));
    when.textContent = LABELS[i];
  };
  const draw = () => {
    ticking = false;
    if (!back.classList.contains('is-pinned')) return;
    const r = back.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight)));
    const seg = p * (MARKS.length - 1);
    const i = Math.min(MARKS.length - 2, Math.floor(seg));
    const f = seg - i;
    const ease = f < .25 ? 0 : f > .75 ? 1 : (f - .25) * 2;   // задержка на каждой отметке
    const x = pos(MARKS[i]) + (pos(MARKS[i + 1]) - pos(MARKS[i])) * ease;
    track.style.transform = `translateX(${x}px)`;
    setActive(ease < .5 ? i : i + 1);
  };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(draw); } };
  const mode = () => {
    const pin = !reduce && innerHeight >= 600;
    back.classList.toggle('is-pinned', pin);
    if (!pin) events.forEach(e => e.classList.remove('on'));
    active = -1;
    req();
  };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', mode);
  mode();

  /* МФЦ или суд */
  const sum = $('#sum');
  const amount = v => {
    if (v <= 10) return Math.round(v * 2.5) * 1000;                       // 0 .. 25 000
    if (v <= 80) return Math.round((25 + (v - 10) * 975 / 70) / 5) * 5000; // 25 000 .. 1 000 000
    return 1000000 + (v - 80) * 200000;                                    // до 5 000 000
  };
  const calc = () => {
    const a = amount(+sum.value);
    const fssp = $('input[name="fssp"]:checked').value === 'yes';
    $('#sumOut').textContent = (+sum.value === 100 ? 'от ' : '') + a.toLocaleString('ru-RU') + ' ₽';
    let t, p;
    if (a < 25000) {
      t = 'Ниже порога МФЦ';
      p = 'Внесудебная процедура начинается с 25 000 ₽. Здесь стоит обсудить другие варианты: рассрочку, договорённости с кредитором, возражения на требования.';
    } else if (a > 1000000) {
      t = 'Проверять судебную процедуру';
      p = 'Долг больше 1 000 000 ₽, через МФЦ такое не списывают. Дело идёт через арбитражный суд с финансовым управляющим.';
    } else if (fssp) {
      t = 'Можно проверять путь через МФЦ';
      p = 'Сумма и оконченное производство подходят под условия. Осталось сверить остальное и перечислить в заявлении всех кредиторов.';
    } else {
      t = 'Нужна проверка: МФЦ или суд';
      p = 'Сумма подходит для МФЦ, но, как правило, нужно оконченное исполнительное производство. Посмотрите свои производства на сайте ФССП.';
    }
    $('#resTitle').textContent = t;
    $('#resText').textContent = p;
  };
  sum.addEventListener('input', calc);
  $$('input[name="fssp"]').forEach(i => i.addEventListener('change', calc));
  calc();

  /* папка документов */
  const boxes = $$('.docs input');
  $('#docTotal').textContent = boxes.length;
  boxes.forEach(b => b.addEventListener('change', () => { $('#docCount').textContent = boxes.filter(x => x.checked).length; }));
  $('#docSend').addEventListener('click', () => {
    const have = boxes.filter(b => b.checked).map(b => b.nextElementSibling.textContent);
    const msg = $('#msg');
    const base = msg.value.split('Уже на руках:')[0].trim();
    msg.value = (base ? base + '\n' : '') + (have.length ? 'Уже на руках: ' + have.join('; ') : '');
  });

  /* форма */
  const form = $('#leadForm'), note = $('#formNote');
  let sendingLead = false;
  async function submitLead(options) {
    const request = new AbortController();
    const deadline = setTimeout(() => request.abort(), 15000);
    sendingLead = true;
    try {
      const response = await fetch(LEAD_ENDPOINT, { ...options, signal: request.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const receipt = await response.json();
      if (!receipt || receipt.ok !== true) throw new Error('No delivery confirmation');
    } finally {
      clearTimeout(deadline);
      sendingLead = false;
    }
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sendingLead) return;
    {
      const fields = e.currentTarget.elements;
      if (fields._gotcha.value || e.currentTarget.querySelector('button[type="submit"]').disabled) return;
      const feedback = document.getElementById('formNote');
      const contactField = fields.phone;
      const value = contactField.value.trim();
      const digits = value.replace(/\D/g, '');
      const phone = /^\+?[\d\s().–—-]+$/.test(value) && digits.length >= 8 && digits.length <= 15
        && (!/^\+7/.test(value) || digits.length === 11);
      const handle = /[\p{L}]/u.test(value) && value.length >= 3 && !/^(?:https?:\/\/)?t\.me\/?$/i.test(value);
      if (!fields.name.value.trim()) {
        feedback.textContent = 'Укажите, как к вам обращаться.';
        fields.name.focus();
        return;
      }
      if (!phone && !handle) {
        feedback.textContent = 'Укажите полный номер телефона или ник в Telegram.';
        contactField.focus();
        return;
      }
    }
    const btn = form.querySelector('button[type="submit"]');
    const data = Object.fromEntries(new FormData(form));
    if (data._gotcha) return;
    if (!data.name.trim() || !data.phone.trim()) { note.textContent = 'Укажите имя и телефон или ник в Telegram.'; return; }
    if (!form.consent.checked) { note.textContent = 'Отметьте согласие на обработку данных.'; return; }
    delete data.consent;
    btn.disabled = true;
    btn.textContent = 'Отправляем…';
    note.textContent = '';
    try {
      await submitLead({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(withChecklistSource(data)) });
      form.reset();
      note.textContent = 'Заявка отправлена. Полина свяжется с вами.';
    } catch (err) {
      note.textContent = 'Не удалось подтвердить отправку. Данные остались в форме. Напишите в Telegram: @semenovapoly';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Отправить заявку';
    }
  });
})();

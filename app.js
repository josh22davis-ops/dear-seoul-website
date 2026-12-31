{
  const S = window.SITE;
  const $ = (id) => document.getElementById(id);
  const make = (tag, text, props) => Object.assign(document.createElement(tag), text == null ? {} : { textContent: text }, props);
  const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

  // Coffees and the order
  const items = [...S.coffees.map((c) => ({ ...c, bag: true })), S.pouch].map((c) => ({ ...c, count: 0 }));
  const form = $('order-form');
  const monthly = () => form.elements.often.value === 'Every month';
  const bagCount = () => items.reduce((n, i) => n + (i.bag ? i.count : 0), 0);
  const monthlyTotal = (n) => (n <= S.monthly.length ? S.monthly[n - 1] || 0 : n * S.monthly[S.monthly.length - 1] / S.monthly.length);
  // In a monthly order the bags are priced together, so a single bag has no price of its own.
  const price = (i) => (i.bag ? (monthly() ? null : S.bagPrice) : i.price);
  const stepper = (item) => {
    const row = make('div', null, { className: 'step' });
    const less = make('button', '−', { type: 'button' });
    const more = make('button', '+', { type: 'button' });
    item.out = make('output', '0');
    less.setAttribute('aria-label', 'One less ' + item.name);
    more.setAttribute('aria-label', 'One more ' + item.name);
    less.onclick = () => change(item, -1);
    more.onclick = () => change(item, 1);
    row.append(less, item.out, more);
    return row;
  };
  const change = (item, by) => {
    item.count = Math.min(99, Math.max(0, item.count + by));
    $('status').textContent = '';
    drawOrder();
  };
  const chosen = () => items.filter((i) => i.count > 0);
  const total = () => {
    const c = chosen();
    const rest = monthly() ? c.filter((i) => !i.bag) : c;
    if (!c.length || !rest.every((i) => typeof price(i) === 'number')) return null;
    return rest.reduce((t, i) => t + price(i) * i.count, monthly() ? monthlyTotal(bagCount()) : 0);
  };
  const drawOrder = () => {
    items.forEach((i) => { i.out.textContent = i.count; });
    const rows = chosen().map((i) => {
      const li = make('li');
      li.append(make('span', i.name), make('b', typeof price(i) === 'number' ? i.count + ' × ' + money(price(i)) : i.count));
      return li;
    });
    if (total() !== null) {
      const li = make('li');
      li.append(make('b', monthly() ? 'Total each month' : 'Total'), make('b', money(total())));
      rows.push(li);
    }
    $('lines').replaceChildren(...rows);
    $('empty').hidden = rows.length > 0;
  };
  $('bags').append(...items.slice(0, -1).map((item) => {
    const li = make('li');
    li.append(
      make('img', null, { src: item.image, alt: 'Kraft coffee bag, ' + item.name + ', ' + item.detail, width: 850, height: 1500 }),
      make('h3', item.name),
      make('p', item.detail, { className: 'soft' }),
      stepper(item));
    return li;
  }));
  const tier = (amount, text) => {
    const li = make('li');
    li.append(make('b', money(amount)), make('span', text));
    return li;
  };
  $('prices').append(tier(S.bagPrice, 'a bag, just once'), tier(S.monthly[0], 'a bag, monthly'));
  $('roasted').textContent = S.roastNote;
  const most = S.monthly.length;
  $('size').textContent = 'Get ' + most + ' a month and they’re ' + money(S.monthly[most - 1] / most) + ' each. All bags are ' + S.bagSize + '.';
  const pouch = items[items.length - 1];
  if (typeof pouch.price === 'number') $('pouch').append(make('p', money(pouch.price), { className: 'soft' }));
  $('pouch').append(stepper(pouch));

  $('how').append(...S.pickup.map((name, i) => {
    const label = make('label');
    label.append(make('input', null, { type: 'radio', name: 'how', value: name, checked: i === 0, id: 'how-' + i }), name);
    return label;
  }));
  const drawAddress = () => {
    const needed = /delivery/i.test(form.elements.how.value);
    $('address-row').hidden = !needed;
    $('address').required = needed;
    $('address').disabled = !needed;
  };
  form.addEventListener('change', () => { drawAddress(); drawOrder(); });
  drawAddress();
  drawOrder();

  if (S.live && !S.orderAddress) {
    $('pay-note').textContent = 'Online orders open soon.';
    form.querySelector('[type=submit]').disabled = true;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = $('status');
    if (!chosen().length) { status.textContent = 'Pick a coffee first.'; return; }
    if (!S.live) { status.textContent = 'This is a preview, so nothing was sent.'; return; }
    if (!/^https:\/\//.test(S.orderAddress)) { status.textContent = 'Online orders open soon.'; return; }
    form.elements.order.value = chosen().map((i) => i.count + ' x ' + i.name).join(', ');
    form.elements.total.value = total() === null ? 'To confirm' : money(total()) + (monthly() ? ' a month' : '');
    send(form, S.orderAddress, status, 'Thank you! We got your order. We’ll email you to confirm it and arrange payment.', () => {
      items.forEach((i) => { i.count = 0; });
      drawAddress();
      drawOrder();
    });
  });

  // Sends a form to the Google Sheet and says how it went
  async function send(from, address, status, thanks, after) {
    const button = from.querySelector('[type=submit]');
    button.disabled = true;
    status.textContent = 'Sending…';
    try {
      const reply = await fetch(address, { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams(new FormData(from)) });
      const answer = await reply.json();
      if (!reply.ok || answer.ok === false) throw new Error(reply.status);
      from.reset();
      after();
      status.textContent = thanks;
    } catch {
      status.textContent = 'That didn’t go through. Please try again in a minute.';
    }
    button.disabled = false;
  }

  // Calendar
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const key = (y, m, d) => y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  const now = new Date();
  const today = key(now.getFullYear(), now.getMonth(), now.getDate());
  const next = S.popups.filter((p) => p.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  let [year, month, day] = (next ? next.date : today).split('-').map(Number);
  month -= 1;
  if (!next) day = 0;
  const on = (d) => S.popups.filter((p) => p.date === key(year, month, d));
  const drawCalendar = () => {
    $('month').textContent = MONTHS[month] + ' ' + year;
    const cells = WEEK.map((w) => make('abbr', w.slice(0, 3), { title: w }));
    for (let i = new Date(year, month, 1).getDay(); i > 0; i--) cells.push(make('div'));
    for (let d = 1; d <= new Date(year, month + 1, 0).getDate(); d++) {
      const cell = make('div');
      const b = make('button', d, { type: 'button', className: on(d).length ? 'popup' : '' });
      b.setAttribute('aria-label', MONTHS[month] + ' ' + d + (on(d).length ? ', pop-up' : ''));
      b.setAttribute('aria-pressed', d === day);
      b.onclick = () => { day = d; drawCalendar(); $('days').querySelector('[aria-pressed=true]').focus(); };
      cell.append(b);
      cells.push(cell);
    }
    $('days').replaceChildren(...cells);
    if (day) {
      const plans = on(day).map((p) => p.what).join('. ') || 'No pop-up this day.';
      $('day').replaceChildren(make('b', WEEK[new Date(year, month, day).getDay()] + ', ' + MONTHS[month] + ' ' + day), make('br'), plans);
    } else {
      $('day').textContent = next ? 'Pop-up days are in pink.' : 'Our first pop-ups will show up here in pink.';
    }
  };
  const turn = (by) => { const t = new Date(year, month + by, 1); year = t.getFullYear(); month = t.getMonth(); day = 0; drawCalendar(); };
  $('prev').onclick = () => turn(-1);
  $('next').onclick = () => turn(1);
  drawCalendar();

  // Social icons
  let links = 0;
  document.querySelectorAll('#social li').forEach((li) => {
    const url = S.socials[li.dataset.name];
    if (/^https:\/\//.test(url)) {
      links++;
      const a = make('a', null, { href: url, rel: 'noopener' });
      a.setAttribute('aria-label', 'Dear Seoul on ' + li.dataset.name);
      a.append(...li.childNodes);
      li.append(a);
    } else if (S.live || Object.values(S.socials).some(Boolean)) li.remove();
  });
  $('social-soon').hidden = S.live || links > 0;
  if (S.live && !links) $('follow').remove();

  // Korean phrases: tap a sound, or hear the whole thing
  const speak = (text) => {
    const synth = window.speechSynthesis;
    const voice = synth && synth.getVoices().find((v) => v.lang.toLowerCase().startsWith('ko'));
    if (!voice) return false;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = 'ko-KR'; u.rate = 0.75;
    synth.speak(u);
    return true;
  };
  if (window.speechSynthesis) speechSynthesis.getVoices();
  document.querySelectorAll('.say').forEach((box) => {
    const sounds = [...box.querySelectorAll('.words button')];
    const hint = box.querySelector('.hint');
    const recording = S.recordings[box.dataset.phrase];
    let full = 0;
    let seen = false;
    let timers = [];
    const stop = () => { timers.forEach(clearTimeout); timers = []; };
    const show = (active) => {
      box.style.setProperty('--full', full / sounds.length);
      box.classList.toggle('done', full >= sounds.length);
      sounds.forEach((b, i) => b.classList.toggle('on', i === active));
    };
    const play = () => {
      stop(); seen = true; full = 0; show(-1);
      sounds.forEach((b, i) => timers.push(setTimeout(() => { full = i + 1; show(i); }, 250 + i * 420)));
      timers.push(setTimeout(() => show(-1), 350 + sounds.length * 420));
    };
    sounds.forEach((b, i) => {
      b.onclick = () => {
        stop(); seen = true;
        full = full >= sounds.length ? 1 : full + 1;
        show(i);
        speak(b.dataset.ko);
        timers.push(setTimeout(() => show(-1), 700));
      };
    });
    const noVoice = () => { hint.textContent = 'No Korean voice on this device. Read along instead.'; };
    box.querySelector('.hear').onclick = () => {
      play();
      const useDevice = () => { if (!speak(box.dataset.text)) noVoice(); };
      if (recording) new Audio(recording).play().catch(useDevice);
      else useDevice();
    };
    if (window.IntersectionObserver) {
      new IntersectionObserver((list, watch) => list.forEach((e) => {
        if (!e.isIntersecting) return;
        watch.disconnect();
        if (!seen) play();
      }), { threshold: 0.6 }).observe(box);
    }
  });

  // Where to find us: the next pop-up on the calendar link, and the booking button
  $('peek').textContent = next ? 'Next: ' + MONTHS[Number(next.date.slice(5, 7)) - 1] + ' ' + Number(next.date.slice(8)) : 'Dates coming soon!';
  if (!S.live || /^https:\/\//.test(S.bookAddress)) {
    const book = $('book'), drop = $('book-drop'), ask = $('book-form');
    book.hidden = false;
    $('b-date').min = today;
    book.onclick = () => {
      const open = drop.classList.toggle('open');
      drop.inert = !open;
      book.setAttribute('aria-expanded', open);
    };
    ask.addEventListener('submit', (e) => {
      e.preventDefault();
      const status = $('book-status');
      if (!S.live) { status.textContent = 'This is a preview, so nothing was sent.'; return; }
      send(ask, S.bookAddress, status, 'Thank you! We got it. We’ll email you soon.', () => {});
    });
  } else if (S.socials.Instagram) {
    $('book-dm').querySelector('a').href = S.socials.Instagram;
    $('book-dm').hidden = false;
  }

  // The cup icon shakes each time its section comes into view, or on hover
  const seenOnScreen = (el, run, amount) => {
    if (window.IntersectionObserver) new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) run(); }), { threshold: amount }).observe(el);
  };
  const cup = document.querySelector('.pouch .icon');
  const shake = () => cup.classList.add('shake');
  cup.addEventListener('animationend', () => cup.classList.remove('shake'));
  $('pouch').addEventListener('mouseenter', shake);
  seenOnScreen(cup, shake, 1);

  // The bike: wheels roll and the umbrella turns on hover, on tap, and briefly when it comes into view
  const bike = document.querySelector('.find > svg');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const wheels = [...bike.querySelectorAll('.wheel')].map((el) => ({ el, at: el.dataset.at, size: el.dataset.at === '260 597' ? 1 : 2 }));
    const canopy = bike.querySelector('.canopy');
    const ribs = bike.querySelector('.ribs');
    const n = (v) => v.toFixed(1);
    let roll = 0, turn = 0, speed = 0, hover = false, until = 0, last = 0, frame = 0;
    const draw = () => {
      wheels.forEach((w) => w.el.setAttribute('transform', 'rotate(' + n(roll * w.size) + ' ' + w.at + ')'));
      // Twelve ribs around a circle seen from the side; only the front ones show.
      const xs = [];
      for (let k = 0; k < 12; k++) {
        const a = (15 + k * 30 + turn) * Math.PI / 180;
        if (Math.sin(a) > 0) xs.push(798.5 + 278 * Math.cos(a));
      }
      xs.sort((a, b) => b - a);
      let edge = 'M520 132C600 105 740 60 793 32C850 58 1000 108 1077 128V152', x = 1077;
      [...xs, 520].forEach((to) => {
        const wide = x - to, dip = 17 * Math.min(1, wide / 70);
        edge += 'C' + n(x - wide * .27) + ' ' + n(152 + dip) + ' ' + n(to + wide * .27) + ' ' + n(152 + dip) + ' ' + n(to) + ' 152';
        x = to;
      });
      canopy.setAttribute('d', edge + 'Z');
      ribs.setAttribute('d', xs.map((to) => 'M793 32C' + n(793 + (to - 793) * .5) + ' 67 ' + n(793 + (to - 793) * .88) + ' 110 ' + n(to) + ' 152').join(''));
    };
    const step = (t) => {
      const dt = Math.min(.05, (t - last) / 1000);
      last = t;
      const going = hover || t < until;
      speed += ((going ? 1 : 0) - speed) * Math.min(1, dt * 3);
      roll = (roll + 110 * speed * dt) % 360;
      turn = (turn + 40 * speed * dt) % 30;
      draw();
      frame = going || speed > .01 ? requestAnimationFrame(step) : 0;
    };
    const go = (ms) => {
      until = Math.max(until, performance.now() + ms);
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
    };
    bike.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = true; go(0); } });
    bike.addEventListener('pointerleave', () => { hover = false; });
    bike.addEventListener('click', () => go(3500));
    seenOnScreen(bike, () => go(2500), 0.6);
  }
}

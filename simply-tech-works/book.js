// Booking page. Uses the booking server when STW_BOOKING_API is set. Until then, requests go by email.
const $ = (id) => document.getElementById(id);
const API = (window.STW_BOOKING_API || '').replace(/\/+$/, '');
const query = new URLSearchParams(location.search);
const LIVE = API !== '' && !(query.get('test') && window.STW_TEST_API);
const names = ['Service', 'Location and time', 'Contact', 'Review'];
const form = $('form'), sel = $('service');

const localDay = (d) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const money = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const weekday = (date) => DAYS[new Date(date + 'T12:00:00').getDay()];

async function server(path, body) {
  let res;
  try {
    res = await fetch(API + path, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw new Error("We couldn't reach the booking system. Check your connection and try again."); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Please try again.'), { status: res.status });
  return data;
}

// The owner's private test link (?test=CODE) books straight onto Google Calendar, with no payment.
const TEST_CODE = query.get('test') || '';
const TEST = TEST_CODE !== '' && !!window.STW_TEST_API;
async function testCalendar(action, values) {
  let data;
  try {
    // Plain text keeps this a simple request, which Google Apps Script needs.
    const res = await (action === 'book'
      ? fetch(window.STW_TEST_API, { method: 'POST', body: JSON.stringify({ ...values, action, code: TEST_CODE }) })
      : fetch(window.STW_TEST_API + '?' + new URLSearchParams({ ...values, action, code: TEST_CODE })));
    data = await res.json();
  } catch { throw new Error("We couldn't reach the test calendar. Check that the script is deployed for anyone to use."); }
  if (data.error) throw Object.assign(new Error(data.error), { status: data.status });
  return data;
}

// With no booking server, customers send their request by email.
const EMAIL = 'simplytechserviceworks@gmail.com';
const byEmail = {
  load() {
    const from = localDay(new Date(Date.now() + 864e5));
    const list = [['tv-mounting', 'TV mounting only'], ['tv-mounting-setup', 'TV mounting + TV setup'], ['printer', 'Printer setup'], ['computer', 'Computer setup or help'], ['wifi', 'Wi-Fi & internet help'], ['smart-home', 'Smart device setup'], ['lessons', 'Technology lessons'], ['not-sure', "Diagnostic visit (I'm not sure)"], ['cable-power', 'Cable & power relocation'], ['digital-signage', 'Digital menus & signage'], ['commercial-audio', 'Commercial audio & creative displays'], ['projection-mapping', 'Projection mapping'], ['software', 'Custom software']];
    return {
      zips: ['46901', '46902'], regular: { from, to: '', days: ['Sun', 'Mon'] }, emergency: { from: localDay(new Date()), to: '', days: ['Tue', 'Wed', 'Thu', 'Fri'], extra: 100 },
      services: list.map(([id, name]) => ({ id, name, price: STW.prices[id], quote: STW.prices[id] === undefined })),
    };
  },
  times: () => (emergency() ? ['6:00 PM', '7:00 PM', '8:00 PM'] : ['9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM']).map((t) => ({ start: t, label: t })),
};

let info, step = 1, timesFor = '', pending = false;
const service = () => info.services.find((s) => s.id === sel.value);
const emergency = () => $('visit').value === '1';
const when = () => emergency() ? info.emergency : info.regular;
const total = () => service().price + (emergency() ? info.emergency.extra : 0);

function priceText(s) {
  if (!s) return 'Choose a service to see its price.';
  if (s.quote) return "Custom services start at $99.99. Email us what you have in mind, and we'll reply with a price.";
  if (s.price === 0) return 'Free';
  return money(s.price) + ', including the $99 trip charge';
}

function pickService() {
  $('serviceChoices').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.service === sel.value)));
  $('earlyPrice').textContent = priceText(service());
  $('quoteLink').hidden = !service()?.quote;
  $('next').hidden = !!service()?.quote;
}

async function updateTimes() {
  const date = $('date').value, time = $('time'), wanted = time.value, key = sel.value + date + emergency();
  timesFor = key;
  time.replaceChildren(new Option('Choose a date first', ''));
  const { from, to, days } = when();
  $('date').min = from;
  $('date').max = to;
  if (date && !days.includes(weekday(date))) {
    $('availability').textContent = emergency() ? 'Emergency visits are Tuesday to Friday evenings.' : 'Regular visits are on Sundays and Mondays. Please pick one of those days.';
    return;
  }
  if (!date || date < from || (to && date > to)) {
    $('availability').textContent = date ? "That date can't be booked. Please choose another." : '';
    return;
  }
  $('availability').textContent = 'Checking open times…';
  let times;
  try {
    times = TEST ? (await testCalendar('times', { service: sel.value, date, emergency: emergency() ? '1' : '' })).times
      : LIVE ? (await server(`/api/times?service=${encodeURIComponent(sel.value)}&date=${date}${emergency() ? '&emergency=1' : ''}`)).times : byEmail.times();
  } catch (err) {
    if (timesFor === key) $('availability').textContent = err.message;
    return;
  }
  if (timesFor !== key) return; // they changed the date while we were asking
  time.replaceChildren(new Option(times.length ? 'Choose a time' : 'No open times', ''), ...times.map((t) => new Option(t.label, t.start)));
  if (times.some((t) => String(t.start) === wanted)) time.value = wanted;
  $('availability').textContent = !times.length ? 'Nothing open that day. Please try another date.' : LIVE || TEST ? '' : 'We will confirm if this time is open.';
}

function show() {
  for (let i = 1; i <= 4; i++) { $('s' + i).hidden = i !== step; $('s' + i).disabled = i !== step; }
  $('progress').textContent = 'Step ' + step + ' of 4: ' + names[step - 1];
  document.querySelectorAll('.meter span').forEach((x, i) => x.classList.toggle('active', i < step));
  $('back').hidden = step === 1;
  $('next').textContent = step < 3 ? 'Continue' : step === 3 ? 'Review' : payLabel();
  $('quoteLink').hidden = true;
  if (step === 1) pickService(); else $('next').hidden = false;
  if (step === 2) updateTimes();
  if (step === 4) {
    const day = new Date($('date').value + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    $('consent').checked = false;
    $('review').textContent = [
      'Service: ' + service().name,
      ...(emergency() ? ['Emergency evening visit: not guaranteed'] : []),
      'When: ' + day + ' at ' + $('time').selectedOptions[0].text,
      'Address: ' + $('address').value + ', ' + $('city').value + ', IN ' + $('zip').value,
      'Name: ' + $('name').value, 'Phone: ' + $('phone').value,
      'Email: ' + ($('email').value || 'Not provided'), 'Notes: ' + ($('details').value || 'None'),
    ].join('\n');
    $('estimate').textContent = (TEST ? 'Price (test, not charged): ' : !LIVE ? 'Price: ' : emergency() ? 'Held on your card, not charged yet: ' : 'Total due now: ') + money(total());
    $('breakdown').textContent = service().price === 0 ? '' : 'Trip charge $99' + (service().price > 99 ? ' + service ' + money(service().price - 99) : '') + (emergency() ? ' + emergency visit ' + money(info.emergency.extra) : '');
    if (LIVE) $('policyNote').querySelector('span').textContent = emergency() ? 'We hold this amount on your card and charge it only if we accept.' : 'You pay now to reserve your time.';
  }
  $('s' + step).querySelector('input,select,[tabindex]').focus();
}

const payLabel = () => TEST ? 'Put it on the calendar' : !LIVE ? 'Write my request' : emergency() ? 'Request visit and hold card' : 'Continue to payment';

function go(n) { step = n; $('requestError').textContent = ''; show(); }

function finish(heading, lines, again) {
  form.hidden = true;
  for (const el of [$('progress'), $('intro'), $('guestNote'), $('fillSample'), document.querySelector('.meter'), document.querySelector('.booking h2')]) el.hidden = true;
  $('done').hidden = false;
  $('doneTitle').textContent = heading;
  $('summary').replaceChildren(...lines.map((t) => Object.assign(document.createElement('p'), { textContent: t })));
  $('again').textContent = again;
  $('again').focus();
}

function writeEmail() {
  const subject = 'Appointment request: ' + service().name;
  const body = $('review').textContent + '\nPrice: ' + money(total()) + '\nI have read and agree to the Terms and Conditions.';
  $('message').value = body;
  $('openEmail').href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  $('copyMessage').onclick = async () => {
    try { await navigator.clipboard.writeText(body); $('copied').textContent = 'Copied. Paste it into an email to ' + EMAIL; } catch { $('message').select(); }
  };
  finish('One more step: send your request', ['Your request is not sent yet. Send the message below to ' + EMAIL + '.', 'We reply to confirm the time and payment. Your visit is booked once we confirm.'], 'Start again');
  $('sendBox').hidden = false;
  $('openEmail').focus();
}

const details = () => {
  const value = (id) => $(id).value;
  return {
    service: sel.value, emergency: emergency(), date: value('date'), start: Number(value('time')), name: value('name'), phone: value('phone'), email: value('email'),
    address: value('address'), city: value('city'), zip: value('zip'), notes: value('details'), agreed: $('consent').checked,
  };
};

async function pay() {
  pending = true;
  $('next').disabled = true;
  $('next').textContent = 'Reserving your time…';
  try {
    if (TEST) {
      const b = await testCalendar('book', details());
      finish('Test booking added to your calendar', [b.service + ', ' + b.when, 'No payment was taken. Check Google Calendar.'], 'Make another test booking');
      return;
    }
    const { pay: url } = await server('/api/bookings', details());
    location.href = url;
  } catch (err) {
    if (err.status === 409) { $('time').value = ''; go(2); } else $('next').textContent = payLabel();
    $('requestError').textContent = err.message;
    pending = false;
    $('next').disabled = false;
  }
}

form.onsubmit = (e) => {
  e.preventDefault();
  if (pending) return;
  $('requestError').textContent = '';
  for (const field of $('s' + step).querySelectorAll('input[required],select[required]')) {
    if (field.type !== 'checkbox' && !field.value.trim()) {
      field.setCustomValidity('Please enter a value.');
      field.addEventListener('input', () => field.setCustomValidity(''), { once: true });
      field.reportValidity();
      return;
    }
  }
  if (step === 2 && !info.zips.includes($('zip').value)) {
    $('requestError').textContent = `Sorry, we don't cover ZIP code ${$('zip').value} yet.`;
    return;
  }
  if (step < 4) go(step + 1); else if (LIVE || TEST) pay(); else writeEmail();
};

async function showResult(id) {
  form.hidden = true;
  $('progress').textContent = 'Confirming your payment…';
  let b;
  for (let i = 0; i < 5; i++) {
    b = await server('/api/bookings/' + encodeURIComponent(id));
    if (b.status !== 'held') break;
    await new Promise((r) => setTimeout(r, 2000));
  }
  const line = b.service + ', ' + b.when;
  if (b.status === 'paid' || b.status === 'scheduled') finish("You're booked!", [line, money(b.price) + ' paid.', ...(info.test ? ['Test mode: no real money was taken.'] : [])], 'Book another visit');
  else if (b.status === 'requested') finish('Request sent. This visit is not confirmed yet.', [line, `We're holding ${money(b.price)} on your card. You haven't been charged.`, "We'll call to tell you if we can make it. If we can't, the hold is dropped."], 'Back to booking');
  else if (b.status === 'declined') finish("We couldn't take this emergency visit", [line, 'You were not charged, and the hold on your card was dropped.'], 'Book a regular visit');
  else if (b.status === 'cancelled') finish('This appointment was cancelled', [line, 'Your payment was refunded.'], 'Book a new visit');
  else if (b.status === 'held') finish("We're still waiting for your payment", [line, 'Refresh this page in a minute. Please do not pay twice.'], 'Start over');
  else finish("This booking wasn't completed", [line, 'No payment was taken, and the time is open again.'], 'Choose a new time');
}

async function start() {
  $('again').onclick = () => { location.href = 'book.html' + (TEST ? '?test=' + encodeURIComponent(TEST_CODE) : ''); };
  if (LIVE) {
    for (const el of document.querySelectorAll('[data-live]')) el.textContent = el.dataset.live;
    $('policyNote').innerHTML = '<span></span> All visits are final, with no free return or redo visits. We are not liable for damage to property, equipment or data, as far as the law allows. If you miss your visit, the $99 trip charge is not refunded. Please read the <a href="terms.html" target="_blank">Terms and Conditions</a>.';
  }
  try {
    info = TEST ? await testCalendar('services', {}) : LIVE ? await server('/api/services') : byEmail.load();
    if (TEST) {
      $('banner').hidden = $('fillSample').hidden = false;
      $('banner').textContent = 'Private test: this adds a real event to your Google Calendar. No payment is taken.';
      $('intro').textContent = 'Times come from your own calendar.';
    }
    if (LIVE) {
      $('banner').hidden = !info.test;
      $('banner').textContent = 'Test mode: pay with card 4242 4242 4242 4242, any future date and any CVC. No real money is taken.';
      $('fillSample').hidden = !info.test;
      if (query.get('booking')) return await showResult(query.get('booking'));
      if (query.get('cancelled')) {
        await server(`/api/bookings/${encodeURIComponent(query.get('cancelled'))}/cancel`, {}).catch(() => {});
        history.replaceState(null, '', 'book.html');
        $('requestError').textContent = 'Payment was cancelled and nothing was charged. You can book again below.';
      }
    }
  } catch (err) {
    form.hidden = true;
    $('progress').textContent = err.message;
    return;
  }

  sel.add(new Option('Choose a service', ''));
  for (const s of info.services) {
    sel.add(new Option(s.name, s.id));
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'choice-button', textContent: s.name });
    b.dataset.service = s.id;
    b.onclick = () => { sel.value = s.id; pickService(); };
    $('serviceChoices').append(b);
  }
  if (info.services.some((s) => s.id === query.get('service'))) sel.value = query.get('service');
  if (query.get('membership') === '1') {
    $('s1').prepend(Object.assign(document.createElement('p'), { className: 'notice', textContent: 'Annual membership is not on sale online yet. Visits booked here are at the standard price.' }));
  }
  $('visit').addEventListener('change', () => { $('visitNote').hidden = !emergency(); updateTimes(); });
  sel.addEventListener('change', pickService);
  $('date').addEventListener('change', updateTimes);
  $('back').onclick = () => go(step - 1);
  $('editService').onclick = () => go(1);
  $('editTime').onclick = () => go(2);
  $('editContact').onclick = () => go(3);
  $('fillSample').onclick = () => {
    const sample = { address: '123 Example Street', zip: '46901', city: 'Kokomo', name: 'Alex Example', phone: '555-010-1234', email: 'alex@example.com' };
    for (const [k, v] of Object.entries(sample)) $(k).value = v;
    const { from, days } = when();
    const d = new Date(from + 'T12:00:00');
    do d.setDate(d.getDate() + 1); while (!days.includes(DAYS[d.getDay()]));
    $('date').value = localDay(d);
    if (!sel.value || service().quote) sel.value = 'wifi';
    pickService();
    if (step === 2) updateTimes();
  };
  pickService();
  $('progress').textContent = 'Step 1 of 4: Service';
}
// Coming back with the browser's Back button from the payment page.
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
start();

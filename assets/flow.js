// The product's carousels ("Explore your options", the loan offers): the two arrow buttons slide the row, one card at a time, and a finger can drag it
// on a phone. An arrow that was recorded as a step of the demo (data-replay-next) stays that step.
(function () {
  var parts = function (c) { return { c: c, track: c.querySelector('[class*="CarouselTrack"], [class*="CarouselMotionTrack"]'), view: c.querySelector('[class*="CarouselViewport"]') }; };
  var at = function (p) { var m = /translate3d\((-?[\d.]+)px/.exec(p.track.style.transform || ''); return m ? -Number(m[1]) : 0; };
  var move = function (p, x, how) {
    var end = Math.max(0, p.track.scrollWidth - p.view.clientWidth); x = Math.min(end, Math.max(0, x)); p.track.style.transition = how === 'drag' ? 'none' : 'transform .3s ease'; p.track.style.transform = 'translate3d(' + -x + 'px, 0px, 0px)';
    p.track.querySelectorAll('[aria-roledescription="slide"]').forEach(function (s) { if (s.style.opacity === '0') { s.style.opacity = '1'; s.style.transform = 'none'; } });
    [['Previous', x < 1], ['Next', x > end - 1]].forEach(function (b) { var e = p.c.querySelector('button[aria-label^="' + b[0] + '"]'); if (e) e.disabled = b[1]; });
  };
  var step = function (p) { var s = p.track.querySelectorAll('[aria-roledescription="slide"]'); return s.length > 1 ? s[1].offsetLeft - s[0].offsetLeft : p.view.clientWidth; };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[aria-roledescription="carousel"] button[aria-label$=" slide"]'); if (!b || b.hasAttribute('data-replay-next')) return;
    var p = parts(b.closest('[aria-roledescription="carousel"]')); if (!p.track || !p.view) return; e.preventDefault(); e.stopImmediatePropagation(); var w = step(p); move(p, (Math.round(at(p) / w) + (/^Prev/.test(b.getAttribute('aria-label')) ? -1 : 1)) * w);
  }, true);
  var drag = null;
  document.addEventListener('touchstart', function (e) { var c = e.target.closest && e.target.closest('[aria-roledescription="carousel"]'), p = c && parts(c); drag = p && p.track && p.view && p.view.contains(e.target) ? { p: p, x: e.touches[0].clientX, from: at(p) } : null; }, { passive: true });
  document.addEventListener('touchmove', function (e) { if (drag) move(drag.p, drag.from + drag.x - e.touches[0].clientX, 'drag'); }, { passive: true });
  document.addEventListener('touchend', function () { if (!drag) return; var w = step(drag.p), x = at(drag.p), d = x - drag.from; if (Math.abs(d) > 5) move(drag.p, (d > 0 ? Math.ceil(x / w - .15) : Math.floor(x / w + .15)) * w); drag = null; });
})();
// Runs every frozen screen: buttons, tabs, typed amounts, chosen terms, dates and keys. No server calls.
(function () {
  var D = window.DEMO, R = window.REPLAY, KEY = 'lending-' + D.key;
  // HAL collects papers for online applications only. A loan staff started has its own staff side, where they collect the papers at the desk (D.branch): it takes the place of the other one, and HAL is gone.
  var desk = D.branch && (function () { if (R.branch || R.lane === 'intake') return true; if (!/^(desktop|phone)$/.test(R.lane) || R.name === D.lanes[R.lane][0].name) return false; try { return (JSON.parse(sessionStorage.getItem(KEY)) || {}).born === 'staff'; } catch (e) { return false; } })();
  if (desk) { D.lanes.staff = D.branch.lane; D.sides = D.branch.sides; D.day.staff = D.branch.day; D.minute.staff = D.branch.minute; delete D.lanes.hal; }
  var P = D.person, REC = D.rec, L = D.lanes[R.lane];
  var top = null; try { if (window.parent !== window && window.parent.REPLAY_SCREEN) top = window.parent; } catch (e) { /* other origin */ }
  var load = function () { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  var st = load(); st.f = st.f || {}; st.pos = st.pos || {}; st.t0 = st.t0 || Date.now();
  var save = function () { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode */ } };
  var idx = L.findIndex(function (s) { return s.name === R.name; }), side = idx < 0, finale = R.name === 'recommendations', profile = /^profile-/.test(R.name); if (!side && !finale) st.pos[R.lane] = idx; var pos = profile ? L.length - 1 : side ? st.pos[R.lane] || 0 : idx, me = side ? null : L[idx], cur = L[pos];
  var $ = function (q, r) { return Array.prototype.slice.call((r || document).querySelectorAll(q)); }, text = function (e) { return (e.textContent || '').replace(/\s+/g, ' ').trim(); };
  var how = st.how; st.how = ''; var leaving = false;
  var go = function (file, by) { if (!file || leaving) return; leaving = true; st.how = by || 'click'; st.from = R.url; st.y = window.scrollY; save(); location.href = new URL(file, location.href).href; };
  var STAFF = desk ? '../branch/' : '../staff/', online = function () { var v = st.view || 'desktop'; if (top && top.REPLAY_VIEW) v = top.REPLAY_VIEW(); return '../' + v + '/'; };
  // Where the application began: online, or in the branch portal by staff (the intake lane). Set on the first screen, kept to the end.
  var INTAKE = '../intake/', intake = R.lane === 'intake'; if (intake) st.born = 'staff'; else if (R.branch) st.born = 'staff'; else if (/^(desktop|phone)$/.test(R.lane) && (idx === 0 || !st.born) || D.branch && !desk) st.born = 'online'; var byStaff = st.born === 'staff' && !!D.lanes.intake; if (R.lane === 'staff' || R.name === 'sent') st.sent = 1; if (idx === 0 && /^(intake|desktop|phone)$/.test(R.lane)) { st.sent = 0; st.last = null; } if (!/^(desktop|phone)$/.test(R.lane)) st.last = '../' + location.pathname.split('/').slice(-2).join('/');
  var OPENED = D.lanes.staff.filter(function (s) { return s.name === 'opened'; })[0] || D.lanes.staff[0];
  // The order of the lanes: online application or staff intake, HAL (where it collects documents), branch portal.
  var HAL = '../hal/', viewLane = /^(desktop|phone)$/.test(R.lane), REC_PAGE = D.lanes.staff[D.lanes.staff.length - 1], after = function () { return (viewLane || intake) && D.lanes.hal ? HAL + D.lanes.hal[0].file : STAFF + (byStaff ? OPENED : D.lanes.staff[0]).file; };

  var leaf = function (root, rx) { var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n; while ((n = w.nextNode())) if (rx.test(n.nodeValue)) return n; };

  // ---- Figures: everything that follows from the amount, term and rate ----
  var pmt = function (a, r, n) { r /= 12; return a * r / (1 - Math.pow(1 + r, -n)); }, cents = function (x) { return Math.round(x * 100) / 100; };
  var usd = function (x, d) { return '$' + Number(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); }, pct = function (x) { return (x * 100).toFixed(2) + '%'; };
  // Protection: payment protection costs so much per $1,000 a month, GAP and mechanical breakdown have one price each (server/protection.mjs). In all, a month, a day.
  var cover = function (a, n) { var o = []; [0.48, 0.81, 1.89].forEach(function (k) { var m = cents(a / 1000 * k); o.push(usd(cents(m * n), 2), usd(m, 2), usd(m / 30, 2)); }); [599, 649, 2070, 1850, 1640].forEach(function (c) { o.push(usd(cents(c / n), 2), usd(cents(c / n) / 30, 2)); }); return o; };
  var figures = function (a, n, r) { var p = cents(pmt(a, r, n)), up = Math.ceil(p), tot = cents(p * n), b = P.debt + P.housing - (P.paid || 0), after = b + up, yr = P.income * 12, own = cents(({ gap: 599, 'mbp-easy': 2070 }[D.protect] || 0) / n) || cents(a / 1000 * ({ 'life': 0.48, 'life-disability': 0.81, 'life-disability-job': 1.89 }[D.protect] || 0));
    return [usd(a, 0), usd(a, 2), usd(p, 2), usd(up, 2), usd(tot, 2), usd(cents(tot - a), 2), usd(P.owed + a, 0), usd(P.unsecured + a, 0), usd(after, 0), usd(P.income - after, 0), pct(after / P.income), pct(up / P.income), pct((P.unsecured + a) / yr), n + 'mo', n + ' months', pct(r), usd(up * n, 2), usd(up * n - a, 2), /* the income that still works, in the note on what to check (server/reasons.mjs) */usd(Math.ceil(after / 0.5), 0)].concat(cover(a, n), P.balance ? [usd(P.balance + a, 2), usd(P.checking + a, 2), usd(p + own, 2), usd(up + own, 2)] : []); };
  var changed = REC.amount && (st.amount && st.amount !== REC.amount || st.months && st.months !== REC.months);
  var amount = function () { return st.amount || REC.amount; }, months = function () { return st.months || REC.months; }, rate = function () { return st.apr || REC.apr; };
  var addMonths = function (d, n) { var x = new Date(d.getFullYear(), d.getMonth() + n, 1), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(d.getDate(), last)); return x; };
  var day0 = (function () { var a = D.day[R.lane].split('-'); return new Date(+a[0], a[1] - 1, +a[2]); })(), today = (function () { var n = new Date(st.t0); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); })();
  var MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), two = function (n) { return (n < 10 ? '0' : '') + n; };
  // Dates near the recording day move to today; first payment and maturity are counted again from today.
  var move = function (d) { var off = Math.round((d - day0) / 864e5); if (Math.abs(off) <= 12) return new Date(today.getFullYear(), today.getMonth(), today.getDate() + off); if (off > 12 && !P.fixedDates) { var k = (d.getFullYear() - day0.getFullYear()) * 12 + d.getMonth() - day0.getMonth(); if (addMonths(day0, k).getTime() === d.getTime()) return addMonths(today, changed && !countered && k === REC.months ? months() : k); } return null; };
  var dates = function (s) { return s.replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})\b/g, function (m, a, b, y) { var d = move(new Date(y.length === 2 ? 2000 + +y : +y, a - 1, +b)); return d ? two(d.getMonth() + 1) + '/' + two(d.getDate()) + '/' + (y.length === 2 ? String(d.getFullYear()).slice(2) : d.getFullYear()) : m; })
    .replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2}), (\d{4})/g, function (m, a, b, y) { var d = move(new Date(+y, MON.indexOf(a), +b)); return d ? MON[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() : m; })
    .replace(/\b(\d{1,2}):(\d\d)( ?)(AM|PM|am|pm)\b/g, function (m, h, n, sp, ap) { var low = ap === ap.toLowerCase(), at = (h % 12 + (/p/i.test(ap) ? 12 : 0)) * 60 + +n - D.minute[R.lane], now = new Date(st.t0), t = ((now.getHours() * 60 + now.getMinutes() + at) % 1440 + 1440) % 1440, H = Math.floor(t / 60); ap = H < 12 ? 'AM' : 'PM'; return (H % 12 || 12) + ':' + two(t % 60) + sp + (low ? ap.toLowerCase() : ap); })
    // How long somebody has been a member, and the month a year ago, count from today.
    .replace(/Member since ([A-Z][a-z]{2}) (\d{4}) · (?:\d+ yrs? )?\d+ mos?/, function (x, m, y) { var k = (today.getFullYear() - y) * 12 + today.getMonth() - MON.indexOf(m), a = Math.floor(k / 12), n = function (v, w) { return v + ' ' + w + (v === 1 ? '' : 's'); }; return 'Member since ' + m + ' ' + y + ' · ' + (a ? n(a, 'yr') + ' ' : '') + n(k % 12, 'mo'); })
    .replace(/Prior loan position · [A-Z][a-z]{2} \d{4}/, function () { return 'Prior loan position · ' + MON[today.getMonth()] + ' ' + (today.getFullYear() - 1); }); };
  // Once a counteroffer is on the table, its own term and rate stand; only the requested amount still follows what was typed.
  var countered = D.counter && R.lane === 'staff' && (side ? cur.phase !== 'opened' : idx >= L.findIndex(function (s) { return s.name === 'counter-offer'; }));
  var full = {}, asked = REC.amount && usd(cents(pmt(REC.amount, REC.apr, REC.months)), 2);
  var swaps = (function () { var o = {}; var paying = R.lane === 'intake' && /^debts/.test(R.name); if (R.lane !== 'staff' && !paying && !/^(status|sent|join|join-ask|protection.*|review|sign(-\w+)?|online-banking|wallet)$/.test(R.name)) return o; if (changed) { var a = figures(REC.amount, REC.months, REC.apr), b = figures(amount(), months(), rate()); if (/^protection/.test(R.name)) { a = cover(REC.amount, REC.months); b = cover(amount(), months()); } a.forEach(function (x, i) { if (countered && i > 1) { if (x !== b[i]) full[x] = b[i]; return; } if (x !== b[i] && !(x in o)) o[x] = b[i]; }); } /* the list of terms to choose from stays as it is */ if (paying && /offer/.test(R.name)) { var mo = REC.months + 'mo'; o = o[mo] ? (function () { var x = {}; x[mo] = o[mo]; return x; })() : {}; } if (st.purpose && REC.purpose && st.purpose !== REC.purpose) o[REC.purpose] = st.purpose; return o; })();
  var esc = function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }, list = Object.keys(swaps).sort(function (a, b) { return b.length - a.length; }), RX = list.length ? new RegExp('(^|[^\\d,.$\\w])(' + list.map(esc).join('|') + ')(?![\\d\\w]|[,.]\\d)', 'g') : null;
  var rewrite = function (s) { s = dates(s); return RX ? s.replace(RX, function (m, a, b) { return a + swaps[b]; }) : s; };
  (function () { var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.parentNode.nodeName === 'SCRIPT' ? 2 : 1; } }), n, part = function (n) { for (var e = n.parentNode, i = 0; e && i < 7; i++, e = e.parentNode) { var t = e.textContent; if (t.length > 160) return 0; if (t.indexOf(asked) >= 0) return 1; } return 0; }, own = []; if (countered && changed) { var w0 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), q; while ((q = w0.nextNode())) if (q.parentNode.nodeName !== 'SCRIPT' && /\d/.test(q.nodeValue) && part(q)) own.push(q); var fl = Object.keys(full).sort(function (a, b) { return b.length - a.length; }), FX = new RegExp('(^|[^\\d,.$\\w])(' + fl.map(esc).join('|') + ')(?![\\d\\w]|[,.]\\d)', 'g'); own.forEach(function (n) { n.nodeValue = n.nodeValue.replace(FX, function (m, a, b) { return a + full[b]; }); }); } while ((n = w.nextNode())) if (/\d|[A-Z]/.test(n.nodeValue)) { var v = rewrite(n.nodeValue); if (countered && changed && v.trim() === REC.months + 'mo' && n.parentNode.closest('[data-testid=label-value-pair-comparison-value-container]')) v = months() + 'mo'; if (v !== n.nodeValue) n.nodeValue = v; }
    if (R.lane === 'staff') $('input[value]').forEach(function (e) { var v = rewrite(e.value); if (v !== e.value) e.value = v; }); })();

  if (changed && !countered && R.lane === 'staff') $('[data-testid=label-value-pair-form-field]').forEach(function (e) { if (/^number of payments/i.test(text(e))) { var n = leaf(e, new RegExp('^\\s*' + REC.months + '\\s*$')); if (n) n.nodeValue = months(); } });

  // Share of auto debt held here follows the amount typed online.
  $('[data-share], [data-share-bar]').forEach(function (e) { var out = +(e.dataset.share || e.dataset.shareBar), v = Math.round(amount() / (amount() + out) * 100) + '%'; if (e.dataset.share) e.textContent = v + ' with us'; else e.style.width = v; });

  // ---- Loan amount and terms (online) ----
  // A loan moved here keeps its balance; its offer cards are a choice of term, each with its own button.
  var moves = REC.fixed && viewLane ? $('[data-testid=offer-item]').map(function (e) { var t = text(e); return { el: e, n: +(t.match(/(\d+) mo/) || [])[1], r: +(t.match(/([\d.]+)%/) || [])[1] / 100 }; }) : [];
  var amt = document.querySelector('input[name="loan.amount"], input#amount, input[name=amount]'), parse = function (s) { return +String(s).replace(/[^\d.]/g, '') || 0; };
  var cardOf = function (e) { while (e && e !== document.body) { var t = text(e); if ((intake ? /monthly payment|\$[\d,.]+ ?\/ ?month/i : /\$[\d,.]+ ?\/ ?month/i).test(t) && /\d+ months/.test(t)) return (t.match(/\d+ months/g) || []).length === 1 ? e : null; e = e.parentElement; } return null; };
  var terms = R.lane === 'staff' ? [] : $('*').filter(function (e) { return !e.children.length && /^\d+ months$/.test(text(e)); }).map(function (e) { var c = cardOf(e); while (c && c.parentElement && cardOf(c.parentElement) === c.parentElement) c = c.parentElement; return c && { el: c, n: parseInt(text(e), 10), r: parse((text(c).match(/([\d.]+)%/) || [])[1]) / 100 }; }).filter(function (t) { return t && (!REC.fixed || REC.terms.indexOf(t.n) >= 0); });
  var reprice = function () { var a = amount(); if (!a) return; terms.forEach(function (t) { var n = leaf(t.el, /\$[\d,]+/); if (n) n.nodeValue = n.nodeValue.replace(/\$[\d,]+(\.\d+)?/, function () { var m = pmt(a, t.r, t.n); return intake ? usd(Math.ceil(m), 0) : usd(cents(m), 2); }); }); };
  // Buying a car is one form: the payment of the term picked stands under it.
  if (viewLane && R.name === 'loan-picked') { var rowsOnly = reprice; reprice = function () { rowsOnly(); var l = leaf(document.body, /^\s*Monthly payment\s*$/), b = l && l.parentElement; while (b && !/\$[\d,]+\.\d\d/.test(b.textContent)) b = b.parentElement; var n = b && leaf(b, /\$[\d,]+\.\d\d/); if (n && amount()) n.nodeValue = usd(cents(pmt(amount(), REC.apr, REC.months)), 2); }; }
  var thumb = document.querySelector('[role=slider]'), slide = function () { if (!thumb) return; var lo = +thumb.getAttribute('aria-valuemin'), hi = +thumb.getAttribute('aria-valuemax'), p = Math.min(1, Math.max(0, (amount() - lo) / (hi - lo))); thumb.parentElement.style.left = 'calc(' + p * 100 + '% + ' + (0.5 - p) * 24 + 'px)'; var bar = document.querySelector('[class*="Sliderstyled__Range"]'); if (bar) bar.style.right = (1 - p) * 100 + '%'; };
  var setAmount = function (a, typing) { st.amount = a; save(); if (amt) amt.value = a ? a.toLocaleString('en-US').replace(/^/, amt.dataset.d ? '$' : '') : ''; if (a) { reprice(); slide(); } };
  // Two options trade looks: the recorded choice hands its highlight to the one picked.
  var trade = function (a, b) { if (!a || !b || a === b) return; ['class', 'style', 'data-state', 'aria-checked', 'tabindex'].forEach(function (k) { var x = a.getAttribute(k), y = b.getAttribute(k); y === null ? a.removeAttribute(k) : a.setAttribute(k, y); x === null ? b.removeAttribute(k) : b.setAttribute(k, x); });
    if (/^(svg|SVG)$/.test(a.tagName) || a.dataset.testid === 'selectable-list-control') { var h = a.innerHTML; a.innerHTML = b.innerHTML; b.innerHTML = h; return; } if (a.tagName === 'INPUT') { var c = a.checked; a.checked = b.checked; b.checked = c; } for (var i = 0; i < Math.min(a.children.length, b.children.length); i++) trade(a.children[i], b.children[i]); };
  var shown = REC.months, mark = function (n) { var a = terms.filter(function (t) { return t.n === shown; })[0], b = terms.filter(function (t) { return t.n === n; })[0]; if (a && b) { trade(a.el, b.el); shown = n; } };
  // The picked copy of this very page: the branch has two pages of terms when debts are paid off.
  var choices = L.filter(function (s) { return /^(amount|loan|offer|debts-offer)-picked$/.test(s.name); }), picked = choices.filter(function (s) { return L.indexOf(s) > idx; })[0] || choices[0], onPicked = /-picked$/.test(R.name);
  var purposes = REC.purpose && R.lane !== 'staff' && /^(purpose|why)/.test(R.name) ? $(intake ? '[data-testid=selectable-list-item], [role=radio], label' : '[role=radio]').filter(function (e) { return /^(Vacation|Medical|Home improvement|Major purchase|Moving expenses|Other)$/.test(text(e)); }) : [], shownP = REC.purpose, markP = function (t) { var f = function (x) { return purposes.filter(function (e) { return text(e) === x; })[0]; }; if (f(t)) { trade(f(shownP), f(t)); shownP = t; } };
  // A car with no savings has its terms in a list, on a page without rates.
  if (REC.rates && R.name === 'refinance' && st.months && st.months !== REC.months) { var lt = leaf(document.body, new RegExp('^\\s*' + REC.months + ' months\\s*$')); if (lt) lt.nodeValue = st.months + ' months'; }
  if (REC.fixed && amt) { amt.readOnly = true; amt = null; }
  if (terms.length || amt) { if (amt && /^\$/.test(amt.value)) amt.dataset.d = 1; if (st.amount && amt && amt.value) setAmount(st.amount); if (onPicked && st.months) mark(st.months); }
  if (/^(purpose|why)-picked$/.test(R.name) && st.purpose) markP(st.purpose);

  // The counteroffer page opens on the requested amount: its other terms are priced from what was typed.
  if (changed && R.name === 'counter-offer') { var ca = document.getElementById('counter-offer-amount'); if (ca) ca.value = amount().toLocaleString('en-US'); $('*').filter(function (e) { return !e.children.length && /^\d+ months$/.test(text(e)); }).forEach(function (e) { var c = cardOf(e), n = c && leaf(c, /\$[\d,]+\.\d\d/), r = c && parse((text(c).match(/([\d.]+)%/) || [])[1]) / 100; while (c && !n && (c = c.parentElement)) n = leaf(c, /\$[\d,]+\.\d\d/); if (n && r) n.nodeValue = n.nodeValue.replace(/\$[\d,]+\.\d\d/, function () { return usd(cents(pmt(amount(), r, parseInt(text(e), 10))), 2); }); }); }

  // ---- Other fields keep what was typed ----
  var fields = $('input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea').filter(function (e) { return e !== amt; });
  fields.forEach(function (e, i) { var v = (st.f[R.name] || {})[i]; if (v != null && R.lane !== 'staff') e.value = v; e.addEventListener('input', function () { (st.f[R.name] = st.f[R.name] || {})[i] = e.value; save(); }); });
  if (amt) amt.addEventListener('input', function () { setAmount(Math.min(parse(amt.value), 250000)); });
  if (thumb) { var root = thumb.closest('[class*="Sliderstyled__Root"]') || thumb.parentElement.parentElement, drag = function (e) { var b = root.getBoundingClientRect(), lo = +thumb.getAttribute('aria-valuemin'), hi = +thumb.getAttribute('aria-valuemax'); setAmount(Math.round((lo + Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * (hi - lo)) / 100) * 100); }; root.style.touchAction = 'none';
    root.addEventListener('pointerdown', function (e) { e.preventDefault(); drag(e); var mv = function (x) { drag(x); }, up = function () { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); }); }

  // ---- Moving on ----
  var quiet = function (s) { return s.auto || s.menu; };
  var forward = function (arrow) { if (side) return go(cur.file, arrow ? 'arrow' : 'click'); var i = idx + 1; if (arrow) while (L[i] && L[i].menu) i++; if (L[i]) return go(L[i].file, arrow ? 'arrow' : 'click'); if (R.lane !== 'staff') go(after(), 'arrow'); };
  var back = function () { if (side) return go(cur.file, 'arrow'); var i = idx - 1; while (L[i] && quiet(L[i])) i--; if (byStaff && R.name === 'opened') i = -1; if (L[i]) return go(L[i].file, 'arrow'); if (R.lane === 'staff' && D.lanes.hal) return go(HAL + D.lanes.hal[D.lanes.hal.length - 1].file, 'arrow'); if (intake) return; if (byStaff && !viewLane) { var k = D.lanes.intake.filter(function (s) { return !quiet(s); }); return go(INTAKE + k[k.length - 1].file, 'arrow'); } if (!viewLane) { var o = D.lanes[online().slice(3, -1)]; go(online() + o[o.length - 1].file, 'arrow'); } };
  var leaveDialog = function () { if (/^preview-/.test(R.name) && st.ret) return go(st.ret); if (side) return go(cur.file); var i = idx; while (i > 0 && L[i].dialog) i--; if (i !== idx) go(L[i].file); };
  var openTab = function (t) { var phase = cur.phase, j = pos + 1; while (L[j] && (L[j].tab === cur.tab || L[j].auto)) j++; if (L[j] && L[j].tab === t && t !== 'queue' && !L[pos].dialog) return go(L[j].file); if (cur.tab === t) return go(cur.file); var f = D.sides[phase + '-' + t]; if (f) go(f); };
  var tabOf = function (u) { if (/\/applications\/loans/.test(u)) return 'queue'; var m = u.match(/\/loans\/application\/[^/]+\/([^?]+)(\?.*)?/); if (!m) return null; if (/tasks|requirements/.test(m[2] || '')) return 'tasks'; if (/history/.test(m[2] || '')) return 'history'; return D.tabs[m[1]] || null; };
  // Another car on the list of loans to refinance opens that car's own refinance, a scenario of its own that no list shows. Once an application is in, its story is told: no jump.
  var toCar = function (t) { if (!D.cars || !/^(offers|offers-more|products)$/.test(R.name)) return false; var b = t.closest('[role=button], button, a, [class*="LoanCardRefreshed-styled__CardItem"]'), x = b ? text(b) : '', c = D.cars.filter(function (c) { return new RegExp(c.rx, 'i').test(x); })[0]; if (!c || leaving) return false;
    var lane = intake ? 'intake' : R.lane, u; try { sessionStorage.setItem('lending-' + c.r, JSON.stringify({ f: {}, pos: {}, t0: Date.now(), born: intake ? 'staff' : 'online', sent: 0, how: 'click', from: '' })); } catch (e) { /* private mode */ }
    leaving = true; if (top) { u = new URL(top.location.href); u.searchParams.set('r', c.r); u.searchParams.set('s', (intake ? '../intake/' : '') + c[lane]); if (!intake) u.searchParams.set('v', lane); u.searchParams.delete('new'); top.location.href = u.href; } else location.href = new URL('../../' + c.r + '/' + lane + '/' + c[lane], location.href).href; return true; };
  document.addEventListener('click', function (e) {
    var t = e.target, link = t.closest('a[href]'); if (t.closest('[data-replay-own]')) return; if (link) e.preventDefault(); if (intake && t.closest('[data-replay-next]')) return forward();
    var jump = t.closest('[data-go]'); if (jump) { var to = jump.getAttribute('data-go'), hit = L.filter(function (s) { return s.name === to; })[0]; return go(hit ? hit.file : to + '.html'); }
    if (/^(offers|offers-more|products)$/.test(R.name) && toCar(t)) return;
    var tab = link && (link.getAttribute('href').match(/\/profile\/(information|applications|offers\/loans|recommendations)/) || [])[1]; if (tab && intake) return; if (tab) return tab === 'recommendations' ? go(REC_PAGE.file) : go(D.sides['profile-' + { information: 'info', applications: 'applications', 'offers/loans': 'offers' }[tab]]); if (R.name === 'profile-applications' && t.closest('tr[aria-roledescription=button]')) return go(L[L.length - 2].file);
    if (link && /\/customer\//.test(link.getAttribute('href')) && L[idx + 1] === REC_PAGE) return forward(); if (t.closest('[role=slider], [class*="Sliderstyled"]')) return;
    var term = terms.filter(function (x) { return x.el.contains(t); })[0]; if (term) { e.preventDefault(); st.months = term.n; st.apr = term.r; save(); return onPicked ? mark(term.n) : picked && go(picked.file); }
    var li = R.name === 'anyway-terms' && t.closest('[role=option]'); if (li && REC.rates) { var ln = parseInt(text(li), 10); if (!REC.rates[ln]) return; st.months = ln; st.apr = REC.rates[ln]; save(); return forward(); }
    var mv = moves.filter(function (x) { return x.el.contains(t); })[0]; if (mv) { if (t.closest('button, [role=button]')) { st.months = mv.n; st.apr = mv.r; save(); forward(); } return; }
    var opt = purposes.filter(function (x) { return x.contains(t); })[0]; if (opt) { st.purpose = text(opt); save(); return /^(purpose|why)$/.test(R.name) ? forward() : markP(st.purpose); }
    var nx = document.querySelector('[data-replay-next]'), zone = nx && nx.matches('input, textarea, [role=combobox]') ? nx.closest('[data-has-value]') || nx.parentElement : nx; if (t.closest('[data-replay-next]') || zone && zone.contains(t)) return forward();
    if (R.fill && t.closest('input, select, textarea, [role=combobox], [role=button], label, [class*="control"]')) return forward();
    if (link && R.lane === 'staff') { var k = tabOf(link.getAttribute('href')); if (k) return openTab(k); }
    // Adding this person's product straight from its card takes the plan shown there; whoever takes another plan opens the list.
    var addTo = R.name === 'protection' && t.closest('[data-testid$="-insurance-add-to-loan"]'), kind = addTo && addTo.getAttribute('data-testid').replace('-insurance-add-to-loan', '');
    if (addTo && nx && nx.getAttribute('data-testid') === kind + '-change-plan') return L.some(function (s) { return s.name === 'protection-plan'; }) ? forward() : go(L[L.findIndex(function (s) { return s.name === 'protection-plans'; }) + 1].file);
    var b = t.closest('button, [role=button], [role=tab], [role=menuitem]'); if (!b) return; var n = text(b), aria = b.getAttribute('aria-label') || '';
    if (/^(close|cancel|not now|no, .*)$/i.test(n || aria) || /close|^done$/i.test(aria)) return leaveDialog();
    if (/^View/.test(aria)) { var row = b; while (row !== document.body && !/\.pdf/.test(text(row))) row = row.parentElement; var at = aria + ' ' + (text(row).match(/^.*?\.pdf/) || [''])[0], pv = [[/payoff/i, 'payoff'], [/title/i, 'title'], [/sticker/i, 'sticker'], [/insurance/i, 'insurance'], [/registration/i, 'registration'], [/agreement/i, 'agreement'], [/settlement/i, 'settlement'], [/score/i, 'score'], [/application/i, 'application']].filter(function (x) { return x[0].test(at); })[0]; if (pv && D.sides['preview-' + pv[1]]) { st.ret = R.file; save(); return go(D.sides['preview-' + pv[1]]); } }
    if (R.lane === 'staff') { if (/tab/.test(b.getAttribute('role') || '') || b.closest('nav')) { var T = { Tasks: 'tasks', Requirements: 'tasks', Comments: 'comments', History: 'history', 'Credit details': 'credit', Tradelines: 'tradelines', Membership: 'membership' }[n.replace(/[\d()]+$/, '').trim()]; if (T) return openTab(T); }
      if (/^generate docs$/i.test(n) && cur.phase === 'prep' && D.sides['prep-blocked'] && pos < L.findIndex(function (s) { return s.name === 'closer-done'; })) return go(D.sides['prep-blocked']);
      for (var j = pos; j < Math.min(pos + 8, L.length - 1); j++) if (L[j].next && L[j].next === n && !L[j].dialog) return go(L[j + 1].file); }
    else if (!intake && /^(back|go back)$/i.test(aria || n)) { var i = idx; while (i > 0 && L[i].url === R.url) i--; if (i !== idx) go(L[i].file); }
  }, true);
  document.addEventListener('submit', function (e) { e.preventDefault(); }, true);
  // Typing on a blank form fills it, the same as clicking into it.
  document.addEventListener('focusin', function (e) { if (R.fill && ready && e.target.matches('input, select, textarea, [role=combobox]')) forward(); });

  // ---- Keys (the same set as the account opening demo) ----
  var typing = function () { var a = document.activeElement; return a && (/^(TEXTAREA|SELECT)$/.test(a.tagName) || a.tagName === 'INPUT' && !/checkbox|radio/.test(a.type)); };
  window.REPLAY_NAV = function (d) { if (d < 0) back(); else forward(true); };
  // B R (and R C) always open Recommendations, as in the account opening demo. 'staff' is S: the staff portal where it was left, or its first screen.
  var BANK = D.lanes[online().slice(3, -1)].filter(function (s) { return s.name === 'online-banking'; })[0];
  window.REPLAY_SWITCH = function (pair, quick) { if (pair === 'ag' && !D.lanes.hal || pair === 'ob' && !BANK) return; if (pair === 'rc') pair = 'br'; var to = pair === 'staff' ? (byStaff && !st.sent ? INTAKE + D.lanes.intake[st.pos.intake || 0].file : STAFF + (st.pos.staff == null && byStaff ? OPENED : D.lanes.staff[st.pos.staff || 0]).file) : pair === 'ag' ? HAL + D.lanes.hal[st.pos.hal || 0].file : pair === 'br' ? STAFF + REC_PAGE.file : pair === 'ob' ? online() + BANK.file : pair === 'oa' ? online() + (function (l) { var at = st.pos[online().slice(3, -1)]; return l[byStaff ? l.length - 1 : at || 0]; })(D.lanes[online().slice(3, -1)]).file : null; if (!to || pair === 'oa' && viewLane || pair === 'ag' && R.lane === 'hal' || pair === 'br' && finale || pair === 'ob' && R.name === BANK.name) return; if (quick) return go(to, 'arrow');
    var t = document.createElement('div'); t.setAttribute('role', 'status'); t.textContent = 'Switching to ' + { br: 'Branch portal: Recommendations', oa: 'Online application', ag: 'HAL', ob: 'Online banking' }[pair]; t.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:2147483001;padding:12px 20px;border-radius:999px;background:rgb(16 24 40 / 92%);color:#fff;font:600 15px/1.3 system-ui,sans-serif;white-space:nowrap'; document.body.appendChild(t); setTimeout(function () { go(to, 'arrow'); }, 600); };
  // \ swaps between the member's side and the staff portal, each where it was left.
  window.REPLAY_SWAP = function () { if (viewLane && st.last) go(st.last, 'arrow'); else window.REPLAY_SWITCH(viewLane ? 'staff' : 'oa', true); };
  window.REPLAY_LIBRARY = function () { if (!window.confirm('Leave this demo? Your place in it will be lost.')) return; try { sessionStorage.removeItem(KEY); } catch (e) { /* private mode */ } var u = top && top.REPLAY_LIBRARY_URL || new URL('../../index.html', location.href).href; if (top) top.location.href = u; else location.href = u; };
  window.REPLAY_SNAPSHOT = function () { return { name: R.name, file: R.file }; };
  window.REPLAY_SHORTCUTS = function () { var phone = (top && top.REPLAY_VIEW ? top.REPLAY_VIEW() : R.lane) === 'phone', key = function (k, label) { return { keys: k.split(''), then: true, label: label }; };
    return [{ title: 'Move through the demo', items: [{ keys: ['→'], label: 'Next screen' }, { keys: ['←'], label: 'Previous screen' }] }, { title: 'Jump to', items: [!viewLane && key('OA', 'Online application'), BANK && R.name !== BANK.name && key('OB', 'Online banking'), !finale && key('BR', 'Branch portal: Recommendations'), D.lanes.hal && R.lane !== 'hal' && key('AG', 'HAL')].filter(Boolean) }, { title: 'Demo controls', items: [viewLane && { keys: ['\\'], label: phone ? 'Switch to the desktop view' : 'Switch to the phone view' }, { keys: ['S'], label: viewLane ? 'Swap to the staff portal' : 'Swap to the online application' }, { keys: ['H'], label: 'Show or hide the previous / next bar' }, { keys: ['G', 'L'], then: true, label: 'Leave the demo, back to the list' }].filter(Boolean) }, { title: 'Help', items: [{ keys: ['?'], label: 'Hold to show this list' }] }]; };
  var first = '', at = 0; document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') return leaveDialog(); if (e.altKey || e.metaKey || e.ctrlKey) return; if (e.key === 'Enter' && typing() && !R.fill) { var nx = document.querySelector('[data-replay-next]'); if (nx && /BUTTON/.test(nx.tagName)) { e.preventDefault(); return forward(); } }
    if (typing() && !(/^Arrow(Left|Right)$/.test(e.key) && document.activeElement.dataset.parked)) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); return window.REPLAY_NAV(e.key === 'ArrowLeft' ? -1 : 1); } if (e.key === '?' && top) { e.preventDefault(); return top.REPLAY_KEY_SHEET(window.REPLAY_SHORTCUTS()); }
    if (top && /^h$/i.test(e.key)) top.REPLAY_TOGGLE_BAR(); if (top && e.key === '\\') { e.preventDefault(); return top.REPLAY_TOGGLE_VIEW(); }
    var k = e.key.toLowerCase(), pair = first + k, ok = Date.now() - at < 1000; first = k; at = Date.now(); if (!ok) return; if (pair === 'gl') { first = ''; window.REPLAY_LIBRARY(); } else if (/^(br|oa|ag|rc|ob)$/.test(pair)) { first = ''; window.REPLAY_SWITCH(pair); } });
  document.addEventListener('keyup', function (e) { if (top && /^(\?|\/|Shift)$/.test(e.key)) top.REPLAY_KEY_SHEET(null); });

  // Confetti was recorded mid-air: let it fall and go.
  // The congratulations say how much was paid out; the offers under them keep their own amounts.
  if (viewLane && R.name === 'funded' && changed) { var paidOut = leaf(document.body, /\$[\d,]+ is in your account/); if (paidOut) paidOut.nodeValue = paidOut.nodeValue.replace(/\$[\d,]+/, usd(amount(), 0)); }
  if (R.name === 'thanks' || viewLane && R.name === 'funded') $('[class*="Confetti__"]').forEach(function (e) { if (D.declined) { e.style.display = 'none'; return; } e.style.transition = 'transform 2.2s ease-in, opacity 2.2s ease-in'; e.style.pointerEvents = 'none'; setTimeout(function () { e.style.transform = 'translateY(45vh)'; e.style.opacity = 0; }, 60); setTimeout(function () { e.style.display = 'none'; }, 2400); });
  // Staff filed this one: the pages recorded after an online application say so.
  if (byStaff && !viewLane) { var SAY = { 'Digital': 'At branch', 'Digital Branch': 'Downtown Branch', 'Enrolled · applied online today': 'Enrolled · applied at a branch today' }; $('span, p, b, small').forEach(function (e) { if (e.children.length) return; var x = text(e); if (!SAY[x]) return; var cell = e.closest('td'), th = cell && cell.closest('table').querySelectorAll('thead th')[cell.cellIndex]; e.textContent = th && /^branch$/i.test(text(th)) ? 'Downtown Branch' : SAY[x]; }); var w1 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), q1; while ((q1 = w1.nextNode())) if (q1.parentNode.nodeName !== 'SCRIPT' && /online/.test(q1.nodeValue)) q1.nodeValue = q1.nodeValue.replace('’s online application', '’s application').replace('approved online', 'approved at a branch'); }
  // Tiles the product fades in while scrolling were recorded before they appeared.
  $('[style*="opacity: 0"][style*="translateY"]').forEach(function (e) { e.style.opacity = 1; e.style.transform = 'none'; });

  // ---- Arriving ----
  var ready = false, f = document.querySelector('[data-replay-focus]'), y = how === 'click' && st.from === R.url ? st.y || 0 : how === 'arrow' ? R.scroll || 0 : 0; window.scrollTo({ top: y, behavior: 'instant' }); if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  // A field the click landed in stays ready for typing; arriving by arrow leaves the arrows working.
  if (f && how === 'click' && !R.fill) { f.focus({ preventScroll: true }); if (f === amt && f.select) f.select(); }
  setTimeout(function () { ready = true; }, 50);
  var pill = R.last && viewLane ? [D.lanes.hal ? 'See HAL collect the documents →' : 'See it in the branch portal →', after()] : R.lane === 'staff' && (L[idx + 1] === REC_PAGE || R.name === 'letter') ? ['See recommendations for ' + D.first + ' →', REC_PAGE.file]
    // Staff wait for the member here, and a branch application ends here: nothing on the page itself leads on.
    : R.lane === 'staff' && R.name === 'docs-sent' && L[idx + 1] ? ['See ' + D.first + ' sign in DocuSign →', L[idx + 1].file] : intake && !L[idx + 1] && !document.querySelector('[data-replay-next]') ? [D.lanes.hal ? 'See HAL collect the documents →' : 'Open the application →', after()] : null;
  if (pill) { var c = document.createElement('button'); c.type = 'button'; c.setAttribute('data-replay-own', ''); c.setAttribute('data-replay-handoff', ''); c.textContent = pill[0]; c.style.cssText = 'position:fixed;right:20px;bottom:' + (R.lane === 'phone' ? 110 : R.lane === 'staff' ? 92 : 20) + 'px;z-index:2147483000;pointer-events:auto;padding:12px 18px;border:0;border-radius:999px;background:#1f2937;color:#fff;font:600 14px/1.2 system-ui,sans-serif;box-shadow:0 6px 20px rgb(16 24 40 / 25%);cursor:pointer'; c.onclick = function () { go(pill[1], 'arrow'); }; document.body.appendChild(c); }
  var auto = me && me.auto; if (auto) setTimeout(function () { forward(); }, auto);
  var nxt = !side && L[idx + 1]; if (nxt) { var pre = document.createElement('link'); pre.rel = 'prefetch'; pre.href = nxt.file; document.head.appendChild(pre); }
  if (viewLane) st.view = R.lane; save();
  // The upload pages shown inside HAL's phone carry the recording's dates: move them like everything else.
  $('.hal-page iframe').forEach(function (e) { var fix = function () { try { var w = e.contentDocument.createTreeWalker(e.contentDocument.body, NodeFilter.SHOW_TEXT), n; while ((n = w.nextNode())) if (/\d/.test(n.nodeValue)) { var v = dates(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; } } catch (x) { /* opened from disk */ } }; if (e.contentDocument && e.contentDocument.readyState === 'complete' && e.contentDocument.URL !== 'about:blank') fix(); else e.addEventListener('load', fix); });
  if (top) top.REPLAY_SCREEN({ story: !viewLane, variant: R.lane, file: viewLane ? R.file : (R.lane === 'staff' ? STAFF : '../' + R.lane + '/') + R.file, index: idx, count: L.length, title: document.title, name: R.name, next: side || !!nxt || R.lane !== 'staff' });
  document.documentElement.setAttribute('data-replay-ready', '');
})();
// What Clutch pulls in the background for a car loan (payoff statement, title, window sticker; no payoff when buying), in a small pop-up at the bottom right.
// Applicants never see these; it is there for the presenter. They arrive one by one on the page about the car ("Select new loan" online, the vehicle page in the branch) and show on that page only. Clicking one opens it. Ours, not a product screen; on a phone it starts as a pill.
(function () {
  var D = window.DEMO, R = window.REPLAY, P = D && D.papers; if (!P || !R || !/^(desktop|phone|intake)$/.test(R.lane)) return;
  var L = D.lanes[R.lane], names = L.map(function (s) { return s.name; }), first = P.first[R.lane], from = names.indexOf(first), at = names.indexOf(R.name);
  if (from < 0 || at < from || L[at].url !== L[from].url || L[at].menu) return;
  var KEY = 'papers:' + D.key, seen = false; try { seen = !!sessionStorage.getItem(KEY); } catch (e) { /* private mode */ }
  var el = function (h) { var d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; }, small = R.lane === 'phone' || innerWidth < 1240;
  var box = el('<section class="papers" data-replay-own="" aria-label="Vehicle documents"><button type="button" class="papers-head"><i class="papers-icon"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#fff" stroke-width="1.6"><path d="M4 1.5h7l3.5 3.5v11.5H4zM11 1.5V5h3.5M6.5 9h5M6.5 12h5"/></svg></i><span><strong></strong><small></small></span><svg class="papers-turn" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4.5l5 5 5-5"/></svg></button><ul class="papers-list"></ul><p class="papers-note">Pulled in the background. Applicants don’t see this.</p></section>');
  var head = box.querySelector('.papers-head'), say = function () { var n = box.querySelectorAll('[data-in]').length, all = n === P.list.length; box.querySelector('strong').textContent = all ? n + ' documents pulled' : 'Pulling documents…'; box.querySelector('small').textContent = P.car; };
  var shut = function (v) { if (v) box.setAttribute('data-shut', ''); else box.removeAttribute('data-shut'); head.setAttribute('aria-expanded', String(!v)); };
  P.list.forEach(function (p, i) { var li = el('<li><button type="button"><i class="papers-dot"></i><span><b>' + p[1] + '</b><small>' + p[2] + '</small></span><em>View</em></button></li>'); li.firstChild.onclick = function (e) { e.stopPropagation(); open(i); }; box.querySelector('ul').appendChild(li); });
  var items = box.querySelectorAll('li'), arrive = function (i) { items[i].setAttribute('data-in', ''); say(); if (i === items.length - 1) try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* private mode */ } };
  head.onclick = function (e) { e.stopPropagation(); shut(!box.hasAttribute('data-shut')); };
  // Over the bottom bar of a phone or of the branch portal.
  box.style.setProperty('--papers-bottom', (R.lane === 'phone' ? 110 : R.lane === 'intake' ? 92 : 20) + 'px');
  if (seen || at > from) for (var i = 0; i < items.length; i++) arrive(i); else for (var j = 0; j < items.length; j++) setTimeout(arrive, 900 * (j + 1), j);
  say(); shut(small || at > from && R.name !== first); document.body.appendChild(box);

  var view = null, now = 0;
  var fit = function () { var p = P.list[now], s = view.querySelector('.papers-sheet'), f = view.querySelector('iframe'), w = p[3], h = p[4], k = Math.min(1.15, (s.clientWidth - (small ? 24 : 40)) / w); if (w > h) k = Math.min(k, (s.clientHeight - 40) / h); f.style.width = Math.floor(w * k) + 'px'; f.style.height = Math.floor(h * k) + 'px'; };
  var show = function (i) { now = (i + P.list.length) % P.list.length; view.querySelectorAll('[role=tab]').forEach(function (b, k) { b.setAttribute('aria-selected', String(k === now)); }); var f = view.querySelector('iframe'); f.title = P.list[now][1]; f.src = '../papers/' + P.list[now][0] + '.html'; view.querySelector('.papers-sheet').scrollTop = 0; fit(); };
  var close = function () { if (!view) return; view.remove(); view = null; removeEventListener('resize', fit); head.focus({ preventScroll: true }); head.blur(); };
  var open = function (i) { if (!view) { view = el('<div class="papers-view" data-replay-own="" role="dialog" aria-modal="true" aria-label="Vehicle documents"><div class="papers-bar" role="tablist">' + P.list.map(function (p) { return '<button type="button" role="tab">' + p[1] + '</button>'; }).join('') + '<button type="button" class="papers-close" aria-label="Close"><svg width="18" height="18" viewBox="0 0 18 18" stroke="#fff" stroke-width="2"><path d="M3 3l12 12M15 3L3 15"/></svg></button></div><div class="papers-sheet"><iframe tabindex="-1" style="pointer-events:none"></iframe></div></div>');
      view.addEventListener('click', function (e) { e.stopPropagation(); var t = e.target.closest('[role=tab]'); if (t) show([].indexOf.call(view.querySelectorAll('[role=tab]'), t)); else if (e.target.closest('.papers-close') || e.target.classList.contains('papers-sheet')) close(); }); document.body.appendChild(view); addEventListener('resize', fit); }
    show(i); };
  // While a document is open the keys belong to it: Escape closes it, the arrows go to the next one.
  addEventListener('keydown', function (e) { if (!view) return; if (/^(Escape|Arrow(Left|Right))$/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); if (e.key === 'Escape') close(); else show(now + (e.key === 'ArrowLeft' ? -1 : 1)); } }, true);
})();

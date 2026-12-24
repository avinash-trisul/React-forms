/* Behaviour for exported HTML. Serialised with toString(), so it must not use
   imports or outer variables. `validate` is validateValue from model/validation. */
export function runtime(cfg, validate) {
  var form = document.getElementById('fb-form');
  if (!form) return;
  var started = Date.now();
  var step = 0;
  var steps = Array.prototype.slice.call(form.querySelectorAll('[data-step]'));
  var all = function (sel) { return Array.prototype.slice.call(form.querySelectorAll(sel)); };
  var named = function (name) { return all('[name]').filter(function (el) { return el.name === name; }); };
  var sum = null;

  function read(f) {
    var els = named(f.id);
    if (f.type === 'name' || f.type === 'address') {
      var o = {};
      (f.type === 'name' ? ['first', 'last'] : ['street', 'city', 'state', 'zip', 'country']).forEach(function (k) {
        var el = named(f.id + '.' + k)[0];
        o[k] = el ? el.value : '';
      });
      return o;
    }
    if (!els.length) return '';
    if (f.type === 'checkbox' || (f.type === 'multiplechoice' && f.multiple)) {
      return els.filter(function (e) { return e.checked; }).map(function (e) { return e.value; });
    }
    if (els[0].type === 'radio') {
      var c = els.filter(function (e) { return e.checked; })[0];
      return c ? c.value : '';
    }
    if (els[0].type === 'file') return Array.prototype.slice.call(els[0].files);
    return els[0].value;
  }

  function show(id, message) {
    all('[data-error]').forEach(function (e) { if (e.getAttribute('data-error') === id) e.textContent = message; });
    all('[data-field]').forEach(function (e) {
      if (e.getAttribute('data-field') === id && e.classList) e.classList.toggle('fb-invalid', !!message);
    });
  }

  function check(index) {
    var box = steps[index];
    var first = null;
    cfg.fields.forEach(function (f) {
      if (f.step !== index) return;
      var message = validate(f, read(f), cfg.requiredMessage);
      show(f.id, message);
      if (message && !first) first = box.querySelector('[data-field="' + f.id + '"]');
    });
    if (first) {
      var input = first.querySelector('input:not([type=hidden]),select,textarea');
      if (input) input.focus();
      if (first.scrollIntoView) first.scrollIntoView({ block: 'nearest' });
    }
    return !first;
  }

  var back = form.querySelector('[data-back]');
  var next = form.querySelector('[data-next]');
  var submit = form.querySelector('[data-submit]');
  var progress = form.querySelector('[data-progress]');
  var status = form.querySelector('[data-status]');

  function paint() {
    steps.forEach(function (s, i) { s.hidden = i !== step; });
    if (back) back.hidden = step === 0;
    if (next) next.hidden = step === steps.length - 1;
    submit.hidden = step !== steps.length - 1;
    if (progress) progress.textContent = 'Step ' + (step + 1) + ' of ' + steps.length;
  }

  function newSum() {
    var label = form.querySelector('[data-math-label]');
    if (!label) return;
    var a = 1 + Math.floor(Math.random() * 9);
    var b = 1 + Math.floor(Math.random() * 9);
    sum = a + b;
    label.textContent = 'What is ' + a + ' + ' + b + '?';
  }

  if (back) back.addEventListener('click', function () { step -= 1; paint(); });
  if (next) next.addEventListener('click', function () { if (check(step)) { step += 1; paint(); } });

  form.addEventListener('input', function (e) {
    if (e.target.type === 'range') {
      all('[data-output]').forEach(function (o) { if (o.getAttribute('data-output') === e.target.name) o.textContent = e.target.value; });
    }
  });
  form.addEventListener('change', function (e) {
    if (e.target.type !== 'file') return;
    all('[data-preview]').forEach(function (box) {
      if (box.getAttribute('data-preview') !== e.target.name) return;
      box.textContent = '';
      Array.prototype.slice.call(e.target.files).forEach(function (file) {
        var el;
        if (/^image\//.test(file.type)) {
          el = document.createElement('img');
          el.className = 'fb-thumb';
          el.alt = file.name;
          el.src = URL.createObjectURL(file);
        } else {
          el = document.createElement('div');
          el.textContent = file.name;
        }
        box.appendChild(el);
      });
    });
  });

  all('canvas[data-signature]').forEach(function (canvas) {
    var id = canvas.getAttribute('data-signature');
    var input = named(id)[0];
    var drawing = false;
    var g = function () { return canvas.getContext('2d'); };
    var point = function (e) {
      var r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height)];
    };
    canvas.addEventListener('pointerdown', function (e) {
      drawing = true;
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      var c = g(); c.lineWidth = 2; c.lineCap = 'round'; c.strokeStyle = '#2563eb';
      var p = point(e); c.beginPath(); c.moveTo(p[0], p[1]);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!drawing) return;
      var p = point(e); var c = g(); c.lineTo(p[0], p[1]); c.stroke();
    });
    canvas.addEventListener('pointerup', function () {
      if (!drawing) return;
      drawing = false;
      input.value = canvas.toDataURL('image/png');
    });
    var clear = function () { var c = g(); if (c) c.clearRect(0, 0, canvas.width, canvas.height); input.value = ''; };
    all('[data-clear]').forEach(function (b) { if (b.getAttribute('data-clear') === id) b.addEventListener('click', clear); });
    form.addEventListener('reset', clear);
  });

  function done() {
    if (/^https?:\/\//i.test(cfg.redirectUrl)) { window.location.assign(cfg.redirectUrl); return; }
    form.hidden = true;
    document.getElementById('fb-success').hidden = false;
  }

  function reset() {
    form.reset();
    step = 0; started = Date.now();
    all('[data-preview]').forEach(function (b) { b.textContent = ''; });
    all('[data-output]').forEach(function (o) { var el = named(o.getAttribute('data-output'))[0]; if (el) o.textContent = el.value; });
    cfg.fields.forEach(function (f) { show(f.id, ''); });
    paint(); newSum();
  }

  var again = document.querySelector('[data-again]');
  if (again) again.addEventListener('click', function () {
    reset();
    form.hidden = false;
    document.getElementById('fb-success').hidden = true;
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = '';
    if (step < steps.length - 1) { if (check(step)) { step += 1; paint(); } return; }
    for (var i = 0; i < steps.length; i++) {
      if (!check(i)) { step = i; paint(); check(i); return; }
    }
    var trap = form.querySelector('[name="_website"]');
    if (trap && trap.value) { done(); return; }
    if (Date.now() - started < cfg.minSeconds * 1000) { status.textContent = 'Please take a moment before submitting.'; return; }
    var answer = form.querySelector('[name="_math"]');
    if (answer && Number(answer.value) !== sum) { status.textContent = 'The security answer is not correct.'; newSum(); return; }
    if (!cfg.endpoint) { done(); if (cfg.reset) reset(); return; }

    var data = new FormData();
    var used = {};
    cfg.fields.forEach(function (f) {
      var value = read(f);
      var key = f.key;
      if (used[key]) key = key + '_' + (++used[f.key]); else used[key] = 1;
      if (f.type === 'file' || f.type === 'image') value.forEach(function (file) { data.append(key, file); });
      else if (f.type === 'name' || f.type === 'address') data.append(key, JSON.stringify(value));
      else if (Array.isArray(value)) value.forEach(function (v) { data.append(key, v); });
      else data.append(key, value);
    });
    submit.disabled = true;
    var url = cfg.endpoint;
    var opts = { method: cfg.method, body: data };
    if (cfg.method === 'GET') {
      url += (url.indexOf('?') > -1 ? '&' : '?') + new URLSearchParams(data).toString();
      opts = { method: 'GET' };
    }
    fetch(url, opts).then(function (res) {
      if (!res.ok) throw new Error(res.status);
      if (cfg.webhookUrl) fetch(cfg.webhookUrl, { method: 'POST', body: data, mode: 'no-cors', keepalive: true }).catch(function () {});
      done();
      if (cfg.reset) reset();
    }).catch(function () {
      status.textContent = 'Submission failed. Please try again.';
    }).then(function () { submit.disabled = false; });
  });

  paint();
  newSum();
}

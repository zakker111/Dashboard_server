/* Home server dashboard mockup — page logic.
   Plain JavaScript. No frameworks, no modules, no network calls.
   All values come from assets/data.js. */

(function () {
  'use strict';

  var D = window.DASHBOARD_DATA;
  var STORE_KEY = 'home-dashboard-mockup:layout:v1';
  var SIZES = ['small', 'wide', 'tall', 'large'];
  var SIZE_LABEL = { small: 'Small', wide: 'Wide', tall: 'Tall', large: 'Large' };
  var GAP = 14;          /* matches --gap in style.css (desktop) */
  var LONG_PRESS_MS = 300;

  /* ---------- small HTML helpers ---------- */

  function rows(pairs) {
    return '<div class="rows">' + pairs.map(function (p) {
      return '<div class="row"><span class="k">' + p[0] + '</span><span class="v">' + p[1] + '</span></div>';
    }).join('') + '</div>';
  }

  function stat(key, value, unit) {
    return '<div class="stat"><span class="stat-k">' + key + '</span><span class="stat-v">' +
      value + (unit ? '<small>' + unit + '</small>' : '') + '</span></div>';
  }

  function stats() {
    var out = '';
    for (var i = 0; i < arguments.length; i++) { out += arguments[i]; }
    return '<div class="stats">' + out + '</div>';
  }

  function bar(pct, cls) {
    var w = Math.min(100, Math.max(0, Number(pct) || 0));
    return '<div class="bar"><i class="' + (cls || '') + '" style="width:' + w + '%"></i></div>';
  }

  function hint(text) {
    return '<p class="hint">' + text + '</p>';
  }

  function spark(values) {
    var w = 240, h = 62, pad = 5;
    var min = Math.min.apply(null, values);
    var max = Math.max.apply(null, values);
    var range = (max - min) || 1;
    var pts = values.map(function (v, i) {
      var x = pad + (i / (values.length - 1)) * (w - pad * 2);
      var y = h - pad - ((v - min) / range) * (h - pad * 2);
      return [x, y];
    });
    var line = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    var area = pad + ',' + (h - pad) + ' ' + line + ' ' + (w - pad) + ',' + (h - pad);
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" role="img" ' +
      'aria-label="Fake history sparkline">' +
      '<polygon points="' + area + '" fill="rgba(76,194,255,0.14)"></polygon>' +
      '<polyline points="' + line + '" fill="none" stroke="#4cc2ff" stroke-width="1.6" ' +
      'vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"></polyline>' +
      '</svg>';
  }

  /* ---------- the cards, in default order ---------- */

  var CARDS = [
    {
      id: 'location', title: 'My location', size: 'small',
      body: function (d) {
        return '<div class="mapstub"><span class="pin"></span>' +
          '<span class="map-label">styled placeholder · not a real map</span></div>' +
          rows([
            ['Place', d.location.place],
            ['Fake point', d.location.coords],
            ['Accuracy', '± ' + d.location.accuracy + ' m'],
            ['Age', d.location.age],
            ['Fix', d.location.source]
          ]);
      }
    },
    {
      id: 'distance', title: 'Distance', size: 'small',
      body: function (d) {
        var max = Math.max.apply(null, d.distance.days.map(function (x) { return x.km; }));
        var bars = d.distance.days.map(function (x) {
          return '<div class="day"><i style="height:' + Math.round((x.km / max) * 100) + '%"></i>' +
            '<span>' + x.day + '</span></div>';
        }).join('');
        return stats(
          stat('Walked today', d.distance.walked, d.distance.unit),
          stat('Ridden today', d.distance.ridden, d.distance.unit)
        ) +
          '<div class="week">' + bars + '</div>' +
          rows([
            ['7-day total', d.distance.total7 + ' ' + d.distance.unit],
            ['Best day', '7.4 ' + d.distance.unit]
          ]);
      }
    },
    {
      id: 'intruder', title: 'Intruder photos', size: 'small',
      body: function (d) {
        return '<img class="shot" src="assets/intruder-placeholder.svg" alt="Plain white placeholder image. No person is shown.">' +
          rows([
            ['Time', d.intruder.time + ' · ' + d.intruder.date],
            ['Address', d.intruder.address]
          ]) +
          hint('Placeholder image only. No person is shown.');
      }
    },
    {
      id: 'tracks', title: 'Day tracks', size: 'small',
      body: function (d) {
        return '<div class="list">' + d.tracks.map(function (t) {
          return '<div class="list-item"><span class="li-main">' + t.name +
            '<span class="li-sub"> · ' + t.time + '</span></span>' +
            '<span class="li-val">' + t.dist + ' · ' + t.dur + '</span></div>';
        }).join('') + '</div>' + hint('Four invented tracks.');
      }
    },
    {
      id: 'journey', title: 'Journey', size: 'wide',
      body: function (d) {
        return '<form class="journey" novalidate>' +
          '<div class="field-row">' +
            '<label class="field">From<input name="from" value="' + d.journey.from + '"></label>' +
            '<label class="field">To<input name="to" value="' + d.journey.to + '"></label>' +
            '<label class="field field-time">Leave time<input type="time" name="leave" value="' + d.journey.leave + '"></label>' +
          '</div>' +
          '<div class="field-row">' +
            '<button class="btn ghost" type="button" data-act="locate">Use my location</button>' +
            '<button class="btn" type="submit">Search</button>' +
            '<span class="hint journey-note">Fixed demo rows. No request is made.</span>' +
          '</div>' +
          '<div class="trips" hidden>' + d.journey.results.map(function (r) {
            return '<div class="trip"><b>' + r.time + '</b>' +
              '<span class="dur">· ' + r.dur + '</span>' +
              '<span class="legs">· ' + r.legs + '</span></div>';
          }).join('') + '</div>' +
        '</form>';
      },
      mount: function (el) {
        var form = el.querySelector('form.journey');
        var trips = el.querySelector('.trips');
        var note = el.querySelector('.journey-note');
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          trips.hidden = false;
          note.textContent = 'Fixed demo rows shown. Nothing was fetched.';
        });
        el.querySelector('[data-act="locate"]').addEventListener('click', function () {
          form.elements.from.value = D.location.place;
          note.textContent = 'Fake location filled in: ' + D.location.place;
        });
      }
    },
    {
      id: 'weather', title: 'Weather', size: 'small',
      body: function (d) {
        return stats(
          stat('Now', d.weather.temp, d.weather.unit),
          stat('Feels like', d.weather.feels, d.weather.unit)
        ) + rows([
          ['Condition', d.weather.cond],
          ['Wind', d.weather.wind + ' m/s · gust ' + d.weather.gust],
          ['Humidity', d.weather.humidity + ' %'],
          ['Pressure', d.weather.pressure + ' hPa']
        ]);
      }
    },
    {
      id: 'rain', title: 'Rain', size: 'small',
      body: function (d) {
        var bars = d.rain.next6.map(function (v) {
          return '<div class="day"><i style="height:' + Math.max(4, Math.round((v / 0.6) * 100)) + '%"></i></div>';
        }).join('');
        return stats(
          stat('Next hour', d.rain.nextHour, d.rain.unit),
          stat('Today', d.rain.today, d.rain.unit)
        ) + '<div class="week">' + bars + '</div>' +
          rows([
            ['Chance of rain', d.rain.chance + ' %'],
            ['Next 6 h', 'light · 1.6 ' + d.rain.unit]
          ]);
      }
    },
    {
      id: 'network', title: 'Network', size: 'small',
      body: function (d) {
        return rows([
          ['Status', d.network.status],
          ['Ping', d.network.ping + ' ms · jitter ' + d.network.jitter + ' ms'],
          ['Packet loss', d.network.loss + ' %'],
          ['DNS lookup', d.network.dns + ' ms'],
          ['DNS server', d.network.dnsName],
          ['Gateway', d.network.gateway]
        ]) + hint('All addresses are demo values in the private range.');
      }
    },
    {
      id: 'history', title: 'History', size: 'wide',
      body: function (d) {
        var vals = d.history.values;
        return '<div class="spark-meta"><span>' + d.history.label + '</span>' +
          '<span>max ' + Math.max.apply(null, vals) + ' %</span></div>' +
          spark(vals) +
          rows([
            ['Now', vals[vals.length - 1] + ' %'],
            ['Average', Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length) + ' %'],
            ['Peak', Math.max.apply(null, vals) + ' % at 14:00 (fake)']
          ]);
      }
    },
    {
      id: 'cpu', title: 'CPU', size: 'small',
      body: function (d) {
        return stats(stat('Usage', d.cpu.usage, '%'), stat('Cores', d.cpu.cores)) +
          bar(d.cpu.usage) + rows([
            ['Load 1 min', d.cpu.load1],
            ['Load 5 min', d.cpu.load5],
            ['Load 15 min', d.cpu.load15],
            ['Processes', d.cpu.processes + ' · ' + d.cpu.threads + ' threads']
          ]);
      }
    },
    {
      id: 'memory', title: 'Memory', size: 'small',
      body: function (d) {
        var pct = (d.memory.used / d.memory.total) * 100;
        return stats(
          stat('In use', d.memory.used, d.memory.unit),
          stat('Total', d.memory.total, d.memory.unit)
        ) + bar(pct) + rows([
          ['Used', Math.round(pct) + ' %'],
          ['Free', (d.memory.total - d.memory.used).toFixed(1) + ' ' + d.memory.unit],
          ['Swap', d.memory.swapUsed + ' / ' + d.memory.swapTotal + ' ' + d.memory.unit]
        ]);
      }
    },
    {
      id: 'disk', title: 'Disk', size: 'small',
      body: function (d) {
        var pct = (d.disk.used / d.disk.total) * 100;
        return stats(stat('Used', d.disk.used, d.disk.unit), stat('Total', d.disk.total, d.disk.unit)) +
          bar(pct, pct > 80 ? 'warn' : 'good') + rows([
            ['Used', Math.round(pct) + ' %'],
            ['Free', (d.disk.total - d.disk.used) + ' ' + d.disk.unit],
            ['File system', d.disk.fs]
          ]);
      }
    },
    {
      id: 'ssd', title: 'SSD health', size: 'wide',
      body: function (d) {
        var s = d.ssd;
        return stats(
          stat('Health', s.health),
          stat('Wear left', s.lifeLeft, '%'),
          stat('TB written', s.tbWritten, 'TB'),
          stat('Power on', s.hours, 'h')
        ) + bar(s.lifeLeft, 'good') + rows([
          ['Temperature', s.temp + ' °C'],
          ['Faults', 'media ' + s.faultsMedia + ' · other ' + s.faultsOther]
        ]);
      }
    },
    {
      id: 'diskuse', title: 'Disk use', size: 'wide',
      body: function (d) {
        var u = d.diskUse;
        return stats(
          stat('Read now', u.readSpeed, u.speedUnit),
          stat('Write now', u.writeSpeed, u.speedUnit),
          stat('Read today', u.readToday, u.todayUnit),
          stat('Written today', u.writeToday, u.todayUnit)
        ) + rows([
          ['Busy time', '4 % (fake)'],
          ['Queue', '0.12 (fake)']
        ]);
      }
    },
    {
      id: 'battery', title: 'Battery', size: 'small',
      body: function (d) {
        var b = d.battery;
        return stats(stat('Charge', b.percent, '%'), stat('State', b.state)) +
          bar(b.percent, b.percent > 30 ? 'good' : 'warn') + rows([
            ['Time left', b.timeLeft],
            ['Cycles', b.cycles],
            ['Health', b.health + ' %'],
            ['Draw', b.power + ' W']
          ]);
      }
    },
    {
      id: 'cputemp', title: 'CPU temperature', size: 'small',
      body: function (d) {
        return stats(stat('Now', d.cpuTemp.now, d.cpuTemp.unit), stat('Peak', d.cpuTemp.max, d.cpuTemp.unit)) +
          bar((d.cpuTemp.now / 100) * 100, 'warn') + rows([
            ['Fan', d.cpuTemp.fan + ' rpm'],
            ['Limits', '80 °C soft · 95 °C hard']
          ]);
      }
    },
    {
      id: 'gputemp', title: 'GPU temperature', size: 'small',
      body: function (d) {
        return stats(stat('Now', d.gpuTemp.now, d.gpuTemp.unit), stat('Hotspot', d.gpuTemp.hotspot, d.gpuTemp.unit)) +
          bar(d.gpuTemp.now, 'good') + rows([
            ['Fan', d.gpuTemp.fan + ' rpm (passive)'],
            ['State', 'Idle']
          ]);
      }
    },
    {
      id: 'laptop', title: 'Laptop', size: 'small',
      body: function (d) {
        return rows([
          ['Model', d.laptop.model],
          ['Uptime', d.laptop.uptime],
          ['OS', d.laptop.os],
          ['Kernel', d.laptop.kernel],
          ['Host name', d.meta.host]
        ]) + hint('All names here are invented for the demo.');
      }
    },
    {
      id: 'gameservers', title: 'Game servers', size: 'wide',
      body: function (d) {
        return '<div class="list">' + d.gameServers.map(function (s) {
          var cls = s.status === 'online' ? 'good' : 'bad';
          return '<div class="list-item"><span class="li-main">' + s.name +
            '<span class="li-sub"> · port ' + s.port + ' · up ' + s.uptime + '</span></span>' +
            '<span class="li-val"><span class="tag ' + cls + '">' + s.status + '</span> · ' +
            s.players + ' / ' + s.max + ' players</span></div>';
        }).join('') + '</div>' + hint('Two fake servers. Nothing is running.');
      }
    },
    {
      id: 'security', title: 'Security', size: 'small',
      body: function (d) {
        return stats(
          stat('Failed logins', d.security.failedLogins, d.security.window),
          stat('New ports', d.security.newPorts)
        ) + rows([
          ['Failed services', d.security.failedServices],
          ['Last failed login', d.security.lastFail],
          ['Firewall', 'Active (demo)']
        ]) + hint(d.security.note);
      }
    },
    {
      id: 'pihole', title: 'Pi-hole', size: 'small',
      body: function (d) {
        var p = d.pihole;
        return stats(stat('Blocked', p.blockedPercent, '%'), stat('Queries', p.queries)) +
          bar(p.blockedPercent, 'good') + rows([
            ['Blocked count', p.blocked],
            ['Top blocked', p.topDomain + ' · ' + p.topCount],
            ['Status', p.status]
          ]) +
          '<div class="field-row">' +
            '<button class="btn ghost" type="button" data-pihole="Block">Block</button>' +
            '<button class="btn ghost" type="button" data-pihole="Allow">Allow</button>' +
            '<button class="btn ghost" type="button" data-pihole="Toggle">Toggle</button>' +
          '</div>';
      },
      mount: function (el) {
        Array.prototype.forEach.call(el.querySelectorAll('[data-pihole]'), function (btn) {
          btn.addEventListener('click', function () {
            toast(btn.dataset.pihole + ' pressed. Demo only, so nothing changed.');
          });
        });
      }
    },
    {
      id: 'devices', title: 'Devices', size: 'wide',
      body: function (d) {
        return '<div class="table-wrap"><table class="tbl"><thead><tr>' +
          '<th>Device</th><th>IP</th><th>Last seen</th></tr></thead><tbody>' +
          d.devices.map(function (x) {
            return '<tr><td>' + x.name + '</td><td class="mono">' + x.ip + '</td><td>' + x.seen + '</td></tr>';
          }).join('') +
          '</tbody></table></div>';
      }
    },
    {
      id: 'github', title: 'GitHub', size: 'small',
      body: function (d) {
        return stats(stat('Repos', d.github.repos), stat('Stars', d.github.stars)) +
          rows([
            ['Last push', d.github.lastPush],
            ['Profile', '<a href="' + d.github.url + '" target="_blank" rel="noopener noreferrer">' +
              'portfolio placeholder</a>']
          ]) + hint('Placeholder link. Not a real account.');
      }
    }
  ];

  /* ---------- icons ---------- */

  var GRIP = '<span class="grip" aria-hidden="true">' +
    '<svg viewBox="0 0 10 16" width="10" height="16"><g fill="currentColor">' +
    '<circle cx="2" cy="3" r="1.3"/><circle cx="8" cy="3" r="1.3"/>' +
    '<circle cx="2" cy="8" r="1.3"/><circle cx="8" cy="8" r="1.3"/>' +
    '<circle cx="2" cy="13" r="1.3"/><circle cx="8" cy="13" r="1.3"/>' +
    '</g></svg></span>';

  var SIZE_ICON = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">' +
    '<rect x="1.5" y="1.5" width="13" height="13" rx="2.5" fill="none" stroke="currentColor"/>' +
    '<rect x="7.5" y="7.5" width="5.5" height="5.5" rx="1" fill="currentColor" opacity="0.6"/></svg>';

  /* ---------- state ---------- */

  var grid = document.getElementById('grid');
  var toastEl = document.getElementById('toast');

  function defaults() {
    return {
      order: CARDS.map(function (c) { return c.id; }),
      sizes: CARDS.reduce(function (acc, c) { acc[c.id] = c.size; return acc; }, {}),
      folded: {}
    };
  }

  var state = load();

  function load() {
    var base = defaults();
    var saved = null;
    try { saved = JSON.parse(window.localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { saved = null; }
    if (!saved || typeof saved !== 'object') { return base; }

    var known = {};
    base.order.forEach(function (id) { known[id] = true; });

    var order = [];
    if (Array.isArray(saved.order)) {
      saved.order.forEach(function (id) {
        if (known[id] && order.indexOf(id) === -1) { order.push(id); }
      });
    }
    base.order.forEach(function (id) {
      if (order.indexOf(id) === -1) { order.push(id); }
    });

    var sizes = {};
    Object.keys(base.sizes).forEach(function (id) {
      var s = saved.sizes && saved.sizes[id];
      sizes[id] = SIZES.indexOf(s) !== -1 ? s : base.sizes[id];
    });

    var folded = {};
    if (saved.folded && typeof saved.folded === 'object') {
      Object.keys(saved.folded).forEach(function (id) {
        if (known[id] && saved.folded[id]) { folded[id] = true; }
      });
    }

    return { order: order, sizes: sizes, folded: folded };
  }

  function save() {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify({
        order: state.order, sizes: state.sizes, folded: state.folded
      }));
    } catch (e) { /* private mode: layout simply is not saved */ }
  }

  /* ---------- build ---------- */

  function build() {
    var frag = document.createDocumentFragment();

    CARDS.forEach(function (card) {
      var el = document.createElement('section');
      el.className = 'card';
      el.dataset.id = card.id;
      el.innerHTML =
        '<header class="card-head" role="button" tabindex="0" aria-expanded="true" ' +
          'aria-label="' + card.title + ': tap to fold, press and hold to drag">' +
          GRIP +
          '<h2>' + card.title + '</h2>' +
          '<span class="size-tag" aria-hidden="true"></span>' +
          '<button class="size-btn" type="button" aria-label="Change size of ' + card.title + '" ' +
            'title="Change card size">' + SIZE_ICON + '</button>' +
        '</header>' +
        '<div class="card-body">' + card.body(D) + '</div>';

      frag.appendChild(el);
      if (typeof card.mount === 'function') { card.mount(el); }
      wireSize(el, card);
    });

    grid.appendChild(frag);

    if (typeof window.ResizeObserver === 'function') {
      var ro = new window.ResizeObserver(function (entries) {
        entries.forEach(function (entry) { syncSpan(entry.target); });
      });
      Array.prototype.forEach.call(grid.querySelectorAll('.card'), function (el) {
        ro.observe(el);
      });
    }

    window.addEventListener('resize', function () {
      Array.prototype.forEach.call(grid.querySelectorAll('.card'), syncSpan);
    });
  }

  /* Card heights use a 2px grid. The span keeps cards packed without gaps. */
  function syncSpan(el) {
    if (el.classList.contains('dragging')) { return; }
    var h = el.getBoundingClientRect().height + (window.innerWidth <= 780 ? 12 : GAP);
    el.style.gridRowEnd = 'span ' + Math.max(1, Math.ceil(h / 2));
  }

  function apply() {
    state.order.forEach(function (id, index) {
      var el = grid.querySelector('[data-id="' + id + '"]');
      if (!el) { return; }
      el.style.order = String(index);
      SIZES.forEach(function (s) { el.classList.toggle('size-' + s, state.sizes[id] === s); });
      var folded = !!state.folded[id];
      el.classList.toggle('folded', folded);
      el.querySelector('.card-head').setAttribute('aria-expanded', folded ? 'false' : 'true');
    });
    Array.prototype.forEach.call(grid.querySelectorAll('.card'), syncSpan);
  }

  /* ---------- fold, size, notes ---------- */

  function toggleFold(el) {
    var id = el.dataset.id;
    state.folded[id] = !state.folded[id];
    el.classList.toggle('folded', state.folded[id]);
    el.querySelector('.card-head').setAttribute('aria-expanded', state.folded[id] ? 'false' : 'true');
    syncSpan(el);
    save();
  }

  function flashSize(el, text) {
    var tag = el.querySelector('.size-tag');
    tag.textContent = text;
    tag.classList.add('show');
    window.clearTimeout(tag._timer);
    tag._timer = window.setTimeout(function () { tag.classList.remove('show'); }, 1200);
  }

  function wireSize(el, card) {
    el.querySelector('.size-btn').addEventListener('click', function (ev) {
      ev.stopPropagation();
      var id = el.dataset.id;
      var next = SIZES[(SIZES.indexOf(state.sizes[id]) + 1) % SIZES.length];
      state.sizes[id] = next;
      SIZES.forEach(function (s) { el.classList.toggle('size-' + s, s === next); });
      syncSpan(el);
      flashSize(el, SIZE_LABEL[next]);
      save();
    });
  }

  function toast(text) {
    if (!toastEl) { return; }
    toastEl.textContent = text;
    toastEl.classList.add('show');
    window.clearTimeout(toast._timer);
    toast._timer = window.setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
  }

  /* ---------- drag (press and hold 300 ms, then move) ---------- */

  var press = null;
  var drag = null;
  var movedBeyondTap = 12;

  function onDown(ev) {
    var head = ev.target.closest ? ev.target.closest('.card-head') : null;
    if (!head) { return; }
    if (ev.target.closest('.size-btn')) { return; }
    if (ev.pointerType === 'mouse' && ev.button !== 0) { return; }

    cancelPress();
    press = {
      el: head.parentNode,
      head: head,
      x: ev.clientX,
      y: ev.clientY,
      pointerId: ev.pointerId,
      timer: window.setTimeout(function () { beginDrag(); }, LONG_PRESS_MS)
    };
  }

  function cancelPress() {
    if (press) {
      window.clearTimeout(press.timer);
      press = null;
    }
  }

  function beginDrag() {
    if (!press || drag) { return; }
    var el = press.el;
    var rect = el.getBoundingClientRect();

    drag = { el: el, id: el.dataset.id, x: press.x, y: press.y };

    el.style.width = rect.width + 'px';
    el.style.height = rect.height + 'px';
    el.style.left = rect.left + 'px';
    el.style.top = rect.top + 'px';
    el.style.transform = 'translate3d(0,0,0)';
    el.classList.add('dragging');
    document.body.classList.add('drag-active');
    try { el.setPointerCapture(press.pointerId); } catch (e) { /* not fatal */ }

    press = null;
    if (window.navigator.vibrate) { window.navigator.vibrate(8); }
  }

  function onMove(ev) {
    if (drag) {
      ev.preventDefault();
      var dx = ev.clientX - drag.x;
      var dy = ev.clientY - drag.y;
      drag.el.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0)';
      reorder();
      return;
    }

    if (press) {
      var ddx = ev.clientX - press.x;
      var ddy = ev.clientY - press.y;
      if (Math.abs(ddx) > movedBeyondTap || Math.abs(ddy) > movedBeyondTap) {
        cancelPress(); /* this is a swipe, not a long press: let the page scroll */
      }
    }
  }

  function onUp() {
    if (drag) { endDrag(); return; }
    if (!press) { return; }
    var el = press.el;
    cancelPress();
    toggleFold(el);
  }

  function onCancel() {
    cancelPress();
    if (drag) { endDrag(); }
  }

  function endDrag() {
    if (!drag) { return; }
    var el = drag.el;

    el.classList.remove('dragging');
    el.style.width = '';
    el.style.height = '';
    el.style.left = '';
    el.style.top = '';
    el.style.transform = '';
    drag = null;
    document.body.classList.remove('drag-active');

    apply();
    save();
  }

  function reorder() {
    /* Use the centre of the dragged card, not the finger, so the drop is predictable. */
    var box = drag.el.getBoundingClientRect();
    var x = box.left + box.width / 2;
    var y = box.top + box.height / 2;

    var others = state.order.filter(function (id) { return id !== drag.id; })
      .map(function (id) { return grid.querySelector('[data-id="' + id + '"]'); })
      .filter(Boolean);
    if (!others.length) { return; }

    var target = null;
    var i, r;

    for (i = 0; i < others.length; i++) {
      r = others[i].getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) { target = others[i]; break; }
    }

    if (!target) {
      var best = Infinity;
      for (i = 0; i < others.length; i++) {
        r = others[i].getBoundingClientRect();
        var cx = r.left + r.width / 2;
        var cy = r.top + r.height / 2;
        var dist = (cx - x) * (cx - x) + (cy - y) * (cy - y);
        if (dist < best) { best = dist; target = others[i]; }
      }
    }
    if (!target) { return; }

    var from = state.order.indexOf(drag.id);
    var to = state.order.indexOf(target.dataset.id);
    if (from === to || to === -1) { return; }

    state.order.splice(from, 1);
    state.order.splice(to, 0, drag.id);

    state.order.forEach(function (id, index) {
      var el = grid.querySelector('[data-id="' + id + '"]');
      if (el && el !== drag.el) { el.style.order = String(index); }
    });
  }

  /* Touch scrolling must stop only while a card is being dragged. */
  document.addEventListener('touchmove', function (ev) {
    if (drag) { ev.preventDefault(); }
  }, { passive: false });

  grid.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);

  grid.addEventListener('keydown', function (ev) {
    var head = ev.target.closest ? ev.target.closest('.card-head') : null;
    if (!head) { return; }
    if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
      ev.preventDefault();
      toggleFold(head.parentNode);
    }
  });

  grid.addEventListener('contextmenu', function (ev) {
    if (ev.target.closest && ev.target.closest('.card-head')) { ev.preventDefault(); }
  });

  /* ---------- toolbar: fold all, unfold all, reset ---------- */

  var resetBtn = document.getElementById('reset-layout');
  var armTimer = 0;
  var armed = false;

  function disarmReset() {
    armed = false;
    window.clearTimeout(armTimer);
    resetBtn.textContent = 'Reset layout';
    resetBtn.classList.remove('armed');
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (!armed) {
        armed = true;
        resetBtn.textContent = 'Tap again to reset';
        resetBtn.classList.add('armed');
        armTimer = window.setTimeout(disarmReset, 3200);
        return;
      }
      disarmReset();
      var base = defaults();
      state.order = base.order;
      state.sizes = base.sizes;
      state.folded = {};
      apply();
      save();
      toast('Layout reset to defaults.');
    });
  }

  var foldAllBtn = document.getElementById('fold-all');
  var unfoldAllBtn = document.getElementById('unfold-all');

  if (foldAllBtn) {
    foldAllBtn.addEventListener('click', function () {
      CARDS.forEach(function (c) { state.folded[c.id] = true; });
      apply();
      save();
    });
  }

  if (unfoldAllBtn) {
    unfoldAllBtn.addEventListener('click', function () {
      state.folded = {};
      apply();
      save();
    });
  }

  /* ---------- clock ---------- */

  function tick() {
    var el = document.getElementById('clock');
    if (!el) { return; }
    var now = new Date();
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    el.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
  }

  /* ---------- start ---------- */

  build();
  apply();
  tick();
  window.setInterval(tick, 1000);
})();

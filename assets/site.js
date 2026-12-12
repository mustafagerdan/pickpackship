// Menu, FAQ, testimonials, pricing tabs, scroll reveal and the hero globe.
(function () {
  var state = { menu: false, open: -1, t: 0, stage: 0 };
  var T = 4, timer, paused = false;
  function all(sel) { return document.querySelectorAll(sel); }

  function values() {
    var v = { menuDisplay: state.menu ? 'block' : 'none', ratesDisplay: 'block', tTransform: 'translateX(-' + state.t * 100 + '%)' };
    for (var i = 0; i < 10; i++) {
      var open = state.open === i;
      v['h' + i] = open ? '520px' : '0px';
      v['o' + i] = open ? '1' : '0';
      v['rot' + i] = open ? 'rotate(45deg)' : 'rotate(0deg)';
    }
    for (var j = 0; j < 4; j++) {
      var slide = state.t === j, tab = state.stage === j;
      v['tw' + j] = slide ? '24px' : '8px';
      v['tb' + j] = slide ? 'var(--navy)' : '#c9cdd6';
      v['show' + j] = tab ? 'block' : 'none';
      v['tabBg' + j] = tab ? '#d56062' : '#f5f5f7';
      v['tabFg' + j] = tab ? '#ffffff' : '#1d1d1f';
      v['tabBorder' + j] = tab ? '#d56062' : 'transparent';
    }
    return v;
  }

  function render() {
    var v = values();
    all('[data-b]').forEach(function (el) {
      el.getAttribute('data-b').split('|').forEach(function (pair) {
        var p = pair.split(':');
        el.style.setProperty(p[0], v[p[1]]);
      });
    });
  }

  function start() {
    clearInterval(timer);
    if (!document.querySelector('[data-b*="tTransform"]')) return;
    timer = setInterval(function () { if (!paused) { state.t = (state.t + 1) % T; render(); } }, 7000);
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-click]');
    if (!el) return;
    var name = el.getAttribute('data-click'), m;
    if (name === 'toggleMenu') state.menu = !state.menu;
    else if (name === 'closeMenu') state.menu = false;
    else if ((m = name.match(/^toggle(\d)$/))) state.open = state.open === +m[1] ? -1 : +m[1];
    else if ((m = name.match(/^tab(\d)$/))) state.stage = +m[1];
    else if ((m = name.match(/^goT(\d)$/))) { state.t = +m[1]; start(); }
    else if (name === 'nextT') { state.t = (state.t + 1) % T; start(); }
    else if (name === 'prevT') { state.t = (state.t + T - 1) % T; start(); }
    render();
  });
  all('[data-enter="pauseT"]').forEach(function (el) {
    el.addEventListener('mouseenter', function () { paused = true; });
    el.addEventListener('mouseleave', function () { paused = false; });
  });
  start();

  var waiting = all('.reveal');
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('active'); observer.unobserve(en.target); } });
    }, { threshold: 0.06 });
    waiting.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('active');
      else observer.observe(el);
    });
  }
  setTimeout(function () { waiting.forEach(function (el) { el.classList.add('active'); }); }, 3000);

  var globe = document.getElementById('pps-globe');
  if (!globe) return;
  var grat = document.getElementById('pps-graticule'), dots = document.getElementById('pps-dots');
  var RAD = Math.PI / 180, tilt = 18 * RAD, sin0 = Math.sin(tilt), cos0 = Math.cos(tilt);
  var lines = [];
  for (var lat = -60; lat <= 60; lat += 30) { var a = []; for (var lon = -180; lon <= 180; lon += 5) a.push([lon, lat]); lines.push(a); }
  for (var lon2 = -180; lon2 < 180; lon2 += 30) { var b = []; for (var lat2 = -90; lat2 <= 90; lat2 += 5) b.push([lon2, lat2]); lines.push(b); }
  function build(rings, rot) {
    var d = '';
    rings.forEach(function (ring) {
      var pen = false;
      for (var i = 0; i < ring.length; i++) {
        var lam = (ring[i][0] + rot) * RAD, phi = ring[i][1] * RAD;
        var cphi = Math.cos(phi), sphi = Math.sin(phi), clam = Math.cos(lam);
        if (sin0 * sphi + cos0 * cphi * clam <= 0) { pen = false; continue; }
        d += (pen ? 'L' : 'M') + (cphi * Math.sin(lam)).toFixed(4) + ' ' + (-(cos0 * sphi - sin0 * cphi * clam)).toFixed(4);
        pen = true;
      }
    });
    return d;
  }
  var hubs = [[-74.1,40.9],[-118.2,34.1],[-87.6,41.9],[-95.4,29.8],[-80.2,25.8],[-123.1,49.3],[-99.1,19.4],[-46.6,-23.5],[-58.4,-34.6],[-0.1,51.5],[2.4,48.9],[13.4,52.5],[4.9,52.4],[28.9,41.0],[37.6,55.8],[55.3,25.3],[72.9,19.1],[77.2,28.6],[100.5,13.8],[103.8,1.4],[114.2,22.3],[121.5,31.2],[116.4,39.9],[139.7,35.7],[127.0,37.6],[151.2,-33.9],[174.8,-36.9],[31.2,30.0],[3.4,6.5],[18.4,-33.9],[36.8,-1.3],[145.0,-37.8]];
  var nodes = dots ? hubs.map(function () {
    var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('r', '0.0028'); c.setAttribute('fill', '#d56062'); c.setAttribute('opacity', '0');
    dots.appendChild(c);
    return c;
  }) : [];
  var last = 0;
  requestAnimationFrame(function tick(ts) {
    requestAnimationFrame(tick);
    if (last && ts - last < 33) return;
    last = ts;
    if (!window.PPS_WORLD_RINGS) return;
    var rot = (ts / 1000) * 1.1 % 360;
    globe.setAttribute('d', build(window.PPS_WORLD_RINGS, rot));
    if (grat) grat.setAttribute('d', build(lines, rot));
    nodes.forEach(function (node, i) {
      var lam = (hubs[i][0] + rot) * RAD, phi = hubs[i][1] * RAD;
      var cphi = Math.cos(phi), sphi = Math.sin(phi), clam = Math.cos(lam);
      var front = sin0 * sphi + cos0 * cphi * clam;
      if (front <= 0.02) { node.setAttribute('opacity', '0'); return; }
      node.setAttribute('cx', (cphi * Math.sin(lam)).toFixed(4));
      node.setAttribute('cy', (-(cos0 * sphi - sin0 * cphi * clam)).toFixed(4));
      node.setAttribute('opacity', (0.12 + 0.55 * (0.5 + 0.5 * Math.sin(ts / 900 + i * 1.7)) * Math.min(1, front * 3)).toFixed(3));
    });
  });
})();

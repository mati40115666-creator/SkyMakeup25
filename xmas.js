/* Sky Makeup — efectos navideños: nieve, luces en el header, gorro en el logo y botón para apagarlos.

   · Se activa solo del 1 de diciembre al 6 de enero; el resto del año no hace nada
     (no hace falta sacarlo del sitio).
   · ?navidad=1 lo fuerza (para probar fuera de fecha) y ?navidad=0 lo apaga.
   · Es decorativo: nada recibe clics (pointer-events: none) salvo el botón de abajo a la izquierda.
   · Respeta "reducir movimiento" del dispositivo: sin nieve y con luces fijas.
   · La preferencia del visitante (encendido/apagado) se recuerda en su navegador. */
(function () {
  'use strict';

  var STORAGE_KEY = 'sky-xmas';

  var param = null;
  try { param = new URLSearchParams(window.location.search).get('navidad'); } catch (e) {}
  if (param === '0') return;

  var now = new Date();
  var inSeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
  if (!inSeason && param !== '1') return;

  var root = document.documentElement;
  var enabled = true;
  try { enabled = window.localStorage.getItem(STORAGE_KEY) !== 'off'; } catch (e) {}

  var reduceMotion = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  /* ====================== Nieve ====================== */
  var canvas = document.createElement('canvas');
  canvas.className = 'xmas-snow';
  canvas.setAttribute('aria-hidden', 'true');
  var ctx = canvas.getContext('2d');
  var flakes = [];
  var raf = 0;
  var last = 0;
  var w = 0;
  var h = 0;

  function newFlake(spread) {
    var r = 1.6 + Math.random() * 2.6;
    return {
      x: Math.random() * w,
      y: spread ? Math.random() * h : -8,
      r: r,
      vy: 16 + r * 7 + Math.random() * 10,      // px por segundo; los copos grandes caen un poco más rápido
      amp: 8 + Math.random() * 18,               // balanceo lateral
      ss: 0.5 + Math.random() * 0.9,
      ph: Math.random() * 6.283,
      t: 0,
      a: 0.5 + Math.random() * 0.4,
      white: Math.random() < 0.5                 // mitad blancos (con halo rosa) y mitad rosados: el fondo del sitio es claro
    };
  }

  function sizeSnow() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // pocos copos: ~20 en un celular, hasta 55 en una pantalla grande
    var target = Math.round(Math.min(55, Math.max(20, (w * h) / 30000)));
    while (flakes.length < target) flakes.push(newFlake(true));
    if (flakes.length > target) flakes.length = target;
  }

  function frame(ts) {
    raf = window.requestAnimationFrame(frame);
    var dt = last ? Math.min((ts - last) / 1000, 0.05) : 0.016;
    last = ts;
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt;
      f.t += dt;
      if (f.y > h + 8) { flakes[i] = f = newFlake(false); }
      var x = f.x + Math.sin(f.t * f.ss + f.ph) * f.amp;
      if (f.white) {
        ctx.fillStyle = 'rgba(242,107,165,' + (f.a * 0.35).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(x, f.y, f.r + 1.2, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,' + f.a.toFixed(2) + ')';
      } else {
        ctx.fillStyle = 'rgba(244,143,184,' + f.a.toFixed(2) + ')';
      }
      ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.283); ctx.fill();
    }
  }

  function startSnow() {
    if (raf || reduceMotion.matches) return;
    sizeSnow();
    last = 0;
    raf = window.requestAnimationFrame(frame);
  }

  function stopSnow() {
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    ctx.clearRect(0, 0, w, h);
  }

  /* ====================== Luces ====================== */
  var lights = document.createElement('div');
  lights.className = 'xmas-lights';
  lights.setAttribute('aria-hidden', 'true');

  var COLORS = ['#FFC857', '#F26BA5', '#FFE9B8', '#E84C8A']; // dorado cálido, rosa chicle, blanco cálido, frambuesa claro

  function layoutLights() {
    var width = document.documentElement.clientWidth || window.innerWidth;
    var seg = width < 520 ? 40 : 52;           // separación entre foquitos
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='" + seg + "' height='14' viewBox='0 0 " + seg + " 14'>" +
      "<path d='M0 1Q" + (seg / 2) + " 13 " + seg + " 1' fill='none' stroke='#7A4A62' stroke-width='1.2'/></svg>";
    lights.style.backgroundImage = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
    lights.style.backgroundSize = seg + 'px 14px';

    var html = '';
    var count = Math.ceil(width / seg);
    for (var i = 0; i < count; i++) {
      html += '<span class="xmas-bulb" style="left:' + (i * seg + seg / 2) + 'px;--c:' +
        COLORS[i % COLORS.length] + ';animation-delay:-' + ((i * 0.37) % 2.4).toFixed(2) + 's"></span>';
    }
    lights.innerHTML = html;

    placeHat();
  }

  /* Gorro: elemento propio por encima de las luces, ubicado sobre el logo del header. */
  var hat = document.createElement('div');
  hat.className = 'xmas-hat';
  hat.setAttribute('aria-hidden', 'true');

  function placeHat() {
    var logo = document.querySelector('.sky-logo-mark');
    var r = logo ? logo.getBoundingClientRect() : null;
    if (!r || !r.width) { hat.classList.remove('xmas-placed'); return; }
    var s = r.width / 52;                       // escala si el logo cambia de tamaño
    hat.style.width = (40 * s) + 'px';
    hat.style.height = (32 * s) + 'px';
    hat.style.left = (r.left - 7 * s) + 'px';
    hat.style.top = (r.top - 9 * s) + 'px';
    hat.style.transform = 'rotate(-14deg)';
    hat.classList.add('xmas-placed');
  }

  /* ====================== Botón ====================== */
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'xmas-toggle';
  btn.innerHTML = '<span aria-hidden="true">❄</span>';

  function apply() {
    root.classList.toggle('xmas-on', enabled);
    var label = enabled ? 'Apagar efectos navideños' : 'Encender efectos navideños';
    btn.setAttribute('aria-pressed', String(enabled));
    btn.setAttribute('aria-label', label);
    btn.title = label;
    if (enabled) startSnow(); else stopSnow();
  }

  btn.addEventListener('click', function () {
    enabled = !enabled;
    try { window.localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off'); } catch (e) {}
    apply();
  });

  /* ====================== Arranque ====================== */
  document.body.appendChild(canvas);
  document.body.appendChild(lights);
  document.body.appendChild(hat);
  document.body.appendChild(btn);
  layoutLights();
  apply();

  // El header lo dibuja React un instante después: esperamos al logo para calcular el hueco de la guirnalda.
  var tries = 0;
  var wait = window.setInterval(function () {
    if (document.querySelector('.sky-logo-mark') || ++tries > 60) {
      window.clearInterval(wait);
      layoutLights();
    }
  }, 250);

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      layoutLights();
      if (raf) sizeSnow();
    }, 150);
  });

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener('change', function () {
      if (reduceMotion.matches) stopSnow(); else if (enabled) startSnow();
    });
  }
})();

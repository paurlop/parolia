// Teclado, mandos y pantalla completa de la versión web. Unreal lo carga con IntroShellScript (meta ue-shell).
// Las teclas siguen llegando al juego: aquí solo se cancela lo que haría el navegador con ellas.
(() => {
  'use strict';
  const canLock = !!(navigator.keyboard && typeof navigator.keyboard.lock === 'function');
  // Con pantalla completa, Chrome y Edge entregan estas teclas al juego: Esc no sale (mantenerla sí) y
  // Ctrl+W/T/N/número no tocan las pestañas. Alt+Tab, Windows y F11 siguen siendo del jugador.
  const LOCKED = ['Escape', 'KeyW', 'KeyT', 'KeyN', ...Array.from({ length: 10 }, (_, i) => 'Digit' + i)];
  const NAV_KEYS = new Set([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End',
    'Backspace', 'Tab', 'Alt', "'", '/', 'F1', 'F3', 'F5', 'F6', 'F7', 'F10']);
  const CLIPBOARD = new Set(['c', 'x', 'v', 'insert', 'delete']);
  const editable = (t) => !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''));
  const cover = document.getElementById('cover');
  const playing = () => !!cover && cover.hidden;

  window.addEventListener('keydown', (e) => {
    if (!playing() || editable(e.target)) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.ctrlKey || e.metaKey) {
      const devtools = e.shiftKey && (key === 'i' || key === 'j' || key === 'c');
      if (!devtools && !CLIPBOARD.has(key.toLowerCase())) e.preventDefault();
      return;
    }
    if (NAV_KEYS.has(key)) e.preventDefault();
  }, { capture: true });
  // Soltar Alt abre el menú del navegador en Windows.
  window.addEventListener('keyup', (e) => { if (playing() && e.key === 'Alt') e.preventDefault(); }, { capture: true });
  window.addEventListener('contextmenu', (e) => { if (playing() && !editable(e.target)) e.preventDefault(); }, { capture: true });
  window.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { capture: true, passive: false });
  // Botón central (desplazamiento automático) y botones laterales (atrás/adelante).
  for (const type of ['mousedown', 'mouseup', 'auxclick']) {
    window.addEventListener(type, (e) => {
      if (playing() && (e.button === 3 || e.button === 4 || (e.button === 1 && type === 'mousedown'))) e.preventDefault();
    }, { capture: true });
  }
  // Cerrar o recargar la pestaña sin querer: el navegador pregunta antes.
  window.addEventListener('beforeunload', (e) => { if (playing()) { e.preventDefault(); e.returnValue = ''; } });

  // Mandos. El motor lee navigator.getGamepads() y suma los sticks al teclado: un mando con el stick desviado, o un aparato que
  // el navegador toma por mando (volante, joystick virtual, auriculares), mueve al personaje solo y anula las teclas.
  // Un mando no cuenta hasta que se usa: un botón o, si es un mando estándar, un stick llevado lejos de su reposo (los demás
  // aparatos saltan de valor solos al conectarse). El reposo es el valor que lleva un segundo quieto. Una tecla devuelve el
  // control al teclado.
  const readPads = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : null;
  const touchPad = window.paroliaPad;   // los controles táctiles (parolia-movil.js)
  if (readPads || touchPad) {
    const WAKE = 0.6, DEAD = 0.25, STILL = 1000;
    const seen = new Map();   // hueco -> { id, rest, last, since, stuck, used, awake }
    const down = (b) => !!b && (b.pressed || b.value > 0.5);
    const filter = (pad, slot) => {
      if (!pad || !pad.connected) { seen.delete(slot); return null; }
      const now = performance.now(), standard = pad.mapping === 'standard';
      let s = seen.get(slot);
      if (!s || s.id !== pad.id) {
        s = { id: pad.id, rest: [...pad.axes], last: [...pad.axes], since: pad.axes.map(() => now), stuck: pad.buttons.map(down), used: false, awake: false };
        seen.set(slot, s);
      }
      pad.buttons.forEach((b, i) => { if (!down(b)) s.stuck[i] = false; });
      if (!s.awake) pad.axes.forEach((v, i) => {
        if (Math.abs(v - s.last[i]) > 0.05) { s.last[i] = v; s.since[i] = now; }
        else if (now - s.since[i] > STILL && (!standard || Math.abs(v) <= WAKE)) s.rest[i] = v;
      });
      const buttons = pad.buttons.map((b, i) => (s.stuck[i] ? { pressed: false, touched: false, value: 0 } : b));
      const moved = pad.axes.map((v, i) => v - (s.rest[i] || 0));
      if (!s.awake && (buttons.some(down) || (standard && moved.some((v) => Math.abs(v) > WAKE)))) {
        s.awake = s.used = true;
        console.log('PAGE GAMEPAD on ' + slot);
      }
      if (!s.used) return null;
      const axes = moved.map((v) => (!s.awake || Math.abs(v) < DEAD ? 0
        : Math.sign(v) * Math.min(1, (Math.abs(v) - DEAD) / (1 - DEAD))));
      return { id: pad.id, index: pad.index, connected: true, mapping: pad.mapping, timestamp: pad.timestamp, axes, buttons };
    };
    navigator.getGamepads = () => {
      const pads = Array.from((readPads && readPads()) || [], filter);
      if (touchPad && !pads[0]) pads[0] = touchPad();
      return pads;
    };
    window.addEventListener('keydown', () => { for (const s of seen.values()) s.awake = false; }, { capture: true });
  }

  const button = document.createElement('button');
  button.id = 'parolia-fs';
  button.type = 'button';
  button.tabIndex = -1;
  button.textContent = canLock ? 'Pantalla completa' : 'Pantalla completa: F11';
  button.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:50;padding:8px 14px;border:1px solid #fff5;'
    + 'border-radius:8px;background:#141225d9;color:#fff;font:600 14px system-ui,sans-serif;cursor:pointer';
  button.hidden = true;
  document.body.append(button);
  let hideTimer = 0;
  const offer = () => {
    clearTimeout(hideTimer);
    button.hidden = !playing() || !!document.fullscreenElement;
    if (!button.hidden) hideTimer = setTimeout(() => { button.hidden = true; }, 6000);
  };

  // Sin bloqueo de teclado (Firefox, Safari) Esc sacaría de la pantalla completa, y esos navegadores no dejan evitarlo.
  // Ahí el juego llena la pestaña y se propone F11, que no se quita con Esc.
  const enter = async () => {
    if (!canLock || document.fullscreenElement || !document.fullscreenEnabled) return;
    try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { offer(); }
  };
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement && canLock) {
      navigator.keyboard.lock(LOCKED).then(() => console.log('PAGE KEYLOCK 1'), (e) => console.log('PAGE KEYLOCK 0 ' + e));
    }
    offer();
  });
  button.addEventListener('click', () => { enter(); button.hidden = true; document.getElementById('canvas').focus(); });
  // El clic (o tecla) que quita la portada también pone la pantalla completa.
  cover.addEventListener('click', (e) => { if (cover.classList.contains('click') && !e.target.closest('button,a')) enter(); }, { capture: true });
  cover.addEventListener('keydown', (e) => { if (cover.classList.contains('click') && (e.key === 'Enter' || e.key === ' ')) enter(); }, { capture: true });
  new MutationObserver(offer).observe(cover, { attributes: true, attributeFilter: ['hidden'] });
  // Mover el ratón al borde superior vuelve a enseñar el botón.
  window.addEventListener('pointermove', (e) => { if (e.clientY < 24 && button.hidden) offer(); }, { passive: true });
})();

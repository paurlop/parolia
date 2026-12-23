// Teclado y pantalla completa de la versión web. Unreal lo carga con IntroShellScript (meta ue-shell).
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

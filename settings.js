(() => {
  const key = 'oba-settings';
  let prefs = { language: 'en', dark: false, large: false };
  try { const p = JSON.parse(localStorage.getItem(key) || '{}'); prefs = { language: p.language === 'es' ? 'es' : 'en', dark: p.dark === true, large: p.large === true }; } catch {}
  const header = document.querySelector('.site-header');
  const app = document.querySelector('#app');
  if (!header || !app) return;
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'settings-trigger'; button.textContent = '⚙'; button.setAttribute('aria-haspopup', 'dialog');
  header.append(button);
  const dialog = document.createElement('dialog'); dialog.className = 'settings-dialog'; dialog.setAttribute('aria-labelledby', 'settings-title');
  dialog.innerHTML = `<div class="settings-heading"><h2 id="settings-title"></h2><button type="button" class="settings-close">×</button></div><label for="settings-language" id="settings-language-label"></label><select id="settings-language"><option value="en">English</option><option value="es">Español</option></select><p class="settings-language-note"></p><label class="settings-toggle"><span id="settings-dark-label"></span><input id="settings-dark" type="checkbox" role="switch"></label><label class="settings-toggle"><span id="settings-large-label"></span><input id="settings-large" type="checkbox" role="switch"></label><p class="settings-status" role="status"></p><button type="button" class="settings-done"></button>`;
  document.body.append(dialog);
  const strings = {
    en: ['Settings','Language','Dark mode','Accessibility Mode: Larger Text','Done','Close settings','Changes are saved on this device.','Language changes navigation and controls. Clinical guidance remains in English.'],
    es: ['Ajustes','Idioma','Modo oscuro','Accesibilidad: texto más grande','Listo','Cerrar ajustes','Los cambios se guardan en este dispositivo.','El idioma cambia la navegación y los controles. La guía clínica permanece en inglés.']
  };
  const translations = new Map(Object.entries({Home:'Inicio',PDF:'PDF',Favorites:'Favoritos',Back:'Atrás',Search:'Buscar','Browse categories':'Explorar categorías','Choose a clinical section':'Elige una sección clínica',History:'Historial',Categories:'Categorías','Choose a category to see its emergency protocols.':'Elige una categoría para ver sus protocolos de emergencia.','Find the correct emergency protocol quickly.':'Encuentra rápidamente el protocolo de emergencia adecuado.','Add favorite':'Añadir a favoritos','Remove favorite':'Quitar de favoritos','Your profile':'Tu perfil','Name':'Nombre','Role':'Función','Type of practice':'Tipo de práctica','Location of practice':'Ubicación de la práctica','Save profile':'Guardar perfil','Save profile & sign in':'Guardar perfil e iniciar sesión','Cancel':'Cancelar','Sign out':'Cerrar sesión','Profile photo':'Foto de perfil','Remove photo':'Quitar foto'}));
  const originals = new WeakMap();
  function translate() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement.closest('script,style,.settings-dialog,.settings-trigger')) continue;
      const current = node.textContent;
      let original = originals.get(node);
      if (!original || (current !== original && current.trim() !== translations.get(original.trim()))) original = current;
      if (!translations.has(original.trim())) continue;
      originals.set(node, original);
      const next = prefs.language === 'es' ? original.replace(original.trim(), translations.get(original.trim())) : original;
      if (current !== next) node.textContent = next;
    }
    for (const input of document.querySelectorAll('#mobile-home-search, #site-search')) {
      if (!input.dataset.englishPlaceholder) input.dataset.englishPlaceholder = input.placeholder;
      input.placeholder = prefs.language === 'es' ? 'Buscar protocolos de emergencia' : input.dataset.englishPlaceholder;
    }
  }
  function apply() {
    document.documentElement.classList.toggle('app-dark', prefs.dark);
    document.documentElement.classList.toggle('app-large-text', prefs.large);
    document.documentElement.lang = prefs.language;
    const t = strings[prefs.language];
    button.setAttribute('aria-label', t[0]); button.title = t[0];
    dialog.querySelector('h2').textContent = t[0];
    dialog.querySelector('#settings-language-label').textContent = t[1];
    dialog.querySelector('#settings-dark-label').textContent = t[2];
    dialog.querySelector('#settings-large-label').textContent = t[3];
    dialog.querySelector('.settings-done').textContent = t[4];
    dialog.querySelector('.settings-close').setAttribute('aria-label', t[5]);
    dialog.querySelector('.settings-language-note').textContent = t[7];
    dialog.querySelector('#settings-language').value = prefs.language;
    dialog.querySelector('#settings-dark').checked = prefs.dark;
    dialog.querySelector('#settings-large').checked = prefs.large;
    translate();
  }
  function refresh() { button.hidden = !app.querySelector('.mobile-home-page, .home-page'); translate(); }
  button.addEventListener('click', () => { apply(); dialog.showModal(); });
  const close = () => { dialog.close(); button.focus(); };
  dialog.querySelector('.settings-close').addEventListener('click', close);
  dialog.querySelector('.settings-done').addEventListener('click', close);
  dialog.addEventListener('change', () => {
    prefs = {language: dialog.querySelector('#settings-language').value, dark: dialog.querySelector('#settings-dark').checked, large: dialog.querySelector('#settings-large').checked};
    apply();
    try { localStorage.setItem(key, JSON.stringify(prefs)); dialog.querySelector('.settings-status').textContent = strings[prefs.language][6]; }
    catch { dialog.querySelector('.settings-status').textContent = prefs.language === 'es' ? 'No se pudieron guardar los ajustes.' : 'Settings could not be saved.'; }
  });
  new MutationObserver(refresh).observe(app, { childList:true, subtree:true });
  apply(); refresh();
})();

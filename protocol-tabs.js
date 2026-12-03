(() => {
  const app = document.querySelector('#app');
  if (!app) return;
  function enhance() {
    for (const flow of app.querySelectorAll('.hypoxia-flow:not([data-tabbed]), .last-layout:not([data-tabbed]), .mental-layout:not([data-tabbed]), .mh-layout:not([data-tabbed]), .hypercapnia-layout:not([data-tabbed])')) {
      const isLast = flow.classList.contains('last-layout');
      const isMental = flow.classList.contains('mental-layout');
      const isMh = flow.classList.contains('mh-layout');
      const isHyper = flow.classList.contains('hypercapnia-layout');
      const prefix = isHyper ? 'hypercapnia' : isMh ? 'mh' : isMental ? 'mental' : isLast ? 'last' : 'hypoxia';
      const sheet = flow.closest('.anaphylaxis-sheet, .hypercapnia-sheet');
      sheet?.querySelectorAll('.section-tabs').forEach(bar => bar.remove());
      flow.classList.remove('has-section-tabs', 'section-tab-hidden');
      flow.querySelectorAll('.section-tab-hidden').forEach(panel => panel.classList.remove('section-tab-hidden'));
      if (isMental) {
        const panels = ['.mental-primary', '.labs', '.stroke', '.mental-drugs', '.mental-critical', '.mental-reversible'].map(selector => flow.querySelector(selector));
        if (panels.some(panel => !panel)) continue;
        flow.replaceChildren(...panels);
      }
      if (isMh) {
        const primary = flow.querySelector('.mh-primary');
        const care = flow.querySelector('.mh-followup');
        const triggers = flow.querySelector('.mh-trigger-box');
        const doses = flow.querySelector('.mh-dose-box');
        const differential = flow.querySelector('.mh-differential');
        if (!primary || !care || !triggers || !doses || !differential) continue;
        primary.append(care);
        flow.replaceChildren(primary, triggers, doses, differential);
      }
      if (isLast) {
        const stack = flow.querySelector('.last-dose-stack');
        if (!stack || stack.children.length !== 2) continue;
        flow.append(...Array.from(stack.children));
        stack.remove();
      }
      const sections = (isLast || isMental || isMh || isHyper) ? Array.from(flow.children) : Array.from(flow.children).filter(el => el.tagName === 'SECTION');
      if (sections.length !== (isHyper ? 2 : isMental ? 6 : (isLast || isMh) ? 4 : 5)) continue;
      flow.dataset.tabbed = 'true';
      // Same tab style and label style as every other protocol (styles.css .section-tabs).
      const labels = isHyper
        ? [['STEPS', 'Immediate actions'], ['DDX', 'Differential diagnosis']]
        : isMh
        ? [['STEPS', 'Immediate actions'], ['TRIG', 'Triggering agents'], ['DRUGS', 'Adult drug doses and hyperkalemia treatment'], ['DDX', 'Differential diagnosis']]
        : isMental
        ? [['STEPS', 'Immediate actions'], ['LABS', 'Laboratory tests'], ['STROKE', 'Stroke assessment'], ['DRUGS', 'Adult drug doses and treatment'], ['CRITICAL', 'Critical changes'], ['DDX', 'Reversible causes']]
        : isLast
        ? [['STEPS', 'Immediate actions'], ['LIPID', 'Lipid therapy and reporting'], ['ADULT', 'Adult drug doses and treatment'], ['PEDS', 'Pediatric drug doses and treatment']]
        : [['STEPS', 'Immediate actions'], ['CONSIDER', 'Considerations'], ['TESTS', 'Transfer tests'], ['CHECK', 'Equipment and patient checks'], ['DDX', 'Differential diagnosis']];
      const nav = document.createElement('nav');
      nav.className = `section-tabs${labels.length > 5 ? ' section-tabs-compact' : ''}`;
      nav.setAttribute('role', 'tablist');
      nav.setAttribute('aria-label', `${isHyper ? 'Hypercapnia' : isMh ? 'Malignant hyperthermia' : isMental ? 'Mental status' : isLast ? 'LAST' : 'Hypoxia'} checklist sections`);
      const buttons = labels.map(([short, full], i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.id = `${prefix}-tab-${i}`;
        button.className = 'section-tab';
        button.textContent = short;
        button.title = full;
        button.setAttribute('aria-label', full);
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-controls', `${prefix}-panel-${i}`);
        const panel = sections[i];
        panel.id = `${prefix}-panel-${i}`;
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', button.id);
        panel.tabIndex = 0;
        nav.append(button);
        button.addEventListener('click', () => select(i));
        button.addEventListener('keydown', event => {
          let next;
          if (event.key === 'ArrowRight') next = (i + 1) % labels.length;
          if (event.key === 'ArrowLeft') next = (i + labels.length - 1) % labels.length;
          if (event.key === 'Home') next = 0;
          if (event.key === 'End') next = labels.length - 1;
          if (next === undefined) return;
          event.preventDefault();
          select(next);
          buttons[next].focus();
        });
        return button;
      });
      function select(index) {
        sections.forEach((panel, i) => { panel.hidden = i !== index; });
        buttons.forEach((button, i) => {
          button.classList.toggle('active', i === index);
          button.setAttribute('aria-selected', String(i === index));
          button.tabIndex = i === index ? 0 : -1;
        });
      }
      flow.before(nav);
      select(0);
    }
  }
  new MutationObserver(enhance).observe(app, { childList: true, subtree: true });
  enhance();
})();

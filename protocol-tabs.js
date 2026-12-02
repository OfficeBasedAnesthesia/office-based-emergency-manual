(() => {
  const app = document.querySelector('#app');
  if (!app) return;
  function enhance() {
    for (const flow of app.querySelectorAll('.hypoxia-flow:not([data-tabbed]), .last-layout:not([data-tabbed])')) {
      const isLast = flow.classList.contains('last-layout');
      const sheet = flow.closest('.last-sheet, .hypoxia-sheet');
      sheet?.querySelectorAll('.section-tabs').forEach(bar => bar.remove());
      flow.classList.remove('has-section-tabs', 'section-tab-hidden');
      flow.querySelectorAll('.section-tab-hidden').forEach(panel => panel.classList.remove('section-tab-hidden'));
      const prefix = isLast ? 'last' : 'hypoxia';
      if (isLast) {
        const stack = flow.querySelector('.last-dose-stack');
        if (!stack || stack.children.length !== 2) continue;
        flow.append(...Array.from(stack.children));
        stack.remove();
      }
      const sections = isLast ? Array.from(flow.children) : Array.from(flow.children).filter(el => el.tagName === 'SECTION');
      if (sections.length !== (isLast ? 4 : 5)) continue;
      flow.dataset.tabbed = 'true';
      const labels = isLast
        ? [['Start', 'Immediate actions'], ['Lipid', 'Lipid therapy and reporting'], ['Adult', 'Adult drug doses and treatment'], ['Peds', 'Pediatric drug doses and treatment']]
        : [['Start', 'Immediate actions'], ['Cons.', 'Considerations'], ['Tests', 'Transfer tests'], ['Check', 'Equipment and patient checks'], ['DDx', 'Differential diagnosis']];
      const nav = document.createElement('div');
      nav.className = 'protocol-section-tabs';
      nav.setAttribute('role', 'tablist');
      nav.setAttribute('aria-label', `${isLast ? 'LAST' : 'Hypoxia'} checklist sections`);
      const description = document.createElement('p');
      description.className = 'protocol-section-description';
      description.setAttribute('aria-live', 'polite');
      const buttons = labels.map(([short, full], i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.id = `${prefix}-tab-${i}`;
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
          button.setAttribute('aria-selected', String(i === index));
          button.tabIndex = i === index ? 0 : -1;
        });
        description.textContent = labels[index][1];
        description.hidden = !isLast && index === 1;
      }
      flow.before(nav, description);
      select(0);
    }
  }
  new MutationObserver(enhance).observe(app, { childList: true, subtree: true });
  enhance();
})();

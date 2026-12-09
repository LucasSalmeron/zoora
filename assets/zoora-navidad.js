/* Navidad — pestañas de la guía de regalos por precio.
   Los links a #regalos-1, #regalos-2… (por ejemplo, los botones del
   banner navideño) abren la pestaña correspondiente y bajan hasta la sección. */
if (!customElements.get('zoora-gift-guide')) {
  customElements.define(
    'zoora-gift-guide',
    class ZooraGiftGuide extends HTMLElement {
      connectedCallback() {
        this.tabs = Array.from(this.querySelectorAll('[role="tab"]'));
        this.panels = Array.from(this.querySelectorAll('[data-gift-panel]'));
        this.step = parseInt(this.dataset.step, 10) || 10;

        this.tabs.forEach((tab, index) => {
          tab.addEventListener('click', () => this.select(index));
          tab.addEventListener('keydown', (event) => this.onTabKeydown(event, index));
        });

        this.querySelectorAll('[data-gift-more]').forEach((button) => {
          button.addEventListener('click', () => this.showMore(button));
        });

        // En el editor de temas: al elegir un rango, mostrar su pestaña.
        this.addEventListener('shopify:block:select', (event) => {
          const index = this.tabs.indexOf(event.target);
          if (index >= 0) this.select(index);
        });

        this.handleHashChange = () => this.selectFromHash(true);
        this.handleDocumentClick = (event) => this.onDocumentClick(event);
        window.addEventListener('hashchange', this.handleHashChange);
        document.addEventListener('click', this.handleDocumentClick);

        this.selectFromHash(false);
      }

      disconnectedCallback() {
        window.removeEventListener('hashchange', this.handleHashChange);
        document.removeEventListener('click', this.handleDocumentClick);
      }

      indexFromHash(hash) {
        const match = /^#regalos-(\d+)$/.exec(hash || '');
        if (!match) return -1;
        const index = parseInt(match[1], 10) - 1;
        return index >= 0 && index < this.tabs.length ? index : -1;
      }

      selectFromHash(scroll) {
        const index = this.indexFromHash(window.location.hash);
        if (index < 0) return;
        this.select(index);
        if (scroll) this.scrollToSelf();
      }

      onDocumentClick(event) {
        if (event.defaultPrevented || event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

        const link = event.target.closest('a[href*="#regalos-"]');
        if (!link) return;

        const url = new URL(link.href, window.location.href);
        if (url.origin !== window.location.origin || url.pathname !== window.location.pathname) return;

        const index = this.indexFromHash(url.hash);
        if (index < 0) return;

        event.preventDefault();
        this.select(index);
        history.replaceState(null, '', url.hash);
        this.scrollToSelf();
      }

      scrollToSelf() {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }

      select(index, focus = false) {
        this.tabs.forEach((tab, i) => {
          const active = i === index;
          tab.setAttribute('aria-selected', active ? 'true' : 'false');
          tab.tabIndex = active ? 0 : -1;
          if (this.panels[i]) this.panels[i].hidden = !active;
        });
        if (focus) this.tabs[index].focus();
      }

      onTabKeydown(event, index) {
        const last = this.tabs.length - 1;
        let next = null;
        if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1;
        if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = last;
        if (next === null) return;
        event.preventDefault();
        this.select(next, true);
      }

      showMore(button) {
        const panel = button.closest('[data-gift-panel]');
        const hiddenItems = Array.from(panel.querySelectorAll('.zoora-gifts__item--hidden'));
        const revealed = hiddenItems.slice(0, this.step);
        revealed.forEach((item) => item.classList.remove('zoora-gifts__item--hidden'));

        const remaining = hiddenItems.length - revealed.length;
        if (remaining > 0) {
          const counter = button.querySelector('[data-gift-remaining]');
          if (counter) counter.textContent = remaining;
          return;
        }

        button.closest('.zoora-gifts__more').remove();
        const firstLink =
          revealed[0] && (revealed[0].querySelector('a[id^="CardLink"]') || revealed[0].querySelector('a'));
        if (firstLink) firstLink.focus({ preventScroll: true });
      }
    }
  );
}

// Shared sidebar links for MoreThanOne Platform.
// Include with <script src="../js/admin-navigation.js" defer></script> on each admin page.
(() => {
  const links = [['Dashboard', 'dashboard.html'], ['Website', '#'], ['Categories & Collections', 'categories.html'], ['Products', 'products.html'], ['Orders', '#'], ['Customers', '#'], ['Media Library', '#'], ['Digital Files', '#'], ['Services', '#'], ['Projects', 'projects.html'], ['Content Planner', 'content-planner.html'], ['Newsletter', '#'], ['Academy', '#'], ['Analytics', '#'], ['Users', 'users.html'], ['Settings', '#']];
  function init() {
    const nav = document.querySelector('.admin-navigation');
    if (!nav) return;
    const current = window.location.pathname.split('/').pop().toLowerCase();
    const activePage = current === 'product-editor.html' || current === 'product-preview.html' ? 'products.html' : current;
    nav.replaceChildren();
    for (const [label, href] of links) {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = label;
      a.className = 'admin-nav-link';
      if (href !== '#' && href === activePage) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      }
      nav.appendChild(a);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

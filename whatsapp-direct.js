/* Open WhatsApp directly on mobile; retain normal web links on desktop. */
(function () {
  document.addEventListener('click', function (event) {
    const link = event.target.closest && event.target.closest('a[href^="https://wa.me/254797505675"]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (!/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return;
    const web = new URL(link.href);
    if (web.hostname !== 'wa.me' || web.pathname !== '/254797505675') return;
    event.preventDefault();
    const direct = 'whatsapp://send?phone=254797505675' +
      (web.searchParams.has('text') ? '&text=' + encodeURIComponent(web.searchParams.get('text')) : '');
    window.location.href = direct;
  });
})();

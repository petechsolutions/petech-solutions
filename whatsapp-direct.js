/* Open WhatsApp directly on mobile; keep the web link as a fallback. */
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
    let notice = document.getElementById('wa-fallback-notice');
    if (!notice) {
      notice = document.createElement('div');
      notice.id = 'wa-fallback-notice';
      notice.setAttribute('role', 'status');
      notice.style.cssText = 'position:fixed;bottom:20px;left:5%;right:5%;z-index:9999;background:#fff;color:#123;padding:14px;border:1px solid #ccc;border-radius:10px;box-shadow:0 3px 12px #0003;font:14px sans-serif;';
      document.body.appendChild(notice);
    }
    notice.replaceChildren(document.createTextNode('If WhatsApp did not open, '));
    const fallback = document.createElement('a');
    fallback.href = web.href;
    fallback.textContent = 'continue using the web link';
    fallback.style.cssText = 'color:#075e54;text-decoration:underline;';
    notice.appendChild(fallback);
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Dismiss';
    close.style.cssText = 'margin-left:10px;color:#123;background:#eee;border:1px solid #ccc;border-radius:4px;padding:4px;';
    close.onclick = function () { notice.remove(); };
    notice.appendChild(close);
    window.location.href = direct;
  });
})();

/* Kaldığın sayfaya dön (yalnızca veri kaydı açıkken) */
(function() {
    try {
        if (localStorage.getItem('nm-autosave') !== '1') return;
        var page = location.pathname.split('/').pop() || 'index.html';
        var last = localStorage.getItem('nm-last-page');
        if (last === 'bildirimler.html') last = 'ayarlar.html';
        var fresh = !sessionStorage.getItem('nm-open');
        sessionStorage.setItem('nm-open', '1');
        if (fresh && page === 'NextMove.html' && last && last !== page) { location.replace(last); return; }
        if (page !== 'index.html') localStorage.setItem('nm-last-page', page);
    } catch (e) {}
})();

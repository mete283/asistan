/* Görünüm: tema (sistem/karanlık/aydınlık) ve yazı boyutu, tüm sayfalarda */
(function () {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    function mode() { return get('nextmove-theme-mode') || get('nextmove-theme') || 'system'; }
    function scale() { return parseFloat(get('nextmove-fontscale')) || 1; }
    var done = [], obs, queued = false;

    function theme() {
        var m = mode(), t = m === 'system' ? (mq.matches ? 'dark' : 'light') : m;
        set('nextmove-theme', t);
        if (document.body) document.body.classList.toggle('dark', t === 'dark');
    }
    function fonts() {
        queued = false;
        if (obs) obs.disconnect();
        done.forEach(function (d) { d[0].style.fontSize = d[1]; });
        done = [];
        var s = scale();
        if (s !== 1) {
            var list = [];
            document.body.querySelectorAll('*:not(script):not(style):not(svg):not(svg *)').forEach(function (el) {
                list.push([el, el.style.fontSize, parseFloat(getComputedStyle(el).fontSize) * (el.tagName === 'I' ? 1 : s)]);
            });
            list.forEach(function (d) { d[0].style.fontSize = d[2] + 'px'; done.push(d); });
        }
        if (obs) obs.observe(document.body, { childList: true, subtree: true });
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(fonts); } }

    var saved = get('nextmove-theme-mode') || get('nextmove-theme') || 'system';
    set('nextmove-theme-mode', saved);
    theme();
    document.addEventListener('DOMContentLoaded', function () {
        theme();
        obs = new MutationObserver(queue);
        /* Tailwind stilleri yüklendikten sonra ölç */
        if (scale() !== 1) queue(); else obs.observe(document.body, { childList: true, subtree: true });
    });
    window.addEventListener('load', queue);
    window.addEventListener('pageshow', function (e) { if (e.persisted) { theme(); queue(); } });
    if (mq.addEventListener) mq.addEventListener('change', theme); else if (mq.addListener) mq.addListener(theme);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) theme(); });
    window.addEventListener('focus', theme);
    /* Eski sürümden kalan 'Karışık (TR + EN)' seçimini Otomatik'e çevir */
    try { if (localStorage.getItem('nextmove-language') === 'mix') localStorage.setItem('nextmove-language', 'auto'); } catch (e) {}

    window.Gorunum = {
        mode: mode, scale: scale,
        setMode: function (m) { set('nextmove-theme-mode', m); theme(); },
        setScale: function (s) { set('nextmove-fontscale', s); fonts(); }
    };
})();

/* Performans modu: animasyon, geçiş, bulanıklık kapanır, tüm sayfalarda */
(function () {
    var st = document.createElement('style');
    st.textContent = 'html.nm-perf *:not(.fa-spin):not(.animate-spin):not(.wait):not(.toggle),html.nm-perf *:not(.toggle)::before,html.nm-perf *:not(.toggle)::after{' +
        'transition:none!important;animation-duration:.001s!important;animation-iteration-count:1!important;' +
        'backdrop-filter:none!important;-webkit-backdrop-filter:none!important;scroll-behavior:auto!important}';
    document.head.appendChild(st);
    function apply() {
        var on = false;
        try { on = localStorage.getItem('nextmove-perf-mode') === '1'; } catch (e) {}
        document.documentElement.classList.toggle('nm-perf', on);
    }
    apply();
    window.addEventListener('pageshow', apply);
    window.Performans = { apply: apply };
})();

/* Çeviri: uygulama kendi içinde çevirmez, tarayıcının çevirisi kullanılır.
   Kullanıcıya ait ve yapay zekâ içeriği çeviriden korunur. */
(function () {
    function protect() {
        document.querySelectorAll('textarea,input,#displayName,#bioText,#resultsSection,#emotionList').forEach(function (el) {
            el.setAttribute('translate', 'no');
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', protect); else protect();
    /* Eski dil paketlerinin cihazda kalan verisini temizle */
    try {
        Object.keys(localStorage).forEach(function (k) {
            if (/^nextmove-(i18n|pack|pct|srcfp)-/.test(k) || k === 'nextmove-lang') localStorage.removeItem(k);
        });
    } catch (e) {}
})();


/* Üstten gelen bildirimler (#toast): yana kaydırarak kapat, tüm sayfalarda */
(function () {
    var st = document.createElement('style');
    st.textContent = '#toast{touch-action:none;user-select:none;-webkit-user-select:none;pointer-events:none!important}' +
        '#toast.show,#toast.translate-y-0{pointer-events:auto!important}' +
        /* Tüm sayfalarda aynı kapsül görünümü (çevrimdışı sayfasındaki gibi) */
        'html body #toast{left:16px;right:16px;margin-left:auto;margin-right:auto;width:fit-content;max-width:calc(100% - 32px);' +
        'gap:10px;padding:12px 20px;border-radius:9999px;font-size:13px;font-weight:600;line-height:1.45;box-shadow:0 6px 20px rgba(0,0,0,.2)}' +
        'html body #toast i{flex-shrink:0}';
    document.head.appendChild(st);
    var t = null, id = null, x0 = 0, y0 = 0, dx = 0, dy = 0;
    function reset(el) {
        el.style.transition = el.style.transform = el.style.opacity = '';
    }
    document.addEventListener('pointerdown', function (e) {
        var el = e.target.closest && e.target.closest('#toast');
        if (!el || !(el.classList.contains('show') || el.classList.contains('translate-y-0'))) return;
        t = el; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; dy = 0;
        el.style.transition = 'none';
        try { el.setPointerCapture(id); } catch (err) {}
    });
    document.addEventListener('pointermove', function (e) {
        if (!t || e.pointerId !== id) return;
        dx = e.clientX - x0;
        dy = Math.min(0, e.clientY - y0);
        var yukari = -dy > Math.abs(dx);
        t.style.transform = yukari ? 'translateY(' + dy + 'px)' : 'translateX(' + dx + 'px)';
        t.style.opacity = Math.max(0, 1 - (yukari ? -dy / 100 : Math.abs(dx) / 220));
    });
    function end(e) {
        if (!t || e.pointerId !== id) return;
        var el = t; t = null;
        var yukari = -dy > Math.abs(dx) && -dy > 20;
        el.style.transition = 'transform .2s, opacity .2s';
        if (yukari || Math.abs(dx) > 40) {
            // Kapatılan uyarı hemen dokunuşları bırakır, altındaki düğmeye basılabilir
            el.style.setProperty('pointer-events', 'none', 'important');
            el.style.transform = yukari ? 'translateY(-200%)' : 'translateX(' + (dx > 0 ? 120 : -120) + '%)';
            el.style.opacity = '0';
            setTimeout(function () {
                var tw = el.classList.contains('translate-y-0');
                el.classList.remove('show', 'translate-y-0', 'opacity-100');
                if (tw) el.classList.add('-translate-y-[120%]', 'opacity-0');
                reset(el);
                el.style.pointerEvents = '';
            }, 220);
        } else {
            el.style.transform = '';
            el.style.opacity = '';
            setTimeout(function () { reset(el); }, 220);
        }
    }
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
})();


/* Sabit üst şerit; uçlarda esneme yok */
(function () {
    if (window.__serit) return;
    window.__serit = true;

    var stil = document.createElement('style');
    // Sayfanın kendisi hiç kaymaz; yalnızca şeridin altındaki alan kayar. Böylece şerit yerinden oynayamaz.
    stil.textContent = 'html,body{overscroll-behavior:none}' +
        'html.nm-sabit,html.nm-sabit body{height:100%!important;min-height:0!important;overflow:hidden!important}' +
        'html.nm-sabit body{display:flex!important;flex-direction:column!important}' +
        'html.nm-sabit body>header{position:relative!important;top:0;flex:none;width:100%;z-index:40;box-sizing:border-box;' +
        'background-color:#fff;touch-action:none}body.dark>header{background-color:#121212}' +
        '#nm-govde{flex:1 1 0;min-height:0;width:100%;overflow-x:hidden;overflow-y:auto;overscroll-behavior:none}' +
        '#nm-govde>*{flex-shrink:0}';
    document.head.appendChild(stil);

    var govde = null;
    function seritKur() {
        var h = document.querySelector('body>header');
        if (!h || govde) return;
        govde = document.createElement('div');
        govde.id = 'nm-govde';
        var b = getComputedStyle(document.body);
        if (b.display === 'flex') { govde.style.display = 'flex'; govde.style.flexDirection = 'column'; }
        // Alt çubuk, bildirim ve pencereler (fixed) body'de kalır
        Array.prototype.slice.call(document.body.children).forEach(function (c) {
            if (c === h || /^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(c.tagName)) return;
            if (getComputedStyle(c).position === 'fixed') return;
            govde.appendChild(c);
        });
        document.body.insertBefore(govde, h.nextSibling);
        document.documentElement.classList.add('nm-sabit');
        window.scrollTo = govde.scrollTo.bind(govde);
        h.addEventListener('touchmove', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', seritKur);
    else seritKur();

    // İç kaydırma alanlarında da telefonun esneme efekti çıkmasın
    document.addEventListener('touchstart', function (e) {
        for (var el = e.target; el instanceof Element; el = el.parentElement) {
            if (el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY))
                el.style.overscrollBehaviorY = 'none';
        }
    }, { capture: true, passive: true });
})();


/* Kaybolan dokunuşlar: bazı telefonlar uyarı kaydırıldıktan sonraki dokunuşta tıklama üretmiyor */
(function () {
    if (window.__dokunusYedegi) return;
    window.__dokunusYedegi = true;

    // Uyarıyı kaydırmak sayfa kaydırmasına dönüşmesin
    document.addEventListener('touchmove', function (e) {
        var el = e.target.nodeType === 1 ? e.target : e.target.parentElement;
        if (el && el.closest('#toast') && e.cancelable) e.preventDefault();
    }, { capture: true, passive: false });

    var bas = null, sonTik = 0, yedek = null, sonKayma = 0;
    window.addEventListener('scroll', function () { sonKayma = performance.now(); }, { capture: true, passive: true });

    window.addEventListener('click', function (e) {
        // Yedek tıklamadan sonra telefonunki de gelirse ikinci kez çalışmasın
        if (e.isTrusted && yedek && yedek.el.contains(e.target) && performance.now() - yedek.zaman < 400) {
            yedek = null;
            e.preventDefault(); e.stopImmediatePropagation();
            return;
        }
        sonTik = performance.now();
    }, true);

    document.addEventListener('touchstart', function (e) {
        bas = null;
        if (e.touches.length !== 1) return;
        if (performance.now() - sonKayma < 100) return;   // kayan sayfayı durdurmak için dokunuldu
        var t = e.touches[0], el = e.target.nodeType === 1 ? e.target : e.target.parentElement;
        el = el && el.closest('button,a,label,summary,input[type="checkbox"],input[type="radio"],[onclick],[role="button"]');
        if (el) bas = { el: el, x: t.clientX, y: t.clientY, zaman: performance.now() };
    }, { capture: true, passive: true });

    document.addEventListener('touchend', function (e) {
        var b = bas; bas = null;
        if (!b || e.touches.length || e.defaultPrevented) return;
        var t = e.changedTouches[0], bitis = performance.now();
        if (bitis - b.zaman > 500 || Math.hypot(t.clientX - b.x, t.clientY - b.y) > 12) return;
        setTimeout(function () {
            if (sonTik >= bitis || b.el.disabled || !b.el.isConnected) return;   // tıklama zaten geldi
            b.el.click();
            yedek = { el: b.el, zaman: performance.now() };
        }, 90);
    }, { passive: true });
})();

/* Koyu temada sayfa başlığı beyaz kalmasın */
(function () {
    var st = document.createElement('style');
    st.textContent = 'html body.dark header{background:#121212!important}';
    document.head.appendChild(st);
})();

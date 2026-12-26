/* NextMove profil düzenleme (isim, biyografi, profil resmi)
   Kullanım: ProfilDuzenleme.open(function() { ...kaydedilince/değişince çağrılır... })
   Gerekli: profilresmi.js (resim kırpma). Karanlık tema: body.dark */
(function() {
    var NAME_KEY = 'nextmove-name', BIO_KEY = 'nextmove-bio', NAME_MAX = 20, BIO_MAX = 150;
    var CSS =
    '.pd-root{position:fixed;inset:0;z-index:900;background:#fff;color:#1a1a1a;display:flex;flex-direction:column;font-family:Inter,-apple-system,sans-serif;transform:translateY(100%);transition:transform .28s cubic-bezier(.32,.72,0,1)}' +
    '.pd-root.show{transform:none}' +
    'body.dark .pd-root{background:#121212;color:#e8eaed}' +
    '.pd-head{display:flex;align-items:center;padding:max(16px,env(safe-area-inset-top)) 16px 12px}' +
    '.pd-x{width:44px;height:44px;border-radius:50%;border:none;background:#f0f1f3;color:#5f6368;font-size:16px;cursor:pointer}' +
    'body.dark .pd-x{background:#2c2c2e;color:#e8eaed}' +
    '.pd-title{flex:1;margin-left:12px;font-size:18px;font-weight:600}' +
    '.pd-save{border:none;background:#3b82f6;color:#fff;font-size:15px;font-weight:600;padding:10px 22px;border-radius:9999px;cursor:pointer}' +
    '.pd-body{flex:1;overflow-y:auto;padding:12px 20px 40px;max-width:520px;width:100%;margin:0 auto}' +
    '.pd-av{display:block;margin:8px auto 4px;width:104px;height:104px;border-radius:50%;overflow:hidden;background:#e8eaed;border:none;padding:0;cursor:pointer}' +
    'body.dark .pd-av{background:#2c2c2e}' +
    '.pd-av img,.pd-av svg{width:100%;height:100%;object-fit:cover;display:block}' +
    '.pd-chg{display:block;margin:6px auto 22px;background:none;border:none;color:#3b82f6;font-size:14px;font-weight:600;cursor:pointer}' +
    '.pd-lbl{display:flex;justify-content:space-between;font-size:13px;color:#9aa0a6;margin:0 4px 6px}' +
    '.pd-in{width:100%;box-sizing:border-box;border:none;outline:none;background:#f5f6f8;color:#1a1a1a;border-radius:14px;padding:14px 16px;font:500 16px Inter,-apple-system,sans-serif;margin-bottom:18px;resize:none}' +
    'body.dark .pd-in{background:#2c2c2e;color:#e8eaed}' +
    '.pd-bg{position:absolute;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;touch-action:none;opacity:0;visibility:hidden;transition:opacity .35s ease,visibility 0s linear .35s}' +
    '.pd-bg.show{opacity:1;visibility:visible;transition:opacity .35s ease,visibility 0s}' +
    '.pd-sheet{width:100%;background:#fff;border-radius:24px 24px 0 0;padding:16px 16px max(20px,env(safe-area-inset-bottom));transform:translateY(100%);transition:transform .4s cubic-bezier(.32,.72,0,1)}' +
    '.pd-bg.show .pd-sheet{transform:none}' +
    'body.dark .pd-sheet{background:#1e1e1e}' +
    '.pd-opt{display:flex;align-items:center;gap:12px;width:100%;border:none;background:none;color:inherit;font-size:16px;font-weight:500;padding:14px 8px;cursor:pointer;text-align:left}' +
    '.pd-opt.danger{color:#ef4444}';

    function esc(s) { return String(s).replace(/[&<>"]/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function store(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }

    function open(onChange) {
        if (document.querySelector('.pd-root')) return;
        if (!document.getElementById('pd-css')) {
            var st = document.createElement('style'); st.id = 'pd-css'; st.textContent = CSS; document.head.appendChild(st);
        }
        var root = document.createElement('div');
        root.className = 'pd-root';
        root.innerHTML =
            '<div class="pd-head"><button type="button" class="pd-x" aria-label="Kapat"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:auto"><path d="M6 6l12 12M18 6L6 18"/></svg></button><span class="pd-title">Profili düzenle</span><button type="button" class="pd-save">Kaydet</button></div>' +
            '<div class="pd-body">' +
                '<button type="button" class="pd-av" aria-label="Profil resmi"></button>' +
                '<button type="button" class="pd-chg">Resmi değiştir</button>' +
                '<div class="pd-lbl"><span>İsim</span><span class="pd-nc"></span></div>' +
                '<input type="text" class="pd-in pd-name" maxlength="' + NAME_MAX + '" placeholder="İsim">' +
                '<div class="pd-lbl"><span>Biyografi</span><span class="pd-bc"></span></div>' +
                '<textarea class="pd-in pd-bio" rows="4" maxlength="' + BIO_MAX + '" placeholder="Kendinden bahset"></textarea>' +
            '</div>' +
            '<div class="pd-bg"><div class="pd-sheet">' +
                '<button type="button" class="pd-opt pd-gal"><i class="fa-solid fa-images"></i>Galeri veya Google Fotoğraflar</button>' +
                '<button type="button" class="pd-opt pd-cam"><i class="fa-solid fa-camera"></i>Fotoğraf çek</button>' +
                '<button type="button" class="pd-opt pd-rem danger"><i class="fa-solid fa-trash-can"></i>Fotoğrafı kaldır</button>' +
            '</div></div>' +
            '<input type="file" accept="image/*" class="pd-f1" style="display:none">' +
            '<input type="file" accept="image/*" capture="user" class="pd-f2" style="display:none">';
        document.body.appendChild(root);
        var prevOv = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        requestAnimationFrame(function() { root.classList.add('show'); });

        function $(s) { return root.querySelector(s); }
        var nameIn = $('.pd-name'), bioIn = $('.pd-bio'), av = $('.pd-av'), bg = $('.pd-bg');
        nameIn.value = store(NAME_KEY);
        bioIn.value = store(BIO_KEY);
        function counts() {
            $('.pd-nc').textContent = nameIn.value.length + '/' + NAME_MAX;
            $('.pd-bc').textContent = bioIn.value.length + '/' + BIO_MAX;
        }
        nameIn.oninput = bioIn.oninput = counts; counts();

        function showAv() {
            var d = window.ProfilResmi ? ProfilResmi.get() : '';
            av.innerHTML = d ? '<img alt="Profil resmi" src="' + esc(d) + '">' :
                '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><circle cx="50" cy="38" r="17" fill="#a3aab3"/><path d="M16 100C16 76 30 64 50 64s34 12 34 36z" fill="#a3aab3"/></svg>';
            $('.pd-rem').style.display = d ? '' : 'none';
        }
        showAv();

        function sheet(on) { bg.classList.toggle('show', on); }
        av.onclick = $('.pd-chg').onclick = function() { sheet(true); };
        /* Boş yerde parmak gezdirilirse kapanmaz; parmak çekilince (veya dokunup bırakınca) yavaşça kapanır */
        var bgDown = false;
        bg.addEventListener('pointerdown', function(e) { bgDown = (e.target === bg); });
        bg.addEventListener('pointerup', function(e) { if (bgDown) { bgDown = false; sheet(false); } });
        bg.addEventListener('pointercancel', function() { bgDown = false; });
        /* Paneli tutup aşağı sürükleyerek kapat */
        (function() {
            var sh = $('.pd-sheet'), sy = 0, dy = 0, drag = false, t0 = 0;
            sh.style.touchAction = 'none';
            sh.addEventListener('pointerdown', function(e) {
                if (e.button > 0) return;
                drag = true; sy = e.clientY; dy = 0; t0 = Date.now();
            });
            sh.addEventListener('pointermove', function(e) {
                if (!drag) return;
                dy = Math.max(0, e.clientY - sy);
                if (dy < 6 && !sh.style.transform) return;
                if (!sh.style.transition) { sh.style.transition = 'none'; try { sh.setPointerCapture(e.pointerId); } catch (x) {} }
                sh.style.transform = 'translateY(' + dy + 'px)';
                bg.style.opacity = String(Math.max(0.2, 1 - dy / 400));
            });
            function end() {
                if (!drag) return;
                drag = false;
                var fast = dy / Math.max(1, Date.now() - t0) > 0.5;
                sh.style.transition = ''; sh.style.transform = ''; bg.style.opacity = '';
                if (dy > 90 || (fast && dy > 25)) sheet(false);
            }
            sh.addEventListener('pointerup', end);
            sh.addEventListener('pointercancel', end);
        })();
        $('.pd-gal').onclick = function() { sheet(false); $('.pd-f1').click(); };
        $('.pd-cam').onclick = function() { sheet(false); $('.pd-f2').click(); };
        $('.pd-rem').onclick = function() { sheet(false); ProfilResmi.clear(); showAv(); if (onChange) onChange(); };
        function pick(inp) {
            var f = inp.files && inp.files[0]; inp.value = '';
            if (f) ProfilResmi.open(f, function() { showAv(); if (onChange) onChange(); });
        }
        $('.pd-f1').onchange = function() { pick(this); };
        $('.pd-f2').onchange = function() { pick(this); };

        function close() {
            root.classList.remove('show');
            document.body.style.overflow = prevOv;
            setTimeout(function() { root.remove(); }, 300);
        }
        $('.pd-x').onclick = close;
        $('.pd-save').onclick = function() {
            var n = nameIn.value.trim();
            if (!n) n = 'User' + Math.floor(1000 + Math.random() * 9000);
            try {
                localStorage.setItem(NAME_KEY, n.slice(0, NAME_MAX));
                localStorage.setItem(BIO_KEY, bioIn.value.trim().slice(0, BIO_MAX));
            } catch (e) {}
            close();
            if (onChange) onChange();
        };
    }

    window.ProfilDuzenleme = { open: open };
})();

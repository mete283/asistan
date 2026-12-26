/* NextMove profil resmi kırpma arayüzü (TikTok tarzı)
   Kullanım: ProfilResmi.open(file, function(dataUrl) { ... })  |  ProfilResmi.get()  |  ProfilResmi.clear() */
(function() {
    var KEY = 'nextmove-avatar', OUT = 512;

    function get() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
    function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }

    function open(file, onDone) {
        if (!file || !/^image\//.test(file.type)) return;
        var url = URL.createObjectURL(file);
        var img = new Image();
        img.onload = function() { build(img, url, onDone); };
        img.onerror = function() { URL.revokeObjectURL(url); alert('Görsel açılamadı.'); };
        img.src = url;
    }

    function build(img, url, onDone) {
        var iw = img.naturalWidth, ih = img.naturalHeight;
        var root = document.createElement('div');
        root.style.cssText = 'position:fixed;inset:0;z-index:1000;background:#000;display:flex;flex-direction:column;touch-action:none;user-select:none;-webkit-user-select:none;font-family:Inter,-apple-system,sans-serif';
        root.innerHTML =
            '<div class="pr-stage" style="position:relative;flex:1;overflow:hidden;touch-action:none"></div>' +
            '<p style="position:absolute;top:max(18px,env(safe-area-inset-top));left:0;right:0;text-align:center;color:#fff;font-size:15px;font-weight:600;margin:0;pointer-events:none">Profil resmi</p>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;padding:14px 20px max(18px,env(safe-area-inset-bottom));background:#000">' +
                '<button type="button" class="pr-cancel" style="background:none;border:none;color:#fff;font-size:16px;font-weight:600;padding:10px 14px;cursor:pointer">İptal</button>' +
                '<button type="button" class="pr-ok" style="background:#3b82f6;border:none;color:#fff;font-size:16px;font-weight:600;padding:10px 26px;border-radius:9999px;cursor:pointer">Tamam</button>' +
            '</div>';
        document.body.appendChild(root);
        var prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        var stage = root.querySelector('.pr-stage');
        img.draggable = false;
        img.style.cssText = 'position:absolute;left:0;top:0;transform-origin:0 0;max-width:none;pointer-events:none;will-change:transform';
        img.width = iw; img.height = ih;
        stage.appendChild(img);

        var frame = document.createElement('div');
        stage.appendChild(frame);

        var W, H, S, cx0, cy0, minS, maxS, s, ox = 0, oy = 0; /* ox,oy: görsel merkezinin kare merkezine göre kayması */

        function clamp() {
            var mx = Math.max(0, (iw * s - S) / 2), my = Math.max(0, (ih * s - S) / 2);
            ox = Math.max(-mx, Math.min(mx, ox));
            oy = Math.max(-my, Math.min(my, oy));
        }
        function render() {
            clamp();
            var x = cx0 + ox - iw * s / 2, y = cy0 + oy - ih * s / 2;
            img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
        }
        function layout(first) {
            W = stage.clientWidth; H = stage.clientHeight;
            S = Math.min(W - 32, H - 120, 420);
            cx0 = W / 2; cy0 = H / 2;
            var ratio = first ? 1 : s / minS;
            minS = S / Math.min(iw, ih); maxS = minS * 6;
            s = Math.max(minS, Math.min(maxS, minS * ratio));
            frame.style.cssText = 'position:absolute;pointer-events:none;box-sizing:border-box;left:' + (cx0 - S / 2) + 'px;top:' + (cy0 - S / 2) + 'px;width:' + S + 'px;height:' + S + 'px;' +
                'border:2px solid #fff;box-shadow:0 0 0 9999px rgba(0,0,0,0.72);' +
                'background-image:linear-gradient(rgba(255,255,255,.35),rgba(255,255,255,.35)),linear-gradient(rgba(255,255,255,.35),rgba(255,255,255,.35)),linear-gradient(rgba(255,255,255,.35),rgba(255,255,255,.35)),linear-gradient(rgba(255,255,255,.35),rgba(255,255,255,.35));' +
                'background-size:1px 100%,1px 100%,100% 1px,100% 1px;background-repeat:no-repeat;' +
                'background-position:33.33% 0,66.66% 0,0 33.33%,0 66.66%';
            render();
        }
        layout(true);
        window.addEventListener('resize', onResize);
        function onResize() { layout(false); }

        /* Sürükle + iki parmakla yakınlaştır */
        var ptrs = {}, lastD = 0, lastMx = 0, lastMy = 0;
        function pts() { return Object.keys(ptrs).map(function(k) { return ptrs[k]; }); }
        function sync() {
            var p = pts();
            if (p.length === 1) { lastMx = p[0].x; lastMy = p[0].y; }
            if (p.length >= 2) {
                lastD = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
                lastMx = (p[0].x + p[1].x) / 2; lastMy = (p[0].y + p[1].y) / 2;
            }
        }
        stage.addEventListener('pointerdown', function(e) {
            ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
            try { stage.setPointerCapture(e.pointerId); } catch (x) {}
            sync();
        });
        stage.addEventListener('pointermove', function(e) {
            if (!ptrs[e.pointerId]) return;
            ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
            var p = pts(), mx, my;
            if (p.length >= 2) {
                var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
                mx = (p[0].x + p[1].x) / 2; my = (p[0].y + p[1].y) / 2;
                if (lastD > 0) {
                    var ns = Math.max(minS, Math.min(maxS, s * d / lastD)), k = ns / s;
                    ox *= k; oy *= k; s = ns;
                }
                lastD = d;
            } else { mx = p[0].x; my = p[0].y; }
            ox += mx - lastMx; oy += my - lastMy;
            lastMx = mx; lastMy = my;
            render();
        });
        function up(e) { delete ptrs[e.pointerId]; sync(); }
        stage.addEventListener('pointerup', up);
        stage.addEventListener('pointercancel', up);
        stage.addEventListener('wheel', function(e) {
            e.preventDefault();
            var ns = Math.max(minS, Math.min(maxS, s * (e.deltaY < 0 ? 1.08 : 1 / 1.08))), k = ns / s;
            ox *= k; oy *= k; s = ns; render();
        }, { passive: false });

        function close() {
            window.removeEventListener('resize', onResize);
            document.body.style.overflow = prevOverflow;
            URL.revokeObjectURL(url);
            root.remove();
        }
        root.querySelector('.pr-cancel').onclick = close;
        root.querySelector('.pr-ok').onclick = function() {
            var srcSize = S / s;
            var sx = (iw * s / 2 - ox - S / 2) / s, sy = (ih * s / 2 - oy - S / 2) / s;
            var c = document.createElement('canvas');
            c.width = c.height = OUT;
            var ctx = c.getContext('2d');
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, OUT, OUT);
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, sx, sy, srcSize, srcSize, 0, 0, OUT, OUT);
            var data = c.toDataURL('image/jpeg', 0.88);
            try { localStorage.setItem(KEY, data); } catch (e) { alert('Resim kaydedilemedi (depolama dolu).'); return; }
            close();
            if (onDone) onDone(data);
        };
    }

    window.ProfilResmi = { open: open, get: get, clear: clear };
})();

/* NextMove ilk açılış onay ekranı — index.html tarafından başlatılır.
   Kullanım: NextMoveOnay(onayTamamOlunca);
   Metin değişirse VERSION artırılır (NextMove.html içindeki koruma kodundaki sayıyla aynı tutulmalı). */
(function() {
    var KEY = 'nextmove-consent', VERSION = 2;

    function accepted() {
        try { var c = JSON.parse(localStorage.getItem(KEY) || 'null'); return !!(c && c.v === VERSION); } catch (e) { return false; }
    }

    var ITEMS = [
        { t: 'Yaşımın 18 veya daha büyük olduğunu beyan ederim.', l: 'Yaş sınırı', h: 'Yaş sınırı',
          p: ['NextMove; flört, ilişki ve kişisel sohbetler gibi konularda öneriler üretebildiği için yalnızca 18 yaşını doldurmuş kullanıcılar içindir.', '18 yaşından küçükseniz uygulamayı kullanmamalısınız.'] },
        { t: 'Gönderdiğim içeriklerin yanıt üretmek için Google Gemini servisine iletileceğini kabul ederim.', l: 'Neler paylaşılır?', h: 'Neler paylaşılır?',
          p: ['Yanıt üretebilmek için yüklediğin ekran görüntüleri, yazdığın mesajlar, eklediğin bağlam notu ve cevap ayarların doğrudan Google Gemini servisine gönderilir. Bu içerikler uygulama tarafından başka bir yere iletilmez.', 'Google tarafında verilerin işlenmesi ve saklanması, Google’ın kendi kullanım koşullarına ve gizlilik politikasına tabidir. Ücretsiz key ile gönderdiklerin Google tarafından ürün geliştirmede kullanılabilir ve insan incelemeciler tarafından okunabilir.'] },
        { t: 'Adımın, ayarlarımın, API key bilgimin ve son analizimin yalnızca bu cihazda saklandığını anladım.', l: 'Cihazda saklananlar', h: 'Cihazında saklananlar',
          p: ['Adın, profil resmin, tema ve cevap ayarların, API key bilgin ve son analizin sonucu yalnızca bu cihazda tutulur. Uygulama hesap veya üyelik istemez.', 'Yeni analiz tuşuna bastığında son analiz kaydı silinir. Tarayıcı ya da uygulama verilerini temizlersen her şey kalıcı olarak silinir.'] },
        { t: 'API key bilgimin güvenliğinden ve Google tarafındaki kullanım ile ücretlendirmeden benim sorumlu olduğumu kabul ederim.', l: 'API key sorumluluğu', h: 'API key sorumluluğu',
          p: ['Uygulamayı kullanmak için kendi Gemini API key bilgini eklemen gerekir. Key bilginin gizliliği, güvenliği ve Google tarafındaki kullanım ve ücretlendirme koşulları sana aittir.', 'Key bilgini kimseyle paylaşma; sızdığından şüphelenirsen Google AI Studio üzerinden silip yenisini oluştur.'] },
        { t: 'Yüklediğim sohbetlerdeki diğer kişilerin gizliliğine saygı göstereceğimi kabul ederim.', l: 'Başkalarının gizliliği', h: 'Başkalarının gizliliği',
          p: ['Yüklediğin sohbetlerde başka kişilerin yazıları ve bilgileri bulunur. Bu içerikleri yalnızca kendi sohbetlerin için ve o kişilerin gizliliğine saygı göstererek kullanmalısın.', 'Şifre, banka bilgisi, kimlik numarası, doğrulama kodu gibi hassas bilgiler içeren görüntüleri yüklemeden önce o kısımları kapat.'] },
        { t: 'Yapay zeka önerilerinin hatalı olabileceğini ve göndereceğim mesajlardan benim sorumlu olduğumu kabul ederim.', l: 'Yapay zeka sınırları', h: 'Yapay zeka hata yapabilir',
          p: ['Önerilen yanıtlar, duygu analizleri ve olası tepki yüzdeleri yapay zekanın tahminidir. Yanlış, yetersiz ya da duruma uygun olmayabilir.', 'Bir mesajı göndermeden önce kontrol etmek ve kararı vermek tamamen sana aittir.'] },
        { t: 'NextMove’u taciz, tehdit, aldatma veya yasa dışı amaçlarla kullanmayacağımı kabul ederim.', l: 'Doğru kullanım', h: 'Doğru kullanım',
          p: ['NextMove’u başkalarını taciz etmek, aldatmak, tehdit etmek, manipüle etmek ya da yasalara aykırı herhangi bir amaçla kullanmamayı kabul edersin.', 'Uygulama bu tür kullanımlardan sorumlu tutulamaz.'] },
        { t: 'Bu bilgilendirmenin zamanla güncellenebileceğini ve gerektiğinde onayımın yeniden istenebileceğini kabul ederim.', l: 'Değişiklikler', h: 'Değişiklikler',
          p: ['Bu bilgilendirme zaman zaman güncellenebilir. Önemli bir değişiklik olduğunda onayın yeniden istenir.', 'Ayrıntılara Ayarlar bölümündeki Gizlilik politikası sayfasından istediğin zaman tekrar ulaşabilirsin.'] }
    ];

    function esc(s) { return String(s).replace(/[&<>"]/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

    window.NextMoveOnay = function(onDone) {
        if (accepted()) { onDone(); return; }
        function init() { show(onDone); }
        if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
    };

    function show(onDone) {
        var dark = false;
        try { dark = localStorage.getItem('nextmove-theme') === 'dark'; } catch (e) {}
        var C = dark
            ? { panel: '#1c1c1e', text: '#e8eaed', sub: '#a0a4aa', line: 'rgba(255,255,255,.10)', dim: 'rgba(0,0,0,.45)', ring: '#6b7075', link: '#60a5fa' }
            : { panel: '#ffffff', text: '#1a1a1a', sub: '#5f6368', line: 'rgba(0,0,0,.08)', dim: 'rgba(255,255,255,.30)', ring: '#b8bcc4', link: '#2563eb' };

        var css =
            '#nm-consent{position:fixed;inset:0;z-index:2000;display:flex;align-items:center;justify-content:center;padding:16px;background:' + C.dim + ';-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);font-family:Inter,-apple-system,BlinkMacSystemFont,sans-serif}' +
            '#nm-consent *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}' +
            '#nm-consent .nm-panel{position:relative;width:100%;max-width:520px;height:100%;max-height:calc(100% - 8px);background:' + C.panel + ';color:' + C.text + ';border-radius:26px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.28)}' +
            '#nm-consent .nm-head{padding:20px 22px 12px;flex-shrink:0;text-align:left}' +
            '#nm-consent .nm-title{font-size:20px;font-weight:700;margin:0}' +
            '#nm-consent .nm-sub{font-size:13px;color:' + C.sub + ';margin:4px 0 0;line-height:1.45}' +
            '#nm-consent .nm-list{flex:1;overflow-y:auto;padding:4px 18px 8px;border-top:1px solid ' + C.line + ';-webkit-overflow-scrolling:touch}' +
            '#nm-consent .nm-list::-webkit-scrollbar,#nm-consent .nm-detail-body::-webkit-scrollbar{width:0}' +
            '#nm-consent .nm-row{display:flex;align-items:flex-start;gap:12px;padding:12px 4px;cursor:pointer;user-select:none;-webkit-user-select:none;text-align:left}' +
            '#nm-consent .nm-row + .nm-row{border-top:1px solid ' + C.line + '}' +
            '#nm-consent .nm-row .t{flex:1;font-size:14px;line-height:1.5}' +
            '#nm-consent .nm-dot{width:24px;height:24px;margin-top:1px;border-radius:50%;border:2px solid ' + C.ring + ';flex-shrink:0;display:flex;align-items:center;justify-content:center;transition:background .15s,border-color .15s}' +
            '#nm-consent .nm-dot svg{width:13px;height:13px;opacity:0;transform:scale(.6);transition:opacity .15s,transform .15s}' +
            '#nm-consent .nm-row.on .nm-dot{background:#3b82f6;border-color:#3b82f6}' +
            '#nm-consent .nm-row.on .nm-dot svg{opacity:1;transform:none}' +
            '#nm-consent .nm-link{color:' + C.link + ';font-weight:700;text-decoration:underline;text-underline-offset:2px;background:none;border:none;padding:0;font:inherit;font-weight:700;cursor:pointer;white-space:nowrap}' +
            '#nm-consent .nm-foot{flex-shrink:0;border-top:1px solid ' + C.line + ';padding:6px 18px max(14px,env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:space-between;gap:10px}' +
            '#nm-consent .nm-foot .nm-row{padding:8px 4px;flex:1;align-items:center;border:none}' +
            '#nm-consent .nm-foot .t{font-weight:600}' +
            '#nm-consent .nm-go{border:none;border-radius:9999px;padding:10px 24px;font-size:14px;font-weight:600;background:#3b82f6;color:#fff;cursor:pointer;transition:opacity .2s;flex-shrink:0}' +
            '#nm-consent .nm-go:disabled{opacity:.35;cursor:not-allowed;pointer-events:none}' +
            '#nm-consent .nm-detail{position:absolute;inset:0;background:' + C.panel + ';display:none;flex-direction:column;text-align:left}' +
            '#nm-consent .nm-detail.open{display:flex}' +
            '#nm-consent .nm-detail h2{margin:0;padding:22px 22px 14px;font-size:19px;font-weight:700;border-bottom:1px solid ' + C.line + '}' +
            '#nm-consent .nm-detail-body{flex:1;overflow-y:auto;padding:16px 22px}' +
            '#nm-consent .nm-detail-body p{font-size:14px;line-height:1.7;color:' + C.sub + ';margin:0 0 10px}' +
            '#nm-consent .nm-detail-foot{padding:10px 18px max(14px,env(safe-area-inset-bottom));border-top:1px solid ' + C.line + ';display:flex;justify-content:flex-end}' +
            '#nm-consent .nm-close{border:none;border-radius:9999px;padding:10px 24px;font-size:14px;font-weight:600;background:' + (dark ? '#2c2c2e' : '#e8eaed') + ';color:' + C.text + ';cursor:pointer}';

        var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
        var check = '<svg viewBox="0 0 16 16" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>';

        var root = document.createElement('div');
        root.id = 'nm-consent';
        root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
        root.innerHTML =
            '<div class="nm-panel">' +
                '<div class="nm-head"><h1 class="nm-title">Kullanım onayı</h1><p class="nm-sub">Devam etmek için aşağıdakilerin hepsini onaylaman gerekir. Mavi yazılara dokunarak ayrıntıları okuyabilirsin.</p></div>' +
                '<div class="nm-list">' + ITEMS.map(function(it, i) {
                    return '<div class="nm-row" role="checkbox" aria-checked="false" data-i="' + i + '"><span class="nm-dot">' + check + '</span>' +
                        '<span class="t">' + esc(it.t) + ' <button type="button" class="nm-link" data-i="' + i + '">' + esc(it.l) + '</button></span></div>';
                }).join('') + '</div>' +
                '<div class="nm-foot"><div class="nm-row all" role="checkbox" aria-checked="false"><span class="nm-dot">' + check + '</span><span class="t">Tümünü onaylıyorum</span></div>' +
                    '<button type="button" class="nm-go" disabled>Devam</button></div>' +
                '<div class="nm-detail"><h2></h2><div class="nm-detail-body"></div><div class="nm-detail-foot"><button type="button" class="nm-close">Kapat</button></div></div>' +
            '</div>';
        document.body.appendChild(root);
        document.body.style.overflow = 'hidden';

        var rows = [].slice.call(root.querySelectorAll('.nm-list .nm-row'));
        var allRow = root.querySelector('.nm-row.all');
        var go = root.querySelector('.nm-go');
        function setOn(r, on) { r.classList.toggle('on', on); r.setAttribute('aria-checked', on ? 'true' : 'false'); }
        function refresh() {
            var n = rows.filter(function(r) { return r.classList.contains('on'); }).length;
            setOn(allRow, n === rows.length);
            go.disabled = n !== rows.length;
        }
        rows.forEach(function(r) { r.onclick = function() { setOn(r, !r.classList.contains('on')); refresh(); }; });
        allRow.onclick = function() {
            var on = !allRow.classList.contains('on');
            rows.forEach(function(r) { setOn(r, on); });
            refresh();
        };

        var detail = root.querySelector('.nm-detail');
        [].slice.call(root.querySelectorAll('.nm-link')).forEach(function(b) {
            b.onclick = function(e) {
                e.stopPropagation();
                var it = ITEMS[+b.getAttribute('data-i')];
                detail.querySelector('h2').textContent = it.h;
                detail.querySelector('.nm-detail-body').innerHTML = it.p.map(function(p) { return '<p>' + esc(p) + '</p>'; }).join('');
                detail.querySelector('.nm-detail-body').scrollTop = 0;
                detail.classList.add('open');
            };
        });
        root.querySelector('.nm-close').onclick = function() { detail.classList.remove('open'); };

        go.onclick = function() {
            if (go.disabled) return;
            try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, ts: Date.now() })); } catch (e) {}
            document.body.style.overflow = '';
            onDone();
        };
    }
})();

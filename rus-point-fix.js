/* RUS POINT: অ্যাডমিন টেমপ্লেট ফিক্স — আলাদা ফাইল */
(function () {
    const originalGenerate = generateBannerData;
    const fontsLoaded = {};

    function loadFonts(fonts) {
        Object.keys(fonts || {}).forEach(name => {
            if (fontsLoaded[name]) return;
            fontsLoaded[name] = true;
            new FontFace(name, 'url(' + fonts[name] + ')').load()
                .then(f => document.fonts.add(f))
                .catch(() => { fontsLoaded[name] = false; });
        });
    }

    // ব্যানার ছবির আসল অনুপাতে উচ্চতা ঠিক করে
    window.fitAdminBanner = function (img) {
        const banner = img.closest('.capture-banner');
        if (!banner || !img.naturalWidth) return;
        const h = Math.round(1080 * img.naturalHeight / img.naturalWidth);
        banner.style.setProperty('height', h + 'px', 'important');
        banner.style.setProperty('min-height', h + 'px', 'important');
        banner.parentElement.style.aspectRatio = '1080 / ' + h;
        banner.querySelectorAll('[data-y]').forEach(el => {
            el.style.setProperty('top', (h * el.dataset.y / 100) + 'px', 'important');
        });
        scaleBannerToFit();
    };

    // টেবিলের ডাটা পড়ে র‍্যাঙ্ক অনুযায়ী সাজায়
    function readRows() {
        const lines = document.getElementById('tableData').value.trim().split('\n').filter(l => l.trim() !== '');
        if (lines.length < 2) return [];
        const sep = lines[0].includes('\t') ? '\t' : ',';
        const head = lines[0].split(sep).map(h => h.trim().toUpperCase());
        const find = (test, fallback) => { const i = head.findIndex(test); return i === -1 ? fallback : i; };
        const team = find(h => h.includes('TEAM') || h.includes('NAME'), 0);
        const win = find(h => h === 'WIN' || h === 'WINS' || h.includes('BOOYAH'), -1);
        const mp = find(h => h.includes('MATCH') || h === 'MP', -1);
        const pp = find(h => h.includes('PLACE') || h === 'PP', head.length - 3);
        const kp = find(h => h.includes('FINISH') || h.includes('KILL'), head.length - 2);
        const total = find(h => h.includes('TOTAL'), head.length - 1);

        const rows = lines.slice(1).map(l => {
            const c = l.split(sep).map(v => v.trim());
            return { team: c[team], win: win === -1 ? '0' : c[win], mp: c[mp], pp: c[pp], kp: c[kp], total: c[total] };
        });
        const num = v => parseInt(v) || 0;
        rows.sort((a, b) => num(b.total) - num(a.total) || num(b.win) - num(a.win) || num(b.kp) - num(a.kp));

        const champ = parseInt(document.getElementById('champRow').value);
        if (document.getElementById('rushToggle').checked && champ > 0 && champ <= rows.length) {
            rows.unshift(rows.splice(champ - 1, 1)[0]);
        }
        return rows;
    }

    function buildSlide(key, t, rows, title, subtitle) {
        loadFonts(t.layout.customFonts);
        const esc = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');

        const html = Object.keys(t.layout.items).map(k => {
            const it = t.layout.items[k];
            let text = '', tag = 'div', cls = '';
            if (k === 'orgName') { text = title; tag = 'h2'; }
            else if (k === 'eventName') { text = subtitle; cls = 'subtitle'; }
            else if (it.col === 'rank') { text = String(it.row).padStart(2, '0'); }
            else { const row = rows[it.row - 1]; text = row ? row[it.col] : ''; }

            const shift = it.align === 'left' ? '0' : (it.align === 'right' ? '-100%' : '-50%');
            const paint = it.useGrad
                ? `background:linear-gradient(${it.color1},${it.color2}) !important; -webkit-background-clip:text !important; background-clip:text !important; color:transparent !important;`
                : `background:none !important; color:${it.color1} !important;`;
            return `<${tag} class="${cls}" data-y="${it.y}" style="position:absolute !important; left:${it.x * 10.8}px !important; top:${it.y * 10.8}px !important; transform:translate(${shift}, -50%) !important; margin:0 !important; padding:0 !important; border:none !important; white-space:nowrap !important; line-height:1.2 !important; text-transform:none !important; letter-spacing:normal !important; text-shadow:none !important; font-weight:800 !important; font-size:${it.size * 10.8}px !important; font-family:'${it.font}', system-ui !important; z-index:10; ${paint}">${esc(text)}</${tag}>`;
        }).join('');

        return `
        <div class="banner-slide">
            <div class="banner-scale-wrapper">
                <div class="capture-banner" id="banner-admin-${key}" style="padding:0 !important; background:#000;">
                    <div class="theme-badge" data-html2canvas-ignore="true">${esc(t.name || 'Custom Theme')}</div>
                    <img src="${esc(t.imageUrl)}" crossorigin="anonymous" onload="fitAdminBanner(this)" style="position:absolute; top:0; left:0; width:100%; height:100%;">
                    ${html}
                    <div class="footer-text footer-center">${PERMANENT_FOOTER_TEXT}</div>
                </div>
            </div>
        </div>`;
    }

    generateBannerData = function () {
        originalGenerate();
        const plan = document.querySelector('input[name="plan"]:checked');
        if (!plan || plan.value !== 'custom') return;

        const rows = readRows();
        if (!rows.length) return;
        const title = document.getElementById('bannerTitle1').value || 'POINTS TABLE';
        const subtitle = document.getElementById('bannerSubtitle1').value || 'STANDINGS';
        const slides = Array.from(document.querySelectorAll('#bannerCarousel .banner-slide'));
        const hue = document.getElementById('hueSlider').value;

        Object.keys(window.dynamicThemesData).forEach((key, i) => {
            const t = window.dynamicThemesData[key];
            if (!slides[i] || !t.layout || !t.layout.items) return;
            const box = document.createElement('div');
            box.innerHTML = buildSlide(key, t, rows, title, subtitle);
            const slide = box.firstElementChild;
            if (hue > 0) slide.querySelector('.capture-banner').style.filter = `hue-rotate(${hue}deg)`;
            slides[i].replaceWith(slide);
        });
        scaleBannerToFit();
    };
})();

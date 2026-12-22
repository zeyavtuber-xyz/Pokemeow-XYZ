(() => {
    // เมนูด้านซ้าย
    const side = document.createElement('nav');
    side.id = 'side';
    const page = document.createElement('div');
    page.className = 'modal-overlay';
    page.id = 'summaryModal';
    document.body.appendChild(page);
    const baht = n => '฿' + n.toLocaleString();
    function drawSummary() {
        const map = new Map();
        orders.forEach(o => {
            const k = custKey(o.customerName);
            const c = map.get(k) || { name: o.customerName, items: [], total: 0, due: 0 };
            c.items.push(o); c.total += o.price;
            if (o.status === 'รอโอน') c.due += o.price;
            map.set(k, c);
        });
        const all = [...map.values()].sort((a, b) => b.due - a.due);
        const total = all.reduce((t, c) => t + c.total, 0), due = all.reduce((t, c) => t + c.due, 0);
        const q = page.querySelector('#sumSearch')?.value || '', f = page.querySelector('#sumFilter')?.value || 'all';
        page.innerHTML = `<div class="modal-box" style="overflow-y:auto"><div class="modal-header"><h3>สรุปบิล</h3></div>
            <div class="stats-bar" style="flex-shrink:0">${[['ยอดขายรวม', total], ['ยอดค้างชำระ', due], ['รับชำระแล้ว', total - due]].map(([t, v]) =>
                `<div class="stat-card"><div class="stat-title">${t}</div><div class="stat-value">${baht(v)}</div></div>`).join('')}</div>
            <div class="add-row" style="margin-bottom:12px"><input id="sumSearch" placeholder="ค้นหาชื่อลูกค้า" style="flex:1">
                <select id="sumFilter"><option value="all">ลูกค้าทั้งหมด</option><option value="due">ค้างชำระ</option><option value="paid">ชำระครบ</option></select>
                <button class="btn btn-outline" id="sumMerge">รวมชื่อลูกค้าที่เลือก</button></div>
            ${all.map((c, i) => `<div class="customer-group-card sum-row" data-due="${c.due}" style="flex-shrink:0">
                <div class="customer-group-header"><label style="display:flex;gap:8px;margin:0;color:var(--text)"><input type="checkbox" value="${i}"><b>${escapeHtml(c.name)}</b></label>
                <span>รวม ${baht(c.total)} · ค้าง ${baht(c.due)}</span>${c.due > 0 ? `<button class="btn btn-success btn-sm" data-pay="${i}">ยืนยันรับชำระ</button>` : ''}<button class="btn btn-primary btn-sm" data-i="${i}">ออกใบแจ้งยอด</button></div>
                <details style="padding:8px 16px"><summary>ดูรายการ (${c.items.length})</summary>${c.items.map(o =>
                    `<div class="list-item"><span>${escapeHtml(o.cardName)} x${o.qty}<br><small>${escapeHtml(o.status)}</small></span><span>${baht(o.price)}</span></div>`).join('')}</details></div>`).join('') || '<div class="empty-state">ยังไม่มีคำสั่งซื้อ</div>'}</div>`;
        const $ = s => page.querySelector(s);
        const filter = () => page.querySelectorAll('.sum-row').forEach(row => {
            const d = +row.dataset.due, f = $('#sumFilter').value;
            row.style.display = row.querySelector('b').textContent.toLowerCase().includes($('#sumSearch').value.toLowerCase()) &&
                (f === 'all' || (f === 'due' ? d > 0 : d === 0)) ? '' : 'none';
        });
        $('#sumSearch').oninput = $('#sumFilter').onchange = filter;
        $('#sumSearch').value = q; $('#sumFilter').value = f; filter();
        $('#sumMerge').onclick = () => {
            const picked = [...page.querySelectorAll('.sum-row input:checked')].map(b => all[b.value]);
            if (picked.length < 2) return alert('เลือกลูกค้าอย่างน้อย 2 ชื่อ');
            const main = picked[0].name;
            if (!confirm(`รวม ${picked.map(c => c.name).join(', ')} เป็นชื่อ "${main}" ?`)) return;
            const old = picked.flatMap(c => c.items.map(o => o.customerName));
            picked.forEach(c => c.items.forEach(o => o.customerName = main));
            savedCustomers = savedCustomers.filter(n => n === main || !old.includes(n));
            saveCustomers(); saveOrders(); renderTable();
        };
        page.querySelectorAll('button[data-pay]').forEach(b => b.onclick = () => {
            const c = all[b.dataset.pay];
            if (!b.dataset.armed) {
                b.dataset.armed = '1';
                b.textContent = `กดอีกครั้งเพื่อยืนยัน ${baht(c.due)}`;
                setTimeout(() => { delete b.dataset.armed; b.textContent = 'ยืนยันรับชำระ'; }, 4000);
                return;
            }
            c.items.filter(o => o.status === 'รอโอน').forEach(o => o.status = 'โอนแล้ว (รอส่ง)');
            saveOrders(); renderTable();
        });
        page.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => openBill(all[b.dataset.i].name));
    }
    new MutationObserver(drawSummary).observe(document.getElementById('ordersDisplayArea'), { childList: true });
    const dash = document.createElement('div');
    dash.className = 'modal-overlay';
    dash.id = 'dashModal';
    document.body.appendChild(dash);
    let range = '7', from = '', to = '';
    const ymd = t => new Date(t).toLocaleDateString('sv-SE');
    function drawDash() {
        const today = new Date(); today.setHours(0, 0, 0, 0);
        let a = new Date(today), b = ymd(today);
        if (range === 'month') a.setDate(1);
        else if (range === 'all') a = new Date(Math.min(today, ...orders.map(o => o.id)));
        else if (range !== 'custom') a.setDate(a.getDate() - (Number(range) - 1));
        a = ymd(a);
        if (range === 'custom') { a = from || ymd(today); b = to || ymd(today); if (a > b) [a, b] = [b, a]; }
        const list = orders.filter(o => ymd(o.id) >= a && ymd(o.id) <= b);
        const sum = l => l.reduce((t, o) => t + o.price, 0);
        const byMonth = (new Date(b) - new Date(a)) / 864e5 > 62;
        const key = d => byMonth ? d.slice(0, 7) : d;
        const bars = new Map();
        for (let d = new Date(a + 'T12:00'); ymd(d) <= b; d.setDate(d.getDate() + 1)) bars.set(key(ymd(d)), 0);
        list.forEach(o => bars.set(key(ymd(o.id)), bars.get(key(ymd(o.id))) + o.price));
        const max = Math.max(1, ...bars.values());
        const label = k => new Date(k + (byMonth ? '-01' : '') + 'T12:00').toLocaleDateString('th-TH', byMonth ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' });
        const values = [...bars.values()];
        if (values.length === 1) values.push(values[0]);
        const points = values.map((v, i) => `${i / (values.length - 1) * 100} ${100 - v / max * 100}`).join(' L');
        const top = new Map();
        list.forEach(o => {
            const k = `${o.cardName} (${o.cardLang})`, p = top.get(k) || { qty: 0, total: 0 };
            p.qty += o.qty; p.total += o.price; top.set(k, p);
        });
        const stats = [['ยอดขาย', baht(sum(list))], ['รับชำระแล้ว', baht(sum(list.filter(o => o.status !== 'รอโอน')))],
            ['ค้างชำระ', baht(sum(list.filter(o => o.status === 'รอโอน')))], ['จำนวนรายการ', list.length]];
        dash.innerHTML = `<div class="modal-box" style="overflow-y:auto"><div class="modal-header"><h3>ภาพรวมร้าน</h3></div>
            <div class="add-row" style="margin-bottom:12px">
                <select id="range">${[['1', 'วันนี้'], ['7', '7 วันล่าสุด'], ['30', '30 วันล่าสุด'], ['month', 'เดือนนี้'], ['all', 'ทั้งหมด'], ['custom', 'กำหนดเอง']]
                    .map(([v, t]) => `<option value="${v}" ${v === range ? 'selected' : ''}>${t}</option>`).join('')}</select>
                <input type="date" id="from" value="${a}"><input type="date" id="to" value="${b}"></div>
            <div class="stats-bar" style="flex-shrink:0">${stats.map(([t, v]) => `<div class="stat-card"><div class="stat-title">${t}</div><div class="stat-value">${v}</div></div>`).join('')}</div>
            <div class="card" style="flex-shrink:0"><h2>ยอดขาย${byMonth ? 'รายเดือน' : 'รายวัน'}</h2>
                <div id="readout" style="margin-bottom:14px">${sum(list) ? `สูงสุด <b>${baht(max)}</b> · ${label([...bars].find(([, v]) => v === max)[0])}` : 'ไม่มียอดขายในช่วงนี้'}</div>
                <div style="border:1px solid var(--secondary);border-radius:10px;padding:18px 16px 12px;background:var(--input-bg);display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:.75rem;color:var(--text-muted)">
                    <div style="display:flex;flex-direction:column;justify-content:space-between;text-align:right;height:220px"><span>${baht(max)}</span><span>${baht(Math.round(max / 2))}</span><span>฿0</span></div>
                    <div style="position:relative;height:220px">
                        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style="width:100%;height:100%;overflow:visible">
                            <path d="M0 0H100M0 50H100M0 100H100" stroke="var(--border)" fill="none" vector-effect="non-scaling-stroke"/>
                            <path d="M0 100 L${points} L100 100Z" fill="var(--secondary)" opacity=".15"/>
                            <path d="M${points}" fill="none" stroke="var(--secondary)" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
                        </svg>
                        <div style="position:absolute;inset:0;display:flex">${[...bars].map(([k, v]) => `<div class="hit" data-t="${label(k)}" data-v="${baht(v)}" style="flex:1;cursor:pointer"></div>`).join('')}</div>
                    </div><span></span>
                    <div style="display:flex;justify-content:space-between"><span>${label(a.slice(0, byMonth ? 7 : 10))}</span><span>${label(b.slice(0, byMonth ? 7 : 10))}</span></div>
                </div></div>
            <div class="card" style="flex-shrink:0"><h2>สินค้าขายดี 5 อันดับ</h2>${[...top].sort((x, y) => y[1].total - x[1].total).slice(0, 5).map(([k, p]) =>
                `<div class="list-item"><span>${escapeHtml(k)} x${p.qty}</span><b>${baht(p.total)}</b></div>`).join('') || '<div class="empty-state">ไม่มียอดขายในช่วงนี้</div>'}</div></div>`;
        dash.querySelectorAll('.hit').forEach(h => h.onclick = h.onmouseenter = () => dash.querySelector('#readout').innerHTML = `${h.dataset.t} · <b>${h.dataset.v}</b>`);
        dash.querySelector('#range').onchange = e => { range = e.target.value; from = a; to = b; drawDash(); };
        ['from', 'to'].forEach(id => dash.querySelector('#' + id).onchange = () => {
            range = 'custom'; from = dash.querySelector('#from').value; to = dash.querySelector('#to').value; drawDash();
        });
    }
    new MutationObserver(drawDash).observe(document.getElementById('ordersDisplayArea'), { childList: true });
    const money = document.createElement('div');
    money.className = 'modal-overlay';
    money.id = 'moneyModal';
    document.body.appendChild(money);
    const items = [['📊 ภาพรวมร้าน', 'dashModal', () => { drawDash(); dash.style.display = 'flex'; }], ['📋 คำสั่งซื้อ', null, () => {}],
        ['🧾 สรุปบิล', 'summaryModal', () => { drawSummary(); page.style.display = 'flex'; }],
        ['📦 คลังสินค้า', 'settingsModal', () => openSettingsModal('products')],
        ['👥 ข้อมูลลูกค้า', 'customerModal', () => openCustomerModal()],
        ['🧾 รายรับ-รายจ่าย', 'moneyModal', () => openMoney()]];
    const mark = () => {
        const open = items.find(i => i[1] && document.getElementById(i[1]).style.display === 'flex');
        items.forEach(i => i[3].classList.toggle('on', i === (open || items[1])));
    };
    items.forEach(item => {
        const b = document.createElement('button');
        b.textContent = item[0];
        b.onclick = () => { closeSettingsModal(); closeCustomerModal(); page.style.display = 'none'; dash.style.display = 'none'; money.style.display = 'none'; item[2](); };
        item.push(b);
        side.appendChild(b);
    });
    document.body.appendChild(side);
    items.filter(i => i[1]).forEach(i => new MutationObserver(mark).observe(document.getElementById(i[1]), { attributes: true }));
    document.querySelectorAll('header button[onclick^="openSettingsModal"], header button[onclick^="openCustomerModal"]')
        .forEach(b => b.style.display = 'none');
    mark();

    // แทนอิโมจิด้วยไอคอนลายเส้น
    const P = {
        list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
        box: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
        users: 'M16 21v-2a4 4 0 0 0-8 0v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.8M2 21v-2a4 4 0 0 1 3-3.8',
        plus: 'M12 5v14M5 12h14',
        gear: 'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M7 16v4',
        moon: 'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z',
        sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1',
        down: 'M12 3v12M7 10l5 5 5-5M4 21h16',
        up: 'M3 12a9 9 0 1 0 3-7L3 8M3 3v5h5',
        out: 'M9 21H4V3h5M16 17l5-5-5-5M21 12H9',
        file: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8',
        chat: 'M21 15a3 3 0 0 1-3 3H8l-5 4V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3z',
        search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M21 21l-5-5',
        tag: 'M3 3h8l10 10-8 8L3 11zM8 8h.01',
        globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
        check: 'M4 12l5 5L20 6',
        bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
        chart: 'M4 21V10M10 21V3M16 21v-7M22 21H2',
        dot: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8'
    };
    const MAP = { '📊':'chart','📋':'list','📑':'list','📦':'box','👥':'users','👤':'users','➕':'plus','⚙':'gear','🌙':'moon','☀':'sun',
        '📥':'down','⬇':'down','💾':'down','♻':'up','🚪':'out','🧾':'file','🃏':'file','🧧':'file','💬':'chat','🔍':'search',
        '🏷':'tag','🌐':'globe','✅':'check','⚡':'bolt','🎰':'box','🧹':'up','🔴':'dot','🟡':'dot','🔵':'dot','🟢':'dot','☰':'list' };
    const RE = new RegExp('(' + Object.keys(MAP).join('|') + ')\uFE0F?', 'gu');
    function clean(root) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach(node => {
            const tag = node.parentNode.nodeName, text = node.nodeValue;
            RE.lastIndex = 0;
            if (['SCRIPT', 'STYLE', 'TEXTAREA'].includes(tag) || !RE.test(text)) return;
            if (tag === 'OPTION') { node.nodeValue = text.replace(RE, (m, k) => MAP[k] === 'dot' ? '●' : '').trim(); return; }
            const box = document.createElement('template');
            box.innerHTML = escapeHtml(text).replace(RE, (m, k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[MAP[k]]}"/></svg>`);
            node.replaceWith(box.content);
        });
        document.querySelectorAll('input[placeholder]').forEach(i => {
            const t = i.placeholder.replace(RE, '').trim();
            if (t !== i.placeholder) i.placeholder = t;
        });
    }
    clean(document.body);
    new MutationObserver(() => clean(document.body)).observe(document.body, { childList: true, subtree: true });
})();

(() => {
    const page = document.getElementById('moneyModal');
    const online = typeof db !== 'undefined';
    const ymd = t => new Date(t).toLocaleDateString('sv-SE');
    const baht = n => '฿' + n.toLocaleString('th-TH', { maximumFractionDigits: 2 });
    let entries = [], month = ymd(Date.now()).slice(0, 7), error = '';

    // บันทึกวันที่รับเงินจริง เมื่อรายการเปลี่ยนจาก "รอโอน"
    let unpaid = new Set();
    const track = () => unpaid = new Set(orders.filter(o => o.status === 'รอโอน').map(o => o.id));
    const prevSave = saveOrders;
    saveOrders = () => {
        orders.forEach(o => {
            if (o.status === 'รอโอน') delete o.paidAt;
            else if (unpaid.has(o.id)) o.paidAt = Date.now();
        });
        track(); prevSave();
    };
    track();
    new MutationObserver(() => { track(); if (page.style.display === 'flex') draw(); })
        .observe(document.getElementById('ordersDisplayArea'), { childList: true });

    async function load() {
        if (online) {
            try {
                let rows = [], part;
                do {
                    part = check(await db.from('settings').select('value').like('key', 'money:%').order('key').range(rows.length, rows.length + 999));
                    rows = rows.concat(part);
                } while (part.length === 1000);
                entries = rows.map(r => r.value); error = '';
            } catch (e) { error = 'โหลดข้อมูลบัญชีไม่สำเร็จ ตัวเลขอาจไม่ครบ: ' + e.message; }
        }
        draw();
    }
    function ledger() {
        return orders.filter(o => o.status !== 'รอโอน')
            .map(o => ({ date: ymd(o.paidAt || o.id), type: 'in', title: `${o.customerName}: ${o.cardName} x${o.qty}`, amount: o.price }))
            .concat(entries)
            .filter(r => month === '' || r.date.startsWith(month))
            .sort((a, b) => b.date.localeCompare(a.date));
    }
    function draw() {
        const rows = ledger();
        const sum = t => rows.filter(r => r.type === t).reduce((s, r) => s + Math.round(r.amount * 100), 0) / 100;
        const income = sum('in'), expense = sum('out');
        page.innerHTML = `<div class="modal-box" style="overflow-y:auto"><div class="modal-header"><h3>บัญชีรายรับ-รายจ่าย</h3></div>
            ${error ? `<p style="color:#f87171">${escapeHtml(error)}</p>` : ''}
            <div class="add-row" style="margin-bottom:12px"><input type="month" id="mMonth" value="${month}">
                <button class="btn btn-outline" id="mAll">ทุกเดือน</button><button class="btn btn-outline" id="mCsv">ส่งออกบัญชี (Excel)</button></div>
            <div class="stats-bar" style="flex-shrink:0">${[['รายรับ', income], ['รายจ่าย', expense], ['คงเหลือสุทธิ', Math.round((income - expense) * 100) / 100]].map(([t, v]) =>
                `<div class="stat-card"><div class="stat-title">${t}</div><div class="stat-value">${baht(v)}</div></div>`).join('')}</div>
            <div class="add-row" style="margin-bottom:12px">
                <select id="mType"><option value="out">รายจ่าย</option><option value="in">รายรับอื่น</option></select>
                <input type="date" id="mDate" value="${ymd(Date.now())}">
                <input id="mTitle" placeholder="รายละเอียด เช่น ซื้อกล่อง, ค่าส่ง" style="flex:1;min-width:160px">
                <input type="number" id="mAmount" placeholder="จำนวนเงิน" min="0" step="0.01">
                <button class="btn btn-primary" id="mAdd">บันทึกรายการ</button></div>
            ${rows.map(r => `<div class="list-item" style="flex-shrink:0"><span>${escapeHtml(r.title)}<br><small>${r.date}</small></span>
                <span style="white-space:nowrap"><b style="color:${r.type === 'in' ? '#34d399' : '#f87171'}">${r.type === 'in' ? '+' : '−'}${baht(r.amount)}</b>
                ${r.key ? `<button class="btn btn-danger" data-key="${r.key}">ลบ</button>` : ''}</span></div>`).join('') || '<div class="empty-state">ยังไม่มีรายการในช่วงนี้</div>'}</div>`;
        const $ = s => page.querySelector(s);
        $('#mMonth').onchange = e => { month = e.target.value; draw(); };
        $('#mAll').onclick = () => { month = ''; draw(); };
        $('#mAdd').onclick = async () => {
            const amount = Math.round(Number($('#mAmount').value) * 100) / 100, title = $('#mTitle').value.trim(), date = $('#mDate').value;
            if (!(amount > 0) || !title || !date) return alert('กรอกวันที่ รายละเอียด และจำนวนเงินให้ครบ');
            const row = { key: `money:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, type: $('#mType').value, date, title, amount };
            $('#mAdd').disabled = true;
            try {
                if (online) check(await db.from('settings').insert({ key: row.key, value: row }));
                entries.push(row); month = date.slice(0, 7); draw();
            } catch (e) { $('#mAdd').disabled = false; alert('บันทึกไม่สำเร็จ: ' + e.message); }
        };
        page.querySelectorAll('[data-key]').forEach(b => b.onclick = async () => {
            if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'กดอีกครั้งเพื่อลบ'; return; }
            try {
                if (online) check(await db.from('settings').delete().eq('key', b.dataset.key));
                entries = entries.filter(r => r.key !== b.dataset.key); draw();
            } catch (e) { alert('ลบไม่สำเร็จ: ' + e.message); }
        });
        $('#mCsv').onclick = () => {
            const q = t => `"${String(t).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
            const csv = '\uFEFFวันที่,ประเภท,รายละเอียด,จำนวนเงิน\n' + ledger().map(r => [r.date, r.type === 'in' ? 'รายรับ' : 'รายจ่าย', q(r.title), r.amount].join(',')).join('\n');
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
            a.download = `pokemeow_account_${month || 'all'}.csv`;
            a.click();
        };
    }
    window.openMoney = () => { page.style.display = 'flex'; draw(); load(); };
})();

(() => {
    const modal = document.getElementById('editModal'), f = document.getElementById('editForm');
    const fields = ['customerName', 'cardName', 'qty', 'price', 'address', 'tracking', 'note'];
    let editing;
    window.openEdit = id => {
        editing = id;
        const o = orders.find(o => o.id === id);
        fields.forEach(k => f.elements[k].value = o[k] ?? '');
        modal.style.display = 'flex';
    };
    f.onsubmit = e => {
        e.preventDefault();
        const o = orders.find(o => o.id === editing);
        if (o) {
            fields.forEach(k => o[k] = f.elements[k].value.trim());
            o.qty = parseInt(o.qty); o.price = Number(o.price);
            rememberCustomer(o.customerName); saveOrders(); renderTable();
        }
        modal.style.display = 'none';
    };

    // สต็อก: คงเหลือ = จำนวนที่ตั้งไว้ - ยอดขายหลังวันที่ตั้ง
    const left = p => p && p.stock != null ? p.stock - orders
        .filter(o => o.id > p.stockAt && o.cardName === p.name && o.cardLang === p.lang)
        .reduce((t, o) => t + o.qty, 0) : null;
    const oldRemember = rememberProduct;
    rememberProduct = (name, category, lang, price) => {
        const old = savedProducts.find(p => p.name === name.trim() && p.lang === lang);
        oldRemember(name, category, lang, price);
        if (old && old.stock != null) { Object.assign(savedProducts[0], { stock: old.stock, stockAt: old.stockAt }); saveProducts(); }
    };
    const oldUI = renderProductsUI;
    renderProductsUI = () => {
        oldUI();
        document.querySelectorAll('#productModalList .list-item').forEach((row, i) => {
            const p = savedProducts[i], n = left(p);
            const box = document.createElement('label');
            box.style.cssText = 'margin-left:auto;text-align:right';
            box.innerHTML = `${n == null ? 'ยังไม่ตั้งสต็อก' : n <= 0 ? '<b style="color:#f87171">หมด (' + n + ')</b>' : 'คงเหลือ ' + n}<br><input type="number" min="0" placeholder="ตั้งจำนวน" style="width:110px">`;
            box.querySelector('input').onchange = e => {
                if (e.target.value === '') return;
                p.stock = Math.max(0, parseInt(e.target.value)); p.stockAt = Date.now();
                saveProducts(); if (typeof sync === 'function') sync();
            };
            row.insertBefore(box, row.lastElementChild);
        });
    };
    document.addEventListener('submit', e => {
        if (e.target.id !== 'orderForm') return;
        const name = document.getElementById('cardName').value.trim(), lang = document.getElementById('cardLang').value;
        const n = left(savedProducts.find(p => p.name === name && p.lang === lang));
        if (n != null && Number(document.getElementById('qty').value) > n && !confirm(`${name} เหลือ ${n} ชิ้น ต้องการบันทึกต่อหรือไม่?`)) {
            e.preventDefault(); e.stopPropagation();
        }
    }, true);
    new MutationObserver(() => renderProductsUI()).observe(document.getElementById('ordersDisplayArea'), { childList: true });
    renderProductsUI();
    renderTable();
})();

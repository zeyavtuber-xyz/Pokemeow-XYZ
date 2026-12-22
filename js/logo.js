const LOGO = new Image();
LOGO.onload = () => { if (document.getElementById('billModal').style.display === 'flex') drawBill(); };
LOGO.src = LOGO_DATA;
function drawBill() {
    const all = orders.filter(o => custKey(o.customerName) === custKey(billName));
    const unpaid = all.filter(o => o.status === 'รอโอน');
    const list = unpaid.length ? unpaid : all;
    const info = document.getElementById('billInfo').value.trim().split('\n').filter(Boolean);
    const c = document.createElement('canvas'), x = c.getContext('2d');
    const rowH = 66, pay = unpaid.length ? info.slice(1) : [];
    const H = 640 + list.length * rowH + (pay.length ? 90 + pay.length * 36 : 0);
    c.width = 1440; c.height = H * 2; x.scale(2, 2);
    const box = (bx, by, w, h, color) => { x.fillStyle = color; x.beginPath(); x.roundRect(bx, by, w, h, 16); x.fill(); };
    const text = (t, tx, ty, size, color = '#24193a', align = 'left', bold = false, max = 600) => {
        x.font = `${bold ? 700 : 400} ${size}px Prompt, sans-serif`;
        x.fillStyle = color; x.textAlign = align;
        t = String(t);
        if (x.measureText(t).width > max) {
            while (x.measureText(t + '…').width > max) t = t.slice(0, -1);
            t += '…';
        }
        x.fillText(t, tx, ty);
    };
    x.fillStyle = '#fff'; x.fillRect(0, 0, 720, H);
    x.fillStyle = '#1b1030'; x.fillRect(0, 0, 720, 300);
    x.fillStyle = '#d9ad55'; x.fillRect(0, 300, 720, 6);
    if (LOGO.complete && LOGO.width) x.drawImage(LOGO, 250, 12, 220, 220 * LOGO.height / LOGO.width);
    text(info[0] || 'PokemeowTCG', 360, 275, 30, '#f2cf7d', 'center', true);
    text(unpaid.length ? 'ใบแจ้งยอดค้างชำระ' : 'ใบสรุปรายการ (ชำระแล้ว)', 40, 360, 32, '#4b2386', 'left', true);
    text('ลูกค้า: ' + billName, 40, 405, 24, '#24193a', 'left', false, 440);
    text(new Date().toLocaleDateString('th-TH', { dateStyle: 'medium' }), 680, 405, 22, '#6b6280', 'right');
    box(30, 430, 660, 52, '#4b2386');
    text('รายการ', 50, 464, 22, '#fff'); text('จำนวน', 520, 464, 22, '#fff', 'right'); text('จำนวนเงิน', 670, 464, 22, '#fff', 'right');
    let y = 482;
    list.forEach((o, i) => {
        if (i % 2) { x.fillStyle = '#f5f1fb'; x.fillRect(30, y, 660, rowH); }
        text(o.cardName, 50, y + 30, 23, '#24193a', 'left', false, 390);
        text(`${o.category || ''} · ${o.cardLang}`, 50, y + 54, 17, '#8a819c');
        text(o.qty, 510, y + 42, 23, '#24193a', 'right');
        text('฿' + o.price.toLocaleString(), 670, y + 42, 23, '#24193a', 'right', true);
        y += rowH;
    });
    y += 20;
    box(30, y, 660, 84, '#1b1030');
    text('ยอดรวมทั้งสิ้น', 55, y + 52, 26, '#fff');
    text('฿' + list.reduce((t, o) => t + o.price, 0).toLocaleString(), 665, y + 56, 40, '#f2cf7d', 'right', true);
    y += 100;
    if (pay.length) {
        box(30, y, 660, 60 + pay.length * 36, '#f5f1fb');
        text('ช่องทางการชำระเงิน', 55, y + 38, 22, '#4b2386', 'left', true);
        pay.forEach((t, i) => text(t, 55, y + 76 + i * 36, 22));
        y += 80 + pay.length * 36;
    }
    text('ขอบคุณที่อุดหนุน PokemeowTCG', 360, y + 34, 22, '#6b6280', 'center');
    billCanvas = c;
    document.getElementById('billImg').src = c.toDataURL('image/png');
}
// โลโก้บนเว็บ
document.querySelector('header h1').innerHTML = `<img src="${LOGO.src}" alt="" style="height:52px"> PokemeowTCG`;
document.head.insertAdjacentHTML('beforeend', `<link rel="icon" href="${LOGO.src}">`);

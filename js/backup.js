    const BACKUP_KEYS = ['pokemon_card_orders','pokemon_saved_customers','pokemon_categories','pokemon_languages','pokemon_saved_products'];
    async function backupData() {
        const data = {};
        BACKUP_KEYS.forEach(k => { const v = localStorage.getItem(k); if (v !== null) data[k] = JSON.parse(v); });
        if (typeof db !== 'undefined') {
            let rows = [], part;
            do {
                const r = await db.from('settings').select('value').like('key', 'money:%').order('key').range(rows.length, rows.length + 999);
                if (r.error) return alert('สำรองไม่สำเร็จ: ' + r.error.message);
                part = r.data; rows = rows.concat(part);
            } while (part.length === 1000);
            data.money = rows.map(r => r.value);
        }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
        a.download = `pokemon_backup_${new Date().toISOString().slice(0,10)}.json`;
        a.click();
    }
    async function restoreData(input) {
        const file = input.files[0];
        input.value = '';
        if (!file) return;
        try {
            const data = JSON.parse(await file.text());
            if (!BACKUP_KEYS.some(k => Array.isArray(data[k]))) throw new Error();
            if (!confirm('ข้อมูลในเบราว์เซอร์นี้จะถูกแทนที่ด้วยไฟล์สำรอง ดำเนินการต่อ?')) return;
            if (Array.isArray(data.money) && typeof db !== 'undefined') {
                const r = await db.from('settings').upsert(data.money.map(v => ({ key: v.key, value: v })));
                if (r.error) throw r.error;
            }
            BACKUP_KEYS.forEach(k => Array.isArray(data[k]) ? localStorage.setItem(k, JSON.stringify(data[k])) : localStorage.removeItem(k));
            localStorage.removeItem('shop_known');
            location.reload();
        } catch (e) {
            alert('ไฟล์สำรองไม่ถูกต้อง หรือบันทึกไม่สำเร็จ');
        }
    }

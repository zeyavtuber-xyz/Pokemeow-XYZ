// ===== ใส่ค่าจากโปรเจกต์ Supabase ของคุณ =====
const SUPABASE_URL = 'https://siryomixbibgbubhslec.supabase.co';
const SUPABASE_KEY = 'sb_publishable_YdpjVEwJkJo7wi_Cz-aXyQ_ET3ocVfc';
// ============================================
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const LISTS = ['pokemon_saved_customers','pokemon_categories','pokemon_languages','pokemon_saved_products','shop_bill_info'];
let known = JSON.parse(localStorage.getItem('shop_known')) || { orders: {}, lists: {} };
let busy = false, ready = false;
const check = r => { if (r.error) throw r.error; return r.data; };
const remember = () => localStorage.setItem('shop_known', JSON.stringify(known));
const snapshot = () => JSON.stringify([orders, LISTS.map(k => localStorage.getItem(k))]);

async function push() {
    const changed = orders.filter(o => known.orders[o.id] !== JSON.stringify(o))
        .map(o => ({ id: o.id, data: JSON.parse(JSON.stringify(o)) }));
    const ids = new Set(orders.map(o => String(o.id)));
    const removed = Object.keys(known.orders).filter(id => !ids.has(id));
    if (changed.length) {
        check(await db.from('orders').upsert(changed));
        changed.forEach(r => known.orders[r.id] = JSON.stringify(r.data));
    }
    if (removed.length) {
        check(await db.from('orders').delete().in('id', removed));
        removed.forEach(id => delete known.orders[id]);
    }
    for (const key of LISTS) {
        const v = localStorage.getItem(key);
        if (v !== null && v !== known.lists[key]) {
            check(await db.from('settings').upsert({ key, value: JSON.parse(v) }));
            known.lists[key] = v;
        }
    }
    remember();
}

async function pull() {
    const before = snapshot();
    let rows = [], page;
    do {
        page = check(await db.from('orders').select('data').order('id', { ascending: false }).range(rows.length, rows.length + 999));
        rows = rows.concat(page);
    } while (page.length === 1000);
    const lists = check(await db.from('settings').select('*').in('key', LISTS));
    if (snapshot() !== before) return; // มีการแก้ระหว่างโหลด รอรอบหน้า
    orders = rows.map(r => r.data);
    known.orders = Object.fromEntries(orders.map(o => [o.id, JSON.stringify(o)]));
    lists.forEach(({ key, value }) => {
        const v = JSON.stringify(value);
        localStorage.setItem(key, v);
        known.lists[key] = v;
    });
    const get = (k, d) => JSON.parse(localStorage.getItem(k)) || d;
    savedCustomers = get(LISTS[0], savedCustomers);
    categories = get(LISTS[1], categories);
    languages = get(LISTS[2], languages);
    savedProducts = get(LISTS[3], savedProducts);
    localStorage.setItem('pokemon_card_orders', JSON.stringify(orders));
    remember();
    if (snapshot() !== before) {
        renderOptionsUI(); renderCustomerUI(); renderProductsUI(); renderTable(); updateStats();
    }
}

async function sync() {
    if (!ready || busy) return;
    busy = true;
    const state = document.getElementById('syncState');
    try { await push(); await pull(); state.textContent = 'ซิงค์แล้ว'; }
    catch (e) { state.textContent = 'ซิงค์ไม่สำเร็จ: ' + e.message; }
    busy = false;
}

async function start() {
    const { data } = await db.auth.getSession();
    if (!data.session) return;
    ready = true;
    document.getElementById('login').style.display = 'none';
    sync();
}
async function login(e) {
    e.preventDefault();
    const { error } = await db.auth.signInWithPassword({
        email: document.getElementById('email').value,
        password: document.getElementById('password').value
    });
    const box = document.getElementById('loginError');
    box.textContent = !error ? '' : error.message === 'Invalid login credentials'
        ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
        : 'เข้าสู่ระบบไม่สำเร็จ: ' + error.message;
    if (!error) start();
}
async function logout() {
    if (!confirm('ต้องการออกจากระบบ?')) return;
    await sync();
    await db.auth.signOut({ scope: 'local' });
    location.reload();
}
const localSave = saveOrders;
saveOrders = () => { localSave(); sync(); };
start();
setInterval(sync, 10000);

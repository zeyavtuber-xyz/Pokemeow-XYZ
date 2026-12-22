    function custKey(n) { const t = n.replace(/\s+/g, '').toLowerCase(); return t.replace(/^คุณ/, '') || t; }
    // ระบบจัดการ Dark Mode
    function initTheme() {
        const isDark = localStorage.getItem('pokemon_theme') === 'dark';
        if (isDark) {
            document.body.classList.add('dark-mode');
            document.getElementById('themeToggleBtn').innerText = 'โหมดสว่าง';
        }
    }

    function toggleDarkMode() {
        const isDark = document.body.classList.toggle('dark-mode');
        localStorage.setItem('pokemon_theme', isDark ? 'dark' : 'light');
        document.getElementById('themeToggleBtn').innerText = isDark ? 'โหมดสว่าง' : 'โหมดมืด';
    }

    // ค่าเริ่มต้น
    const defaultCategories = ['ตู้จุ่ม', 'ซอง', 'การ์ดใบ', 'กล่อง/อื่นๆ'];
    const defaultLanguages = ['JP', 'ENG', 'TH', 'อื่นๆ'];

    // ดึงข้อมูลจาก LocalStorage
    let orders = JSON.parse(localStorage.getItem('pokemon_card_orders')) || [];
    let savedCustomers = JSON.parse(localStorage.getItem('pokemon_saved_customers')) || [];
    let categories = JSON.parse(localStorage.getItem('pokemon_categories')) || defaultCategories;
    let languages = JSON.parse(localStorage.getItem('pokemon_languages')) || defaultLanguages;
    let savedProducts = JSON.parse(localStorage.getItem('pokemon_saved_products')) || [];
    let viewMode = localStorage.getItem('pokemon_view_mode') || 'grouped'; // 'grouped' หรือ 'flat'

    let selectedUnitPrice = null;

    // ซิงค์ข้อมูลเก่าเข้าคลังอัตโนมัติ
    function syncInitialData() {
        let custUpdated = false;
        let catUpdated = false;
        let langUpdated = false;

        orders.forEach(o => {
            if (o.customerName && !savedCustomers.includes(o.customerName)) {
                savedCustomers.push(o.customerName);
                custUpdated = true;
            }
            if (o.category && !categories.includes(o.category)) {
                categories.push(o.category);
                catUpdated = true;
            }
            if (o.cardLang && !languages.includes(o.cardLang)) {
                languages.push(o.cardLang);
                langUpdated = true;
            }
        });

        if (custUpdated) localStorage.setItem('pokemon_saved_customers', JSON.stringify(savedCustomers));
        if (catUpdated) localStorage.setItem('pokemon_categories', JSON.stringify(categories));
        if (langUpdated) localStorage.setItem('pokemon_languages', JSON.stringify(languages));
    }

    // สลับโหมดมุมมองตาราง
    function setViewMode(mode) {
        viewMode = mode;
        localStorage.setItem('pokemon_view_mode', mode);
        document.getElementById('btnViewGrouped').classList.toggle('active', mode === 'grouped');
        document.getElementById('btnViewFlat').classList.toggle('active', mode === 'flat');
        renderTable();
    }

    // ================= จัดการหมวดหมู่และภาษา =================
    function getCategoryLabel(cat) {
        if (cat === 'ตู้จุ่ม') return 'ตู้จุ่ม';
        if (cat === 'ซอง') return 'ซอง';
        if (cat === 'การ์ดใบ') return 'การ์ดใบ';
        if (cat === 'กล่อง/อื่นๆ') return 'กล่อง/อื่นๆ';
        return '' + cat;
    }

    function renderOptionsUI() {
        const catSelect = document.getElementById('category');
        const currentCat = catSelect.value;
        catSelect.innerHTML = categories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(getCategoryLabel(c))}</option>`).join('');
        if (categories.includes(currentCat)) catSelect.value = currentCat;

        const filterCat = document.getElementById('filterCategory');
        const currentFilterCat = filterCat.value || 'ALL';
        filterCat.innerHTML = `<option value="ALL">ทุกหมวดหมู่</option>` + 
            categories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(getCategoryLabel(c))}</option>`).join('');
        filterCat.value = categories.includes(currentFilterCat) ? currentFilterCat : 'ALL';

        const newProdCat = document.getElementById('newProdCat');
        newProdCat.innerHTML = categories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');

        const langSelect = document.getElementById('cardLang');
        const currentLang = langSelect.value;
        langSelect.innerHTML = languages.map(l => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join('');
        if (languages.includes(currentLang)) langSelect.value = currentLang;

        const filterLang = document.getElementById('filterLang');
        const currentFilterLang = filterLang.value || 'ALL';
        filterLang.innerHTML = `<option value="ALL">ทุกภาษา</option>` + 
            languages.map(l => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join('');
        filterLang.value = languages.includes(currentFilterLang) ? currentFilterLang : 'ALL';

        const newProdLang = document.getElementById('newProdLang');
        newProdLang.innerHTML = languages.map(l => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join('');

        document.getElementById('categoryModalList').innerHTML = categories.map(c => `
            <div class="list-item">
                <span><strong>${escapeHtml(getCategoryLabel(c))}</strong></span>
                <button class="btn btn-danger" onclick="deleteCategory('${escapeJsString(c)}')">ลบ</button>
            </div>
        `).join('');

        document.getElementById('languageModalList').innerHTML = languages.map(l => `
            <div class="list-item">
                <span><strong>${escapeHtml(l)}</strong></span>
                <button class="btn btn-danger" onclick="deleteLanguage('${escapeJsString(l)}')">ลบ</button>
            </div>
        `).join('');
    }

    function addCategoryManual() {
        const input = document.getElementById('newCatName');
        const val = input.value.trim();
        if (!val) return;
        if (!categories.includes(val)) {
            categories.push(val);
            localStorage.setItem('pokemon_categories', JSON.stringify(categories));
            renderOptionsUI();
        }
        input.value = '';
    }

    function deleteCategory(val) {
        if (categories.length <= 1) {
            alert('ต้องมีหมวดหมู่อย่างน้อย 1 รายการครับ');
            return;
        }
        if (confirm(`ต้องการลบหมวดหมู่ "${val}" ออกจากตัวเลือกหรือไม่?`)) {
            categories = categories.filter(c => c !== val);
            localStorage.setItem('pokemon_categories', JSON.stringify(categories));
            renderOptionsUI();
            renderTable();
        }
    }

    function addLanguageManual() {
        const input = document.getElementById('newLangName');
        const val = input.value.trim();
        if (!val) return;
        if (!languages.includes(val)) {
            languages.push(val);
            localStorage.setItem('pokemon_languages', JSON.stringify(languages));
            renderOptionsUI();
        }
        input.value = '';
    }

    function deleteLanguage(val) {
        if (languages.length <= 1) {
            alert('ต้องมีภาษาอย่างน้อย 1 รายการครับ');
            return;
        }
        if (confirm(`ต้องการลบภาษา "${val}" ออกจากตัวเลือกหรือไม่?`)) {
            languages = languages.filter(l => l !== val);
            localStorage.setItem('pokemon_languages', JSON.stringify(languages));
            renderOptionsUI();
            renderTable();
        }
    }

    // ================= จัดการสินค้าใช้ซ้ำ =================
    function saveProducts() {
        localStorage.setItem('pokemon_saved_products', JSON.stringify(savedProducts));
        renderProductsUI();
    }

    function rememberProduct(name, category, lang, unitPrice) {
        const cleanName = name.trim();
        if (!cleanName) return;
        savedProducts = savedProducts.filter(p => !(p.name === cleanName && p.lang === lang));
        savedProducts.unshift({
            name: cleanName,
            category: category,
            lang: lang,
            price: unitPrice > 0 ? unitPrice : 0
        });
        saveProducts();
    }

    function renderProductsUI() {
        const datalist = document.getElementById('savedProductsList');
        datalist.innerHTML = savedProducts.map(p => `<option value="${escapeHtml(p.name)}">`).join('');

        const quickBar = document.getElementById('quickProductsBar');
        const quickChips = document.getElementById('quickProductChips');
        if (savedProducts.length > 0) {
            quickBar.style.display = 'flex';
            quickChips.innerHTML = savedProducts.slice(0, 8).map(p => {
                const priceTag = p.price > 0 ? ` (฿${p.price})` : '';
                return `<button type="button" class="chip product-chip" onclick="selectProduct('${escapeJsString(p.name)}', '${escapeJsString(p.lang)}')">${escapeHtml(p.name)} [${escapeHtml(p.lang)}]${priceTag}</button>`;
            }).join('');
        } else {
            quickBar.style.display = 'none';
        }

        const modalList = document.getElementById('productModalList');
        if (savedProducts.length === 0) {
            modalList.innerHTML = `<div class="empty-state" style="padding: 25px;">ยังไม่มีรายการสินค้าในคลัง<br><small>เพิ่มด้านบน หรือติ๊กจำสินค้าอัตโนมัติตอนบันทึกออเดอร์</small></div>`;
        } else {
            modalList.innerHTML = savedProducts.map(p => `
                <div class="list-item">
                    <div>
                        <strong>${escapeHtml(p.name)}</strong>
                        <div style="font-size: 0.78rem; color: var(--text-muted);">
                            หมวด: ${escapeHtml(p.category)} | ภาษา: ${escapeHtml(p.lang)} ${p.price > 0 ? `| ราคา: ฿${p.price}` : ''}
                        </div>
                    </div>
                    <div style="display: flex; gap: 6px;">
                        <button class="btn btn-secondary btn-sm" onclick="selectProduct('${escapeJsString(p.name)}', '${escapeJsString(p.lang)}'); closeSettingsModal();">เลือกใช้</button>
                        <button class="btn btn-danger" onclick="deleteProduct('${escapeJsString(p.name)}', '${escapeJsString(p.lang)}')">ลบ</button>
                    </div>
                </div>
            `).join('');
        }
    }

    function findProduct(name, lang) {
        return savedProducts.find(p => p.name === name && p.lang === lang) ||
               savedProducts.find(p => p.name === name);
    }

    function selectProduct(name, lang = document.getElementById('cardLang').value) {
        const prod = findProduct(name, lang);
        if (!prod) return;

        document.getElementById('cardName').value = prod.name;
        if (categories.includes(prod.category)) {
            document.getElementById('category').value = prod.category;
        }
        if (languages.includes(prod.lang)) {
            document.getElementById('cardLang').value = prod.lang;
        }

        const qty = parseInt(document.getElementById('qty').value) || 1;
        if (prod.price > 0) {
            selectedUnitPrice = prod.price;
            document.getElementById('price').value = prod.price * qty;
        } else {
            selectedUnitPrice = null;
        }
        document.getElementById('price').focus();
    }

    function onProductInput() {
        const val = document.getElementById('cardName').value.trim();
        const prod = findProduct(val, document.getElementById('cardLang').value);
        if (prod) {
            selectProduct(prod.name);
        } else {
            selectedUnitPrice = null;
        }
    }

    function updatePriceByQty() {
        if (selectedUnitPrice && selectedUnitPrice > 0) {
            const qty = parseInt(document.getElementById('qty').value) || 1;
            document.getElementById('price').value = selectedUnitPrice * qty;
        }
    }

    function addProductManual() {
        const name = document.getElementById('newProdName').value.trim();
        const cat = document.getElementById('newProdCat').value;
        const lang = document.getElementById('newProdLang').value;
        const price = parseFloat(document.getElementById('newProdPrice').value) || 0;

        if (!name) {
            alert('กรุณากรอกชื่อสินค้าครับ');
            return;
        }
        rememberProduct(name, cat, lang, price);
        document.getElementById('newProdName').value = '';
        document.getElementById('newProdPrice').value = '';
    }

    function deleteProduct(name, lang) {
        if (confirm(`ต้องการลบสินค้า "${name}" (${lang}) ออกจากคลังหรือไม่?`)) {
            savedProducts = savedProducts.filter(p => !(p.name === name && p.lang === lang));
            saveProducts();
        }
    }

    // ================= จัดการรายชื่อลูกค้า =================
    function saveCustomers() {
        localStorage.setItem('pokemon_saved_customers', JSON.stringify(savedCustomers));
        renderCustomerUI();
    }

    function rememberCustomer(name) {
        const cleanName = name.trim();
        if (!cleanName) return;
        savedCustomers = savedCustomers.filter(c => c !== cleanName);
        savedCustomers.unshift(cleanName);
        saveCustomers();
    }

    function renderCustomerUI() {
        document.getElementById('customerCountBadge').innerText = savedCustomers.length;

        const datalist = document.getElementById('savedCustomersList');
        datalist.innerHTML = savedCustomers.map(name => `<option value="${escapeHtml(name)}">`).join('');

        const quickBar = document.getElementById('quickCustomersBar');
        const quickChips = document.getElementById('quickCustomerChips');
        if (savedCustomers.length > 0) {
            quickBar.style.display = 'flex';
            quickChips.innerHTML = savedCustomers.slice(0, 8).map(name => 
                `<button type="button" class="chip" onclick="selectCustomer('${escapeJsString(name)}')">${escapeHtml(name)}</button>`
            ).join('');
        } else {
            quickBar.style.display = 'none';
        }

        const modalList = document.getElementById('customerModalList');
        if (savedCustomers.length === 0) {
            modalList.innerHTML = `<div class="empty-state" style="padding: 20px;">ยังไม่มีรายชื่อลูกค้าที่บันทึกไว้</div>`;
        } else {
            modalList.innerHTML = savedCustomers.map(name => `
                <div class="list-item">
                    <span><strong>${escapeHtml(name)}</strong></span>
                    <div style="display: flex; gap: 6px;">
                        <button class="btn btn-secondary btn-sm" onclick="selectCustomer('${escapeJsString(name)}'); closeCustomerModal();">เลือกใช้</button>
                        <button class="btn btn-danger" onclick="deleteCustomer('${escapeJsString(name)}')">ลบ</button>
                    </div>
                </div>
            `).join('');
        }
    }

    function selectCustomer(name) {
        document.getElementById('customerName').value = name;
        document.getElementById('cardName').focus();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function clearCustomerInput() {
        const input = document.getElementById('customerName');
        input.value = '';
        input.focus();
    }

    function openCustomerModal() {
        renderCustomerUI();
        document.getElementById('customerModal').style.display = 'flex';
    }

    function closeCustomerModal() {
        document.getElementById('customerModal').style.display = 'none';
    }

    function addCustomerManual() {
        const input = document.getElementById('newCustomerNameInput');
        const name = input.value.trim();
        if (name) {
            rememberCustomer(name);
            input.value = '';
        }
    }

    function deleteCustomer(name) {
        if (confirm(`ต้องการลบชื่อ "${name}" ออกจากรายชื่อที่บันทึกไว้หรือไม่?`)) {
            savedCustomers = savedCustomers.filter(c => c !== name);
            saveCustomers();
        }
    }

    // ================= จัดการ Modal ตั้งค่า =================
    function openSettingsModal(tabName = 'products') {
        renderOptionsUI();
        renderProductsUI();
        switchTab(tabName);
        document.getElementById('settingsModal').style.display = 'flex';
    }

    function closeSettingsModal() {
        document.getElementById('settingsModal').style.display = 'none';
    }

    function switchTab(tabName) {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        document.getElementById('tabBtn-' + tabName).classList.add('active');
        document.getElementById('tab-' + tabName).classList.add('active');
    }

    // ================= จัดการออเดอร์ =================
    function saveOrders() {
        localStorage.setItem('pokemon_card_orders', JSON.stringify(orders));
        updateStats();
    }

    function addOrder(e) {
        e.preventDefault();
        
        const now = new Date();
        const dateStr = now.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: '2-digit' }) + 
                        ' ' + now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

        const customerName = document.getElementById('customerName').value.trim();
        const category = document.getElementById('category').value;
        const cardName = document.getElementById('cardName').value.trim();
        const cardLang = document.getElementById('cardLang').value;
        const qty = parseInt(document.getElementById('qty').value);
        const price = parseFloat(document.getElementById('price').value);

        const newOrder = {
            id: Date.now(),
            date: dateStr,
            customerName: customerName,
            category: category,
            cardName: cardName,
            cardLang: cardLang,
            qty: qty,
            price: price,
            status: document.getElementById('status').value,
            note: document.getElementById('note').value.trim()
        };

        orders.unshift(newOrder);
        rememberCustomer(customerName);

        if (document.getElementById('autoSaveProductCheck').checked) {
            const unitPrice = qty > 0 ? Math.round((price / qty) * 100) / 100 : 0;
            rememberProduct(cardName, category, cardLang, unitPrice);
        }

        saveOrders();
        renderTable();

        selectedUnitPrice = null;
        document.getElementById('cardName').value = '';
        document.getElementById('qty').value = 1;
        document.getElementById('price').value = '';
        document.getElementById('note').value = '';
        document.getElementById('cardName').focus();
    }

    function updateStatus(id, newStatus) {
        const order = orders.find(o => o.id === id);
        if (order) {
            order.status = newStatus;
            saveOrders();
            renderTable();
        }
    }

    // เปลี่ยนสถานะทุกรายการของลูกค้ารายนั้นพร้อมกัน
    function updateGroupStatus(customerName, newStatus) {
        if (!newStatus) return;
        const key = custKey(customerName);
        const list = orders.filter(o => custKey(o.customerName) === key &&
            o.status !== 'จัดส่งแล้ว' && o.status !== newStatus);
        if (!list.length || !confirm(`เปลี่ยน ${list.length} รายการเป็น "${newStatus}" ?`)) return;
        list.forEach(o => o.status = newStatus);
        saveOrders();
        renderTable();
    }

    // ก๊อปปี้สรุปยอดบิลของลูกค้ารายนั้นส่งในแชท
    function copyCustomerSummary(customerName) {
        const normName = custKey(customerName);
        const custOrders = orders.filter(o => custKey(o.customerName) === normName);
        if (custOrders.length === 0) return;

        // เน้นสรุปรายการที่ยังไม่โอนก่อน ถ้าโอนหมดแล้วค่อยสรุปทั้งหมด
        const unpaidOrders = custOrders.filter(o => o.status === 'รอโอน');
        const targetOrders = unpaidOrders.length > 0 ? unpaidOrders : custOrders;
        const headerLabel = unpaidOrders.length > 0 ? 'สรุปยอดค้างชำระ' : 'สรุปรายการสั่งซื้อ';

        let totalQty = 0;
        let totalPrice = 0;
        let lines = [`${headerLabel} ${custOrders[0].customerName}`];
        lines.push('------------------------');

        targetOrders.forEach((o, idx) => {
            const cat = o.category || 'การ์ดใบ';
            lines.push(`${idx + 1}. [${cat}] ${o.cardName} (${o.cardLang}) x${o.qty} = ฿${o.price.toLocaleString()}`);
            if (o.note) lines.push(`   หมายเหตุ: ${o.note}`);
            totalQty += o.qty;
            totalPrice += o.price;
        });

        lines.push('------------------------');
        lines.push(`รวมทั้งหมด ${totalQty} ชิ้น : ฿${totalPrice.toLocaleString()}`);

        const text = lines.join('\n');
        navigator.clipboard.writeText(text).then(() => {
            alert(`คัดลอกสรุปยอดของ "${custOrders[0].customerName}" เรียบร้อยแล้วครับ สามารถกดวางในแชทได้เลย!`);
        }).catch(() => {
            prompt('คัดลอกข้อความด้านล่างนี้เพื่อส่งให้ลูกค้า:', text);
        });
    }

    function editNote(id) {
        const order = orders.find(o => o.id === id);
        if (order) {
            const newNote = prompt('แก้ไขหมายเหตุ / เลขพัสดุ:', order.note);
            if (newNote !== null) {
                order.note = newNote.trim();
                saveOrders();
                renderTable();
            }
        }
    }

    function deleteOrder(id) {
        if (confirm('ต้องการลบรายการสั่งซื้อนี้ใช่หรือไม่?')) {
            orders = orders.filter(o => o.id !== id);
            saveOrders();
            renderTable();
        }
    }

    function updateStats() {
        const uniqueCustomers = new Set(orders.map(o => custKey(o.customerName))).size;
        const totalOrders = orders.length;
        const totalCards = orders.reduce((sum, o) => sum + o.qty, 0);
        const pending = orders.filter(o => o.status !== 'จัดส่งแล้ว').length;
        const revenue = orders.reduce((sum, o) => sum + o.price, 0);

        document.getElementById('statTotalOrders').innerText = `${uniqueCustomers} คน / ${totalOrders} รายการ`;
        document.getElementById('statTotalCards').innerText = `${totalCards} ชิ้น`;
        document.getElementById('statPending').innerText = `${pending} รายการ`;
        document.getElementById('statRevenue').innerText = `฿${revenue.toLocaleString()}`;
    }

    // สร้าง HTML แถวของแต่ละรายการ
    function buildOrderRowHTML(o, includeCustomerCol) {
        const cat = o.category || 'การ์ดใบ';
        let catClass = 'cat-custom';
        if (cat === 'ตู้จุ่ม') catClass = 'cat-gacha';
        else if (cat === 'ซอง') catClass = 'cat-pack';
        else if (cat === 'การ์ดใบ') catClass = 'cat-single';
        else if (cat === 'กล่อง/อื่นๆ') catClass = 'cat-other';

        let langClass = 'lang-custom';
        if (o.cardLang === 'JP') langClass = 'lang-jp';
        else if (o.cardLang === 'ENG') langClass = 'lang-eng';
        else if (o.cardLang === 'TH' || o.cardLang === 'อื่นๆ') langClass = 'lang-th';

        let stClass = 'st-unpaid';
        if (o.status === 'โอนแล้ว (รอส่ง)') stClass = 'st-paid';
        if (o.status === 'จัดส่งแล้ว') stClass = 'st-shipped';

        const custCell = includeCustomerCol ? `
            <td style="cursor:pointer;" onclick="selectCustomer('${escapeJsString(o.customerName)}')" title="คลิกเพื่อใช้ชื่อลูกค้านี้อีกครั้ง">
                <strong>${escapeHtml(o.customerName)}</strong>
            </td>
        ` : '';

        return `
            <tr>
                <td style="font-size:0.8rem; color:var(--text-muted); white-space:nowrap;">${o.date}</td>
                ${custCell}
                <td><span class="badge ${catClass}">${escapeHtml(getCategoryLabel(cat))}</span></td>
                <td>${escapeHtml(o.cardName)}</td>
                <td><span class="badge ${langClass}">${escapeHtml(o.cardLang)}</span></td>
                <td>${o.qty}</td>
                <td><strong>฿${o.price.toLocaleString()}</strong></td>
                <td>
                    <select class="status-select ${stClass}" onchange="updateStatus(${o.id}, this.value)">
                        <option value="รอโอน" ${o.status === 'รอโอน' ? 'selected' : ''}>รอโอน</option>
                        <option value="โอนแล้ว (รอส่ง)" ${o.status === 'โอนแล้ว (รอส่ง)' ? 'selected' : ''}>โอนแล้ว (รอส่ง)</option>
                        <option value="จัดส่งแล้ว" ${o.status === 'จัดส่งแล้ว' ? 'selected' : ''}>จัดส่งแล้ว</option>
                    </select>
                </td>
                <td style="cursor:pointer;" onclick="editNote(${o.id})" title="คลิกเพื่อแก้ไขหมายเหตุ/เลขพัสดุ">
                    ${o.note ? escapeHtml(o.note) : '<span style="color:var(--text-muted); opacity:0.6;">+ เพิ่มหมายเหตุ</span>'}${o.tracking ? '<br><small>พัสดุ: ' + escapeHtml(o.tracking) + '</small>' : ''}${o.address ? '<br><small>ที่อยู่: ' + escapeHtml(o.address) + '</small>' : ''}
                </td>
                <td>
                    <button class="btn btn-outline btn-xs" onclick="openEdit(${o.id})">แก้ไข</button> <button class="btn btn-danger" onclick="deleteOrder(${o.id})">ลบ</button>
                </td>
            </tr>
        `;
    }

    function renderTable() {
        const displayArea = document.getElementById('ordersDisplayArea');
        const searchText = document.getElementById('searchInput').value.toLowerCase();
        const filterCategory = document.getElementById('filterCategory').value;
        const filterLang = document.getElementById('filterLang').value;
        const filterStatus = document.getElementById('filterStatus').value;

        const filtered = orders.filter(o => {
            const cat = o.category || 'การ์ดใบ';
            const matchText = o.customerName.toLowerCase().includes(searchText) || 
                              o.cardName.toLowerCase().includes(searchText) || 
                              o.note.toLowerCase().includes(searchText);
            const matchCategory = filterCategory === 'ALL' || cat === filterCategory;
            const matchLang = filterLang === 'ALL' || o.cardLang === filterLang;
            const matchStatus = filterStatus === 'ALL' || o.status === filterStatus;
            return matchText && matchCategory && matchLang && matchStatus;
        });

        if (filtered.length === 0) {
            displayArea.innerHTML = `<div class="empty-state">ยังไม่มีรายการสั่งซื้อที่ตรงกับเงื่อนไข</div>`;
            updateStats();
            return;
        }

        // โหมดที่ 1: จัดกลุ่มลูกค้าที่มีชื่อเดียวกัน
        if (viewMode === 'grouped') {
            const groupsMap = new Map();

            filtered.forEach(o => {
                const key = custKey(o.customerName);
                if (!groupsMap.has(key)) {
                    groupsMap.set(key, {
                        displayName: o.customerName.trim(),
                        items: [],
                        totalQty: 0,
                        totalPrice: 0,
                        unpaidPrice: 0
                    });
                }
                const g = groupsMap.get(key);
                g.items.push(o);
                g.totalQty += o.qty;
                g.totalPrice += o.price;
                if (o.status === 'รอโอน') {
                    g.unpaidPrice += o.price;
                }
            });

            let html = '';
            groupsMap.forEach(g => {
                const unpaidBadge = g.unpaidPrice > 0 
                    ? `<span class="pill pill-unpaid">รอโอน: ฿${g.unpaidPrice.toLocaleString()}</span>` 
                    : `<span class="pill pill-paid">ชำระครบแล้ว</span>`;

                html += `
                    <div class="customer-group-card">
                        <div class="customer-group-header">
                            <div class="customer-group-title">
                                <span class="customer-name-text">${escapeHtml(g.displayName)}</span>
                                <div class="group-summary-pills">
                                    <span class="pill pill-total">${g.items.length} รายการ (${g.totalQty} ชิ้น) • รวม ฿${g.totalPrice.toLocaleString()}</span>
                                    ${unpaidBadge}
                                </div>
                            </div>
                            <div class="group-actions">
                                <button class="btn btn-secondary btn-xs" onclick="selectCustomer('${escapeJsString(g.displayName)}')">+ สั่งเพิ่ม</button>
                                <button class="btn btn-primary btn-xs" onclick="openBill('${escapeJsString(g.displayName)}')">บิลรูป</button>
                                <button class="btn btn-success btn-xs" onclick="copyCustomerSummary('${escapeJsString(g.displayName)}')">ก๊อปปี้สรุปยอด</button>
                                <select class="status-select" style="font-size: 0.78rem; padding: 4px 6px;" onchange="updateGroupStatus('${escapeJsString(g.displayName)}', this.value); this.value='';">
                                    <option value="">เปลี่ยนสถานะทั้งบิล...</option>
                                    <option value="รอโอน">รอโอนทั้งหมด</option>
                                    <option value="โอนแล้ว (รอส่ง)">โอนแล้วทั้งหมด</option>
                                    <option value="จัดส่งแล้ว">จัดส่งแล้วทั้งหมด</option>
                                </select>
                            </div>
                        </div>
                        <div class="table-responsive">
                            <table>
                                <thead>
                                    <tr>
                                        <th>วันที่/เวลา</th>
                                        <th>หมวดหมู่</th>
                                        <th>รายการสินค้า</th>
                                        <th>ภาษา</th>
                                        <th>จำนวน</th>
                                        <th>ราคา</th>
                                        <th>สถานะ</th>
                                        <th>หมายเหตุ / เลขพัสดุ</th>
                                        <th>จัดการ</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${g.items.map(o => buildOrderRowHTML(o, false)).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                `;
            });

            displayArea.innerHTML = html;
        } else {
            // โหมดที่ 2: ดูแบบตารางรวมทั้งหมด
            displayArea.innerHTML = `
                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>วันที่/เวลา</th>
                                <th>ชื่อลูกค้า</th>
                                <th>หมวดหมู่</th>
                                <th>รายการสินค้า</th>
                                <th>ภาษา</th>
                                <th>จำนวน</th>
                                <th>ราคา</th>
                                <th>สถานะ</th>
                                <th>หมายเหตุ / เลขพัสดุ</th>
                                <th>จัดการ</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filtered.map(o => buildOrderRowHTML(o, true)).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        updateStats();
    }

    function escapeHtml(text) {
        return String(text).replace(/[&<>"']/g, c =>
            ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    }

    function escapeJsString(text) {
        return escapeHtml(text.replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
    }

    function exportToCSV() {
        if (orders.length === 0) {
            alert('ไม่มีข้อมูลสำหรับส่งออก');
            return;
        }
        let csvContent = "\uFEFF";
        csvContent += "วันที่/เวลา,ชื่อลูกค้า,หมวดหมู่,รายการสินค้า,ภาษา,จำนวน,ราคา(บาท),สถานะ,หมายเหตุ\n";
        
        // เรียงตามชื่อลูกค้าก่อนส่งออกเพื่อให้ดูเป็นกลุ่มใน Excel ด้วย
        const sortedOrders = [...orders].sort((a, b) => a.customerName.localeCompare(b.customerName, 'th'));

        sortedOrders.forEach(o => {
            const cat = o.category || 'การ์ดใบ';
            const row = [
                `"${o.date}"`,
                `"${o.customerName.replace(/"/g, '""')}"`,
                `"${cat.replace(/"/g, '""')}"`,
                `"${o.cardName.replace(/"/g, '""')}"`,
                `"${o.cardLang}"`,
                o.qty,
                o.price,
                `"${o.status}"`,
                `"${o.note.replace(/"/g, '""')}"`
            ].join(",");
            csvContent += row + "\n";
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `pokemon_orders_${new Date().toISOString().slice(0,10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // เริ่มทำงานเมื่อโหลดหน้าเว็บ
    initTheme();
    if (['pokemon_saved_customers','pokemon_categories','pokemon_languages'].some(k => localStorage.getItem(k) === null)) syncInitialData();
    renderOptionsUI();
    renderCustomerUI();
    renderProductsUI();
    setViewMode(viewMode);

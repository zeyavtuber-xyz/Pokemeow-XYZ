(() => {
    const box = document.querySelector('.header-actions');
    const more = document.createElement('details');
    more.className = 'more';
    more.innerHTML = '<summary class="btn btn-theme">เพิ่มเติม</summary><div></div>';
    [...box.querySelectorAll('button')]
        .filter(b => /toggleDarkMode|backupData|restoreFile|logout|exportToCSV/.test(b.getAttribute('onclick')))
        .forEach(b => more.lastChild.appendChild(b));
    box.appendChild(more);
    document.addEventListener('click', e => { if (!more.contains(e.target) || e.target.closest('.more button')) more.open = false; });

    // ใส่ชื่อหัวคอลัมน์ให้แต่ละช่อง เพื่อแสดงเป็นการ์ดบนมือถือ
    const area = document.getElementById('ordersDisplayArea');
    const label = () => area.querySelectorAll('table').forEach(t => {
        const names = [...t.querySelectorAll('th')].map(th => th.textContent);
        t.querySelectorAll('tbody tr').forEach(tr => [...tr.cells].forEach((td, i) => td.dataset.label = names[i]));
    });
    new MutationObserver(label).observe(area, { childList: true });
    label();
})();

(() => {
    const box = document.createElement('div');
    box.id = 'userBox';
    box.innerHTML = '<small>ผู้ใช้งาน</small><div id="userEmail">โหมดตัวอย่าง</div><button type="button">ออกจากระบบ</button>';
    box.querySelector('button').onclick = () => logout();
    document.getElementById('side').appendChild(box);
    if (typeof db !== 'undefined') db.auth.onAuthStateChange((event, session) => {
        document.getElementById('userEmail').textContent = session?.user.email || 'ยังไม่ได้เข้าสู่ระบบ';
    });
})();

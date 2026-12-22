let billName = '', billCanvas;
function openBill(name) {
    billName = name;
    document.getElementById('billInfo').value = JSON.parse(localStorage.getItem('shop_bill_info') || '""');
    drawBill();
    document.getElementById('billModal').style.display = 'flex';
}
function saveBillInfo() {
    localStorage.setItem('shop_bill_info', JSON.stringify(document.getElementById('billInfo').value));
    drawBill();
    sync();
}
function downloadBill() {
    const a = document.createElement('a');
    a.href = billCanvas.toDataURL('image/png');
    a.download = 'bill.png';
    a.click();
}

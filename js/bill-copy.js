copyBill = async function () {
    const blob = new Promise(r => billCanvas.toBlob(r, "image/png"));
    try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        return alert("คัดลอกรูปแล้ว วางในแชทได้เลย");
    } catch (e) {}
    const file = new File([await blob], "bill.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === "AbortError") return; }
    }
    alert("คัดลอกอัตโนมัติไม่ได้ ให้คลิกขวาหรือกดค้างที่รูปบิล แล้วเลือกคัดลอกรูปภาพ");
};

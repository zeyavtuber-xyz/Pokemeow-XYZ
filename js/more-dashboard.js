(() => {
    const more = document.querySelector(".more"), dash = document.getElementById("dashModal");
    const place = () => { const h = dash.querySelector(".modal-header"); if (h && more.parentNode !== h) h.appendChild(more); };
    new MutationObserver(place).observe(dash, { childList: true });
    place();
})();

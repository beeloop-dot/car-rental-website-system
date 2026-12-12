(function () {
    var BUSY_STATUSES = ['confirmed', 'approved', 'return-requested'];
    var KEY_PREFIX = 'rr_bookings_';

    // Every approved, not-yet-returned booking from every account, as { carId: true }
    function bookedIds() {
        var ids = {};
        try {
            for (var i = 0; i < localStorage.length; i++) {
                var key = localStorage.key(i);
                if (!key || key.indexOf(KEY_PREFIX) !== 0) continue;

                var list = [];
                try { list = JSON.parse(localStorage.getItem(key)) || []; } catch (e) { list = []; }
                if (!Array.isArray(list)) continue;

                list.forEach(function (b) {
                    if (!b || !b.carId) return;
                    var status = String(b.status || '').toLowerCase().trim();
                    if (BUSY_STATUSES.indexOf(status) === -1) return;   // pending, draft, cancelled, completed -> still available
                    ids[b.carId] = true;
                });
            }
        } catch (e) { /* storage blocked: treat every car as available */ }
        return ids;
    }

    function isBooked(carId) {
        return !!bookedIds()[carId];
    }

    // "Toyota Vios" -> "toyota-vios" (same ids as cars.js and booking.js)
    function slug(text) {
        return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }

    // Gray out every booked car card on the page (also the copies in the search results)
    // and make those cards impossible to open.
    function mark() {
        var ids = bookedIds();
        document.querySelectorAll('.rent-card').forEach(function (card) {
            var h3 = card.querySelector('h3');
            if (!h3) return;
            var booked = !!ids[slug(h3.textContent)];

            card.classList.toggle('unavailable', booked);

            var old = card.querySelector('.unavail-badge');
            if (old) old.remove();

            if (booked) {
                var tag = document.createElement('span');
                tag.className = 'unavail-badge';
                tag.textContent = 'Not available';
                card.appendChild(tag);

                // not focusable, not a button for keyboard / screen reader users
                card.setAttribute('aria-disabled', 'true');
                card.setAttribute('tabindex', '-1');
                card.removeAttribute('role');
            } else {
                card.removeAttribute('aria-disabled');
                // give back what cars.js set for clickable cards
                if (card.dataset.car) {
                    card.setAttribute('tabindex', '0');
                    card.setAttribute('role', 'button');
                }
            }
        });
    }

    // Block clicks and Enter / Space on unavailable cards BEFORE cars.js sees them.
    // (capture phase on document runs first, so the details popup never opens)
    function blockUnavailable(e) {
        var card = e.target.closest && e.target.closest('.rent-card.unavailable');
        if (!card) return;
        if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        e.stopPropagation();
    }
    document.addEventListener('click', blockUnavailable, true);
    document.addEventListener('keydown', blockUnavailable, true);

    // Turn the popup's Book now button on or off for this car
    function applyToButton(btn, carId) {
        if (!btn) return;

        if (!btn.dataset.guarded) {            // stop keyboard / click while disabled
            btn.dataset.guarded = '1';
            btn.addEventListener('click', function (e) {
                if (btn.classList.contains('disabled')) e.preventDefault();
            });
            btn.dataset.label = btn.textContent;
        }

        if (isBooked(carId)) {
            var href = btn.getAttribute('href');
            if (href && href !== '#') btn.dataset.realHref = href;
            btn.setAttribute('href', '#');
            btn.classList.add('disabled');
            btn.setAttribute('aria-disabled', 'true');
            btn.textContent = 'Not available';
        } else {
            if (btn.dataset.realHref && btn.getAttribute('href') === '#') {
                btn.setAttribute('href', btn.dataset.realHref);
            }
            btn.classList.remove('disabled');
            btn.removeAttribute('aria-disabled');
            btn.textContent = btn.dataset.label;
        }
    }

    // Styles live here so no CSS file has to be edited
    var style = document.createElement('style');
    style.textContent =
        '.rent-card.unavailable{position:relative;filter:grayscale(1);opacity:.6;pointer-events:none;cursor:not-allowed;}' +
        '.rent-card.unavailable .rent-img img{filter:grayscale(1);}' +
        '.unavail-badge{position:absolute;top:12px;right:12px;z-index:3;padding:5px 12px;border-radius:999px;' +
            'background:#4b5563;color:#fff;font:600 12px/1 "Poppins",sans-serif;letter-spacing:.2px;}' +
        '.modal-book.disabled{background:#9ca3af !important;border-color:#9ca3af !important;color:#fff !important;' +
            'box-shadow:none !important;pointer-events:none;cursor:not-allowed;filter:grayscale(1);}';
    document.head.appendChild(style);

    window.Availability = { isBooked: isBooked, mark: mark, applyToButton: applyToButton, slug: slug };

    // Mark on load, when coming back with the Back button, and when another tab approves / returns a car
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mark);
    } else {
        mark();
    }
    window.addEventListener('pageshow', mark);
    window.addEventListener('storage', mark);
})();
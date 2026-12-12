(function () {
    const input = document.getElementById('searchCar');
    const button = document.getElementById('searchBtn');
    const section = document.getElementById('searchResults');
    const grid = document.getElementById('searchGrid');
    const msg = document.getElementById('searchMsg');
    if (!input || !button) return;

    function runSearch() {
        const q = input.value.trim().toLowerCase();

        if (!q) {                       // empty box: hide results
            section.hidden = true;
            grid.innerHTML = '';
            return;
        }

        const cards = document.querySelectorAll('.rent-category .rent-card');
        grid.innerHTML = '';
        let found = 0;

        cards.forEach(function (card) {
            const name = card.querySelector('h3').textContent.toLowerCase();
            if (name.includes(q)) {
                grid.appendChild(card.cloneNode(true));   // keeps data-car, so the popup still works
                found++;
            }
        });

        msg.textContent = found
            ? found + ' car' + (found > 1 ? 's' : '') + ' found for "' + input.value.trim() + '"'
            : 'No car found for "' + input.value.trim() + '". Try another name.';

        section.hidden = false;
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    button.addEventListener('click', runSearch);
    input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') runSearch();
    });
    input.addEventListener('input', function () {
        if (!input.value.trim()) runSearch();   // clearing the box hides results
    });
})();


(function () {
    const ICONS = {
        seats: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="0.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
        fuel: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="0.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0v-6.998a2 2 0 0 0-.59-1.42L18 5"/><path d="M14 21V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v16"/><path d="M2 21h13"/><path d="M3 9h11"/></svg>',
        engine: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="0.75" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3h6"/><path d="M13 3v4"/><path d="M2 10v6"/><path d="M2 13h4"/><path d="M6 16a2 2 0 002 2h1a2 2 0 011.6.8l.3.4a2 2 0 001.6.8h2.264a2 2 0 001.789-1.106l1.67-3.341a1 1 0 01.895-.553H21a1 1 0 001-1v-4a1 1 0 00-1-1h-3.5a1 1 0 01-.8-.4l-.9-1.2A1 1 0 0015 7h-4a1 1 0 00-.8.4l-.9 1.2a1 1 0 01-.8.4H7a1 1 0 00-1 1z"/></svg>',
        luggage: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="0.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 20a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2"/><path d="M8 18V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14"/><path d="M10 20h4"/><circle cx="16" cy="20" r="2"/><circle cx="8" cy="20" r="2"/></svg>',
        transmission: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="0.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg>'
    };

    function car(o) {
        const p = 'cardetails/' + o.prefix;
        return {
            title: o.brand + ' ' + o.model,
            images: o.images || [
                { src: [o.pic], label: 'Side-front view' },
                { src: [p + '_front.png'], label: 'Front view' },
                { src: [p + '_back.png'], label: 'Back view' },
                { src: [p + '_side.png'], label: 'Side view' },
                { src: [p + '_interior.jpg', p + '_interior.jpeg', p + '_interior.png'], label: 'Interior', cover: true }
            ],
            main: [
                ['Brand', o.brand],
                ['Model', o.model],
                ['Price / day', '₱' + o.price, 'price']
            ],
            specs: [
                { icon: 'seats', label: 'Seat capacity', value: o.seats + ' seats' },
                { icon: 'fuel', label: 'Fuel type', value: o.fuel },
                { icon: 'luggage', label: 'Luggage', value: o.bags + ' bags' },
                { icon: 'transmission', label: 'Transmission', value: o.trans },
                { icon: 'engine', label: 'Engine', value: o.engine, wide: true }
            ]
        };
    }

    const CARS = {
        /* ---------- SEDAN ---------- */
        'toyota-vios': car({
            brand: 'Toyota', model: 'Vios', price: '2,000', seats: 5, fuel: 'Gasoline', bags: 3,
            trans: 'Automatic', engine: '1.3L 4-cylinder DOHC Dual VVT-i',
            images: [
                { src: ['cars/viossideangle.png'], label: 'Side-front view' },
                { src: ['cardetails/vios_front.png'], label: 'Front view' },
                { src: ['cardetails/vios_back.png'], label: 'Back view' },
                { src: ['cardetails/toyotavios_Side.png'], label: 'Side view' },
                { src: ['cardetails/vios_interior.jpg', 'cardetails/vios_interior.jpeg'], label: 'Interior', cover: true }
            ]
        }),
        'honda-city': car({
            brand: 'Honda', model: 'City', price: '2,300', seats: 5, fuel: 'Gasoline', bags: 3,
            trans: 'Automatic', engine: '1.5L 4-cylinder DOHC i-VTEC',
            pic: 'cars/hondacity.png', prefix: 'hondacity'
        }),
        'nissan-almera': car({
            brand: 'Nissan', model: 'Almera', price: '2,000', seats: 5, fuel: 'Gasoline', bags: 3,
            trans: 'Automatic', engine: '1.0L 3-cylinder turbocharged',
            pic: 'cars/almera.png', prefix: 'almera'
        }),
        'mitsubishi-mirage-g4': car({
            brand: 'Mitsubishi', model: 'Mirage G4', price: '1,800', seats: 5, fuel: 'Gasoline', bags: 2,
            trans: 'Automatic', engine: '1.2L 3-cylinder DOHC MIVEC',
            pic: 'cars/mirage.png', prefix: 'mirage'
        }),
        'hyundai-accent': car({
            brand: 'Hyundai', model: 'Accent', price: '1,900', seats: 5, fuel: 'Gasoline', bags: 3,
            trans: 'Automatic', engine: '1.4L 4-cylinder DOHC Gamma',
            pic: 'cars/accent.png', prefix: 'accent'
        }),

        /* ---------- SUV ---------- */
        'toyota-fortuner': car({
            brand: 'Toyota', model: 'Fortuner', price: '4,000', seats: 7, fuel: 'Diesel', bags: 4,
            trans: 'Automatic', engine: '2.8L 4-cylinder turbo diesel (1GD-FTV)',
            pic: 'cars/fortuner.png', prefix: 'fortuner'
        }),
        'mitsubishi-montero-sport': car({
            brand: 'Mitsubishi', model: 'Montero Sport', price: '3,800', seats: 7, fuel: 'Diesel', bags: 4,
            trans: 'Automatic', engine: '2.4L 4-cylinder MIVEC turbo diesel',
            pic: 'cars/montero.png', prefix: 'montero'
        }),
        'ford-everest': car({
            brand: 'Ford', model: 'Everest', price: '4,200', seats: 7, fuel: 'Diesel', bags: 4,
            trans: 'Automatic', engine: '2.0L 4-cylinder bi-turbo diesel',
            pic: 'cars/everest.png', prefix: 'everest'
        }),
        'isuzu-mu-x': car({
            brand: 'Isuzu', model: 'mu-X', price: '3,800', seats: 7, fuel: 'Diesel', bags: 4,
            trans: 'Automatic', engine: '1.9L 4-cylinder Ddi Blue Power turbo diesel',
            pic: 'cars/mux.png', prefix: 'mux'
        }),
        'nissan-terra': car({
            brand: 'Nissan', model: 'Terra', price: '3,800', seats: 7, fuel: 'Diesel', bags: 4,
            trans: 'Automatic', engine: '2.5L 4-cylinder turbo diesel (YD25)',
            pic: 'cars/terra.png', prefix: 'terra'
        }),

        /* ---------- VAN ---------- */
        'toyota-hiace': car({
            brand: 'Toyota', model: 'HiAce', price: '4,500', seats: 12, fuel: 'Diesel', bags: 6,
            trans: 'Manual', engine: '2.8L 4-cylinder turbo diesel (1GD-FTV)',
            pic: 'cars/grandia.png', prefix: 'hiace'
        }),
        'nissan-urvan': car({
            brand: 'Nissan', model: 'Urvan', price: '4,000', seats: 15, fuel: 'Diesel', bags: 6,
            trans: 'Manual', engine: '2.5L 4-cylinder turbo diesel (YD25)',
            pic: 'cars/urvan.png', prefix: 'urvan'
        }),
        'hyundai-staria': car({
            brand: 'Hyundai', model: 'Staria', price: '5,000', seats: 9, fuel: 'Diesel', bags: 5,
            trans: 'Automatic', engine: '2.2L 4-cylinder CRDi turbo diesel',
            pic: 'cars/staria.png', prefix: 'staria'
        }),
        'toyota-granvia': car({
            brand: 'Toyota', model: 'Granvia', price: '5,500', seats: 9, fuel: 'Diesel', bags: 5,
            trans: 'Automatic', engine: '2.8L 4-cylinder turbo diesel (1GD-FTV)',
            pic: 'cars/granvia.png', prefix: 'granvia'
        }),
        'foton-traveller': car({
            brand: 'Foton', model: 'Traveller', price: '3,800', seats: 15, fuel: 'Diesel', bags: 6,
            trans: 'Manual', engine: '2.8L 4-cylinder turbo diesel',
            pic: 'cars/foton.png', prefix: 'foton'
        }),

        /* ---------- PICKUP TRUCK ---------- */
        'toyota-hilux': car({
            brand: 'Toyota', model: 'Hilux', price: '3,500', seats: 5, fuel: 'Diesel', bags: 3,
            trans: 'Automatic', engine: '2.4L 4-cylinder turbo diesel (2GD-FTV)',
            pic: 'cars/hilux.png', prefix: 'hilux'
        }),
        'ford-ranger': car({
            brand: 'Ford', model: 'Ranger', price: '3,800', seats: 5, fuel: 'Diesel', bags: 3,
            trans: 'Automatic', engine: '2.0L 4-cylinder bi-turbo diesel',
            pic: 'cars/ranger.png', prefix: 'ranger'
        }),
        'mitsubishi-triton': car({
            brand: 'Mitsubishi', model: 'Triton', price: '3,300', seats: 5, fuel: 'Diesel', bags: 3,
            trans: 'Automatic', engine: '2.4L 4-cylinder MIVEC turbo diesel',
            pic: 'cars/triton.png', prefix: 'triton'
        }),
        'isuzu-d-max': car({
            brand: 'Isuzu', model: 'D-Max', price: '3,300', seats: 5, fuel: 'Diesel', bags: 3,
            trans: 'Automatic', engine: '1.9L 4-cylinder Ddi Blue Power turbo diesel',
            pic: 'cars/dmax.png', prefix: 'dmax'
        }),
        'nissan-navara': car({
            brand: 'Nissan', model: 'Navara', price: '3,500', seats: 5, fuel: 'Diesel', bags: 3,
            trans: 'Automatic', engine: '2.5L 4-cylinder turbo diesel (YD25)',
            pic: 'cars/navara.png', prefix: 'navara'
        }),

        /* ---------- LUXURY ---------- */
        'mercedes-benz-e-class': car({
            brand: 'Mercedes-Benz', model: 'E-Class', price: '8,500', seats: 5, fuel: 'Gasoline', bags: 3,
            trans: 'Automatic', engine: '2.0L 4-cylinder turbocharged',
            pic: 'cars/benz.png', prefix: 'eclass'
        }),
        'bmw-5-series': car({
            brand: 'BMW', model: '5 Series', price: '8,500', seats: 5, fuel: 'Gasoline', bags: 3,
            trans: 'Automatic', engine: '2.0L 4-cylinder TwinPower Turbo',
            pic: 'cars/bmw5.png', prefix: '5series'
        }),
        'lexus-es': car({
            brand: 'Lexus', model: 'ES', price: '7,500', seats: 5, fuel: 'Hybrid', bags: 3,
            trans: 'Automatic', engine: '2.5L 4-cylinder hybrid',
            pic: 'cars/lexus.png', prefix: 'lexus'
        }),
        'mercedes-benz-gle': car({
            brand: 'Mercedes-Benz', model: 'GLE', price: '10,000', seats: 5, fuel: 'Diesel', bags: 4,
            trans: 'Automatic', engine: '2.0L 4-cylinder turbo diesel',
            pic: 'cars/gle.png', prefix: 'gle'
        }),
        'bmw-x5': car({
            brand: 'BMW', model: 'X5', price: '10,000', seats: 5, fuel: 'Diesel', bags: 4,
            trans: 'Automatic', engine: '3.0L 6-cylinder TwinPower Turbo diesel',
            pic: 'cars/x5.png', prefix: 'x5'
        })
    };

    // Turn "Toyota Vios" into "toyota-vios"
    function slug(text) {
        return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }

    // Make every car card clickable (runs before search copies any cards)
    document.querySelectorAll('.rent-category .rent-card').forEach(function (card) {
        const h3 = card.querySelector('h3');
        if (!h3) return;
        const key = slug(h3.textContent);
        if (!CARS[key]) return;
        card.dataset.car = key;
        card.setAttribute('tabindex', '0');
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', 'View ' + h3.textContent.trim() + ' details');
    });

    const modal = document.getElementById('carModal');
    const slides = document.getElementById('modalSlides');
    const thumbs = document.getElementById('slideThumbs');
    const label = document.getElementById('slideLabel');
    const prevBtn = document.getElementById('slidePrev');
    const nextBtn = document.getElementById('slideNext');
    let current = 0, total = 0, images = [], openToken = 0;

    // Try each file name in order and return the first one that loads
    function firstWorking(list) {
        return list.reduce(function (chain, src) {
            return chain.then(function (found) {
                if (found) return found;
                return new Promise(function (resolve) {
                    const img = new Image();
                    img.onload = function () { resolve(src); };
                    img.onerror = function () { resolve(null); };
                    img.src = src;
                });
            });
        }, Promise.resolve(null));
    }

    function setActive(i) {
        current = i;
        label.textContent = images[i].label;
        Array.from(thumbs.children).forEach(function (t, n) {
            t.classList.toggle('active', n === i);
        });
    }

    function goTo(i) {
        i = (i + total) % total;       // loops around
        slides.scrollTo({ left: i * slides.clientWidth, behavior: 'smooth' });
        setActive(i);
    }

    function openCar(key) {
        const data = CARS[key];
        if (!data) return;
        const token = ++openToken;

        // keep only the photos that really exist
        Promise.all(data.images.map(function (im) {
            return firstWorking(im.src).then(function (found) {
                return found ? { src: found, label: im.label, cover: im.cover } : null;
            });
        })).then(function (list) {
            if (token !== openToken) return;            // another car was clicked meanwhile
            images = list.filter(Boolean);
            if (!images.length) images = [{ src: data.images[0].src[0], label: 'Photo' }];
            total = images.length;

            document.getElementById('modalTitle').textContent = data.title;

            // keep each page's own Book now link, just add the car id to it
            // FIX: use the car id (key, e.g. "toyota-vios") because booking.js looks cars up by id,
            // not by display name (data.title, e.g. "Toyota Vios")
            const bookBtn = document.querySelector('.modal-book');
            if (!bookBtn.dataset.base) bookBtn.dataset.base = bookBtn.getAttribute('href');
            bookBtn.setAttribute('href', bookBtn.dataset.base + '?car=' + encodeURIComponent(key));

            slides.innerHTML = images.map(function (im) {
                return '<div><img class="' + (im.cover ? 'cover' : '') + '" src="' + im.src +
                    '" alt="' + data.title + ' - ' + im.label + '"></div>';
            }).join('');

            thumbs.innerHTML = images.map(function (im, n) {
                return '<button type="button" aria-label="' + im.label + '" data-i="' + n +
                    '"><img class="' + (im.cover ? 'cover' : '') + '" src="' + im.src + '" alt=""></button>';
            }).join('');

            // hide arrows and thumbnails when there is only one photo
            const many = total > 1;
            prevBtn.style.display = many ? '' : 'none';
            nextBtn.style.display = many ? '' : 'none';
            thumbs.style.display = many ? '' : 'none';

            document.getElementById('detailMain').innerHTML = data.main.map(function (r) {
                return '<li class="' + (r[2] || '') + '"><span>' + r[0] + '</span><strong>' + r[1] + '</strong></li>';
            }).join('');

            document.getElementById('specGrid').innerHTML = data.specs.map(function (s) {
                return '<div class="spec' + (s.wide ? ' wide' : '') + '">' + ICONS[s.icon] +
                    '<div><small>' + s.label + '</small><b>' + s.value + '</b></div></div>';
            }).join('');

            modal.classList.add('open');
            modal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';

            slides.style.scrollBehavior = 'auto';       // jump to first photo without animation
            slides.scrollLeft = 0;
            slides.style.scrollBehavior = '';
            setActive(0);
            document.getElementById('modalClose').focus();
        });
    }

    function closeModal() {
        openToken++;
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    // open on click (also works for cards copied into search results)
    document.addEventListener('click', function (e) {
        const card = e.target.closest('.rent-card[data-car]');
        if (card) openCar(card.dataset.car);
    });

    // open with keyboard (Enter / Space) on a focused card
    document.addEventListener('keydown', function (e) {
        if (modal.classList.contains('open')) return;
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const card = e.target.closest && e.target.closest('.rent-card[data-car]');
        if (card) { e.preventDefault(); openCar(card.dataset.car); }
    });

    prevBtn.addEventListener('click', function () { goTo(current - 1); });
    nextBtn.addEventListener('click', function () { goTo(current + 1); });

    thumbs.addEventListener('click', function (e) {
        const b = e.target.closest('button');
        if (b) goTo(+b.dataset.i);
    });

    // keep thumbnails in sync when the user swipes
    slides.addEventListener('scroll', function () {
        const i = Math.round(slides.scrollLeft / slides.clientWidth);
        if (i !== current && images[i]) setActive(i);
    });

    document.getElementById('modalClose').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    document.addEventListener('keydown', function (e) {
        if (!modal.classList.contains('open')) return;
        if (e.key === 'Escape') closeModal();
        if (e.key === 'ArrowLeft') goTo(current - 1);
        if (e.key === 'ArrowRight') goTo(current + 1);
    });
})();
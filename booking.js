const minimum_age = 21;
const maximum_age = 65;
const opening_time = "08:00";
const closing_time = "17:00";
const down_payment_rate = 0.5;
const driver_rate = 1500;
const maximum_file_size = 5 * 1024 * 1024; // 5 MB

// Car names and prices per day, keyed by the same ids as cars.js
const cars = {
    "toyota-vios":              { name: "Toyota Vios",              price: 2000 },
    "honda-city":               { name: "Honda City",               price: 2300 },
    "nissan-almera":            { name: "Nissan Almera",            price: 2000 },
    "mitsubishi-mirage-g4":     { name: "Mitsubishi Mirage G4",     price: 1800 },
    "hyundai-accent":           { name: "Hyundai Accent",           price: 1900 },
    "toyota-fortuner":          { name: "Toyota Fortuner",          price: 4000 },
    "mitsubishi-montero-sport": { name: "Mitsubishi Montero Sport", price: 3800 },
    "ford-everest":             { name: "Ford Everest",             price: 4200 },
    "isuzu-mu-x":               { name: "Isuzu mu-X",               price: 3800 },
    "nissan-terra":             { name: "Nissan Terra",             price: 3800 },
    "toyota-hiace":             { name: "Toyota HiAce",             price: 4500 },
    "nissan-urvan":             { name: "Nissan Urvan",             price: 4000 },
    "hyundai-staria":           { name: "Hyundai Staria",           price: 5000 },
    "toyota-granvia":           { name: "Toyota Granvia",           price: 5500 },
    "foton-traveller":          { name: "Foton Traveller",          price: 3800 },
    "toyota-hilux":             { name: "Toyota Hilux",             price: 3500 },
    "ford-ranger":              { name: "Ford Ranger",              price: 3800 },
    "mitsubishi-triton":        { name: "Mitsubishi Triton",        price: 3300 },
    "isuzu-d-max":              { name: "Isuzu D-Max",              price: 3300 },
    "nissan-navara":            { name: "Nissan Navara",            price: 3500 },
    "mercedes-benz-e-class":    { name: "Mercedes-Benz E-Class",    price: 8500 },
    "bmw-5-series":             { name: "BMW 5 Series",             price: 8500 },
    "lexus-es":                 { name: "Lexus ES",                 price: 7500 },
    "mercedes-benz-gle":        { name: "Mercedes-Benz GLE",        price: 10000 },
    "bmw-x5":                   { name: "BMW X5",                   price: 10000 }
};

// The same key the admin and user dashboards use: rr_bookings_<account id or email>
function bookingsKey() {
    const me = window.Auth && Auth.current();
    if (!me) return null;
    let users = [];
    try { users = JSON.parse(localStorage.getItem("rentride_users")) || []; } catch (err) { users = []; }
    const account = users.find(u => String(u.email).toLowerCase() === String(me.email).toLowerCase());
    return "rr_bookings_" + (account ? (account.id || account.email) : me.email);
}

function readList(key) {
    try {
        const list = JSON.parse(localStorage.getItem(key));
        return Array.isArray(list) ? list : [];
    } catch (err) {
        return [];
    }
}

// Which car did the customer pick? (cars page: booking.html?car=...  |  draft: booking.html?car=...&draft=D123)
const linkParams = new URLSearchParams(window.location.search);
const draftId = linkParams.get("draft");
let carId = linkParams.get("car");
if (!carId && draftId) {
    const savedKey = bookingsKey();
    const saved = savedKey && readList(savedKey).find(x => x.id === draftId);
    if (saved) carId = saved.carId;
}
const car = Object.hasOwn(cars, carId) ? cars[carId] : null;

// Logged-in customers choose cars on userCars.html, visitors on cars.html
const carsPage = (window.Auth && Auth.current()) ? "userCars.html" : "cars.html";

if (car && window.Availability && Availability.isBooked(carId)) {
    // Somebody already booked this car and it has not been returned yet
    alert(car.name + " is not available right now. Please choose another car.");
    window.location.replace(carsPage);
} else if (car) {
    initBooking(car, carId);
} else {
    // No valid car in the link: send the customer back to choose one.
    // Nothing else runs, so there are no leftover script errors.
    window.location.replace(carsPage);
}

function initBooking(car, carId) {
    document.getElementById("car-name").value = car.name;
    document.getElementById("car").value = carId;

    // The draft being edited (set when a draft is loaded or saved), so "Save as draft" updates it
    // instead of creating a new one, and "Book now" turns it into a real booking.
    let currentDraftId = null;

    const steps = [
        document.getElementById("step1"),
        document.getElementById("step2"),
        document.getElementById("step3"),
        document.getElementById("step4")
    ];
    const stepItems = document.querySelectorAll("#stepper .step-item");
    const ageInput = document.getElementById("age");
    const ageError = document.getElementById("age-error");
    const needDriver = document.getElementById("need-driver");
    const licenseField = document.getElementById("license-field");
    const licenseInput = document.getElementById("license");
    const driverRateField = document.getElementById("driver-rate-field");
    const driverRateInput = document.getElementById("driver-rate");
    const pickupInput = document.getElementById("pickup-date");
    const returnInput = document.getElementById("return-date");
    const timeInput = document.getElementById("pickup-time");
    const timeError = document.getElementById("pickup-time-error");

    // Payment elements
    const ewalletSection = document.getElementById("ewallet-section");   // holds the single e-wallet QR code
    const cardSection = document.getElementById("card-section");
    const proofField = document.getElementById("proof-field");
    const proofInput = document.getElementById("proof");
    const proofText = document.getElementById("proof-text");
    const proofError = document.getElementById("proof-error");

    // Show one card and update the stepper
    function show(step) {
        steps.forEach((card, i) => card.classList.toggle("active", i + 1 === step));

        stepItems.forEach((item, i) => {
            item.classList.toggle("active", i + 1 === step);
            item.classList.toggle("done", i + 1 < step);
            if (i + 1 === step) {
                item.setAttribute("aria-current", "step");
            } else {
                item.removeAttribute("aria-current");
            }
        });
    }

    // True if every enabled field in the card is valid (disabled fields are skipped)
    function cardIsValid(card) {
        const fields = card.querySelectorAll("input, select");
        for (const f of fields) {
            if (!f.reportValidity()) return false;
        }
        return true;
    }

    // License only when driving yourself; driver rate only when a driver is requested
    function updateDriverOptions() {
        const selfDrive = needDriver.value === "no";
        const wantsDriver = needDriver.value === "yes";

        licenseField.hidden = !selfDrive;
        licenseInput.disabled = !selfDrive;
        if (!selfDrive) licenseInput.value = "";

        driverRateField.hidden = !wantsDriver;
        driverRateInput.disabled = !wantsDriver; // keeps it out of the submitted form data
    }

    needDriver.addEventListener("change", updateDriverOptions);
    updateDriverOptions();

    // Today's date as YYYY-MM-DD in the user's local time
    function today() {
        const d = new Date();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return d.getFullYear() + "-" + month + "-" + day;
    }

    // Pick-up can't be in the past
    pickupInput.min = today();
    returnInput.min = today();

    // Return can't be before pick-up
    pickupInput.addEventListener("change", () => {
        returnInput.min = pickupInput.value || today();
        if (returnInput.value && returnInput.value < returnInput.min) {
            returnInput.value = "";
        }
    });

    // Pick-up time must be within opening hours
    timeInput.min = opening_time;
    timeInput.max = closing_time;
    timeInput.addEventListener("input", () => {
        timeError.textContent = "";
    });

    // Number of rental days between two YYYY-MM-DD dates (same day counts as 1)
    function rentalDays(pickup, back) {
        const [y1, m1, d1] = pickup.split("-").map(Number);
        const [y2, m2, d2] = back.split("-").map(Number);
        const ms = Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1);
        return Math.max(1, Math.round(ms / 86400000));
    }

    function peso(amount) {
        return "₱" + amount.toLocaleString("en-PH");
    }

    // Payment helpers
    // "ewallet" or "card" (there is no separate GCash / Maya / GoTyme choice anymore)
    function getPaymentMethod() {
        return document.querySelector('input[name="payment-mode"]:checked')?.value || "";
    }

    // Show a section and enable its fields, or hide it and disable them
    // (disabled fields are skipped by validation, so hidden fields never block Continue)
    function setSection(section, visible) {
        section.hidden = !visible;
        section.querySelectorAll("input").forEach(input => {
            input.disabled = !visible;
        });
    }

    // E-wallet shows the QR code below; Card shows the card fields
    function updatePaymentFields() {
        const method = getPaymentMethod();

        setSection(ewalletSection, method === "ewallet");
        setSection(cardSection, method === "card");
    }

    document.querySelectorAll('input[name="payment-mode"]').forEach(input => {
        input.addEventListener("change", updatePaymentFields);
    });
    updatePaymentFields();

    // Card formatting: digits only, spaces every 4 digits, MM/YY
    document.getElementById("card-number").addEventListener("input", e => {
        const digits = e.target.value.replace(/\D/g, "").slice(0, 16);
        e.target.value = digits.replace(/(.{4})/g, "$1 ").trim();
    });

    document.getElementById("card-expiry").addEventListener("input", e => {
        const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
        e.target.value = digits.length > 2 ? digits.slice(0, 2) + "/" + digits.slice(2) : digits;
    });

    document.getElementById("card-cvc").addEventListener("input", e => {
        e.target.value = e.target.value.replace(/\D/g, "").slice(0, 4);
    });

    // Full payment: pay the total now. Down payment: pay a part now, the rest is the balance.
    function updateTotal() {
        const days = rentalDays(pickupInput.value, returnInput.value);
        const wantsDriver = needDriver.value === "yes";
        const rental = car.price * days;
        const driverFee = wantsDriver ? driver_rate * days : 0;
        const deposit = Number(document.getElementById("security-deposit").value);
        const total = rental + driverFee + deposit;

        const isDown = document.querySelector('input[name="payment-type"]:checked')?.value === "down-payment";
        const payNow = isDown ? Math.round(total * down_payment_rate) : total;
        const balance = total - payNow;

        const isCard = getPaymentMethod() === "card";

        document.getElementById("summary-car").textContent = car.name;
        document.getElementById("summary-price").textContent = peso(car.price);
        document.getElementById("summary-days").textContent = days;
        document.getElementById("summary-rental").textContent = peso(rental);
        document.getElementById("summary-deposit").textContent = peso(deposit);
        document.getElementById("summary-total").textContent = peso(total);

        // Driver fee row only shows when a driver is requested
        document.getElementById("driver-row").hidden = !wantsDriver;
        document.getElementById("summary-driver").textContent = peso(driverFee);

        // Down payment rows only show for a down payment
        document.getElementById("down-row").hidden = !isDown;
        document.getElementById("balance-row").hidden = !isDown;
        document.getElementById("summary-down-label").textContent =
            "Down payment (" + Math.round(down_payment_rate * 100) + "%)";
        document.getElementById("summary-down").textContent = peso(payNow);
        document.getElementById("summary-balance").textContent = peso(balance);

        document.getElementById("summary-pay").textContent = peso(payNow);

        document.getElementById("summary-mode").textContent = isCard ? "Card" : "E-wallet";

        // Card payments don't need a proof-of-payment upload
        proofField.hidden = isCard;
        proofInput.disabled = isCard;
    }

    // Step 1 -> 2
    document.getElementById("next").addEventListener("click", () => {
        if (!cardIsValid(steps[0])) return;

        // Age rule: renters must be between 21 and 65
        const age = Number(ageInput.value);
        if (age < minimum_age || age > maximum_age) {
            ageError.textContent =
                "Renters must be between " + minimum_age + " and " + maximum_age + " years old.";
            ageInput.focus();
            return;
        }

        ageError.textContent = "";
        show(2);
    });

    // Step 2 -> 3
    document.getElementById("next-2").addEventListener("click", () => {
        if (!cardIsValid(steps[1])) return;

        // Pick-up time rule: 8:00 AM to 5:00 PM
        if (timeInput.value < opening_time || timeInput.value > closing_time) {
            timeError.textContent = "Pick-up is only available from 8:00 AM to 5:00 PM.";
            timeInput.focus();
            return;
        }

        timeError.textContent = "";
        show(3);
    });

    // Step 3 -> 4
    document.getElementById("next-3").addEventListener("click", () => {
        if (!cardIsValid(steps[2])) return;
        updateTotal();
        show(4);
    });

    // Back buttons
    document.getElementById("back-2").addEventListener("click", () => show(1));
    document.getElementById("back-3").addEventListener("click", () => show(2));
    document.getElementById("back-4").addEventListener("click", () => show(3));

    /* ---------- animated receipt ---------- */
    function esc(s) {
        return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }

    function longDate(d) {
        const [y, m, day] = d.split("-").map(Number);
        return new Date(y, m - 1, day).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
    }

    function timeLabel(t) {
        const [h, m] = t.split(":").map(Number);
        return ((h % 12) || 12) + ":" + String(m).padStart(2, "0") + " " + (h >= 12 ? "PM" : "AM");
    }

    function showReceipt(r) {
        const rows = [
            ["Booking no.", r.id],
            ["Name", esc(r.name)],
            ["Car", esc(r.car)],
            ["Pick-up", longDate(r.pickup) + ", " + timeLabel(r.time)],
            ["Return", longDate(r.dropoff)],
            ["Location", esc(r.place)],
            ["Rental (" + r.days + " day" + (r.days > 1 ? "s" : "") + ")", peso(r.rental)]
        ];
        if (r.driverFee) rows.push(["Driver fee", peso(r.driverFee)]);
        rows.push(["Security deposit", peso(r.deposit)]);
        rows.push(["Total amount", peso(r.total)]);
        rows.push(["Payment", esc(r.mode)]);
        if (r.balance > 0) rows.push(["Remaining balance", peso(r.balance)]);

        const overlay = document.createElement("div");
        overlay.className = "rc-overlay";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", "Booking receipt");
        overlay.innerHTML =
            '<div class="rc-wrap">' +
              '<div class="rc-slot"></div>' +
              '<div class="rc-paper">' +
                '<div class="rc-check"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg></div>' +
                '<h2>Booking submitted!</h2>' +
                '<p class="rc-sub">Please wait for approval from Rent Ride.</p>' +
                '<div class="rc-rows">' +
                  rows.map((row, i) => '<div class="rc-row" style="--i:' + i + '"><span>' + row[0] + '</span><span>' + row[1] + '</span></div>').join("") +
                '</div>' +
                '<div class="rc-total"><span>Amount to pay now</span><strong id="rc-amount">' + peso(0) + '</strong></div>' +
                '<div class="rc-barcode" aria-hidden="true"></div>' +
                '<p class="rc-thanks">Thank you for choosing Rent Ride!</p>' +
                '<div class="rc-actions"><button type="button" id="rc-done">Done</button></div>' +
              '</div>' +
            '</div>';
        document.body.appendChild(overlay);
        document.body.style.overflow = "hidden";

        // count the amount up from 0 while the receipt prints
        const amountEl = document.getElementById("rc-amount");
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce) {
            amountEl.textContent = peso(r.payNow);
        } else {
            const start = performance.now() + 2100, duration = 900;
            (function tick(now) {
                const t = Math.min(1, Math.max(0, (now - start) / duration));
                amountEl.textContent = peso(Math.round(r.payNow * (1 - Math.pow(1 - t, 3))));
                if (t < 1) requestAnimationFrame(tick);
            })(performance.now());
        }

        const done = document.getElementById("rc-done");
        done.addEventListener("click", () => { window.location.href = "userHome.html"; });
        done.focus({ preventScroll: true });
    }

    // Book now: the form is valid at this point, so save the booking and go to the user home page
    document.getElementById("booking").addEventListener("submit", e => {
        e.preventDefault();

        // Who is booking? The admin dashboard reads bookings per customer account.
        const me = window.Auth && Auth.current();
        if (!me) {
            alert("Please log in first to book a car.");
            window.location.href = "login.html";
            return;
        }

        // Same key the admin dashboard uses: rr_bookings_<account id or email>
        let users = [];
        try { users = JSON.parse(localStorage.getItem("rentride_users")) || []; } catch (err) { users = []; }
        const account = users.find(u => String(u.email).toLowerCase() === String(me.email).toLowerCase());
        const key = "rr_bookings_" + (account ? (account.id || account.email) : me.email);

        // Someone may have booked this car while the form was open
        if (window.Availability && Availability.isBooked(carId)) {
            alert(car.name + " was just booked by someone else. Please choose another car.");
            window.location.href = carsPage;
            return;
        }

        const days = rentalDays(pickupInput.value, returnInput.value);
        const wantsDriver = needDriver.value === "yes";
        const deposit = Number(document.getElementById("security-deposit").value);
        const totalAmount = car.price * days + (wantsDriver ? driver_rate * days : 0) + deposit;
        const paymentType = document.querySelector('input[name="payment-type"]:checked')?.value || "";

        const booking = {
            id: "B" + Date.now(),
            car: car.name,
            carId: carId,
            pickup: pickupInput.value,
            dropoff: returnInput.value,
            pickupTime: timeInput.value,
            location: document.getElementById("location").value,
            place: document.getElementById("location").selectedOptions[0].text,
            rate: car.price,
            days: days,
            withDriver: wantsDriver,
            deposit: deposit,
            totalAmount: totalAmount,
            paymentMode: getPaymentMethod(),   // "ewallet" or "card"
            paymentType: paymentType,
            status: "pending",   // the admin confirms it
            paid: false,         // the admin marks it as paid
            createdAt: new Date().toISOString()
        };

        let list = readList(key);
        if (currentDraftId) list = list.filter(x => x.id !== currentDraftId);   // the draft becomes this booking
        list.push(booking);

        try {
            localStorage.setItem(key, JSON.stringify(list));
        } catch (err) {
            alert("Sorry, your booking could not be saved. Please try again.");
            return;
        }

        // Show the animated receipt; the "Done" button goes to userHome.html
        const isDown = paymentType === "down-payment";
        const payNow = isDown ? Math.round(totalAmount * down_payment_rate) : totalAmount;

        showReceipt({
            id: booking.id,
            name: document.getElementById("name").value.trim(),
            car: car.name,
            pickup: booking.pickup,
            dropoff: booking.dropoff,
            time: booking.pickupTime,
            place: booking.place,
            days: days,
            rental: car.price * days,
            driverFee: wantsDriver ? driver_rate * days : 0,
            deposit: deposit,
            total: totalAmount,
            mode: getPaymentMethod() === "card" ? "Card" : "E-wallet",
            payNow: payNow,
            balance: totalAmount - payNow
        });
    });

    /* ---------- save as draft ----------
       A draft keeps what the customer typed so they can continue later.
       Card numbers, security codes and the proof of payment are NEVER saved.
       A draft does not reserve the car: it only becomes unavailable once the booking is submitted. */
    function collectForm() {
        return {
            name: document.getElementById("name").value,
            age: ageInput.value,
            needDriver: needDriver.value,
            license: licenseInput.value,
            pickupDate: pickupInput.value,
            pickupTime: timeInput.value,
            returnDate: returnInput.value,
            location: document.getElementById("location").value,
            paymentMode: getPaymentMethod(),
            paymentType: document.querySelector('input[name="payment-type"]:checked')?.value || ""
        };
    }

    function showDraftSaved() {
        const old = document.querySelector(".dr-overlay");
        if (old) old.remove();

        const overlay = document.createElement("div");
        overlay.className = "dr-overlay";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", "Draft saved");
        overlay.innerHTML =
            '<div class="dr-box">' +
              '<h2>Draft saved</h2>' +
              '<p>Your booking for ' + esc(car.name) + ' was saved in Draft Bookings. You can come back anytime and ' +
              'continue from the Total Payment step. The car is only reserved once you pay and book it.</p>' +
              '<div class="dr-actions">' +
                '<button type="button" class="dr-secondary" data-keep>Keep editing</button>' +
                '<a class="dr-primary" href="userdashboard.html#drafts">View my drafts</a>' +
              '</div>' +
            '</div>';
        document.body.appendChild(overlay);

        const close = () => { overlay.remove(); document.removeEventListener("keydown", onKey); };
        const onKey = e => { if (e.key === "Escape") close(); };
        document.addEventListener("keydown", onKey);
        overlay.addEventListener("click", e => {
            if (e.target === overlay || (e.target.hasAttribute && e.target.hasAttribute("data-keep"))) close();
        });
        const keep = overlay.querySelector("[data-keep]");
        if (keep && keep.focus) keep.focus();
    }

    function saveDraft() {
        const key = bookingsKey();
        if (!key) {
            alert("Please log in first to save a draft.");
            window.location.href = "login.html";
            return;
        }

        const form = collectForm();
        const locationSelect = document.getElementById("location");
        const now = new Date().toISOString();
        const list = readList(key);
        const id = currentDraftId || "D" + Date.now();
        const index = list.findIndex(x => x.id === id);

        const draft = {
            id: id,
            car: car.name,
            carId: carId,
            rate: car.price,
            pickup: form.pickupDate,
            dropoff: form.returnDate,
            pickupTime: form.pickupTime,
            location: form.location,
            place: form.location ? locationSelect.selectedOptions[0].text : "",
            status: "draft",
            paid: false,
            form: form,
            createdAt: index >= 0 ? (list[index].createdAt || now) : now,
            updatedAt: now
        };

        if (index >= 0) list[index] = draft; else list.push(draft);

        try {
            localStorage.setItem(key, JSON.stringify(list));
        } catch (err) {
            alert("Sorry, your draft could not be saved. Please try again.");
            return;
        }

        currentDraftId = id;
        showDraftSaved();
    }

    document.querySelectorAll("[data-save-draft]").forEach(btn => btn.addEventListener("click", saveDraft));

    // Continue a saved draft: booking.html?car=...&draft=D123
    function setValue(id, value) {
        const el = document.getElementById(id);
        if (el && value !== undefined && value !== null) el.value = value;
    }

    function checkRadio(name, value) {
        if (!value) return;
        const radio = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
        if (radio) radio.checked = true;
    }

    function restoreDraft(f) {
        const todayStr = today();
        let datesPassed = false;

        setValue("name", f.name);
        setValue("age", f.age);

        setValue("need-driver", f.needDriver);
        needDriver.dispatchEvent(new Event("change"));          // shows the license or driver rate field
        setValue("license", f.license);

        if (f.pickupDate && f.pickupDate >= todayStr) {
            pickupInput.value = f.pickupDate;
            pickupInput.dispatchEvent(new Event("change"));      // sets the earliest return date
        } else if (f.pickupDate) {
            datesPassed = true;
        }
        if (f.returnDate && f.returnDate >= (pickupInput.value || todayStr)) {
            returnInput.value = f.returnDate;
        } else if (f.returnDate) {
            datesPassed = true;
        }
        setValue("pickup-time", f.pickupTime);
        setValue("location", f.location);

        checkRadio("payment-mode", f.paymentMode);
        checkRadio("payment-type", f.paymentType);
        updatePaymentFields();

        // Drafts are saved from the Total Payment step, so go straight back there.
        // If something is missing (card details are never saved, dates may have passed), stop at that step.
        const step = firstIncompleteStep();
        if (step === 4) updateTotal();
        show(step);

        const note = document.getElementById("draft-note");
        if (note) {
            note.textContent = "Draft loaded. " +
                (step === 4 ? "Check your total, then pay or save it as a draft again." : "Please complete this step to continue.") +
                (datesPassed ? " Your saved dates have already passed, so please choose new dates." : "") +
                " For your safety, card details and the proof of payment are not saved in a draft.";
            note.hidden = false;
        }
    }

    // True if every enabled field in the card is valid, without showing any browser message
    function quietlyValid(card) {
        return Array.from(card.querySelectorAll("input, select")).every(field => field.checkValidity());
    }

    // The first step that still needs the customer (4 = everything is ready for payment)
    function firstIncompleteStep() {
        const age = Number(ageInput.value);
        if (!quietlyValid(steps[0]) || age < minimum_age || age > maximum_age) return 1;
        if (!quietlyValid(steps[1]) || timeInput.value < opening_time || timeInput.value > closing_time) return 2;
        if (!quietlyValid(steps[2])) return 3;
        return 4;
    }

    if (draftId) {
        const key = bookingsKey();
        const saved = key && readList(key).find(x => x.id === draftId && x.status === "draft" && x.carId === carId);
        if (saved && saved.form) {
            currentDraftId = saved.id;
            restoreDraft(saved.form);
        }
    }

    // Proof of payment: show the file name and check the size
    proofInput.addEventListener("change", () => {
        const file = proofInput.files[0];
        proofError.textContent = "";
        proofInput.parentElement.classList.remove("has-file");
        proofText.textContent = "Upload proof of payment";

        if (!file) return;

        if (file.size > maximum_file_size) {
            proofError.textContent = "File is too large. Maximum size is 5 MB.";
            proofInput.value = "";
            return;
        }

        proofText.textContent = file.name;
        proofInput.parentElement.classList.add("has-file");
    });
}
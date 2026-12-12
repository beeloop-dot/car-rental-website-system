const form = document.getElementById("signupForm");
const pw = document.getElementById("password");
const strengthBar = document.querySelector("#strength span");
const strengthText = document.getElementById("strengthText");
const photoInput = document.getElementById("photo");
const preview = document.getElementById("preview");
const uploadText = document.getElementById("uploadText");
const plusIcon = document.getElementById("plusIcon");

const MAX_FILE = 5 * 1024 * 1024;

function setError(input, message) {
  const field = input.closest(".field");
  field.classList.toggle("invalid", Boolean(message));
  field.querySelector(".error").textContent = message || "";
  return !message;
}

function age(dobStr) {
  const dob = new Date(dobStr);
  const now = new Date();
  let a = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) a--;
  return a;
}

const validators = {
  firstName: v => (v.trim().length < 2 ? "Enter your first name." : ""),
  lastName: v => (v.trim().length < 2 ? "Enter your last name." : ""),
  dob: v => {
    if (!v) return "Select your date of birth.";
    if (new Date(v) > new Date()) return "Date cannot be in the future.";
    if (age(v) < 18) return "You must be at least 18 to rent a car.";
    return "";
  },
  address: v => (v.trim().length < 8 ? "Enter your complete address." : ""),
  contact: v => (/^(09|\+?639)\d{9}$/.test(v.replace(/[\s-]/g, "")) ? "" : "Enter a valid mobile number (e.g. 0917 123 4567)."),
  email: v => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : "Enter a valid email address."),
  password: v => {
    if (v.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return "Include both letters and numbers.";
    return "";
  },
  confirmPassword: v => (v !== pw.value ? "Passwords do not match." : ""),
  license: v => (/^[A-Za-z0-9-]{6,20}$/.test(v.trim()) ? "" : "Enter a valid license number (6-20 characters)."),
};

// Live validation on blur
Object.keys(validators).forEach(id => {
  const el = document.getElementById(id);
  el.addEventListener("blur", () => setError(el, validators[id](el.value)));
  el.addEventListener("input", () => {
    if (el.closest(".field").classList.contains("invalid")) setError(el, validators[id](el.value));
  });
});

// Password strength meter
pw.addEventListener("input", () => {
  const v = pw.value;
  let score = 0;
  if (v.length >= 8) score++;
  if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
  if (/\d/.test(v)) score++;
  if (/[^A-Za-z0-9]/.test(v)) score++;
  const levels = [
    { w: "0%", c: "transparent", t: "Use at least 8 characters with letters and numbers." },
    { w: "25%", c: "#f87171", t: "Weak" },
    { w: "50%", c: "#fbbf24", t: "Fair" },
    { w: "75%", c: "#60a5fa", t: "Good" },
    { w: "100%", c: "#34d399", t: "Strong" },
  ];
  const l = levels[v ? Math.max(score, 1) : 0];
  strengthBar.style.width = l.w;
  strengthBar.style.background = l.c;
  strengthText.textContent = l.t;
});

// Show / hide password
document.querySelectorAll(".toggle").forEach(btn => {
  btn.addEventListener("click", () => {
    const input = document.getElementById(btn.dataset.target);
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.textContent = show ? "Hide" : "Show";
  });
});

// Max date for DOB = today
document.getElementById("dob").max = new Date().toISOString().split("T")[0];

// Photo validation + preview
function validatePhoto() {
  const file = photoInput.files[0];
  if (!file) return setError(photoInput, "Upload a photo of your driver's license.");
  if (!["image/jpeg", "image/png"].includes(file.type)) return setError(photoInput, "Only JPG or PNG images are allowed.");
  if (file.size > MAX_FILE) return setError(photoInput, "Image must be 5MB or smaller.");
  return setError(photoInput, "");
}

photoInput.addEventListener("change", () => {
  const ok = validatePhoto();
  const file = photoInput.files[0];
  if (ok && file) {
    preview.src = URL.createObjectURL(file);
    preview.hidden = false;
    plusIcon.hidden = true;
    uploadText.textContent = file.name;
  } else {
    preview.hidden = true;
    plusIcon.hidden = false;
    uploadText.textContent = "Click to upload (JPG or PNG, max 5MB)";
  }
});

// Submit
// ---------- Multi-step wizard ----------
const stepFields = [
  ["firstName", "lastName", "dob"],
  ["address", "email", "contact"],
  ["password", "confirmPassword"],
  ["license", "photo"],
];
const sections = document.querySelectorAll(".step-section");
const stepItems = document.querySelectorAll(".step-item");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const modal = document.getElementById("modal");
let currentStep = 0;

function showStep(n) {
  currentStep = n;
  sections.forEach((s, i) => s.classList.toggle("active", i === n));
  stepItems.forEach((item, i) => {
    item.classList.toggle("done", i < n);
    item.classList.toggle("active", i === n);
  });
  prevBtn.hidden = n === 0;
  nextBtn.textContent = n === sections.length - 1 ? "Create Account" : "Next Step";
  modal.scrollTo({ top: 0, behavior: "smooth" });
  const first = sections[n].querySelector("input:not([type=file])");
  if (first) setTimeout(() => first.focus({ preventScroll: true }), 50);
}

// returns true when every field in the step is valid
function validateStep(n) {
  let ok = true;
  let firstBad = null;
  stepFields[n].forEach(id => {
    let valid;
    if (id === "photo") {
      valid = validatePhoto();
    } else {
      const el = document.getElementById(id);
      valid = setError(el, validators[id](el.value));
    }
    if (!valid && !firstBad) firstBad = document.getElementById(id);
    ok = ok && valid;
  });
  if (firstBad && firstBad.type !== "file") firstBad.focus({ preventScroll: true });
  return ok;
}

prevBtn.addEventListener("click", () => showStep(currentStep - 1));

form.addEventListener("submit", e => {
  e.preventDefault();
  if (!validateStep(currentStep)) return;

  // Check for a duplicate email as soon as the user finishes the Contact step
  if (currentStep === 1) {
    const emailEl = document.getElementById("email");
    if (getUsers().some(u => u.email === emailEl.value.trim().toLowerCase())) {
      setError(emailEl, "This email is already registered.");
      return;
    }
  }

  if (currentStep < sections.length - 1) {
    showStep(currentStep + 1);
  } else {
    saveUser();
  }
});

// Close button / Escape key: go back to the login page
function closeSignup() {
  window.location.href = "index.html";
}
document.getElementById("closeBtn").addEventListener("click", closeSignup);
document.addEventListener("keydown", e => { if (e.key === "Escape") closeSignup(); });

// ---------- localStorage storage (demo only) ----------
const USERS_KEY = "rentride_users";

function getUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; }
  catch { return []; }
}

// Shrink the license photo so it fits in localStorage (about 5MB total limit)
function compressImage(file, maxSize = 800, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => reject(new Error("Could not read the image."));
    img.src = url;
  });
}

async function hashPassword(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function saveUser() {
  const email = document.getElementById("email").value.trim().toLowerCase();
  const users = getUsers();

  if (users.some(u => u.email === email)) {
    showStep(1);
    setError(document.getElementById("email"), "This email is already registered.");
    return;
  }

  try {
    const user = {
      id: Date.now(),
      firstName: document.getElementById("firstName").value.trim(),
      lastName: document.getElementById("lastName").value.trim(),
      dob: document.getElementById("dob").value,
      address: document.getElementById("address").value.trim(),
      contact: document.getElementById("contact").value.replace(/[\s-]/g, ""),
      email,
      passwordHash: await hashPassword(pw.value),
      license: document.getElementById("license").value.trim(),
      licensePhoto: await compressImage(photoInput.files[0]),
      role: "Customer",
      createdAt: new Date().toISOString(),
    };

    users.push(user);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));

    alert("Account created! You can now log in.");
    window.location.href = "login.html";
  } catch (err) {
    console.error(err);
    alert("Could not save your account. The browser storage may be full.");
  }
}

// Contact number: allow only digits, +, spaces and dashes
document.getElementById("contact").addEventListener("input", e => {
  e.target.value = e.target.value.replace(/[^\d+\s-]/g, "");
});
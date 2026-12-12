(() => {
  "use strict";

  document.getElementById("year").textContent = new Date().getFullYear();

  // Mobile menu
  const btn = document.getElementById("menuBtn");
  const nav = document.getElementById("mainNav");
  btn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      nav.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    })
  );

  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) return;

  document.documentElement.classList.add("js");
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  items.forEach((el) => io.observe(el));
})();
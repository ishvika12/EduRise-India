const api = {
  async get(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error("Unable to load data.");
    return response.json();
  },
  async post(path, payload) {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Something went wrong.");
    return data;
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", () => {
      const isOpen = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  document.querySelectorAll("[data-year]").forEach(item => {
    item.textContent = new Date().getFullYear();
  });

  setupAuth();
  setupContact();
  setupFeedback();
  setupDemoBooking();
  setupCourses();
  setupStats();
});

function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function setStatus(form, message, isError = false) {
  const status = form.querySelector(".status");
  if (!status) return;
  status.textContent = message;
  status.style.color = isError ? "#b91c1c" : "#065f46";
}

function setupAuth() {
  const login = document.querySelector("#login-form");
  const signup = document.querySelector("#signup-form");

  if (login) {
    login.addEventListener("submit", async event => {
      event.preventDefault();
      try {
        const data = await api.post("/api/login", formData(login));
        sessionStorage.setItem("eduUser", JSON.stringify(data.user));
        window.location.href = data.redirect;
      } catch (error) {
        setStatus(login, error.message, true);
      }
    });
  }

  if (signup) {
    signup.addEventListener("submit", async event => {
      event.preventDefault();
      try {
        const data = await api.post("/api/signup", formData(signup));
        sessionStorage.setItem("eduUser", JSON.stringify(data.user));
        window.location.href = data.redirect;
      } catch (error) {
        setStatus(signup, error.message, true);
      }
    });
  }
}

function setupContact() {
  const form = document.querySelector("#contact-form");
  if (!form) return;
  form.addEventListener("submit", event => {
    event.preventDefault();
    setStatus(form, "Thanks. Our academic counsellor will contact you soon.");
    form.reset();
  });
}

function setupFeedback() {
  const form = document.querySelector("#feedback-form");
  const stars = document.querySelectorAll(".stars label");
  const ratingInput = document.querySelector("#rating");
  const starInputs = document.querySelectorAll(".stars input");

  stars.forEach(star => {
    star.addEventListener("click", () => {
      const value = Number(star.dataset.value);
      ratingInput.value = value;
      stars.forEach(item => item.classList.toggle("active", Number(item.dataset.value) <= value));
    });
  });

  starInputs.forEach(input => {
    input.addEventListener("change", () => {
      const value = Number(input.value);
      ratingInput.value = value;
      stars.forEach(item => item.classList.toggle("active", Number(item.dataset.value) <= value));
    });
  });

  if (!form) return;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    try {
      await api.post("/api/feedback", formData(form));
      setStatus(form, "Feedback saved. Thank you for helping us improve.");
      form.reset();
      stars.forEach(item => item.classList.toggle("active", Number(item.dataset.value) <= 5));
      loadTestimonials();
    } catch (error) {
      setStatus(form, error.message, true);
    }
  });

  loadTestimonials();
}

async function loadTestimonials() {
  const list = document.querySelector("#testimonial-list");
  if (!list) return;
  const stats = await api.get("/api/stats");
  const fallback = [
    { name: "Aarav Sharma", role: "Class 10 Student", rating: 5, comments: "The demo class made Science diagrams feel easy and memorable." },
    { name: "Priya Nair", role: "Parent", rating: 5, comments: "Clear teaching, punctual sessions, and helpful practice sheets." },
    { name: "Kabir Khan", role: "Class 9 Student", rating: 4, comments: "The mentors explain doubts patiently after every lesson." }
  ];
  const items = stats.testimonials.length ? stats.testimonials : fallback;
  list.innerHTML = items.map(item => `
    <article class="card">
      <h3>${escapeHtml(item.name)}</h3>
      <p class="small">${escapeHtml(item.role)} · ${"★".repeat(item.rating)}</p>
      <p>${escapeHtml(item.comments)}</p>
    </article>
  `).join("");
}

function setupDemoBooking() {
  const form = document.querySelector("#demo-booking-form");
  if (!form) return;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    try {
      await api.post("/api/demo-booking", formData(form));
      setStatus(form, "Demo session booked. Check your email for confirmation.");
      form.reset();
    } catch (error) {
      setStatus(form, error.message, true);
    }
  });
}

function setupCourses() {
  const input = document.querySelector("#course-search");
  const filter = document.querySelector("#class-filter");
  const cards = document.querySelectorAll("[data-course-card]");
  if (!input || !filter || !cards.length) return;

  const apply = () => {
    const query = input.value.trim().toLowerCase();
    const classValue = filter.value;
    cards.forEach(card => {
      const text = card.textContent.toLowerCase();
      const matchesQuery = !query || text.includes(query);
      const matchesClass = classValue === "all" || card.dataset.class === classValue;
      card.hidden = !(matchesQuery && matchesClass);
    });
  };

  input.addEventListener("input", apply);
  filter.addEventListener("change", apply);
}

async function setupStats() {
  const counter = document.querySelector("#student-counter");
  const bars = document.querySelector("#student-bars");
  if (!counter && !bars) return;
  const stats = await api.get("/api/stats");

  if (counter) {
    let current = 0;
    const target = stats.studentCount;
    const step = Math.max(1, Math.ceil(target / 60));
    const timer = setInterval(() => {
      current = Math.min(target, current + step);
      counter.textContent = current.toLocaleString("en-IN");
      if (current >= target) clearInterval(timer);
    }, 24);
  }

  if (bars) {
    const max = Math.max(...stats.history);
    bars.innerHTML = stats.history.map((value, index) => `
      <div class="bar" aria-label="Month ${index + 1}: ${value} students">
        <span style="height:${Math.max(12, (value / max) * 100)}%"></span>
        <small>${value}</small>
      </div>
    `).join("");
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;"
  }[char]));
}

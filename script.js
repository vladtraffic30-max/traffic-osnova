const trackEvent = (name, payload = {}) => {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: name, ...payload });
  if (typeof window.fbq === "function") window.fbq("trackCustom", name, payload);
  if (typeof window.gtag === "function") window.gtag("event", name, payload);
};

document.body.classList.add("no-copy");
document.addEventListener("copy", (event) => {
  if (!event.target.closest("input, textarea")) event.preventDefault();
});
document.addEventListener("contextmenu", (event) => {
  if (!event.target.closest("input, textarea, select")) event.preventDefault();
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.16 }
);

document.querySelectorAll(".reveal").forEach((item) => revealObserver.observe(item));

document.querySelectorAll(".tab-button").forEach((button) => {
  button.addEventListener("click", () => {
    const target = button.dataset.tab;
    document.querySelectorAll(".tab-button").forEach((item) => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      const active = panel.id === target;
      panel.hidden = !active;
      panel.classList.toggle("active", active);
    });
    trackEvent("vertical_tab_click", { vertical: target });
  });
});

document.querySelectorAll("[data-accordion] .module button").forEach((button) => {
  button.addEventListener("click", () => {
    const module = button.closest(".module");
    const open = module.classList.toggle("open");
    button.setAttribute("aria-expanded", String(open));
    trackEvent("module_toggle", { module: button.innerText.trim(), open });
  });
});

document.querySelectorAll("[data-plan]").forEach((button) => {
  button.addEventListener("click", () => {
    const plan = button.dataset.plan;
    const select = document.querySelector("select[name='plan']");
    const labels = { base: "База", pro: "PRO", vip: "Індивідуальний" };
    if (select && labels[plan]) select.value = labels[plan];
    trackEvent("tariff_click", { plan });
  });
});

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const preciseMoney = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const liveState = {
  revenue: 42180,
  spend: 17260,
  profit: 24920,
  rowProfit: 9420,
  cr: 7.8,
};

const setText = (selector, value) => {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
};

const updateLiveDashboard = () => {
  const revenueStep = Math.round(80 + Math.random() * 240);
  const spendStep = Math.round(28 + Math.random() * 90);
  liveState.revenue += revenueStep;
  liveState.spend += spendStep;
  liveState.profit = liveState.revenue - liveState.spend;
  liveState.rowProfit += Math.round(revenueStep * 0.32);
  liveState.cr = Math.max(6.9, Math.min(8.8, liveState.cr + (Math.random() - 0.48) * 0.18));

  setText("[data-live-revenue]", money.format(liveState.revenue));
  setText("[data-live-spend]", money.format(liveState.spend));
  setText("[data-live-profit]", money.format(liveState.profit));
  setText("[data-live-roi]", `${Math.round((liveState.profit / liveState.spend) * 100)}%`);
  setText("[data-live-delta]", `+ ${money.format(revenueStep)} за останні 10 сек`);
  setText("[data-live-row-profit]", money.format(liveState.rowProfit));
  setText("[data-live-cr]", `${liveState.cr.toFixed(1)}%`);
};

setInterval(updateLiveDashboard, 3200);

const calculator = document.querySelector("[data-profit-calculator]");

const calculateProfit = () => {
  if (!calculator) return;

  const values = Object.fromEntries(
    Array.from(calculator.querySelectorAll("input[type='range']")).map((input) => [
      input.name,
      Number(input.value),
    ])
  );

  const monthlySpend = values.budget * values.days;
  const profit = monthlySpend * (values.roi / 100);
  const dailyProfit = profit / values.days;

  setText("[data-calc-profit]", money.format(profit));
  setText("[data-calc-daily-profit]", money.format(dailyProfit));
  setText("[data-calc-period-profit]", money.format(profit));
  setText(
    "[data-calc-status]",
    `${values.days} дн. заливу при ROI ${Math.round(values.roi)}%`
  );

  trackEvent("profit_calculator_update", {
    budget: values.budget,
    days: values.days,
    roi: values.roi,
    spend: Math.round(monthlySpend),
    profit: Math.round(profit),
  });
};

if (calculator) {
  calculator.querySelectorAll("input[type='range']").forEach((range) => {
    const number = calculator.querySelector(`[data-number-for='${range.name}']`);
    const sync = (value) => {
      range.value = value;
      if (number) number.value = value;
      calculateProfit();
    };

    range.addEventListener("input", () => sync(range.value));
    if (number) {
      number.addEventListener("input", () => sync(number.value));
    }
  });
  calculateProfit();
}

document.querySelector("[data-lead-form]").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  trackEvent("lead_submit", data);
  form.querySelector(".form-note").textContent =
    "Заявку прийнято. Наступний крок - підключення CRM/webhook у продакшені.";
  form.reset();
});

const canvas = document.getElementById("traffic-canvas");
const ctx = canvas.getContext("2d");
const pointer = { x: 0, y: 0, active: false };
let width = 0;
let height = 0;
let particles = [];

const resize = () => {
  const ratio = Math.min(window.devicePixelRatio || 1, 1.8);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const count = Math.min(95, Math.max(44, Math.floor(width / 16)));
  particles = Array.from({ length: count }, (_, index) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    z: Math.random() * 1 + 0.35,
    vx: (Math.random() - 0.5) * 0.45,
    vy: (Math.random() - 0.5) * 0.45,
    hue: index % 3,
  }));
};

const colorFor = (hue, alpha) => {
  const colors = [
    `rgba(53, 231, 255, ${alpha})`,
    `rgba(109, 255, 143, ${alpha})`,
    `rgba(185, 121, 255, ${alpha})`,
  ];
  return colors[hue];
};

const animate = () => {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "rgba(5, 6, 9, 0.2)";
  ctx.fillRect(0, 0, width, height);

  particles.forEach((p, index) => {
    if (pointer.active) {
      const dx = pointer.x - p.x;
      const dy = pointer.y - p.y;
      const distance = Math.hypot(dx, dy) || 1;
      if (distance < 220) {
        p.vx -= (dx / distance) * 0.012;
        p.vy -= (dy / distance) * 0.012;
      }
    }

    p.x += p.vx * p.z;
    p.y += p.vy * p.z;
    p.vx *= 0.992;
    p.vy *= 0.992;

    if (p.x < -20) p.x = width + 20;
    if (p.x > width + 20) p.x = -20;
    if (p.y < -20) p.y = height + 20;
    if (p.y > height + 20) p.y = -20;

    for (let j = index + 1; j < particles.length; j += 1) {
      const other = particles[j];
      const dx = other.x - p.x;
      const dy = other.y - p.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 126) {
        const alpha = (1 - distance / 126) * 0.28;
        ctx.strokeStyle = colorFor(p.hue, alpha);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(other.x, other.y);
        ctx.stroke();
      }
    }

    ctx.fillStyle = colorFor(p.hue, 0.78);
    ctx.shadowColor = colorFor(p.hue, 0.8);
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.6 + p.z, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  });

  requestAnimationFrame(animate);
};

window.addEventListener("resize", resize);
window.addEventListener("pointermove", (event) => {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.active = true;
});
window.addEventListener("pointerleave", () => {
  pointer.active = false;
});

resize();
animate();

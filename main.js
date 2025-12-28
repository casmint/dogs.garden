const field = document.getElementById("field");
const dogsLayer = document.getElementById("dogs-layer");
const grassLayer = document.getElementById("grass-layer");
const trailLayer = document.getElementById("trail-layer");
const cursorDot = document.getElementById("cursor-dot");

const dogCountEl = document.getElementById("dog-count");
const speedReadout = document.getElementById("speed-readout");
const speedOutput = document.getElementById("speed-output");
const sizeOutput = document.getElementById("size-output");
const jitterOutput = document.getElementById("jitter-output");

const speedInput = document.getElementById("speed");
const sizeInput = document.getElementById("size");
const jitterInput = document.getElementById("jitter");
const trailsToggle = document.getElementById("trails");
const glowToggle = document.getElementById("glow");
const autoToggle = document.getElementById("autos");
const boundedToggle = document.getElementById("bounded");

let bounds = field.getBoundingClientRect();
const pointer = { x: bounds.width / 2, y: bounds.height / 2 };
let lastTime = performance.now();
let dogId = 0;
const dogs = [];
const trails = [];

const settings = {
  speed: Number(speedInput.value),
  size: Number(sizeInput.value),
  jitter: Number(jitterInput.value),
  trails: trailsToggle.checked,
  glow: glowToggle.checked,
  auto: autoToggle.checked,
  bounded: boundedToggle.checked,
};

const rand = (min, max) => Math.random() * (max - min) + min;

function updateBounds() {
  bounds = field.getBoundingClientRect();
}

function scatterGrass(count = 28) {
  grassLayer.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const blade = document.createElement("div");
    blade.className = "grass";
    const size = rand(32, 90);
    blade.style.width = `${size}px`;
    blade.style.height = `${size}px`;
    blade.style.left = `${rand(0, bounds.width - size)}px`;
    blade.style.top = `${rand(0, bounds.height - size)}px`;
    blade.style.transform = `rotate(${rand(-16, 16)}deg)`;
    blade.style.opacity = rand(0.45, 0.85).toFixed(2);
    blade.style.filter = `drop-shadow(0 10px 12px rgba(0, 0, 0, 0.16)) hue-rotate(${rand(-8, 8)}deg)`;
    grassLayer.appendChild(blade);
  }
}

function spawnDog(x = rand(settings.size, bounds.width - settings.size), y = rand(settings.size, bounds.height - settings.size)) {
  const dog = document.createElement("div");
  dog.className = "dog";
  dog.style.width = `${settings.size}px`;
  dog.style.height = `${settings.size}px`;
  dog.dataset.id = dogId;
  dog.style.setProperty("--tone", rand(0.8, 1.2).toFixed(2));
  if (settings.glow) dog.classList.add("highlight");
  dogsLayer.appendChild(dog);

  const hue = rand(60, 140);
  dog.style.filter = `hue-rotate(${hue}deg) drop-shadow(0 10px 18px rgba(0,0,0,0.28))`;

  dogs.push({
    id: dogId++,
    el: dog,
    x,
    y,
    vx: rand(-10, 10),
    vy: rand(-10, 10),
    hue,
    trailTimer: 0,
  });
  updateCounts();
}

function removeDog() {
  const dog = dogs.pop();
  if (dog) {
    dog.el.remove();
    updateCounts();
  }
}

function scatterDogs() {
  dogs.forEach((dog) => {
    dog.x = rand(settings.size, bounds.width - settings.size);
    dog.y = rand(settings.size, bounds.height - settings.size);
    dog.vx = rand(-40, 40);
    dog.vy = rand(-40, 40);
  });
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function updateCounts() {
  dogCountEl.textContent = `dogs: ${dogs.length}`;
  speedReadout.textContent = `speed: ${settings.speed}`;
}

function leaveTrail(dog) {
  if (!settings.trails) return;
  const trail = document.createElement("div");
  trail.className = "trail";
  trail.style.left = `${dog.x}px`;
  trail.style.top = `${dog.y}px`;
  trail.style.background = `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.85), hsla(${dog.hue}, 70%, 70%, 0.5))`;
  trailLayer.appendChild(trail);
  const ttl = 420 + Math.random() * 180;
  trails.push({ el: trail, ttl });
}

function updateTrails(dt) {
  for (let i = trails.length - 1; i >= 0; i--) {
    const t = trails[i];
    t.ttl -= dt * 1000;
    if (t.ttl <= 0) {
      t.el.remove();
      trails.splice(i, 1);
      continue;
    }
    t.el.style.opacity = (t.ttl / 600).toFixed(2);
  }
}

function animate(time) {
  const dt = Math.min((time - lastTime) / 1000, 0.032);
  lastTime = time;
  updateDogs(dt);
  updateTrails(dt);
  requestAnimationFrame(animate);
}

function updateDogs(dt) {
  const targetX = pointer.x;
  const targetY = pointer.y;
  const blend = 0.08;

  dogs.forEach((dog) => {
    const dx = targetX - dog.x + rand(-settings.jitter, settings.jitter);
    const dy = targetY - dog.y + rand(-settings.jitter, settings.jitter);
    const dist = Math.hypot(dx, dy) || 1;
    const desiredVx = (dx / dist) * settings.speed;
    const desiredVy = (dy / dist) * settings.speed;

    dog.vx = dog.vx + (desiredVx - dog.vx) * blend;
    dog.vy = dog.vy + (desiredVy - dog.vy) * blend;

    dog.x += dog.vx * dt;
    dog.y += dog.vy * dt;

    const maxX = bounds.width - settings.size * 0.6;
    const maxY = bounds.height - settings.size * 0.6;
    const minX = settings.size * 0.4;
    const minY = settings.size * 0.4;

    if (settings.bounded) {
      if (dog.x < minX || dog.x > maxX) dog.vx *= -0.9;
      if (dog.y < minY || dog.y > maxY) dog.vy *= -0.9;
      dog.x = clamp(dog.x, minX, maxX);
      dog.y = clamp(dog.y, minY, maxY);
    } else {
      if (dog.x < -settings.size) dog.x = bounds.width + settings.size;
      if (dog.x > bounds.width + settings.size) dog.x = -settings.size;
      if (dog.y < -settings.size) dog.y = bounds.height + settings.size;
      if (dog.y > bounds.height + settings.size) dog.y = -settings.size;
    }

    dog.el.style.width = `${settings.size}px`;
    dog.el.style.height = `${settings.size}px`;
    dog.el.style.transform = `translate(${dog.x}px, ${dog.y}px) scaleX(${dog.vx >= 0 ? 1 : -1})`;

    dog.trailTimer += dt * 1000;
    if (dog.trailTimer > 120) {
      leaveTrail(dog);
      dog.trailTimer = 0;
    }
  });
}

function moveCursorDot(x, y) {
  cursorDot.style.transform = `translate(${x}px, ${y}px)`;
}

function seedDogs(count = 6) {
  for (let i = 0; i < count; i++) {
    spawnDog();
  }
}

function handlePointer(e) {
  const rect = field.getBoundingClientRect();
  pointer.x = e.clientX - rect.left;
  pointer.y = e.clientY - rect.top;
  moveCursorDot(pointer.x, pointer.y);
}

function enableAutos() {
  if (!settings.auto) return;
  if (dogs.length < 4) spawnDog();
  if (dogs.length > 14) removeDog();
}

field.addEventListener("pointermove", handlePointer);
field.addEventListener("pointerdown", handlePointer);
field.addEventListener("pointerenter", handlePointer);
window.addEventListener("resize", () => {
  updateBounds();
  moveCursorDot(bounds.width / 2, bounds.height / 2);
});

document.getElementById("add-dog").addEventListener("click", () => spawnDog());
document.getElementById("remove-dog").addEventListener("click", removeDog);
document.getElementById("scatter-dogs").addEventListener("click", scatterDogs);
document.getElementById("regrow-grass").addEventListener("click", () => scatterGrass(rand(20, 36)));
document.getElementById("calm").addEventListener("click", () => {
  settings.speed = 90;
  speedInput.value = settings.speed;
  speedOutput.textContent = settings.speed;
  updateCounts();
});
document.getElementById("hype").addEventListener("click", () => {
  settings.speed = 210;
  speedInput.value = settings.speed;
  speedOutput.textContent = settings.speed;
  updateCounts();
});

speedInput.addEventListener("input", (e) => {
  settings.speed = Number(e.target.value);
  speedOutput.textContent = e.target.value;
  updateCounts();
});

sizeInput.addEventListener("input", (e) => {
  settings.size = Number(e.target.value);
  sizeOutput.textContent = e.target.value;
});

jitterInput.addEventListener("input", (e) => {
  settings.jitter = Number(e.target.value);
  jitterOutput.textContent = e.target.value;
});

trailsToggle.addEventListener("change", (e) => {
  settings.trails = e.target.checked;
});

glowToggle.addEventListener("change", (e) => {
  settings.glow = e.target.checked;
  dogs.forEach((dog) => {
    dog.el.classList.toggle("highlight", settings.glow);
  });
});

autoToggle.addEventListener("change", (e) => {
  settings.auto = e.target.checked;
});

boundedToggle.addEventListener("change", (e) => {
  settings.bounded = e.target.checked;
});

function init() {
  updateBounds();
  moveCursorDot(pointer.x, pointer.y);
  scatterGrass();
  seedDogs(7);
  updateCounts();
  requestAnimationFrame(animate);
  setInterval(enableAutos, 2200);
}

init();

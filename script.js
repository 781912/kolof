// ✅ EmailJS
emailjs.init("KtQOAryhBwUIEhMkJ");

const stages = [
  ["fuck.png", "monsterek.png", "dzik.png", "kokos.png"],
  ["paczek.png", "jablecznik.png", "figa z makiem.png", "jajko.png"],
  ["wisniowka.png", "piwko.png", "fuck.png", "szot.png"],
  ["figa z makiem.png", "samochodzik.png", "fuck.png", "batman.png"]
];

let currentStage = 0;
let nickname = "";
let spinning = false;
let currentReward = "";
let rotation = 0;
let imageCache = {};

const canvas = document.getElementById("wheel");
const ctx = canvas.getContext("2d");
const spinBtn = document.getElementById("spin");
const result = document.getElementById("result");

const startScreen = document.getElementById("start-screen");
const gameScreen = document.getElementById("game");
const choiceScreen = document.getElementById("choice");
const endScreen = document.getElementById("end");
const finalText = document.getElementById("final-text");

const takeBtn = document.getElementById("take");
const continueBtn = document.getElementById("continue");
const choiceText = document.getElementById("choice-text");

// Wczytywanie obrazków
function preloadImages(callback) {
  const allImages = [...new Set(stages.flat())];
  let loaded = 0;
  for (const file of allImages) {
    const img = new Image();
    img.src = `images/${file}`;
    img.onload = () => {
      imageCache[file] = img;
      loaded++;
      if (loaded === allImages.length) callback();
    };
  }
}

// Start gry
document.getElementById("start-btn").addEventListener("click", () => {
  const nickInput = document.getElementById("nickname").value.trim();
  if (!nickInput) return alert("Podaj nick!");
  nickname = nickInput;
  startScreen.style.display = "none";
  gameScreen.style.display = "block";
  preloadImages(() => drawWheel(stages[currentStage]));
});

// Rysowanie koła responsywnie
function drawWheel(options, rotationAngle = 0) {
  const width = canvas.width = canvas.clientWidth;
  const height = canvas.height = canvas.clientHeight;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) / 2;

  const numOptions = options.length;
  const arc = (2 * Math.PI) / numOptions;

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotationAngle);
  ctx.translate(-cx, -cy);

  for (let i = 0; i < numOptions; i++) {
    const angle = i * arc;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, angle, angle + arc);
    ctx.fillStyle = i % 2 === 0 ? "#FF7F50" : "#FFD700";
    ctx.fill();

    const img = imageCache[options[i]];
    if (img) {
      const x = cx + Math.cos(angle + arc / 2) * radius / 2 - radius / 6;
      const y = cy + Math.sin(angle + arc / 2) * radius / 2 - radius / 6;
      ctx.save();
      ctx.translate(x + radius / 6, y + radius / 6);
      ctx.rotate(-rotationAngle);
      ctx.drawImage(img, -radius / 6, -radius / 6, radius / 3, radius / 3);
      ctx.restore();
    }
  }
  ctx.restore();

  // wskaźnik
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx - radius / 10, cy - radius + radius / 5);
  ctx.lineTo(cx + radius / 10, cy - radius + radius / 5);
  ctx.closePath();
  ctx.fillStyle = "red";
  ctx.fill();
}

// localStorage
function saveReward(nick, reward) {
  localStorage.setItem("koloReward", JSON.stringify({ nick, reward }));
}

// Spin
spinBtn.addEventListener("click", spinWheel);
function spinWheel() {
  if (spinning) return;
  spinning = true;
  spinBtn.style.display = "none";
  result.textContent = "";

  const options = stages[currentStage];
  const arc = (2 * Math.PI) / options.length;

  let velocity = Math.random() * 0.4 + 0.35;
  rotation = 0;

  function animate() {
    rotation += velocity;
    velocity *= 0.985;
    drawWheel(options, rotation);

    if (velocity > 0.002) requestAnimationFrame(animate);
    else {
      let finalRotation = rotation % (2 * Math.PI);
      if (finalRotation < 0) finalRotation += 2 * Math.PI;

      const pointerAngle = (3 * Math.PI / 2 - finalRotation + 2 * Math.PI) % (2 * Math.PI);
      let winningIndex = null;
      for (let i = 0; i < options.length; i++) {
        const startAngle = i * arc;
        const endAngle = (i + 1) * arc;
        if (pointerAngle >= startAngle && pointerAngle < endAngle) {
          winningIndex = i;
          break;
        }
      }
      if (winningIndex === null) winningIndex = 0;
      currentReward = options[winningIndex];

      let bounce = 0.06;
      function bounceAnim() {
        if (Math.abs(bounce) > 0.002) {
          rotation += bounce;
          bounce *= -0.5;
          drawWheel(options, rotation);
          requestAnimationFrame(bounceAnim);
        } else {
          setTimeout(() => {
            result.textContent = `Wygrałeś: ${currentReward.replace(".png", "")}! 🎉`;
            spinning = false;
            saveReward(nickname, currentReward.replace(".png", ""));
            setTimeout(showChoice, 2000);
          }, 500);
        }
      }
      bounceAnim();
    }
  }
  animate();
}

// Wybór nagrody
function showChoice() {
  gameScreen.style.display = "none";
  choiceScreen.style.display = "block";

  if (currentStage === stages.length - 1) {
    choiceText.textContent = `To było ostatnie koło! Wygrałeś ${currentReward.replace(".png", "")}! 🎉`;
    continueBtn.style.display = "none";
    takeBtn.textContent = "Zakończ grę";
  } else {
    choiceText.textContent = `Wygrałeś ${currentReward.replace(".png", "")}! Bierzesz nagrodę czy grasz dalej?`;
    continueBtn.style.display = "inline-block";
    takeBtn.textContent = "Biorę!";
  }
  choiceScreen.dataset.reward = currentReward;
}

// Zakończenie gry
takeBtn.addEventListener("click", () => {
  const reward = choiceScreen.dataset.reward;
  endGame(reward);
});

continueBtn.addEventListener("click", () => {
  currentStage++;
  if (currentStage >= stages.length) endGame(currentReward);
  else {
    choiceScreen.style.display = "none";
    gameScreen.style.display = "block";
    spinBtn.style.display = "inline-block";
    drawWheel(stages[currentStage]);
  }
});

// Sprawdzenie localStorage przy odświeżeniu
window.addEventListener("load", () => {
  const saved = localStorage.getItem("koloReward");
  if (saved) {
    const { nick, reward } = JSON.parse(saved);
    endScreen.style.display = "block";
    finalText.textContent = `${nick}, Twoja nagroda to: ${reward}! 🎁`;
    emailjs.send("service_1g9lg1r", "template_oc07im8", { nick, reward })
      .then(() => console.log("✅ Email wysłany po odświeżeniu"))
      .catch(err => console.error(err));
  }
});

function endGame(reward) {
  choiceScreen.style.display = "none";
  endScreen.style.display = "block";
  finalText.textContent = `${nickname}, Twoja nagroda to: ${reward}! 🎁`;
  saveReward(nickname, reward);

  emailjs.send("service_1g9lg1r", "template_oc07im8", { nick: nickname, reward })
    .then(() => console.log("✅ Email wysłany!"))
    .catch(err => console.error(err));
}

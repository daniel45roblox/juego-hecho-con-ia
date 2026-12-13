const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const dialogueBox = document.getElementById('dialogue');
const info = document.getElementById('info');

let gameState = 'exploring'; // exploring, chasing, finalFight, win, gameover

const player = {
  x: 50,
  y: 200,
  r: 20,
  color: 'white',
  speed: 3,
  vida: 100
};

const pablo = {
  x: 550,
  y: 200,
  r: 20,
  color: 'red',
  speed: 2.5,
  active: false
};

const mama = {
  x: 300,
  y: 200,
  r: 30,
  color: 'pink',
  vida: 100,
  chanclaTimer: 0,
  chancletas: []
};

let windowBroken = false;
let hasCable = true;
let cableCooldown = 0;

// ---- DIÁLOGOS estilo Undertale ---- //
const dialogues = {
  chasing: [
    { speaker: 'Pablo', text: "¡Te atraparé esta vez!" },
    { speaker: 'Player', text: "¡Tengo que escapar!" },
    { speaker: 'Pablo', text: "No podrás esconderte para siempre..." }
  ],
  finalFight: [
    { speaker: 'Mama', text: "¡Mijo! ¡No creas que te librarás!" },
    { speaker: 'Player', text: "¡Ya basta, mamá! ¡Esto termina aquí!" },
    { speaker: 'Mama', text: "¡Toma esto!" }
  ],
  win: [
    { speaker: 'Player', text: "Por fin... ¡tengo el WiFi!" },
    { speaker: 'Pablo', text: "(Lágrimas rectangulares afuera de la ventana)" }
  ]
};

let currentDialogue = [];
let dialogueIndex = 0;
let charIndex = 0;
let displayedText = '';
let dialogueSpeed = 30; // ms por letra
let lastCharTime = 0;
let isDialogueActive = false;

function startDialogue(set) {
  currentDialogue = set;
  dialogueIndex = 0;
  charIndex = 0;
  displayedText = '';
  isDialogueActive = true;
  dialogueBox.style.display = 'block';
}

function updateDialogue(timestamp) {
  if (!isDialogueActive) return;

  if (!lastCharTime) lastCharTime = timestamp;

  if (timestamp - lastCharTime > dialogueSpeed) {
    const fullText = currentDialogue[dialogueIndex].text;
    if (charIndex < fullText.length) {
      displayedText += fullText[charIndex];
      charIndex++;
      dialogueBox.textContent = (currentDialogue[dialogueIndex].speaker ? currentDialogue[dialogueIndex].speaker + ': ' : '') + displayedText;
      lastCharTime = timestamp;
    } else {
      // Espera para pasar al siguiente diálogo
      // Pasar al siguiente diálogo al presionar espacio
      if (keys[' ']) {
        dialogueIndex++;
        if (dialogueIndex >= currentDialogue.length) {
          isDialogueActive = false;
          dialogueBox.style.display = 'none';
          // Aquí puedes poner qué pasa al terminar el diálogo
          if (gameState === 'waitingChasing') {
            gameState = 'chasing';
            pablo.active = true;
            show("¡Pablo te está persiguiendo!");
          }
          if (gameState === 'waitingFinalFight') {
            gameState = 'finalFight';
            show("¡Comienza la batalla final!");
          }
          if (gameState === 'waitingWin') {
            gameState = 'win';
          }
        } else {
          // siguiente diálogo
          displayedText = '';
          charIndex = 0;
          lastCharTime = timestamp + 300; // pequeño delay antes de continuar
        }
      }
    }
  }
}

// Mostrar mensajes simples debajo del diálogo
function show(msg) {
  info.textContent = msg;
  clearTimeout(show.t);
  show.t = setTimeout(() => {
    if (!['gameover','win'].includes(gameState) && !isDialogueActive) info.textContent = '';
  }, 4000);
}

const keys = {};
window.addEventListener('keydown', e => keys[e.key] = true);
window.addEventListener('keyup', e => keys[e.key] = false);

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function update() {
  if (isDialogueActive) return; // pausa movimiento mientras diálogo activo

  if (['exploring','chasing','finalFight'].includes(gameState)) {
    if (keys['ArrowUp'] && player.y - player.r > 0) player.y -= player.speed;
    if (keys['ArrowDown'] && player.y + player.r < canvas.height) player.y += player.speed;
    if (keys['ArrowLeft'] && player.x - player.r > 0) player.x -= player.speed;
    if (keys['ArrowRight'] && player.x + player.r < canvas.width) player.x += player.speed;
  }

  if (!windowBroken && gameState === 'exploring') {
    if (keys[' '] && player.x > 280 && player.x < 320 && player.y > 150 && player.y < 190) {
      windowBroken = true;
      // Empieza diálogo antes de persecución
      gameState = 'waitingChasing';
      startDialogue(dialogues.chasing);
    }
  }

  if (gameState === 'chasing' && pablo.active) {
    const dx = player.x - pablo.x;
    const dy = player.y - pablo.y;
    const distPB = Math.hypot(dx, dy);
    if (distPB > 1) {
      pablo.x += (dx / distPB) * pablo.speed;
      pablo.y += (dy / distPB) * pablo.speed;
    }
    if (distPB < player.r + pablo.r) {
      gameState = 'gameover';
      show("¡Pablo te atrapó! GAME OVER.");
    }
    if (!update.chaseTimer) update.chaseTimer = 0;
    update.chaseTimer++;
    if (update.chaseTimer > 20 * 60) {
      // Diálogo antes de pelea final
      gameState = 'waitingFinalFight';
      pablo.active = false;
      startDialogue(dialogues.finalFight);
      update.chaseTimer = 0;
    }
  }

  if (gameState === 'finalFight') {
    mama.chanclaTimer++;
    if (mama.chanclaTimer > 60) {
      const angle = Math.atan2(player.y - mama.y, player.x - mama.x);
      mama.chancletas.push({ x: mama.x, y: mama.y, angle });
      mama.chanclaTimer = 0;
    }
    mama.chancletas.forEach((c, i) => {
      c.x += Math.cos(c.angle) * 5;
      c.y += Math.sin(c.angle) * 5;
      if (dist(c, player) < player.r) {
        gameState = 'gameover';
        show("¡La chancleta de mamá te alcanzó! GAME OVER.");
      }
      if (c.x < 0 || c.x > canvas.width || c.y < 0 || c.y > canvas.height) mama.chancletas.splice(i,1);
    });

    if (keys[' '] && cableCooldown === 0) {
      mama.vida -= 25;
      cableCooldown = 20;
      show("¡Le pegaste con el cable!");
      if (mama.vida <= 0) {
        gameState = 'waitingWin';
        startDialogue(dialogues.win);
      }
    }
    if (cableCooldown > 0) cableCooldown--;
  }
}

function drawCharacter(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI*2);
  ctx.fill();
  // Ojos
  const eyeOffset = r / 2.5;
  const eyeSize = r / 5;
  ctx.fillStyle = 'black';
  ctx.beginPath();
  ctx.arc(x - eyeOffset, y - eyeOffset, eyeSize, 0, Math.PI*2);
  ctx.arc(x + eyeOffset, y - eyeOffset, eyeSize, 0, Math.PI*2);
  ctx.fill();
}

// function draw() 

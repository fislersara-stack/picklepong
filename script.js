const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const startBtn = document.getElementById('start-btn');
const playAgainBtn = document.getElementById('play-again-btn');
const leftScoreEl = document.getElementById('left-score');
const rightScoreEl = document.getElementById('right-score');
const statusTextEl = document.getElementById('status-text');
const winnerTextEl = document.getElementById('winner-text');
const finalScoreTextEl = document.getElementById('final-score-text');
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const WIN_SCORE = 7;
let animationId = null;
let running = false;

const logo = new Image();
logo.src = 'logo.png';

const state = {
  leftScore: 0,
  rightScore: 0,
  leftPaddle: { x: 18, y: 220, w: 14, h: 92 },
  rightPaddle: { x: 328, y: 220, w: 14, h: 92 },
  pickle: { x: 180, y: 270, vx: 3.2, vy: 2.2, r: 18 },
};

function showScreen(screen) {
  [startScreen, gameScreen, gameOverScreen].forEach(el => el.classList.remove('active'));
  screen.classList.add('active');
}

function resetPickle(direction = 1) {
  state.pickle.x = canvas.width / 2;
  state.pickle.y = canvas.height / 2;
  state.pickle.vx = 3.2 * direction;
  state.pickle.vy = (Math.random() * 3 - 1.5) || 1.4;
  statusTextEl.textContent = direction > 0 ? 'Your rally starts' : 'House starts the rally';
}

function resetGame() {
  state.leftScore = 0;
  state.rightScore = 0;
  state.leftPaddle.y = 220;
  state.rightPaddle.y = 220;
  updateScore();
  resetPickle(Math.random() > 0.5 ? 1 : -1);
}

function updateScore() {
  leftScoreEl.textContent = state.leftScore;
  rightScoreEl.textContent = state.rightScore;
}

function clampPaddle(paddle) {
  paddle.y = Math.max(0, Math.min(canvas.height - paddle.h, paddle.y));
}

function moveHousePaddle() {
  const target = state.pickle.y - state.leftPaddle.h / 2;
  const diff = target - state.leftPaddle.y;
  state.leftPaddle.y += Math.sign(diff) * Math.min(Math.abs(diff), 3.25);
  clampPaddle(state.leftPaddle);
}

function intersects(paddle, pickle) {
  return (
    pickle.x - pickle.r < paddle.x + paddle.w &&
    pickle.x + pickle.r > paddle.x &&
    pickle.y - pickle.r < paddle.y + paddle.h &&
    pickle.y + pickle.r > paddle.y
  );
}

function bounceOffPaddle(paddle, isRight) {
  const relativeIntersectY = (paddle.y + paddle.h / 2) - state.pickle.y;
  const normalized = relativeIntersectY / (paddle.h / 2);
  state.pickle.vx = (isRight ? -1 : 1) * Math.min(Math.abs(state.pickle.vx) + 0.25, 7.2);
  state.pickle.vy = -normalized * 4.8;
  statusTextEl.textContent = isRight ? 'Nice return!' : 'House sends it back!';
}

function scorePoint(side) {
  if (side === 'left') {
    state.leftScore += 1;
    statusTextEl.textContent = 'House scores!';
    resetPickle(1);
  } else {
    state.rightScore += 1;
    statusTextEl.textContent = 'You score!';
    resetPickle(-1);
  }

  updateScore();

  if (state.leftScore >= WIN_SCORE || state.rightScore >= WIN_SCORE) {
    endGame();
  }
}

function endGame() {
  running = false;
  cancelAnimationFrame(animationId);
  winnerTextEl.textContent = state.rightScore > state.leftScore ? 'You Win!' : 'House Wins';
  finalScoreTextEl.textContent = `Final Score: You ${state.rightScore} - ${state.leftScore} House`;
  showScreen(gameOverScreen);
}

function drawCourt() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Court base
  ctx.fillStyle = '#2d6f95';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Slight inner court contrast
  ctx.fillStyle = '#2a6789';
  ctx.fillRect(14, 14, canvas.width - 28, canvas.height - 28);

  // Center logo
  if (logo.complete && logo.naturalWidth) {
    const targetW = canvas.width * 0.58;
    const ratio = logo.naturalHeight / logo.naturalWidth;
    const targetH = targetW * ratio;
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.drawImage(
      logo,
      (canvas.width - targetW) / 2,
      (canvas.height - targetH) / 2,
      targetW,
      targetH
    );
    ctx.restore();
  }

  // Court lines
  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 16);
  ctx.lineTo(canvas.width / 2, canvas.height - 16);
  ctx.stroke();
  ctx.setLineDash([]);

  // Paddles
  ctx.fillStyle = '#fff8e6';
  [state.leftPaddle, state.rightPaddle].forEach((paddle) => {
    ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
  });

  drawPickleSlice(state.pickle.x, state.pickle.y, state.pickle.r);
}

function drawPickleSlice(x, y, r) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = '#5e8c3b';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#98c55c';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d8efaa';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI * 2 / 6) * i;
    const sx = Math.cos(angle) * 5;
    const sy = Math.sin(angle) * 5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 3.5, 6, angle, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function update() {
  if (!running) return;

  moveHousePaddle();

  state.pickle.x += state.pickle.vx;
  state.pickle.y += state.pickle.vy;

  if (state.pickle.y - state.pickle.r <= 0 || state.pickle.y + state.pickle.r >= canvas.height) {
    state.pickle.vy *= -1;
  }

  if (intersects(state.leftPaddle, state.pickle) && state.pickle.vx < 0) {
    bounceOffPaddle(state.leftPaddle, false);
  }

  if (intersects(state.rightPaddle, state.pickle) && state.pickle.vx > 0) {
    bounceOffPaddle(state.rightPaddle, true);
  }

  if (state.pickle.x + state.pickle.r < 0) {
    scorePoint('right');
  }

  if (state.pickle.x - state.pickle.r > canvas.width) {
    scorePoint('left');
  }

  drawCourt();
  animationId = requestAnimationFrame(update);
}

function startGame() {
  resetGame();
  showScreen(gameScreen);
  running = true;
  cancelAnimationFrame(animationId);
  drawCourt();
  animationId = requestAnimationFrame(update);
}

function setPlayerPaddle(clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleY = canvas.height / rect.height;
  const y = (clientY - rect.top) * scaleY;
  state.rightPaddle.y = y - state.rightPaddle.h / 2;
  clampPaddle(state.rightPaddle);
}

canvas.addEventListener('pointerdown', (event) => {
  if (!running) return;
  setPlayerPaddle(event.clientY);
});

canvas.addEventListener('pointermove', (event) => {
  if (!running || (event.pointerType === 'mouse' && event.buttons === 0)) return;
  setPlayerPaddle(event.clientY);
});

startBtn.addEventListener('click', startGame);
playAgainBtn.addEventListener('click', startGame);
logo.onload = drawCourt;
drawCourt();

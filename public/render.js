const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const TILE_SIZE = 40;

// Images des tuiles (dessinées dans Piskel en 20×20, affichées en 40×40)
const sprites = {
  floor: new Image(),
  wall: new Image(),
  pillar: new Image(),
  bars: new Image(),
  bomb: new Image(), // bombe ajoutée
  powerupBomb: new Image(),
  powerupFire: new Image(),
  player1: new Image(),
  player2: new Image(),
  player3: new Image(),
  player4: new Image()
};
sprites.floor.src = 'assets/floor.png';
sprites.wall.src = 'assets/wall.png';      // mur d'enceinte (extérieur)
sprites.pillar.src = 'assets/pillar.png';  // piliers en béton (intérieur)
sprites.bars.src = 'assets/bars.png';
sprites.bomb.src = 'assets/bomb.png'; // sprite bombe
sprites.powerupBomb.src = 'assets/powerup_bomb.png';
sprites.powerupFire.src = 'assets/powerup_fire.png';
sprites.player1.src = 'assets/player1.png';
sprites.player2.src = 'assets/player2_red.png';
sprites.player3.src = 'assets/player3_green.png';
sprites.player4.src = 'assets/player4_yellow.png';

let playerAnimationFrame = 0;
let lastPlayerAnimationTime = 0;
const PLAYER_ANIMATION_SPEED = 120;

function renderGame(state) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
   
  // Garder les pixels nets quand on agrandit les images
  ctx.imageSmoothingEnabled = false;

  // 1. Carte
  for (let r = 0; r < state.map.length; r++) {
    for (let c = 0; c < state.map[r].length; c++) {
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE;

      // Le sol est dessiné partout, en dessous
      ctx.drawImage(sprites.floor, x, y, TILE_SIZE, TILE_SIZE);

      // Puis le mur ou les barreaux par-dessus
           if (state.map[r][c] === 1) {
        // Un mur sur le bord de la carte = mur d'enceinte, sinon = pilier intérieur
              const auBord = r === 0 || c === 0 ||
                       r === state.map.length - 1 || c === state.map[r].length - 1;
              const image = auBord ? sprites.wall : sprites.pillar;
              ctx.drawImage(image, x, y, TILE_SIZE, TILE_SIZE);
      } else if (state.map[r][c] === 2) {
        ctx.drawImage(sprites.bars, x, y, TILE_SIZE, TILE_SIZE);
      }
    }
  }

// 2. Bonus (BOMB et FIRE)
state.powerUps.forEach((pUp) => {
  const x = pUp.x * TILE_SIZE;
  const y = pUp.y * TILE_SIZE;

  const sprite = pUp.type === 'BOMB'
    ? sprites.powerupBomb
    : sprites.powerupFire;

  if (sprite.complete && sprite.naturalWidth > 0) {
    ctx.drawImage(
      sprite,
      x,
      y,
      TILE_SIZE,
      TILE_SIZE
    );
  }
});

  // 3. Bombes avec sprites
state.bombs.forEach((bomb) => {
  const x = bomb.x * TILE_SIZE;
  const y = bomb.y * TILE_SIZE;

  if (sprites.bomb.complete && sprites.bomb.naturalWidth > 0) {
    ctx.drawImage(
      sprites.bomb,
      x,
      y,
      TILE_SIZE,
      TILE_SIZE
    );
  }
});

  // 4. Explosions
  state.explosions.forEach((exp) => {
    ctx.fillStyle = 'rgba(255, 107, 129, 0.85)';
    exp.tiles.forEach((tile) => {
      ctx.fillRect(
        tile.x * TILE_SIZE + 2,
        tile.y * TILE_SIZE + 2,
        TILE_SIZE - 4,
        TILE_SIZE - 4
      );
    });
  });

// 5. Joueurs et Bots
const currentTime = performance.now();

if (currentTime - lastPlayerAnimationTime >= PLAYER_ANIMATION_SPEED) {
  playerAnimationFrame = (playerAnimationFrame + 1) % 4;
  lastPlayerAnimationTime = currentTime;
}
Object.values(state.players).forEach((player) => {
  const playerSprite = [
  sprites.player1,
  sprites.player2,
  sprites.player3,
  sprites.player4
][player.spriteIndex] || sprites.player1;
  const isMoving = player.id === state.myId
  ? pressedMovementKeys.size > 0
  : performance.now() - (player.lastMoveTime || 0) < 200;
  if (!player.isAlive) return;

  const frameWidth = 32;
  const frameHeight = 40;

  const directionRows = {
    DOWN: 0,
    UP: 1,
    LEFT: 2,
    RIGHT: 3
  };

  const row = directionRows[player.direction] ?? 0;

  const x = player.x * TILE_SIZE + (TILE_SIZE - frameWidth) / 2;
  const y = player.y * TILE_SIZE;

  if (playerSprite.complete && playerSprite.naturalWidth > 0) {
    ctx.drawImage(
      playerSprite,
      (isMoving ? playerAnimationFrame : 0) * frameWidth,
      row * frameHeight,
      frameWidth,
      frameHeight,
      x,
      y,
      frameWidth,
      frameHeight
    );
  } else {
    // Affichage de secours si le sprite n'est pas chargé
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(
      player.x * TILE_SIZE + TILE_SIZE / 2,
      player.y * TILE_SIZE + TILE_SIZE / 2,
      TILE_SIZE / 2.5,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
});

    // 6. Projecteur du mirador (en haut à droite) qui balaie la cour
  const t = Date.now();
  const origX = canvas.width;                     // coin haut droit, là où est le mirador
  const origY = 0;
  const longueur = canvas.width * 1.1;
  const angle = Math.PI * 0.75 + Math.sin(t / 1800) * 0.4;  // vise vers le bas à gauche et balaie
  const ouverture = 0.14;                          // largeur du faisceau

  // Le faisceau : un cône qui s'estompe en s'éloignant du mirador
  const faisceau = ctx.createRadialGradient(origX, origY, 10, origX, origY, longueur);
  faisceau.addColorStop(0, 'rgba(254, 243, 199, 0.28)');
  faisceau.addColorStop(1, 'rgba(254, 243, 199, 0)');

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';       // la lumière éclaircit ce qui est dessous
  ctx.fillStyle = faisceau;
  ctx.beginPath();
  ctx.moveTo(origX, origY);
  ctx.arc(origX, origY, longueur, angle - ouverture, angle + ouverture);
  ctx.closePath();
  ctx.fill();

  // La tache éclairée au sol, au bout du faisceau
  const lumX = origX + Math.cos(angle) * longueur * 0.7;
  const lumY = origY + Math.sin(angle) * longueur * 0.7;
  const rayon = TILE_SIZE * 1.4;
  const tache = ctx.createRadialGradient(lumX, lumY, 4, lumX, lumY, rayon);
  tache.addColorStop(0, 'rgba(254, 243, 199, 0.30)');
  tache.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = tache;
  ctx.beginPath();
  ctx.ellipse(lumX, lumY, rayon, rayon * 0.75, angle, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

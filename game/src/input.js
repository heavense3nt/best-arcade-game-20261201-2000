// Input keyboard + mouse. Satu sumber kebenaran untuk tombol yang ditekan,
// arah gerak, dan posisi pointer — dunia game hanya membaca objek ini.

export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    fireKey: false,
    pointerHeld: false,
    pointerX: 640,
    pointerY: 500,
    pointerActive: false,
    // Antrian aksi sekali-tekan (mulai, jeda, restart, bisu).
    pressed: [],
  };

  const KEY_ACTIONS = {
    Enter: 'start',
    Space: 'start',
    KeyP: 'pause',
    Escape: 'pause',
    KeyM: 'mute',
    KeyR: 'restart',
  };
  const KEY_MOVE = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  function onKeyDown(event) {
    const move = KEY_MOVE[event.code];
    if (move) {
      input[move] = true;
      event.preventDefault();
    }
    if (event.code === 'Space') {
      input.fireKey = true;
      event.preventDefault();
    }
    const action = KEY_ACTIONS[event.code];
    if (action && !event.repeat) input.pressed.push(action);
  }

  function onKeyUp(event) {
    const move = KEY_MOVE[event.code];
    if (move) input[move] = false;
    if (event.code === 'Space') input.fireKey = false;
  }

  function pointerPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onPointerMove(event) {
    const p = pointerPos(event);
    input.pointerX = p.x;
    input.pointerY = p.y;
    input.pointerActive = true;
  }

  function onPointerDown(event) {
    onPointerMove(event);
    input.pointerHeld = true;
    // Klik adalah aksi sekali-tekan seperti Enter: mulai / lanjut / ulang.
    input.pressed.push('start');
  }

  function onPointerUp() {
    input.pointerHeld = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  input.isFiring = function isFiring() {
    return input.fireKey || input.pointerHeld;
  };
  input.consume = function consume(action) {
    const i = input.pressed.indexOf(action);
    if (i === -1) return false;
    input.pressed.splice(i, 1);
    return true;
  };
  input.clearPressed = function clearPressed() { input.pressed.length = 0; };
  input.axis = function axis() {
    let x = 0;
    let y = 0;
    if (input.left) x -= 1;
    if (input.right) x += 1;
    if (input.up) y -= 1;
    if (input.down) y += 1;
    if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
    return { x, y };
  };
  return input;
}

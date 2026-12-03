// Pointer and keyboard in, intentions out. On the board a press starts or extends a word, a drag
// adds every touching tile it crosses (and backs up when it returns to the tile before), and the
// release casts a dragged word. Keys are normalised (letters, Enter, Backspace, Escape, Space,
// digits) and handed on; the game decides what each means on the screen it is showing.

export function createInput(ui, handlers) {
  let dragging = false;
  let pointer = null;
  const board = ui.board;

  board.addEventListener('pointerdown', (event) => {
    const index = ui.tileAt(event.clientX, event.clientY, true);
    if (index < 0) return;
    event.preventDefault();
    dragging = true;
    pointer = event.pointerId;
    board.setPointerCapture(event.pointerId);
    handlers.press(index);
  });
  board.addEventListener('pointermove', (event) => {
    if (!dragging || event.pointerId !== pointer) return;
    const index = ui.tileAt(event.clientX, event.clientY, false);
    if (index >= 0) handlers.enter(index);
  });
  const end = (event) => {
    if (!dragging || event.pointerId !== pointer) return;
    dragging = false;
    handlers.release();
  };
  board.addEventListener('pointerup', end);
  board.addEventListener('pointercancel', end);

  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    let key = null;
    if (/^[a-zA-Z]$/.test(event.key)) key = event.key.toUpperCase();
    else if (/^[1-9]$/.test(event.key)) key = event.key;
    else if (['Enter', 'Backspace', 'Escape'].includes(event.key)) key = event.key;
    else if (event.key === ' ') key = 'Space';
    if (key === null) return;
    event.preventDefault();
    if (!event.repeat || key === 'Backspace') handlers.key(key);
  });

  // No page scroll, pinch or rubber-band on phones: the table is the whole screen.
  document.addEventListener('touchmove', (event) => {
    if (!event.target.closest('.overlay')) event.preventDefault();
  }, { passive: false });
}

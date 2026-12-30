// The puzzle on the first screen. Without JavaScript it stays a picture.
{
  const board = document.getElementById('board');
  const moves = document.getElementById('moves');
  const message = document.getElementById('message');
  const areas = [...board.dataset.areas].map(Number);
  const size = Math.sqrt(areas.length);
  const side = 300 / size;
  const EMPTY = 0,
    MARK = 1,
    CROWN = 2;
  const texts = JSON.parse(document.getElementById('texts').textContent);
  const row = (at) => Math.floor(at / size);
  const column = (at) => at % size;
  let cells = areas.map(() => EMPTY);

  /** Why two crowns cannot both stay, or null. */
  function conflict(a, b) {
    if (row(a) === row(b)) return texts.rule.row;
    if (column(a) === column(b)) return texts.rule.column;
    if (areas[a] === areas[b]) return texts.rule.region;
    if (Math.abs(row(a) - row(b)) === 1 && Math.abs(column(a) - column(b)) === 1) return texts.rule.touch;
    return null;
  }

  const grid = document.createElement('div');
  grid.className = 'cells';
  grid.style.setProperty('--size', size);
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', texts.board);
  const buttons = areas.map((_, at) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = at === 0 ? 0 : -1;
    button.addEventListener('click', () => {
      cells[at] = (cells[at] + 1) % 3;
      draw();
    });
    grid.append(button);
    return button;
  });
  // One stop for Tab, arrows inside.
  grid.addEventListener('focusin', ({ target }) => buttons.forEach((b) => (b.tabIndex = b === target ? 0 : -1)));
  grid.addEventListener('keydown', (event) => {
    const at = buttons.indexOf(event.target);
    const to = {
      ArrowLeft: column(at) > 0 && at - 1,
      ArrowRight: column(at) < size - 1 && at + 1,
      ArrowUp: row(at) > 0 && at - size,
      ArrowDown: row(at) < size - 1 && at + size,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    if (to !== false) buttons[to].focus();
  });

  function draw() {
    const crowns = cells.flatMap((state, at) => (state === CROWN ? [at] : []));
    const wrong = new Map();
    for (const a of crowns) for (const b of crowns) if (a !== b && conflict(a, b)) wrong.set(a, conflict(a, b));
    const solved = crowns.length === size && wrong.size === 0;

    moves.innerHTML = cells
      .map((state, at) => {
        const auto = state === EMPTY && crowns.some((crown) => conflict(crown, at));
        const label = texts.cell[state === CROWN ? 'crown' : state === MARK ? 'mark' : auto ? 'auto' : 'empty'];
        const numbers = { area: areas[at] + 1, row: row(at) + 1, column: column(at) + 1 };
        const where = texts.cell.place.replace(/\{\{(\w+)\}\}/g, (_, key) => numbers[key]);
        buttons[at].setAttribute('aria-label', label + texts.comma + where);
        const place = `translate(${(column(at) + 0.5) * side} ${(row(at) + 0.5) * side})`;
        if (state === CROWN) {
          const plate = wrong.has(at) ? '<rect class="plate" x="-25" y="-25" width="50" height="50" rx="11"/>' : '';
          return `<g transform="${place}">${plate}<use href="#crown" class="${wrong.has(at) ? 'wrong' : ''}" transform="scale(${side / 34.2})"/></g>`;
        }
        if (state === MARK) return `<path class="mark" transform="${place}" d="M-7-7L7 7M7-7L-7 7"/>`;
        return auto ? `<circle class="auto" transform="${place}" r="3.4"/>` : '';
      })
      .join('');

    const text = solved ? texts.solved : ([...wrong.values()][0] ?? texts.tap);
    if (message.textContent !== text) message.textContent = text;
    board.classList.toggle('solved', solved);
  }

  document.getElementById('again').addEventListener('click', () => {
    cells = areas.map(() => EMPTY);
    draw();
  });
  board.append(grid);
  document.getElementById('tell').hidden = false;
  draw();
}

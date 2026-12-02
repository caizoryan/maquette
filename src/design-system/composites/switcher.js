// Shared behaviour for Tabs and the code group's Request/Response toggle: one button per
// panel, one panel shown. Panels stay stacked in the same grid cell, so the widest and
// tallest one sets the size and switching never moves the page.
export function bindSwitcher(buttons, panels, { pressedAttribute = 'aria-selected', selected = 0, arrows = false, onSelect } = {}) {
  function select(index, focus = false) {
    buttons.forEach((button, i) => {
      button.setAttribute(pressedAttribute, String(i === index));
      if (pressedAttribute === 'aria-selected') button.tabIndex = i === index ? 0 : -1;
    });
    panels.forEach((panel, i) => {
      panel.toggleAttribute('data-inactive', i !== index);
      panel.inert = i !== index;
    });
    onSelect?.(index);
    if (focus) buttons[index].focus();
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(index));
    if (!arrows) return;
    button.addEventListener('keydown', (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      select((index + step + buttons.length) % buttons.length, true);
    });
  });

  select(selected);
  return { select };
}

export function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface MenuItem {
  label: string;
  action: () => void;
  danger?: boolean;
}

export function showConfirm(
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void,
  isDanger = false
): void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <h2>${esc(title)}</h2>
      <p>${esc(message)}</p>
      <div class="modal-actions">
        <button class="btn btn-ghost" id="modal-cancel">Cancel</button>
        <button class="btn ${isDanger ? 'btn-danger' : 'btn-primary'}" id="modal-confirm">${esc(confirmLabel)}</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  overlay.querySelector('#modal-cancel')!.addEventListener('click', close);
  overlay.querySelector('#modal-confirm')!.addEventListener('click', () => {
    close();
    onConfirm();
  });
  overlay.addEventListener('click', e => {
    if (e.target === overlay) close();
  });
}

export function showMenu(items: MenuItem[]): void {
  const overlay = document.createElement('div');
  overlay.className = 'menu-overlay';
  overlay.innerHTML = `
    <div class="menu-drawer">
      ${items
        .map((item, i) => `<button class="menu-item${item.danger ? ' danger' : ''}" data-idx="${i}">${esc(item.label)}</button>`)
        .join('')}
    </div>
  `;
  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  overlay.addEventListener('click', e => {
    if (e.target === overlay) close();
  });
  overlay.querySelectorAll<HTMLButtonElement>('.menu-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.idx!);
      close();
      items[idx].action();
    });
  });
}

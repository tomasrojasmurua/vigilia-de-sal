type Kid = Node | string | null | false;
/** Crea un elemento. Las cadenas de contenido se insertan como texto, nunca como HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', kids: Kid[] = [], html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  for (const k of kids) if (k) e.append(k);
  return e;
}
export function button(cls: string, html: string, onTap: () => void, label?: string): HTMLButtonElement {
  const b = el('button', cls, [], html);
  b.type = 'button';
  if (label) b.setAttribute('aria-label', label);
  b.addEventListener('click', (e) => { e.stopPropagation(); onTap(); });
  return b;
}

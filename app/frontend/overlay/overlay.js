/**
 * overlay.js — Mount/unmount panels to #overlay div
 *
 * Thin manager that ensures panels don't overlap and can be toggled.
 */

export class OverlayManager {
  constructor(overlayEl) {
    this.overlay = overlayEl;
    this.panels = new Map();
  }

  /** Mount a panel */
  mount(id, element) {
    this.unmount(id);
    element.id = id;
    this.overlay.appendChild(element);
    this.panels.set(id, element);
  }

  /** Unmount a panel */
  unmount(id) {
    const existing = this.panels.get(id);
    if (existing) {
      existing.remove();
      this.panels.delete(id);
    }
  }

  /** Toggle panel visibility */
  toggle(id) {
    const panel = this.panels.get(id);
    if (panel) {
      panel.style.display = panel.style.display === 'none' ? '' : 'none';
    }
  }

  /** Get a mounted panel */
  get(id) {
    return this.panels.get(id);
  }

  /** Clear all panels */
  clear() {
    for (const [id] of this.panels) {
      this.unmount(id);
    }
  }
}

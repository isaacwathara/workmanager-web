import { DestroyRef, inject } from '@angular/core';

/**
 * Pile des superpositions ouvertes (drawer, modal, confirmation).
 * Échap ne ferme que la couche du DESSUS : on peut ainsi ouvrir un modal depuis un drawer
 * sans que les deux se ferment en même temps.
 */
const stack: symbol[] = [];

/** À appeler dans le constructeur d'une superposition. `isTop()` dit si c'est la couche active. */
export function registerOverlay(): { isTop: () => boolean } {
  const id = Symbol('overlay');
  stack.push(id);
  inject(DestroyRef).onDestroy(() => {
    const index = stack.indexOf(id);
    if (index >= 0) stack.splice(index, 1);
  });
  return { isTop: () => stack[stack.length - 1] === id };
}

export function scrollChildIntoContainer(
  container: HTMLElement,
  child: HTMLElement,
): void {
  const containerRect = container.getBoundingClientRect();
  const childRect = child.getBoundingClientRect();

  if (childRect.top < containerRect.top) {
    container.scrollTop = Math.max(
      0,
      container.scrollTop - (containerRect.top - childRect.top),
    );
  } else if (childRect.bottom > containerRect.bottom) {
    container.scrollTop += childRect.bottom - containerRect.bottom;
  }

  if (childRect.left < containerRect.left) {
    container.scrollLeft = Math.max(
      0,
      container.scrollLeft - (containerRect.left - childRect.left),
    );
  } else if (childRect.right > containerRect.right) {
    container.scrollLeft += childRect.right - containerRect.right;
  }
}

export function scrollListIndexIntoContainer(
  container: HTMLElement | undefined,
  index: number,
): void {
  if (!container) return;
  const child = container.querySelector<HTMLElement>(
    `[data-list-index="${index}"]`,
  );
  if (child) scrollChildIntoContainer(container, child);
}

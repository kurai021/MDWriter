import { describe, expect, it } from 'vitest';
import {
  scrollChildIntoContainer,
  scrollListIndexIntoContainer,
} from './scrollContainer';

function rect(partial: Partial<DOMRect>): DOMRect {
  return {
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    width: 0,
    height: 0,
    x: 0,
    y: 0,
    toJSON: () => ({}),
    ...partial,
  } as DOMRect;
}

function setup(childRect: DOMRect) {
  const container = document.createElement('div');
  const child = document.createElement('button');
  container.append(child);
  container.getBoundingClientRect = () =>
    rect({ top: 100, bottom: 200, left: 10, right: 210 });
  child.getBoundingClientRect = () => childRect;
  return { container, child };
}

describe('scrollChildIntoContainer', () => {
  it('does not scroll while the child is fully visible', () => {
    const { container, child } = setup(
      rect({ top: 120, bottom: 160, left: 20, right: 100 }),
    );
    container.scrollTop = 40;
    container.scrollLeft = 20;

    scrollChildIntoContainer(container, child);

    expect(container.scrollTop).toBe(40);
    expect(container.scrollLeft).toBe(20);
  });

  it('scrolls down just enough to reveal a child below the viewport', () => {
    const { container, child } = setup(
      rect({ top: 210, bottom: 240, left: 20, right: 100 }),
    );

    scrollChildIntoContainer(container, child);

    expect(container.scrollTop).toBe(40);
    expect(container.scrollLeft).toBe(0);
  });

  it('scrolls up just enough to reveal a child above the viewport', () => {
    const { container, child } = setup(
      rect({ top: 50, bottom: 80, left: 20, right: 100 }),
    );
    container.scrollTop = 20;

    scrollChildIntoContainer(container, child);

    expect(container.scrollTop).toBe(0);
  });

  it('scrolls horizontally to reveal an offscreen tab', () => {
    const { container, child } = setup(
      rect({ top: 120, bottom: 160, left: 250, right: 320 }),
    );

    scrollChildIntoContainer(container, child);

    expect(container.scrollTop).toBe(0);
    expect(container.scrollLeft).toBe(110);
  });
});

describe('scrollListIndexIntoContainer', () => {
  it('finds a list option by its stable index', () => {
    const container = document.createElement('div');
    const option = document.createElement('button');
    option.dataset.listIndex = '7';
    container.append(option);
    container.getBoundingClientRect = () =>
      rect({ top: 0, bottom: 100, left: 0, right: 100 });
    option.getBoundingClientRect = () =>
      rect({ top: 150, bottom: 180, left: 0, right: 100 });

    scrollListIndexIntoContainer(container, 7);

    expect(container.scrollTop).toBe(80);
  });
});

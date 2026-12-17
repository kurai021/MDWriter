import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import App from './App.svelte';

describe('MDWriter application shell', () => {
  it('renders the product identity', () => {
    render(App);

    expect(screen.getByRole('heading', { name: 'MDWriter' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain(
      'Application shell ready',
    );
  });
});

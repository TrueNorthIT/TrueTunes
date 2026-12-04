import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Carousel } from '../Carousel';

// jsdom has no layout: fake overflow so the arrows render
const setOverflow = (on: boolean) => {
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(on ? 1000 : 100);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100);
};

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    }
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Carousel', () => {
  it('renders title, actions and children', () => {
    render(
      <Carousel title="Albums" actions={<button>+ New</button>}>
        <div>one</div>
        <div>two</div>
      </Carousel>
    );
    expect(screen.getByRole('heading', { name: 'Albums' })).toBeTruthy();
    expect(screen.getByText('+ New')).toBeTruthy();
    expect(screen.getByText('two')).toBeTruthy();
  });

  it('labels arrows when content overflows; start arrow disabled at start', () => {
    setOverflow(true);
    render(
      <Carousel title="x">
        <div>a</div>
      </Carousel>
    );
    expect((screen.getByRole('button', { name: 'Scroll left' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Scroll right' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('hides arrows when content fits', () => {
    setOverflow(false);
    render(
      <Carousel title="x">
        <div>a</div>
      </Carousel>
    );
    expect(screen.queryByRole('button', { name: 'Scroll left' })).toBeNull();
  });

  describe('search', () => {
    it('is absent without the prop', () => {
      render(
        <Carousel title="x">
          <div>a</div>
        </Carousel>
      );
      expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('renders the input, reports typing, and clears with the button and Esc', async () => {
      const onChange = vi.fn();
      const user = userEvent.setup();
      const { rerender } = render(
        <Carousel title="x" search={{ value: '', onChange, placeholder: 'Find' }}>
          <div>a</div>
        </Carousel>
      );
      expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
      await user.type(screen.getByRole('textbox', { name: 'Find' }), 'q');
      expect(onChange).toHaveBeenLastCalledWith('q');

      rerender(
        <Carousel title="x" search={{ value: 'q', onChange, status: 'searching tracks…' }}>
          <div>a</div>
        </Carousel>
      );
      expect(screen.getByText('searching tracks…')).toBeTruthy();
      await user.click(screen.getByRole('button', { name: 'Clear search' }));
      expect(onChange).toHaveBeenLastCalledWith('');
      onChange.mockClear();
      screen.getByRole('textbox').focus();
      await user.keyboard('{Escape}');
      expect(onChange).toHaveBeenCalledWith('');
    });
  });
});

describe('Carousel variants', () => {
  it('keeps the plain row (no item wrappers) by default', () => {
    const { container } = render(
      <Carousel title="x">
        <div>a</div>
      </Carousel>
    );
    expect(container.querySelector('[data-variant]')).toBeNull();
  });

  it.each(['multi-browse', 'hero', 'uncontained'] as const)('%s wraps each child as a snap item', (variant) => {
    const { container } = render(
      <Carousel title="x" variant={variant}>
        <div>a</div>
        <div>b</div>
      </Carousel>
    );
    const row = container.querySelector(`[data-variant="${variant}"]`) as HTMLElement;
    expect(row.children).toHaveLength(2);
    expect(screen.getByText('b')).toBeTruthy();
  });

  it('multi-browse masks an item cut off by the right edge, and leaves whole ones alone', () => {
    setOverflow(true);
    const rect = (l: number, r: number) =>
      ({ left: l, right: r, width: r - l, top: 0, bottom: 10, height: 10, x: l, y: 0, toJSON() {} }) as DOMRect;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      if (this.getAttribute('data-variant')) return rect(0, 300);
      return this.textContent === 'a' ? rect(0, 200) : rect(210, 410);
    });
    const { container } = render(
      <Carousel title="x" variant="multi-browse">
        <div>a</div>
        <div>b</div>
      </Carousel>
    );
    const items = (container.querySelector('[data-variant]') as HTMLElement).children;
    expect((items[0] as HTMLElement).style.getPropertyValue('--mask-right')).toBe('0%');
    // 110 of 200 px hidden: 55% masked
    expect((items[1] as HTMLElement).style.getPropertyValue('--mask-right')).toBe('55%');
  });

  it('never shrinks a masked item below the small size', () => {
    setOverflow(true);
    const rect = (l: number, r: number) =>
      ({ left: l, right: r, width: r - l, top: 0, bottom: 10, height: 10, x: l, y: 0, toJSON() {} }) as DOMRect;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return this.getAttribute('data-variant') ? rect(0, 300) : rect(295, 495);
    });
    const { container } = render(
      <Carousel variant="multi-browse">
        <div>a</div>
      </Carousel>
    );
    const item = (container.querySelector('[data-variant]') as HTMLElement).children[0] as HTMLElement;
    expect(item.style.getPropertyValue('--mask-right')).toBe('80%'); // 40 of 200 px stay
  });
});

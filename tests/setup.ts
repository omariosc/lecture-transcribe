import '@testing-library/jest-dom/vitest';

// Node.js 25 exposes its own localStorage globally (requires --localstorage-file flag to work),
// which conflicts with jsdom's localStorage. Override with a functional in-memory implementation.
class InMemoryStorage {
  private data: Record<string, string> = {};

  get length(): number {
    return Object.keys(this.data).length;
  }

  key(index: number): string | null {
    return Object.keys(this.data)[index] ?? null;
  }

  getItem(key: string): string | null {
    return Object.prototype.hasOwnProperty.call(this.data, key) ? this.data[key] : null;
  }

  setItem(key: string, value: string): void {
    this.data[key] = String(value);
  }

  removeItem(key: string): void {
    delete this.data[key];
  }

  clear(): void {
    this.data = {};
  }
}

const localStorage = new InMemoryStorage();
const sessionStorage = new InMemoryStorage();

Object.defineProperty(globalThis, 'localStorage', {
  value: localStorage,
  writable: true,
  configurable: true,
});

Object.defineProperty(globalThis, 'sessionStorage', {
  value: sessionStorage,
  writable: true,
  configurable: true,
});

// jsdom does not implement window.matchMedia; provide a stub that defaults to no dark-mode preference.
Object.defineProperty(globalThis, 'matchMedia', {
  writable: true,
  configurable: true,
  value: (query: string): MediaQueryList =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList,
});

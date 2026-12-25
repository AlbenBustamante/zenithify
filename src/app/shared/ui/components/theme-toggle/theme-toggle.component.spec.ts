import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ThemeToggleComponent } from './theme-toggle.component';
import { ThemeService } from '../../../services/theme.service';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length(): number {
      return store.size;
    },
    clear(): void {
      store.clear();
    },
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    key(index: number): string | null {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string): void {
      store.delete(key);
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
  };
}

describe('ThemeToggleComponent', () => {
  beforeEach(async () => {
    Object.defineProperty(window, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    });
    document.documentElement.classList.remove('dark');

    await TestBed.configureTestingModule({
      imports: [ThemeToggleComponent],
    }).compileComponents();
  });

  it('should render compact switch and toggle theme on click', () => {
    const fixture = TestBed.createComponent(ThemeToggleComponent);
    const themeService = TestBed.inject(ThemeService);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button[role="switch"]') as HTMLButtonElement;
    expect(button).toBeTruthy();
    expect(button.getAttribute('aria-checked')).toBe('false');

    button.click();
    fixture.detectChanges();
    TestBed.flushEffects();

    expect(themeService.isDark()).toBe(true);
    expect(button.getAttribute('aria-checked')).toBe('true');
  });

  it('should render sidebar variant with label', () => {
    const fixture = TestBed.createComponent(ThemeToggleComponent);
    fixture.componentRef.setInput('variant', 'sidebar');
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button[role="switch"]') as HTMLButtonElement;
    expect(button).toBeTruthy();
    expect(button.textContent).toContain('Modo claro');

    button.click();
    fixture.detectChanges();

    expect(button.textContent).toContain('Modo oscuro');
  });
});

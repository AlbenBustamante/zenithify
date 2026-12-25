import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ThemeService } from '../../../services/theme.service';

@Component({
  selector: 'app-theme-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (variant() === 'sidebar') {
      <button
        type="button"
        role="switch"
        [attr.aria-checked]="isDark()"
        [attr.aria-label]="ariaLabel()"
        (click)="toggle()"
        class="w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors text-text-secondary hover:text-text-primary hover:bg-surface-subtle cursor-pointer"
      >
        <span class="flex items-center">
          @if (isDark()) {
            <svg
              class="w-5 h-5 mr-3 text-accent-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
              />
            </svg>
          } @else {
            <svg
              class="w-5 h-5 mr-3 text-accent-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="4" />
              <path
                stroke-linecap="round"
                d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"
              />
            </svg>
          }
          <span>{{ isDark() ? 'Modo oscuro' : 'Modo claro' }}</span>
        </span>

        <span
          class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-transparent transition-colors"
          [class]="isDark() ? 'bg-primary-500' : 'bg-border-strong'"
          aria-hidden="true"
        >
          <span
            class="inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200"
            [class]="isDark() ? 'translate-x-4' : 'translate-x-0.5'"
          ></span>
        </span>
      </button>
    } @else {
      <button
        type="button"
        role="switch"
        [attr.aria-checked]="isDark()"
        [attr.aria-label]="ariaLabel()"
        [title]="ariaLabel()"
        (click)="toggle()"
        class="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border-subtle bg-surface-card text-text-secondary hover:text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
      >
        @if (isDark()) {
          <svg
            class="w-4 h-4 text-accent-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" />
            <path
              stroke-linecap="round"
              d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"
            />
          </svg>
        } @else {
          <svg
            class="w-4 h-4 text-primary-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
            />
          </svg>
        }
      </button>
    }
  `,
})
export class ThemeToggleComponent {
  private readonly themeService = inject(ThemeService);

  readonly variant = input<'sidebar' | 'compact'>('compact');
  readonly isDark = this.themeService.isDark;
  readonly ariaLabel = computed(() =>
    this.isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro',
  );

  toggle(): void {
    this.themeService.toggle();
  }
}

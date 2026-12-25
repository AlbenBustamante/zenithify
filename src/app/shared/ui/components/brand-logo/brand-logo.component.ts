import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-brand-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="inline-flex items-center select-none" [class]="gapClass()">
      <svg
        [class]="iconSizeClass()"
        viewBox="0 0 32 32"
        fill="none"
        [attr.role]="showWordmark() ? null : 'img'"
        [attr.aria-label]="showWordmark() ? null : 'Zenithify'"
        [attr.aria-hidden]="showWordmark() ? 'true' : null"
      >
        <defs>
          <linearGradient [id]="gradientId" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#0e6b7b" />
            <stop offset="100%" stop-color="#0a5461" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="8" [attr.fill]="'url(#' + gradientId + ')'" />
        <path
          d="M8.5 10.5H20.5L10.5 22.5H23.5"
          stroke="#FFFFFF"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <circle cx="24" cy="8.5" r="2.75" fill="#fbbf24" />
      </svg>

      @if (showWordmark()) {
        <span class="flex flex-col leading-none">
          <span
            class="font-display font-bold tracking-tight text-text-primary"
            [class]="wordmarkSizeClass() + ' ' + wordmarkClass()"
          >
            Zenithify<span class="text-accent-500">.</span>
          </span>
          @if (showTagline()) {
            <span class="text-xs font-medium text-text-muted mt-1 tracking-normal font-sans">
              Control financiero personal
            </span>
          }
        </span>
      }
    </span>
  `,
})
export class BrandLogoComponent {
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly showWordmark = input<boolean>(true);
  readonly showTagline = input<boolean>(false);
  readonly wordmarkClass = input<string>('');

  private static nextId = 0;
  protected readonly gradientId = `zenith-logo-bg-${++BrandLogoComponent.nextId}`;

  readonly iconSizeClass = computed(() => {
    switch (this.size()) {
      case 'sm':
        return 'w-7 h-7 shrink-0';
      case 'lg':
        return 'w-11 h-11 shrink-0';
      default:
        return 'w-8 h-8 shrink-0';
    }
  });

  readonly wordmarkSizeClass = computed(() => {
    switch (this.size()) {
      case 'sm':
        return 'text-lg';
      case 'lg':
        return 'text-2xl';
      default:
        return 'text-xl';
    }
  });

  readonly gapClass = computed(() => {
    switch (this.size()) {
      case 'sm':
        return 'gap-2';
      case 'lg':
        return 'gap-3';
      default:
        return 'gap-2.5';
    }
  });
}

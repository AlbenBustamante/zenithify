import { Component, input, output, computed, ChangeDetectionStrategy } from '@angular/core';
import { ToastType } from '../../../services/toast.service';

@Component({
  selector: 'app-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './toast.component.html',
  host: {
    'aria-live': 'polite',
    'aria-atomic': 'true',
  },
})
export class ToastComponent {
  message = input('');
  type = input<ToastType>('info');
  visible = input(false);
  dismiss = output<void>();

  containerClasses = computed(() => {
    const base =
      'flex items-start gap-3 w-full max-w-sm p-4 rounded-xl shadow-lg border pointer-events-auto transition-[transform,opacity] duration-300 ease-out';
    const visibility = this.visible()
      ? 'translate-y-0 opacity-100'
      : '-translate-y-2 opacity-0 pointer-events-none';
    const variant = this.variantClasses();
    return [base, visibility, variant].join(' ');
  });

  icon = computed(() => {
    switch (this.type()) {
      case 'success':
        return '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />';
      case 'error':
        return '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />';
      case 'warning':
        return '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />';
      default:
        return '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />';
    }
  });

  iconColor = computed(() => {
    switch (this.type()) {
      case 'success':
        return 'text-emerald-600 dark:text-emerald-400';
      case 'error':
        return 'text-red-600 dark:text-red-400';
      case 'warning':
        return 'text-accent-600 dark:text-accent-400';
      default:
        return 'text-primary-600 dark:text-primary-400';
    }
  });

  messageClasses = computed(() => {
    const base = 'text-sm font-medium';
    switch (this.type()) {
      case 'success':
        return `${base} text-emerald-800 dark:text-emerald-200`;
      case 'error':
        return `${base} text-red-800 dark:text-red-200`;
      case 'warning':
        return `${base} text-accent-800 dark:text-accent-200`;
      default:
        return `${base} text-primary-800 dark:text-primary-200`;
    }
  });

  closeButtonClasses = computed(() => {
    const base = 'shrink-0 p-1 rounded-md transition-colors cursor-pointer';
    switch (this.type()) {
      case 'success':
        return `${base} text-emerald-600 hover:bg-emerald-100 dark:text-emerald-400 dark:hover:bg-emerald-500/20`;
      case 'error':
        return `${base} text-red-600 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-500/20`;
      case 'warning':
        return `${base} text-accent-600 hover:bg-accent-100 dark:text-accent-400 dark:hover:bg-accent-500/20`;
      default:
        return `${base} text-primary-600 hover:bg-primary-100 dark:text-primary-400 dark:hover:bg-primary-500/20`;
    }
  });

  private variantClasses = computed(() => {
    switch (this.type()) {
      case 'success':
        return 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/90 dark:border-emerald-700/60';
      case 'error':
        return 'bg-red-50 border-red-200 dark:bg-red-950/90 dark:border-red-700/60';
      case 'warning':
        return 'bg-accent-50 border-accent-200 dark:bg-accent-950/90 dark:border-accent-700/60';
      default:
        return 'bg-primary-50 border-primary-200 dark:bg-primary-950/90 dark:border-primary-700/60';
    }
  });

  onDismiss(): void {
    this.dismiss.emit();
  }
}

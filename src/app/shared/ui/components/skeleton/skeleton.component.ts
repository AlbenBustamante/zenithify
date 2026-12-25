import { Component, input, ChangeDetectionStrategy, computed } from '@angular/core';

const gradientMap: Record<string, string> = {
  slate: 'from-surface-subtle via-surface-card to-surface-subtle',
  red: 'from-red-200/70 via-red-100/70 to-red-200/70 dark:from-red-900/40 dark:via-red-800/30 dark:to-red-900/40',
  emerald: 'from-emerald-200/70 via-emerald-100/70 to-emerald-200/70 dark:from-emerald-900/40 dark:via-emerald-800/30 dark:to-emerald-900/40',
  blue: 'from-sky-200/70 via-sky-100/70 to-sky-200/70 dark:from-sky-900/40 dark:via-sky-800/30 dark:to-sky-900/40',
  violet: 'from-violet-200/70 via-violet-100/70 to-violet-200/70 dark:from-violet-900/40 dark:via-violet-800/30 dark:to-violet-900/40',
  amber: 'from-accent-200/70 via-accent-100/70 to-accent-200/70 dark:from-accent-900/40 dark:via-accent-800/30 dark:to-accent-900/40',
  primary: 'from-primary-200/70 via-primary-100/70 to-primary-200/70 dark:from-primary-900/40 dark:via-primary-800/30 dark:to-primary-900/40',
};

@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './skeleton.component.html',
})
export class SkeletonComponent {
  readonly width = input<string>('100%');
  readonly height = input<string>('1rem');
  readonly color = input<'slate' | 'red' | 'emerald' | 'blue' | 'violet' | 'amber' | 'primary'>('slate');

  readonly gradientClass = computed(() => gradientMap[this.color()] ?? gradientMap['slate']);
}

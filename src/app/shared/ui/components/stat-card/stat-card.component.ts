import { Component, input, ChangeDetectionStrategy, computed } from '@angular/core';
import { SkeletonComponent } from '../skeleton/skeleton.component';

type StatCardColor = 'red' | 'emerald' | 'blue' | 'violet' | 'amber' | 'primary' | 'accent';

@Component({
  selector: 'app-stat-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SkeletonComponent],
  templateUrl: './stat-card.component.html',
})
export class StatCardComponent {
  readonly color = input<StatCardColor>('primary');
  readonly label = input<string>('');
  readonly loading = input<boolean>(false);

  private readonly colorMap: Record<
    StatCardColor,
    {
      container: string;
      text: string;
      icon: string;
      blur: string;
      skeletonColor: 'red' | 'emerald' | 'blue' | 'violet' | 'amber' | 'primary';
    }
  > = {
    red: {
      container:
        'from-red-50 to-red-100/70 border-red-200/50 dark:from-red-950/50 dark:to-surface-card dark:border-red-500/25',
      text: 'text-red-600 dark:text-red-300',
      icon: 'bg-red-100/70 border-red-200/50 dark:bg-red-500/15 dark:border-red-500/25',
      blur: 'bg-red-200/40 dark:bg-red-500/15',
      skeletonColor: 'red',
    },
    emerald: {
      container:
        'from-emerald-50 to-emerald-100/70 border-emerald-200/50 dark:from-emerald-950/50 dark:to-surface-card dark:border-emerald-500/25',
      text: 'text-emerald-700 dark:text-emerald-300',
      icon: 'bg-emerald-100/70 border-emerald-200/50 dark:bg-emerald-500/15 dark:border-emerald-500/25',
      blur: 'bg-emerald-200/40 dark:bg-emerald-500/15',
      skeletonColor: 'emerald',
    },
    blue: {
      container:
        'from-sky-50 to-sky-100/70 border-sky-200/50 dark:from-sky-950/50 dark:to-surface-card dark:border-sky-500/25',
      text: 'text-sky-700 dark:text-sky-300',
      icon: 'bg-sky-100/70 border-sky-200/50 dark:bg-sky-500/15 dark:border-sky-500/25',
      blur: 'bg-sky-200/40 dark:bg-sky-500/15',
      skeletonColor: 'blue',
    },
    violet: {
      container:
        'from-violet-50 to-violet-100/70 border-violet-200/50 dark:from-violet-950/50 dark:to-surface-card dark:border-violet-500/25',
      text: 'text-violet-700 dark:text-violet-300',
      icon: 'bg-violet-100/70 border-violet-200/50 dark:bg-violet-500/15 dark:border-violet-500/25',
      blur: 'bg-violet-200/40 dark:bg-violet-500/15',
      skeletonColor: 'violet',
    },
    amber: {
      container:
        'from-accent-50 to-accent-100/70 border-accent-200/60 dark:from-accent-950/45 dark:to-surface-card dark:border-accent-500/25',
      text: 'text-accent-700 dark:text-accent-300',
      icon: 'bg-accent-100/80 border-accent-200/60 dark:bg-accent-500/15 dark:border-accent-500/25',
      blur: 'bg-accent-200/50 dark:bg-accent-500/15',
      skeletonColor: 'amber',
    },
    accent: {
      container:
        'from-accent-50 to-accent-100/70 border-accent-200/60 dark:from-accent-950/45 dark:to-surface-card dark:border-accent-500/25',
      text: 'text-accent-700 dark:text-accent-300',
      icon: 'bg-accent-100/80 border-accent-200/60 dark:bg-accent-500/15 dark:border-accent-500/25',
      blur: 'bg-accent-200/50 dark:bg-accent-500/15',
      skeletonColor: 'amber',
    },
    primary: {
      container:
        'from-primary-50 to-primary-100/70 border-primary-200/60 dark:from-primary-950/60 dark:to-surface-card dark:border-primary-500/25',
      text: 'text-primary-700 dark:text-primary-300',
      icon: 'bg-primary-100/80 border-primary-200/60 dark:bg-primary-500/15 dark:border-primary-500/25',
      blur: 'bg-primary-200/50 dark:bg-primary-500/15',
      skeletonColor: 'primary',
    },
  };

  readonly containerClasses = computed(
    () =>
      `relative overflow-hidden h-full rounded-2xl border shadow-sm hover:shadow-md transition-shadow duration-300 flex flex-col bg-linear-to-br ${this.colorMap[this.color()].container}`,
  );
  readonly textColor = computed(() => this.colorMap[this.color()].text);
  readonly iconClasses = computed(
    () =>
      `w-10 h-10 rounded-xl flex items-center justify-center border ${this.colorMap[this.color()].icon}`,
  );
  readonly blurClasses = computed(
    () =>
      `absolute -top-6 -right-6 w-32 h-32 rounded-full blur-3xl opacity-60 pointer-events-none ${this.colorMap[this.color()].blur}`,
  );
  readonly skeletonColor = computed(() => this.colorMap[this.color()].skeletonColor);
}

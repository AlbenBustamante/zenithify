import { Component, input, forwardRef, signal, ChangeDetectionStrategy } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectComponent),
      multi: true,
    },
  ],
  templateUrl: './select.component.html',
})
export class SelectComponent implements ControlValueAccessor {
  label = input<string>();
  placeholder = input<string>();
  required = input(false);
  disabled = input(false);
  error = input<string>();

  private static nextId = 0;
  private uniqueId = `select-${++SelectComponent.nextId}`;

  selectId = signal(this.uniqueId);
  value = signal('');
  isDisabled = signal(false);

  private onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  get selectClasses(): string {
    const base =
      'block w-full rounded-lg border px-2.5 sm:px-3 py-2 sm:py-2.5 text-xs sm:text-sm text-text-primary transition-colors duration-200 cursor-pointer focus:outline-none';
    const state = this.error()
      ? 'border-red-400 dark:border-red-500/70 focus:border-red-500 focus:ring-2 focus:ring-red-500/30'
      : 'border-border-strong focus:border-primary-500 focus:ring-2 focus:ring-primary-500/25';
    const surface = this.isDisabled()
      ? 'bg-surface-subtle cursor-not-allowed text-text-muted'
      : 'bg-surface-card';

    return [base, surface, state].filter(Boolean).join(' ');
  }

  onSelectChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.value.set(target.value);
    this.onChange(target.value);
  }

  writeValue(value: string): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
}

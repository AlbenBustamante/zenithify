import { Component, input, output, forwardRef, signal, ChangeDetectionStrategy } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputComponent),
      multi: true,
    },
  ],
  templateUrl: './input.component.html',
})
export class InputComponent implements ControlValueAccessor {
  label = input<string>();
  type = input<'text' | 'email' | 'password' | 'number' | 'url' | 'tel' | 'date'>('text');
  placeholder = input('');
  prefix = input<string>();
  suffix = input<string>();
  hint = input<string>();
  error = input<string>();
  required = input(false);
  disabled = input(false);

  blurred = output<void>();

  private static nextId = 0;
  private uniqueId = `input-${++InputComponent.nextId}`;

  inputId = signal(this.uniqueId);
  value = signal('');
  isDisabled = signal(false);

  private onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  get inputClasses(): string {
    const base =
      'block w-full rounded-lg border px-2.5 sm:px-3 py-2 sm:py-2.5 text-xs sm:text-sm text-text-primary placeholder:text-text-muted transition-colors duration-200 focus:outline-none';
    const state = this.error()
      ? 'border-red-400 dark:border-red-500/70 focus:border-red-500 focus:ring-2 focus:ring-red-500/30'
      : 'border-border-strong focus:border-primary-500 focus:ring-2 focus:ring-primary-500/25';
    const surface = this.isDisabled()
      ? 'bg-surface-subtle cursor-not-allowed text-text-muted'
      : 'bg-surface-card';
    const padding = this.prefix() ? 'pl-7 sm:pl-8' : '';
    const paddingRight = this.suffix() ? 'pr-7 sm:pr-8' : '';

    return [base, surface, state, padding, paddingRight].filter(Boolean).join(' ');
  }

  onInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.value.set(target.value);
    this.onChange(target.value);
  }

  onBlur(): void {
    this.blurred.emit();
    this.onTouched();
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

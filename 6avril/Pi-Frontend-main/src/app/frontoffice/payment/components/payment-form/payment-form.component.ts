import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { PaymentMethodType, CardBrand, PaymentMethod } from '../../models/payment.model';

@Component({
  selector: 'app-payment-form',
  standalone: false,
  templateUrl: './payment-form.component.html',
  styleUrls: ['./payment-form.component.css']
})
export class PaymentFormComponent {
  @Input() amount: number = 0;
  @Output() paymentSubmit = new EventEmitter<PaymentMethod>();

  form: FormGroup;
  processing: boolean = false;

  paymentMethods = [
    { value: PaymentMethodType.CREDIT_CARD, label: 'Credit Card' },
    { value: PaymentMethodType.DEBIT_CARD, label: 'Debit Card' }
  ];

  cardBrands = [
    { value: CardBrand.VISA, label: 'Visa' },
    { value: CardBrand.MASTERCARD, label: 'Mastercard' },
    { value: CardBrand.AMEX, label: 'American Express' },
    { value: CardBrand.DISCOVER, label: 'Discover' }
  ];

  // Get current year for validation
  private currentYear: number = new Date().getFullYear();

  constructor(private fb: FormBuilder) {
    this.form = this.fb.group({
      cardNumber: ['', [Validators.required, Validators.minLength(16), this.maxLength16Validator]],
      expiryMonth: ['', [Validators.required, Validators.min(1), Validators.max(12)]],
      expiryYear: ['', [Validators.required, this.minYearValidator(2020)]],
      cvc: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(4)]],
      cardholderName: ['', Validators.required],
      brand: [CardBrand.VISA, Validators.required],
      type: [PaymentMethodType.CREDIT_CARD, Validators.required]
    });
  }

  // Custom validator to ensure card number is at most 16 digits (excluding spaces)
  private maxLength16Validator(control: AbstractControl): ValidationErrors | null {
    const value = control.value?.replace(/\s/g, '') || '';
    return value.length > 16 ? { maxLength: { requiredLength: 16, actualLength: value.length } } : null;
  }

  // Custom validator to ensure expiry year is >= minimum
  private minYearValidator(minYear: number): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const year = control.value;
      if (!year) return null; // required validator handles empty
      return year < minYear ? { minYear: { min: minYear, actual: year } } : null;
    };
  }

  // Custom validator to check that expiry date is not in the past
  private expiryDateValidator(group: AbstractControl): ValidationErrors | null {
    const month = group.get('expiryMonth')?.value;
    const year = group.get('expiryYear')?.value;

    if (!month || !year) {
      return null; // individual required validators will handle
    }

    const now = new Date();
    const currentMonth = now.getMonth() + 1; // 1-12
    const currentYear = now.getFullYear();

    if (year < currentYear) {
      return { expired: true };
    }
    if (year === currentYear && month < currentMonth) {
      return { expired: true };
    }

    return null;
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.processing = true;
    const value = this.form.value;

    const paymentMethod: PaymentMethod = {
      type: value.type,
      lastFour: value.cardNumber.slice(-4),
      brand: value.brand,
      expiryMonth: value.expiryMonth,
      expiryYear: value.expiryYear,
      country: 'TN'
    };

    this.paymentSubmit.emit(paymentMethod);
  }

  formatCardNumber(event: any) {
    let value = event.target.value.replace(/\D/g, '').slice(0, 16);
    value = value.replace(/(.{4})/g, '$1 ').trim();
    event.target.value = value;
  }

  resetForm() {
    this.processing = false;
    this.form.reset();
  }

  // Helper to get error messages in template
  getExpiryError(): string {
    const monthCtrl = this.form.get('expiryMonth');
    const yearCtrl = this.form.get('expiryYear');
    if (this.form.errors?.['expired']) {
      return 'Card has expired';
    }
    if (yearCtrl?.errors?.['minYear']) {
      const min = (yearCtrl.errors['minYear'] as any).min;
      return `Expiry year must be ${min} or later`;
    }
    return '';
  }
}

import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { NotificationService } from '../../frontoffice/notifications/services/notification.service';
import { NotificationType, NotificationPriority } from '../../frontoffice/payment/models/payment.model';

@Component({
  selector: 'app-admin-notifications',
  templateUrl: './admin-notifications.component.html',
  styleUrls: ['./admin-notifications.component.css']
})
export class AdminNotificationsComponent {
  notificationForm: FormGroup;
  showSuccess = false;

  NotificationType = NotificationType;
  NotificationPriority = NotificationPriority;

  // UUID validation regex
  private uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  constructor(
    private fb: FormBuilder,
    private notificationService: NotificationService
  ) {
    this.notificationForm = this.fb.group({
      targetAllUsers: [true],
      userId: ['', [this.uuidValidator]],
      title: ['', [Validators.required, Validators.maxLength(255)]],
      message: ['', [Validators.required, Validators.maxLength(1000)]],
      type: [NotificationType.ADMIN_ANNOUNCEMENT],
      priority: [NotificationPriority.MEDIUM],
      actionUrl: ['']
    }, { validators: this.userIdRequiredValidator });
  }

  // Validator to ensure userId is provided when targetAllUsers = false
  private userIdRequiredValidator(group: AbstractControl): ValidationErrors | null {
    const targetAll = group.get('targetAllUsers')?.value;
    const userId = group.get('userId')?.value;
    if (!targetAll && (!userId || userId.trim() === '')) {
      return { userIdRequired: true };
    }
    return null;
  }

  // Validator to check UUID format
  private uuidValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value) return null; // null/empty is handled by required validator (or group validator)
    return this.uuidRegex.test(value) ? null : { invalidUUID: true };
  }

  onSubmit(): void {
    if (this.notificationForm.invalid) {
      // Mark all fields as touched to show errors
      this.notificationForm.markAllAsTouched();
      return;
    }

    const formValue = this.notificationForm.value;
    const request = {
      targetAllUsers: formValue.targetAllUsers,
      userId: formValue.userId || undefined,
      title: formValue.title,
      message: formValue.message,
      type: formValue.type,
      priority: formValue.priority,
      actionUrl: formValue.actionUrl || undefined
    };

    this.notificationService.sendAdminNotification(request).subscribe({
      next: () => {
        this.showSuccess = true;
        this.notificationForm.reset({
          targetAllUsers: true,
          title: '',
          message: '',
          type: NotificationType.ADMIN_ANNOUNCEMENT,
          priority: NotificationPriority.MEDIUM,
          actionUrl: ''
        });
        setTimeout(() => this.showSuccess = false, 3000);
      },
      error: (err: any) => {
        alert('Failed to send notification: ' + (err.message || 'Unknown error'));
      }
    });
  }
}

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-notification',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      *ngIf="notificationService.notification$ | async as notification"
      class="notification"
      [class.success]="notification.type === 'success'"
      [class.error]="notification.type === 'error'"
      [class.warning]="notification.type === 'warning'"
      [class.info]="notification.type === 'info'"
      role="alert"
    >
      <span>{{ notification.message }}</span>

      <button
        type="button"
        class="close-button"
        aria-label="Dismiss notification"
        (click)="notificationService.dismiss()"
      >
        &times;
      </button>
    </div>
  `,
  styles: [`
    .notification {
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 2000;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      max-width: 420px;
      padding: 14px 18px;
      border-radius: 8px;
      color: #fff;
      font-size: 14px;
      font-weight: 500;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
    }

    .success { background: #198754; }
    .error { background: #dc3545; }
    .warning { background: #b7791f; }
    .info { background: #0d6efd; }

    .close-button {
      border: none;
      background: transparent;
      color: white;
      font-size: 22px;
      cursor: pointer;
    }
  `]
})
export class NotificationComponent {
  constructor(
    public notificationService: NotificationService
  ) {}
}
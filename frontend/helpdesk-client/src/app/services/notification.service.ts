import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface AppNotification {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  private notificationSubject =
    new BehaviorSubject<AppNotification | null>(null);

  notification$ = this.notificationSubject.asObservable();

  showSuccess(message: string): void {
    this.show('success', message);
  }

  showError(message: string): void {
    this.show('error', message);
  }

  showWarning(message: string): void {
    this.show('warning', message);
  }

  showInfo(message: string): void {
    this.show('info', message);
  }

  dismiss(): void {
    this.notificationSubject.next(null);
  }

  private show(
    type: AppNotification['type'],
    message: string
  ): void {
    this.notificationSubject.next({ type, message });
  }
}
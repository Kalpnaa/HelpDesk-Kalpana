import {
  HttpInterceptorFn,
  HttpErrorResponse
} from '@angular/common/http';

import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../auth.service';
import { ErrorMessageService } from '../error-message.service';
import { NotificationService } from '../notification.service';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const authService = inject(AuthService);
  const router = inject(Router);
  const errorMessageService = inject(ErrorMessageService);
  const notificationService = inject(NotificationService);

  const token = authService.getToken();

  const isApiRequest = req.url.startsWith(`${environment.apiUrl}/`);

  const isAuthRequest =
    req.url.endsWith('/auth/login') ||
    req.url.endsWith('/auth/register');

  let authReq = req;

  // Attach JWT token to protected API requests.
  if (token && isApiRequest && !isAuthRequest) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {

      // Handle expired or invalid authentication.
      if (error.status === 401 && isApiRequest && !isAuthRequest) {
        authService.logout();
        router.navigate(['/login']);
      }

      // Show global notifications for network and server errors.
      // Form-specific 400 errors remain with their respective forms.
      if (
        isApiRequest &&
        !isAuthRequest &&
        (error.status === 0 || error.status >= 500)
      ) {
        const message = errorMessageService.getMessage(error);
        notificationService.showError(message);
      }

      // Preserve the original error for the calling component.
      return throwError(() => error);
    })
  );
};
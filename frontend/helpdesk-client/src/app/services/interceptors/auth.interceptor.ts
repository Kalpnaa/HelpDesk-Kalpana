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

function isConfiguredApiRequest(requestUrl: string): boolean {
  try {
    const apiUrl = new URL(environment.apiUrl);
    const request = new URL(requestUrl, apiUrl);

    const basePath = apiUrl.pathname.replace(/\/+$/, '');
    const requestPath = request.pathname;

    return (
      request.origin === apiUrl.origin &&
      (
        requestPath === basePath ||
        requestPath.startsWith(`${basePath}/`)
      )
    );
  } catch {
    return false;
  }
}

function isAuthenticationRequest(requestUrl: string): boolean {
  try {
    const request = new URL(requestUrl, environment.apiUrl);

    return (
      request.pathname.replace(/\/+$/, '').endsWith('/auth/login') ||
      request.pathname.replace(/\/+$/, '').endsWith('/auth/register')
    );
  } catch {
    return false;
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const errorMessageService = inject(ErrorMessageService);
  const notificationService = inject(NotificationService);

  const token = authService.getToken();
  const isApiRequest = isConfiguredApiRequest(req.url);
  const isAuthRequest = isAuthenticationRequest(req.url);
  const isProtectedApiRequest = isApiRequest && !isAuthRequest;

  let authReq = req;

  if (token && isProtectedApiRequest) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && isProtectedApiRequest) {
        authService.logout();
        void router.navigate(['/login']);
      }

      if (
        isProtectedApiRequest &&
        (error.status === 0 || error.status >= 500)
      ) {
        notificationService.showError(
          errorMessageService.getMessage(error)
        );
      }

      return throwError(() => error);
    })
  );
};

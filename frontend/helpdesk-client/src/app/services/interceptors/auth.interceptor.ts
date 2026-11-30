
import {
  HttpInterceptorFn,
  HttpErrorResponse
} from '@angular/common/http';

import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../auth.service';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const authService = inject(AuthService);
  const router = inject(Router);

  const token = authService.getToken();

  const isApiRequest = req.url.startsWith(`${environment.apiUrl}/`);

  const isAuthRequest =
    req.url.endsWith('/auth/login') ||
    req.url.endsWith('/auth/register');

  let authReq = req;

  // Attach JWT token to protected API requests
  if (token && isApiRequest && !isAuthRequest) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  // Handle API errors
  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {

      // Handle expired or invalid authentication
      if (error.status === 401 && isApiRequest && !isAuthRequest) {

        authService.logout();

        router.navigate(['/login']);
      }

      // Pass the error to the original caller
      return throwError(() => error);
    })
  );
};

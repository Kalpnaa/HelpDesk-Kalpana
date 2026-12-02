import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { Router } from '@angular/router';

import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../auth.service';
import { ErrorMessageService } from '../error-message.service';
import { NotificationService } from '../notification.service';
import { environment } from '../../../environments/environment';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  let authService: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router>;
  let notificationService: jasmine.SpyObj<NotificationService>;

  beforeEach(() => {
    authService = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['getToken', 'logout']
    );

    router = jasmine.createSpyObj<Router>(
      'Router',
      ['navigate']
    );

    notificationService = jasmine.createSpyObj<NotificationService>(
      'NotificationService',
      ['showError']
    );

    authService.getToken.and.returnValue('test-jwt-token');

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([authInterceptor])
        ),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
        {
          provide: ErrorMessageService,
          useValue: { getMessage: () => 'Server error occurred.' }
        },
        {
          provide: NotificationService,
          useValue: notificationService
        }
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should attach the JWT token to protected API requests', () => {
    http.get(`${environment.apiUrl}/tickets`).subscribe();

    const request = httpMock.expectOne(
      `${environment.apiUrl}/tickets`
    );

    expect(request.request.headers.get('Authorization'))
      .toBe('Bearer test-jwt-token');

    request.flush([]);
  });

  it('should not attach the token to login requests', () => {
    http.post(`${environment.apiUrl}/auth/login`, {}).subscribe();

    const request = httpMock.expectOne(
      `${environment.apiUrl}/auth/login`
    );

    expect(request.request.headers.has('Authorization')).toBeFalse();

    request.flush({});
  });

  it('should logout and redirect on 401 for protected requests', () => {
    http.get(`${environment.apiUrl}/tickets`).subscribe({
      error: () => {}
    });

    const request = httpMock.expectOne(
      `${environment.apiUrl}/tickets`
    );

    request.flush(
      {},
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(authService.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('should not logout on 403', () => {
    http.get(`${environment.apiUrl}/tickets`).subscribe({
      error: () => {}
    });

    const request = httpMock.expectOne(
      `${environment.apiUrl}/tickets`
    );

    request.flush(
      {},
      { status: 403, statusText: 'Forbidden' }
    );

    expect(authService.logout).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should show a notification for server errors', () => {
    http.get(`${environment.apiUrl}/tickets`).subscribe({
      error: () => {}
    });

    const request = httpMock.expectOne(
      `${environment.apiUrl}/tickets`
    );

    request.flush(
      {},
      { status: 500, statusText: 'Server Error' }
    );

    expect(notificationService.showError)
      .toHaveBeenCalledWith('Server error occurred.');
  });

  it('should not show a global notification for 400 validation errors', () => {
    http.post(`${environment.apiUrl}/tickets`, {}).subscribe({
      error: () => {}
    });

    const request = httpMock.expectOne(
      `${environment.apiUrl}/tickets`
    );

    request.flush(
      {},
      { status: 400, statusText: 'Bad Request' }
    );

    expect(notificationService.showError).not.toHaveBeenCalled();
  });
});
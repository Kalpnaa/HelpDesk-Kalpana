
import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/auth`;

  const loginData = {
    email: 'customer@example.com',
    password: 'Password123'
  };

  const loginResponse = {
    id: 1,
    fullName: 'Test Customer',
    email: 'customer@example.com',
    role: 'Customer',
    token: 'test-jwt-token'
  };

  const registerData = {
    fullName: 'Test Customer',
    email: 'customer@example.com',
    password: 'Password123'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);

    sessionStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  // 1. Service creation
  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // 2. Login API request
  it('should send a POST request to login', () => {
    service.login(loginData).subscribe();

    const request = httpMock.expectOne(`${apiUrl}/login`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(loginData);

    request.flush(loginResponse);
  });

  // 3. JWT token storage
  it('should store JWT token after successful login', () => {
    service.login(loginData).subscribe();

    const request = httpMock.expectOne(`${apiUrl}/login`);
    request.flush(loginResponse);

    expect(service.getToken()).toBe('test-jwt-token');
  });

  // 4. User details storage
  it('should store user details after successful login', () => {
    service.login(loginData).subscribe();

    const request = httpMock.expectOne(`${apiUrl}/login`);
    request.flush(loginResponse);

    expect(service.getUser()).toEqual({
      id: 1,
      fullName: 'Test Customer',
      email: 'customer@example.com',
      role: 'Customer'
    });
  });

  // 5. Registration API request
  it('should send a POST request to register', () => {
    const registerResponse = {
      message: 'Registration successful'
    };

    service.register(registerData as any).subscribe();

    const request = httpMock.expectOne(`${apiUrl}/register`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(registerData);

    request.flush(registerResponse);
  });

  // 6. Logout and session cleanup
  it('should clear token and user details on logout', () => {
    service.saveToken('test-jwt-token');

    service.saveUser({
      id: 1,
      fullName: 'Test Customer',
      email: 'customer@example.com',
      role: 'Customer'
    });

    service.logout();

    expect(service.getToken()).toBeNull();
    expect(service.getUser()).toBeNull();
  });

  // 7. Logged-in state when token exists
  it('should return true when a token exists', () => {
    service.saveToken('test-jwt-token');

    expect(service.isLoggedIn()).toBeTrue();
  });

  // 8. Logged-out state when token is missing
  it('should return false when a token does not exist', () => {
    expect(service.isLoggedIn()).toBeFalse();
  });
});

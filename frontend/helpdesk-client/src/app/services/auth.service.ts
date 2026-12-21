import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  RegisterRequest,
  RegisterResponse,
  LoginRequest,
  LoginResponse,
  UserProfile,
  UserData
} from '../models/auth.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly apiUrl = `${environment.apiUrl}/auth`;
  private readonly tokenKey = 'token';
  private readonly userKey = 'currentUser';

  constructor(private http: HttpClient) {}

  register(data: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(
      `${this.apiUrl}/register`,
      data
    );
  }

  login(data: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      data
    ).pipe(
      tap(response => {
        this.saveToken(response.token);

        this.saveUser({
          id: response.id,
          fullName: response.fullName,
          email: response.email,
          role: response.role
        });
      })
    );
  }

  saveToken(token: string): void {
    if (typeof token !== 'string' || !token.trim()) {
      this.removeToken();
      return;
    }

    sessionStorage.setItem(this.tokenKey, token);
  }

  getToken(): string | null {
    const token = sessionStorage.getItem(this.tokenKey);
    return token?.trim() ? token : null;
  }

  removeToken(): void {
    sessionStorage.removeItem(this.tokenKey);
  }

  isLoggedIn(): boolean {
    return this.getToken() !== null;
  }

  logout(): void {
    this.removeToken();
    sessionStorage.removeItem(this.userKey);
  }

  getCurrentUser(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.apiUrl}/me`);
  }

  saveUser(user: UserData): void {
    sessionStorage.setItem(this.userKey, JSON.stringify(user));
  }

  getUser(): UserData | null {
    const storedUser = sessionStorage.getItem(this.userKey);

    if (!storedUser) {
      return null;
    }

    try {
      const user: unknown = JSON.parse(storedUser);

      if (
        typeof user !== 'object' ||
        user === null ||
        !('id' in user) ||
        !('fullName' in user) ||
        !('email' in user) ||
        !('role' in user) ||
        typeof user.id !== 'number' ||
        typeof user.fullName !== 'string' ||
        typeof user.email !== 'string' ||
        typeof user.role !== 'string' ||
        !user.role.trim()
      ) {
        sessionStorage.removeItem(this.userKey);
        return null;
      }

      return user as UserData;
    } catch {
      sessionStorage.removeItem(this.userKey);
      return null;
    }
  }

  getUserRole(): string | null {
    return this.getUser()?.role ?? null;
  }
}

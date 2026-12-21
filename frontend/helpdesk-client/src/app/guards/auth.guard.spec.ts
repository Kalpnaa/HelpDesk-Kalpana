import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';

import { authGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('authGuard', () => {
  let authService: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    authService = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['isLoggedIn']
    );

    router = jasmine.createSpyObj<Router>(
      'Router',
      ['createUrlTree']
    );

    router.createUrlTree.and.returnValue({} as UrlTree);

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router }
      ]
    });
  });

  function executeGuard() {
    return TestBed.runInInjectionContext(
      () => authGuard({} as any, {} as any)
    );
  }

  it('should allow authenticated users', () => {
    authService.isLoggedIn.and.returnValue(true);

    expect(executeGuard()).toBeTrue();
  });

  it('should redirect unauthenticated users to login', () => {
    authService.isLoggedIn.and.returnValue(false);

    executeGuard();

    expect(router.createUrlTree).toHaveBeenCalledWith(['/login']);
  });
});

import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';

import { roleGuard } from './role.guard';
import { AuthService } from '../services/auth.service';

describe('roleGuard', () => {
  let authService: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    authService = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['getUserRole']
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

  function executeGuard(roles: string[]) {
    return TestBed.runInInjectionContext(
      () => roleGuard(roles)({} as any, {} as any)
    );
  }

  it('should allow a user with an allowed role', () => {
    authService.getUserRole.and.returnValue('Admin');

    expect(executeGuard(['Admin'])).toBeTrue();
  });

  it('should deny a user with a different role', () => {
    authService.getUserRole.and.returnValue('Customer');

    executeGuard(['Admin']);

    expect(router.createUrlTree).toHaveBeenCalledWith(['/unauthorized']);
  });

  it('should deny users with no stored role', () => {
    authService.getUserRole.and.returnValue(null);

    executeGuard(['Admin']);

    expect(router.createUrlTree).toHaveBeenCalledWith(['/unauthorized']);
  });
});

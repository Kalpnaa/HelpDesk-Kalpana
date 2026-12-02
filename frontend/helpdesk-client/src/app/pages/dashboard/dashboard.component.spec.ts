
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { DashboardComponent } from './dashboard.component';
import { AuthService } from '../../services/auth.service';
import { UserProfile } from '../../models/auth.model';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;

  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;

  const mockProfile = {
    id: '1',
    fullName: 'Test User',
    email: 'test@example.com',
    role: 'Customer'
  } as UserProfile;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['getCurrentUser', 'logout']
    );

    authServiceSpy.getCurrentUser.and.returnValue(of(mockProfile));

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // Component creation

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Initialization

  it('should call getCurrentUser during initialization', () => {
    expect(authServiceSpy.getCurrentUser).toHaveBeenCalled();
  });

  it('should initialize profile as null before loading user data', () => {
    const newFixture = TestBed.createComponent(DashboardComponent);
    const newComponent = newFixture.componentInstance;

    expect(newComponent.profile).toBeNull();
  });

  // Profile loading

  it('should load the current user profile successfully', () => {
    expect(component.profile).toEqual(mockProfile);
  });

  it('should update the profile when the API returns user data', () => {
    const anotherProfile = {
      ...mockProfile,
      fullName: 'Another User',
      email: 'another@example.com'
    } as UserProfile;

    authServiceSpy.getCurrentUser.and.returnValue(of(anotherProfile));

    component.ngOnInit();

    expect(component.profile).toEqual(anotherProfile);
  });

  it('should keep the profile null when the API request fails', () => {
    authServiceSpy.getCurrentUser.and.returnValue(
      throwError(() => new Error('Profile loading failed'))
    );

    const newFixture = TestBed.createComponent(DashboardComponent);
    const newComponent = newFixture.componentInstance;

    newFixture.detectChanges();

    expect(newComponent.profile).toBeNull();
  });

  // Automatic logout on API failure

  it('should automatically log out when loading the profile fails', () => {
    authServiceSpy.getCurrentUser.and.returnValue(
      throwError(() => new Error('Unauthorized'))
    );

    const newFixture = TestBed.createComponent(DashboardComponent);

    newFixture.detectChanges();

    expect(authServiceSpy.logout).toHaveBeenCalled();
  });

  it('should navigate to login when profile loading fails', () => {
    const navigateSpy = spyOn(router, 'navigate');

    authServiceSpy.getCurrentUser.and.returnValue(
      throwError(() => new Error('Unauthorized'))
    );

    const newFixture = TestBed.createComponent(DashboardComponent);

    newFixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  // Manual logout

  it('should call AuthService logout when logout is called', () => {
    component.logout();

    expect(authServiceSpy.logout).toHaveBeenCalled();
  });

  it('should navigate to login when logout is called', () => {
    const navigateSpy = spyOn(router, 'navigate');

    component.logout();

    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  it('should call logout before navigating to login', () => {
    const callOrder: string[] = [];

    authServiceSpy.logout.and.callFake(() => {
      callOrder.push('logout');
    });

    spyOn(router, 'navigate').and.callFake(async () => {
      callOrder.push('navigate');
      return true;
    });

    component.logout();

    expect(callOrder).toEqual(['logout', 'navigate']);
  });
});

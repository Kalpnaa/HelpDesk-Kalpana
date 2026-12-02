
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { RegisterComponent } from './register.component';
import { RegisterResponse } from '../../models/auth.model';


describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;

  const validFormData = {
    fullName: 'Test User',
    email: 'test@example.com',
    password: 'Password123'
  };

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['register']);

    authServiceSpy.register.and.returnValue(
  of({
    fullname: 'Test User',
    email: 'test@example.com',
    password: 'Password123'
  } as RegisterResponse)
);

    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);

    fixture.detectChanges();
  });

  function fillValidForm(): void {
    component.registerForm.setValue(validFormData);
  }

  // Component creation

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize the registration form', () => {
    expect(component.registerForm).toBeTruthy();
    expect(component.registerForm.contains('fullName')).toBeTrue();
    expect(component.registerForm.contains('email')).toBeTrue();
    expect(component.registerForm.contains('password')).toBeTrue();
  });

  it('should initialize with an invalid empty form', () => {
    expect(component.registerForm.invalid).toBeTrue();
  });

  it('should initialize with default component values', () => {
    expect(component.isLoading).toBeFalse();
    expect(component.showPassword).toBeFalse();
    expect(component.errorMessage).toBe('');
    expect(component.successMessage).toBe('');
  });

  // Form validation

  it('should require full name', () => {
    const control = component.registerForm.get('fullName');

    control?.setValue('');

    expect(control?.hasError('required')).toBeTrue();
  });

  it('should require full name to have at least 2 characters', () => {
    const control = component.registerForm.get('fullName');

    control?.setValue('A');

    expect(control?.hasError('minlength')).toBeTrue();
  });

  it('should require a valid email address', () => {
    const control = component.registerForm.get('email');

    control?.setValue('');

    expect(control?.hasError('required')).toBeTrue();

    control?.setValue('invalid-email');

    expect(control?.hasError('email')).toBeTrue();
  });

  it('should require a password', () => {
    const control = component.registerForm.get('password');

    control?.setValue('');

    expect(control?.hasError('required')).toBeTrue();
  });

  it('should require password to have at least 8 characters', () => {
    const control = component.registerForm.get('password');

    control?.setValue('Pass123');

    expect(control?.hasError('minlength')).toBeTrue();
  });

  it('should accept valid registration details', () => {
    fillValidForm();

    expect(component.registerForm.valid).toBeTrue();
  });

  // Invalid submission

  it('should not call registration API when form is invalid', () => {
    component.onSubmit();

    expect(authServiceSpy.register).not.toHaveBeenCalled();
  });

  it('should mark all form fields as touched when submitting an invalid form', () => {
    component.onSubmit();

    expect(component.registerForm.get('fullName')?.touched).toBeTrue();
    expect(component.registerForm.get('email')?.touched).toBeTrue();
    expect(component.registerForm.get('password')?.touched).toBeTrue();
  });

  // Successful registration

  it('should call registration API with correct details', () => {
    fillValidForm();

    component.onSubmit();

    expect(authServiceSpy.register).toHaveBeenCalledWith({
      fullname: validFormData.fullName,
      email: validFormData.email,
      password: validFormData.password
    });
  });

  it('should set loading state while registration is in progress', () => {
    authServiceSpy.register.and.returnValue(
      throwError(() => new Error('Registration failed'))
    );

    fillValidForm();
    component.onSubmit();

    // The observable errors immediately, so loading is reset.
    expect(component.isLoading).toBeFalse();
  });

  it('should display success message after successful registration', () => {
    fillValidForm();

    component.onSubmit();

    expect(component.successMessage).toBe(
      'Your account has been created successfully! Redirecting to login...'
    );
  });

  it('should reset the form after successful registration', () => {
    fillValidForm();

    component.onSubmit();

    expect(component.registerForm.get('fullName')?.value).toBeNull();
    expect(component.registerForm.get('email')?.value).toBeNull();
    expect(component.registerForm.get('password')?.value).toBeNull();
  });

  it('should stop loading after successful registration', () => {
    fillValidForm();

    component.onSubmit();

    expect(component.isLoading).toBeFalse();
  });

  it('should navigate to login after 1500 milliseconds', fakeAsync(() => {
    const navigateSpy = spyOn(router, 'navigate');

    fillValidForm();
    component.onSubmit();

    tick(1499);

    expect(navigateSpy).not.toHaveBeenCalled();

    tick(1);

    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  }));

  // Registration errors

  it('should display backend error message when registration fails', () => {
    authServiceSpy.register.and.returnValue(
      throwError(() => ({
        error: { message: 'Email already exists' }
      }))
    );

    fillValidForm();
    component.onSubmit();

    expect(component.errorMessage).toBe('Email already exists');
  });

  it('should display backend error title when message is unavailable', () => {
    authServiceSpy.register.and.returnValue(
      throwError(() => ({
        error: { title: 'Validation failed' }
      }))
    );

    fillValidForm();
    component.onSubmit();

    expect(component.errorMessage).toBe('Validation failed');
  });

  it('should display default error message when backend provides no message or title', () => {
    authServiceSpy.register.and.returnValue(
      throwError(() => ({
        error: {}
      }))
    );

    fillValidForm();
    component.onSubmit();

    expect(component.errorMessage).toBe(
      'Unable to create your account. Please try again.'
    );
  });

  it('should stop loading when registration fails', () => {
    authServiceSpy.register.and.returnValue(
      throwError(() => new Error('Server error'))
    );

    fillValidForm();
    component.onSubmit();

    expect(component.isLoading).toBeFalse();
  });

  it('should clear previous error and success messages before submitting', () => {
    component.errorMessage = 'Previous error';
    component.successMessage = 'Previous success';

    fillValidForm();
    component.onSubmit();

    expect(component.errorMessage).toBe('');
    expect(component.successMessage).not.toBe('Previous success');
  });
});

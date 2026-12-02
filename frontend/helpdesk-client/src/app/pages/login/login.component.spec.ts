
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthService } from '../../services/auth.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;

  let authServiceMock: jasmine.SpyObj<AuthService>;
 

  beforeEach(async () => {
    authServiceMock = jasmine.createSpyObj('AuthService', ['login']);

    

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
  provideRouter([]),
  { provide: AuthService, useValue: authServiceMock },

]
    }).compileComponents();

    const router = TestBed.inject(Router);
spyOn(router, 'navigate');

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize the login form as invalid', () => {
    expect(component.loginForm).toBeTruthy();
    expect(component.loginForm.invalid).toBeTrue();
  });

  it('should mark the form as invalid when email and password are empty', () => {
    component.loginForm.setValue({
      email: '',
      password: ''
    });

    expect(component.loginForm.invalid).toBeTrue();
  });

  it('should reject an invalid email format', () => {
    component.loginForm.setValue({
      email: 'invalid-email',
      password: 'password123'
    });

    expect(component.loginForm.invalid).toBeTrue();
  });

  it('should accept valid email and password', () => {
    component.loginForm.setValue({
      email: 'customer@example.com',
      password: 'password123'
    });

    expect(component.loginForm.valid).toBeTrue();
  });

  it('should not call AuthService when the form is invalid', () => {
    component.loginForm.setValue({
      email: '',
      password: ''
    });

    component.onSubmit();

    expect(authServiceMock.login).not.toHaveBeenCalled();
    expect(component.loginForm.touched).toBeTrue();
  });
});

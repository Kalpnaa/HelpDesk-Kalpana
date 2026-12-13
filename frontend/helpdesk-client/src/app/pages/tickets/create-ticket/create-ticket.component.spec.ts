
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';

import { CreateTicketComponent } from './create-ticket.component';
import { TicketService } from '../../../services/ticket.service';

describe('CreateTicketComponent', () => {
  let component: CreateTicketComponent;
  let fixture: ComponentFixture<CreateTicketComponent>;
  let ticketServiceSpy: jasmine.SpyObj<TicketService>;

  const mockCategories = [
    {
      id: 1,
      name: 'Technical',
      description: 'Technical issues'
    },
    {
      id: 2,
      name: 'Network',
      description: 'Network-related issues'
    }
  ];

  const validFormData = {
    title: 'Login problem',
    description: 'Unable to login to my account.',
    categoryId: 1,
    priority: 'Medium'
  };

  beforeEach(async () => {
    ticketServiceSpy = jasmine.createSpyObj<TicketService>(
      'TicketService',
      ['getCategories', 'createTicket']
    );

    ticketServiceSpy.getCategories.and.returnValue(of(mockCategories));
    ticketServiceSpy.createTicket.and.returnValue(
      of({ ticketNumber: 'TKT-001' } as any)
    );

    await TestBed.configureTestingModule({
      imports: [CreateTicketComponent],
      providers: [
        provideRouter([]),
        { provide: TicketService, useValue: ticketServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CreateTicketComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  // Component creation

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Form initialization

  it('should initialize the ticket form', () => {
    expect(component.ticketForm).toBeTruthy();
  });

  it('should initialize the form with empty fields and Medium priority', () => {
    expect(component.ticketForm.value).toEqual({
      title: '',
      description: '',
      categoryId: '',
      priority: 'Medium'
    });
  });

  it('should initialize all form controls', () => {
    expect(component.ticketForm.get('title')).toBeTruthy();
    expect(component.ticketForm.get('description')).toBeTruthy();
    expect(component.ticketForm.get('categoryId')).toBeTruthy();
    expect(component.ticketForm.get('priority')).toBeTruthy();
  });

  it('should initialize the available priorities', () => {
    expect(component.priorities).toEqual([
      'Low',
      'Medium',
      'High',
      'Critical'
    ]);
  });

  // Category loading

  it('should load categories during initialization', () => {
    expect(ticketServiceSpy.getCategories).toHaveBeenCalled();
    expect(component.categories).toEqual(mockCategories);
  });

  it('should set loading to false after categories load successfully', () => {
    expect(component.loading).toBeFalse();
  });

  it('should set loading to true while waiting for categories', () => {
    ticketServiceSpy.getCategories.and.returnValue(
      new Observable<any[]>(() => {})
    );

    component.loadCategories();

    expect(component.loading).toBeTrue();
  });

  it('should display an error when category loading fails', () => {
    ticketServiceSpy.getCategories.and.returnValue(
      throwError(() => new Error('Category loading failed'))
    );

    component.loadCategories();

    expect(component.errorMessage).toBe('Unable to load categories.');
    expect(component.loading).toBeFalse();
  });

  // Form validation

  it('should mark the form invalid when all fields are empty', () => {
    component.ticketForm.reset({
      title: '',
      description: '',
      categoryId: '',
      priority: ''
    });

    expect(component.ticketForm.invalid).toBeTrue();
  });

  it('should require a ticket title', () => {
    const control = component.ticketForm.get('title');

    control?.setValue('');

    expect(control?.hasError('required')).toBeTrue();
  });

  it('should reject a title shorter than 5 characters', () => {
    const control = component.ticketForm.get('title');

    control?.setValue('Help');

    expect(control?.hasError('minlength')).toBeTrue();
  });

  it('should accept a title with exactly 5 characters', () => {
    const control = component.ticketForm.get('title');

    control?.setValue('Hello');

    expect(control?.valid).toBeTrue();
  });

  it('should reject a title longer than 150 characters', () => {
    const control = component.ticketForm.get('title');

    control?.setValue('A'.repeat(151));

    expect(control?.hasError('maxlength')).toBeTrue();
  });

  it('should accept a title with exactly 150 characters', () => {
    const control = component.ticketForm.get('title');

    control?.setValue('A'.repeat(150));

    expect(control?.valid).toBeTrue();
  });

  it('should require a description', () => {
    const control = component.ticketForm.get('description');

    control?.setValue('');

    expect(control?.hasError('required')).toBeTrue();
  });

  it('should reject a description shorter than 10 characters', () => {
    const control = component.ticketForm.get('description');

    control?.setValue('Too short');

    expect(control?.hasError('minlength')).toBeTrue();
  });

  it('should accept a description with exactly 10 characters', () => {
    const control = component.ticketForm.get('description');

    control?.setValue('1234567890');

    expect(control?.valid).toBeTrue();
  });

  it('should reject a description longer than 2000 characters', () => {
    const control = component.ticketForm.get('description');

    control?.setValue('A'.repeat(2001));

    expect(control?.hasError('maxlength')).toBeTrue();
  });

  it('should accept a description with exactly 2000 characters', () => {
    const control = component.ticketForm.get('description');

    control?.setValue('A'.repeat(2000));

    expect(control?.valid).toBeTrue();
  });

  it('should require a category', () => {
    const control = component.ticketForm.get('categoryId');

    control?.setValue('');

    expect(control?.hasError('required')).toBeTrue();
  });

  it('should require a priority', () => {
    const control = component.ticketForm.get('priority');

    control?.setValue('');

    expect(control?.hasError('required')).toBeTrue();
  });

  it('should consider the form valid when all fields contain valid values', () => {
    component.ticketForm.setValue(validFormData);

    expect(component.ticketForm.valid).toBeTrue();
  });

  // Invalid form submission

  it('should not call createTicket when the form is invalid', () => {
    component.ticketForm.reset();

    component.onSubmit();

    expect(ticketServiceSpy.createTicket).not.toHaveBeenCalled();
  });

  it('should mark all form controls as touched when submitting an invalid form', () => {
    component.ticketForm.reset();

    component.onSubmit();

    expect(component.ticketForm.get('title')?.touched).toBeTrue();
    expect(component.ticketForm.get('description')?.touched).toBeTrue();
    expect(component.ticketForm.get('categoryId')?.touched).toBeTrue();
    expect(component.ticketForm.get('priority')?.touched).toBeTrue();
  });

  // Successful ticket creation

  it('should call createTicket with the form values', () => {
    component.ticketForm.setValue(validFormData);

    component.onSubmit();

    expect(ticketServiceSpy.createTicket)
      .toHaveBeenCalledWith(validFormData);
  });

  it('should display a success message after ticket creation', () => {
    component.ticketForm.setValue(validFormData);

    component.onSubmit();

   expect(component.successMessage).toBe(
  'Ticket TKT-001 and its attachments were submitted successfully!'
);
  });

  it('should reset the form after successful ticket creation', () => {
    component.ticketForm.setValue(validFormData);

    component.onSubmit();

    expect(component.ticketForm.value).toEqual({
      title: '',
      description: '',
      categoryId: '',
      priority: 'Medium'
    });
  });

  it('should set submitting to false after successful creation', () => {
    component.ticketForm.setValue(validFormData);

    component.onSubmit();

    expect(component.submitting).toBeFalse();
  });

  it('should clear previous messages before submitting', () => {
    component.ticketForm.setValue(validFormData);
    component.errorMessage = 'Previous error';
    component.successMessage = 'Previous success';
    component.backendValidationErrors = ['Old validation error'];

    component.onSubmit();

    expect(component.errorMessage).toBe('');
    expect(component.backendValidationErrors).toEqual([]);
  });

  it('should set submitting to true while waiting for the API response', () => {
    ticketServiceSpy.createTicket.and.returnValue(
      new Observable<any>(() => {})
    );

    component.ticketForm.setValue(validFormData);

    component.onSubmit();

    expect(component.submitting).toBeTrue();
  });

  // Backend validation errors - HTTP 400

  it('should display backend validation errors for HTTP 400', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        errors: {
          Title: ['Title is required'],
          Description: ['Description is too short']
        }
      }
    });

    component.ticketForm.setValue(validFormData);
    ticketServiceSpy.createTicket.and.returnValue(
      throwError(() => error)
    );

    component.onSubmit();

    expect(component.errorMessage)
      .toBe('Please correct the following errors:');

    expect(component.backendValidationErrors).toEqual([
      'Title: Title is required',
      'Description: Description is too short'
    ]);
  });

  it('should handle a single backend validation message', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        errors: {
          Title: 'Title is invalid'
        }
      }
    });

    component.ticketForm.setValue(validFormData);
    ticketServiceSpy.createTicket.and.returnValue(
      throwError(() => error)
    );

    component.onSubmit();

    expect(component.backendValidationErrors)
      .toEqual(['Title: Title is invalid']);
  });

  it('should use the backend detail message when HTTP 400 has no validation errors', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        detail: 'Invalid ticket information'
      }
    });

    component.ticketForm.setValue(validFormData);
    ticketServiceSpy.createTicket.and.returnValue(
      throwError(() => error)
    );

    component.onSubmit();

    expect(component.errorMessage)
      .toBe('Invalid ticket information');
  });

  it('should use the backend title when HTTP 400 has no detail', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        title: 'Bad request'
      }
    });

    component.ticketForm.setValue(validFormData);
    ticketServiceSpy.createTicket.and.returnValue(
      throwError(() => error)
    );

    component.onSubmit();

    expect(component.errorMessage).toBe('Bad request');
  });

  it('should use a default message when HTTP 400 has no backend message', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {}
    });

    component.ticketForm.setValue(validFormData);
    ticketServiceSpy.createTicket.and.returnValue(
      throwError(() => error)
    );

    component.onSubmit();

    expect(component.errorMessage)
      .toBe('The submitted ticket details are invalid.');
  });

  // Authentication and authorization errors

  it('should display a session-expired message for HTTP 401', () => {
    const error = new HttpErrorResponse({
      status: 401,
      error: {}
    });

    component.ticketForm.setValue(validFormData);
    ticketServiceSpy.createTicket.and.returnValue(
      throwError(() => error)
    );

    component.onSubmit();

    expect(component.errorMessage)
      .toBe('Your session has expired. Please log in again.');
  });

  it('should display a permission error for HTTP 403', () => {
    const error = new HttpErrorResponse({
      status: 403,
      error: {}
    });

    component.ticketForm.setValue(validFormData);
    ticketServiceSpy.createTicket.and.returnValue(
      throwError(() => error)
    );

    component.onSubmit();

    expect(component.errorMessage)
      .toBe('You do not have permission to create a ticket.');
  });

  // Other server errors

  it('should display the backend detail for other HTTP errors', () => {
    const error = new HttpErrorResponse({
      status: 500,
      error: {
        detail: 'Internal server error'
      }
    });

    component.ticketForm.setValue(validFormData);
    ticketServiceSpy.createTicket.and.returnValue(
      throwError(() => error)
    );

    component.onSubmit();

    expect(component.errorMessage).toBe('Internal server error');
  });

  it('should display a default message when other HTTP errors have no detail', () => {
    const error = new HttpErrorResponse({
      status: 500,
      error: {}
    });

    component.ticketForm.setValue(validFormData);
    ticketServiceSpy.createTicket.and.returnValue(
      throwError(() => error)
    );

    component.onSubmit();

    expect(component.errorMessage)
      .toBe('Unable to create ticket. Please try again.');
  });

  // Submission error state

  it('should set submitting to false after a failed submission', () => {
    component.ticketForm.setValue(validFormData);

    ticketServiceSpy.createTicket.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    component.onSubmit();

    expect(component.submitting).toBeFalse();
  });

  it('should preserve form values after a failed submission', () => {
    component.ticketForm.setValue(validFormData);

    ticketServiceSpy.createTicket.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    component.onSubmit();

    expect(component.ticketForm.value).toEqual(validFormData);
  });
});

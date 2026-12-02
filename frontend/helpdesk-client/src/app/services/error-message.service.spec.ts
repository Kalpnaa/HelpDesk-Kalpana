import { HttpErrorResponse } from '@angular/common/http';
import { ErrorMessageService } from './error-message.service';

describe('ErrorMessageService', () => {
  let service: ErrorMessageService;

  beforeEach(() => {
    service = new ErrorMessageService();
  });

  it('should return a network error message for status 0', () => {
    const error = new HttpErrorResponse({ status: 0 });

    expect(service.getMessage(error))
      .toContain('Unable to connect');
  });

  it('should return a permission message for 403', () => {
    const error = new HttpErrorResponse({ status: 403 });

    expect(service.getMessage(error))
      .toContain('permission');
  });

  it('should return a server error message for 500', () => {
    const error = new HttpErrorResponse({ status: 500 });

    expect(service.getMessage(error))
      .toContain('server');
  });

  it('should extract a validation message from a 400 response', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        errors: {
          Title: ['Title is required.']
        }
      }
    });

    expect(service.getMessage(error))
      .toBe('Title is required.');
  });

  it('should use the backend detail for a 409 response', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: {
        detail: 'A category with this name already exists.'
      }
    });

    expect(service.getMessage(error))
      .toBe('A category with this name already exists.');
  });
});
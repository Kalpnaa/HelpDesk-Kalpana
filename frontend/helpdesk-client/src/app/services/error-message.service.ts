import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class ErrorMessageService {

  getMessage(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'Unable to connect to the server. Please check your internet connection.';
    }

    const response = error.error;

    if (error.status === 400) {
      const validationMessage = this.getValidationMessage(
        response?.errors
      );

      return validationMessage ||
        response?.detail ||
        response?.title ||
        'Please check the information you entered.';
    }

    if (error.status === 401) {
      return 'Your session has expired. Please log in again.';
    }

    if (error.status === 403) {
      return 'You do not have permission to perform this action.';
    }

    if (error.status === 404) {
      return 'The requested resource could not be found.';
    }

    if (error.status === 409) {
      return response?.detail ||
        response?.title ||
        'This operation conflicts with existing information.';
    }

    if (error.status >= 500) {
      return 'Something went wrong on the server. Please try again later.';
    }

    return 'An unexpected error occurred. Please try again.';
  }

  private getValidationMessage(
    errors: Record<string, string[]> | undefined
  ): string | null {
    if (!errors) {
      return null;
    }

    for (const messages of Object.values(errors)) {
      if (messages.length > 0) {
        return messages[0];
      }
    }

    return null;
  }
}
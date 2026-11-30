
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';
import { Router } from '@angular/router';

import { TicketService } from '../../../services/ticket.service';
import {
  Category,
  TicketPriority
} from '../../../models/ticket.model';

@Component({
  selector: 'app-create-ticket',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create-ticket.component.html',
  styleUrl: './create-ticket.component.scss'
})
export class CreateTicketComponent implements OnInit {

  ticketForm: FormGroup;
  categories: Category[] = [];

  priorities: TicketPriority[] = [
    'Low',
    'Medium',
    'High',
    'Critical'
  ];

  loading = false;
  submitting = false;
  successMessage = '';
  errorMessage = '';

  // Stores validation errors returned by the backend
  backendValidationErrors: string[] = [];

  constructor(
    private fb: FormBuilder,
    private ticketService: TicketService,
    private router: Router
  ) {
    this.ticketForm = this.fb.group({
      title: ['', [
        Validators.required,
        Validators.minLength(5),
        Validators.maxLength(150)
      ]],
      description: ['', [
        Validators.required,
        Validators.minLength(10),
        Validators.maxLength(2000)
      ]],
      categoryId: ['', Validators.required],
      priority: ['Medium', Validators.required]
    });
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.loading = true;

    this.ticketService.getCategories().subscribe({
      next: (response) => {
        this.categories = response;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load categories.';
        this.loading = false;
      }
    });
  }

  onSubmit(): void {
    if (this.ticketForm.invalid) {
      this.ticketForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.successMessage = '';
    this.errorMessage = '';
    this.backendValidationErrors = [];

    this.ticketService.createTicket(this.ticketForm.value).subscribe({
      next: (response) => {
        this.successMessage =
          `Ticket ${response.ticketNumber} created successfully!`;

        this.submitting = false;

        this.ticketForm.reset({
          title: '',
          description: '',
          categoryId: '',
          priority: 'Medium'
        });
      },
      error: (error: HttpErrorResponse) => {
        this.handleSubmitError(error);
        this.submitting = false;
      }
    });
  }

  // Extract and display backend validation errors
  private handleSubmitError(error: HttpErrorResponse): void {

    if (error.status === 400) {
      const validationErrors = error.error?.errors;

      if (validationErrors && typeof validationErrors === 'object') {
        this.backendValidationErrors = Object.entries(validationErrors)
          .flatMap(([field, messages]) => {
            const messageList = Array.isArray(messages)
              ? messages
              : [messages];

            return messageList.map(
              message => `${field}: ${message}`
            );
          });
      }

      if (this.backendValidationErrors.length > 0) {
        this.errorMessage = 'Please correct the following errors:';
        return;
      }

      this.errorMessage =
        error.error?.detail ||
        error.error?.title ||
        'The submitted ticket details are invalid.';

      return;
    }

    if (error.status === 401) {
      this.errorMessage = 'Your session has expired. Please log in again.';
      return;
    }

    if (error.status === 403) {
      this.errorMessage = 'You do not have permission to create a ticket.';
      return;
    }

    this.errorMessage =
      error.error?.detail ||
      'Unable to create ticket. Please try again.';
  }
}

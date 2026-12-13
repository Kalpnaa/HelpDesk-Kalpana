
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
  backendValidationErrors: string[] = [];

  selectedFiles: File[] = [];

  // Keeps the created ticket ID if its attachment upload fails.
  createdTicketId: number | null = null;
  createdTicketNumber = '';

  private readonly allowedExtensions = [
    '.pdf', '.png', '.jpg', '.jpeg', '.txt', '.docx'
  ];

  private readonly maxFileSize = 10 * 1024 * 1024;
  private readonly maxFiles = 5;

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
      next: response => {
        this.categories = response;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load categories.';
        this.loading = false;
      }
    });
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);

    this.errorMessage = '';

    if (files.length > this.maxFiles) {
      this.errorMessage = 'You can select a maximum of 5 files.';
      input.value = '';
      return;
    }

    for (const file of files) {
      const extension =
        file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

      if (!this.allowedExtensions.includes(extension)) {
        this.errorMessage =
          `File type not supported: ${file.name}`;
        input.value = '';
        return;
      }

      if (file.size <= 0 || file.size > this.maxFileSize) {
        this.errorMessage =
          `Each file must be between 1 byte and 10 MB: ${file.name}`;
        input.value = '';
        return;
      }
    }

    this.selectedFiles = files;
  }

  removeFile(index: number): void {
    this.selectedFiles = this.selectedFiles.filter(
      (_, fileIndex) => fileIndex !== index
    );
  }

  onSubmit(): void {
    this.successMessage = '';
    this.errorMessage = '';
    this.backendValidationErrors = [];

    // If the ticket was already created, retry only the upload.
    if (this.createdTicketId !== null) {
      this.uploadSelectedFiles();
      return;
    }

    if (this.ticketForm.invalid) {
      this.ticketForm.markAllAsTouched();
      return;
    }

    this.submitting = true;

    this.ticketService.createTicket(this.ticketForm.value).subscribe({
      next: response => {
        this.createdTicketId = response.id;
        this.createdTicketNumber = response.ticketNumber;

        if (this.selectedFiles.length > 0) {
          this.uploadSelectedFiles();
        } else {
          this.finishSuccessfully();
        }
      },
      error: (error: HttpErrorResponse) => {
        this.handleSubmitError(error);
        this.submitting = false;
      }
    });
  }

  private uploadSelectedFiles(): void {
    if (this.createdTicketId === null) {
      this.submitting = false;
      return;
    }

    if (this.selectedFiles.length === 0) {
      this.finishSuccessfully();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';

    this.ticketService.uploadAttachments(
      this.createdTicketId,
      this.selectedFiles
    ).subscribe({
      next: () => {
        this.finishSuccessfully();
      },
      error: (error: HttpErrorResponse) => {
        this.submitting = false;

        this.errorMessage =
          error.error?.message ||
          'Your ticket was created, but the attachments could not be uploaded. You can retry the upload.';
      }
    });
  }

  private finishSuccessfully(): void {
    this.successMessage =
      `Ticket ${this.createdTicketNumber} and its attachments were submitted successfully!`;

    this.submitting = false;
    this.createdTicketId = null;
    this.createdTicketNumber = '';
    this.selectedFiles = [];

    this.ticketForm.reset({
      title: '',
      description: '',
      categoryId: '',
      priority: 'Medium'
    });
  }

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
      this.errorMessage =
        'Your session has expired. Please log in again.';
      return;
    }

    if (error.status === 403) {
      this.errorMessage =
        'You do not have permission to create a ticket.';
      return;
    }

    this.errorMessage =
      error.error?.detail ||
      'Unable to create ticket. Please try again.';
  }
}

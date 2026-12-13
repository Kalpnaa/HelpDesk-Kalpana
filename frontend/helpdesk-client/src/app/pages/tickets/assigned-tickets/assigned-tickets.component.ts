
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { TicketService } from '../../../services/ticket.service';
import {
  TicketResponse,
  TicketStatus,
  TicketAttachment
} from '../../../models/ticket.model';

import { TicketChatComponent } from '../../../shared/ticket-chat/ticket-chat.component';

@Component({
  selector: 'app-assigned-tickets',
  standalone: true,
  imports: [CommonModule, TicketChatComponent],
  templateUrl: './assigned-tickets.component.html',
  styleUrl: './assigned-tickets.component.scss',
})
export class AssignedTicketsComponent implements OnInit {

  tickets: TicketResponse[] = [];
  loading = false;
  errorMessage = '';

  updatingTicketIds = new Set<number>();

  // Chat
  selectedTicketId: number | null = null;

  // Attachments
  expandedTicketId: number | null = null;

  attachmentsByTicket: Record<number, TicketAttachment[]> = {};

  loadedAttachmentTicketIds = new Set<number>();
  loadingAttachmentTicketIds = new Set<number>();
  downloadingAttachmentIds = new Set<number>();

  attachmentErrors: Record<number, string> = {};

  constructor(private ticketService: TicketService) {}

  ngOnInit(): void {
    this.loadAssignedTickets();
  }

  // ---------------- CHAT ----------------

  openChat(ticketId: number): void {
    this.selectedTicketId = ticketId;
  }

  closeChat(): void {
    this.selectedTicketId = null;
  }

  // ---------------- TICKETS ----------------

  loadAssignedTickets(): void {
    this.loading = true;
    this.errorMessage = '';

    this.ticketService.getAssignedTickets().subscribe({
      next: (response) => {
        this.tickets = response;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load assigned tickets.';
        this.loading = false;
      },
    });
  }

  isUpdating(ticketId: number): boolean {
    return this.updatingTicketIds.has(ticketId);
  }

  updateStatus(ticket: TicketResponse, status: string): void {
    const validStatuses: TicketStatus[] = [
      'New',
      'Open',
      'Pending',
      'Resolved',
      'Closed',
    ];

    if (!validStatuses.includes(status as TicketStatus)) {
      return;
    }

    this.updatingTicketIds = new Set([
      ...this.updatingTicketIds,
      ticket.id
    ]);

    this.errorMessage = '';

    this.ticketService
      .updateTicketStatus(ticket.id, status as TicketStatus)
      .subscribe({
        next: (response) => {
          ticket.status = response.status;

          const updatedIds = new Set(this.updatingTicketIds);
          updatedIds.delete(ticket.id);
          this.updatingTicketIds = updatedIds;
        },
        error: () => {
          this.errorMessage = `Unable to update ticket ${ticket.ticketNumber}.`;

          const updatedIds = new Set(this.updatingTicketIds);
          updatedIds.delete(ticket.id);
          this.updatingTicketIds = updatedIds;
        },
      });
  }

  // ---------------- ATTACHMENTS ----------------

  toggleAttachments(ticketId: number): void {
    if (this.expandedTicketId === ticketId) {
      this.expandedTicketId = null;
      return;
    }

    this.expandedTicketId = ticketId;

    // Avoid requesting the same attachment list repeatedly.
    if (!this.loadedAttachmentTicketIds.has(ticketId)) {
      this.loadAttachments(ticketId);
    }
  }

  loadAttachments(ticketId: number): void {
    this.loadingAttachmentTicketIds = new Set([
      ...this.loadingAttachmentTicketIds,
      ticketId
    ]);

    const errors = { ...this.attachmentErrors };
    delete errors[ticketId];
    this.attachmentErrors = errors;

    this.ticketService.getAttachments(ticketId).subscribe({
      next: (attachments) => {
        this.attachmentsByTicket = {
          ...this.attachmentsByTicket,
          [ticketId]: attachments
        };

        this.loadedAttachmentTicketIds = new Set([
          ...this.loadedAttachmentTicketIds,
          ticketId
        ]);

        this.loadingAttachmentTicketIds = this.removeFromSet(
          this.loadingAttachmentTicketIds,
          ticketId
        );
      },
      error: () => {
        this.attachmentErrors = {
          ...this.attachmentErrors,
          [ticketId]: 'Unable to load attachments. Please try again.'
        };

        this.loadingAttachmentTicketIds = this.removeFromSet(
          this.loadingAttachmentTicketIds,
          ticketId
        );
      }
    });
  }

  retryLoadAttachments(ticketId: number): void {
    this.loadAttachments(ticketId);
  }

  isLoadingAttachments(ticketId: number): boolean {
    return this.loadingAttachmentTicketIds.has(ticketId);
  }

  isDownloading(attachmentId: number): boolean {
    return this.downloadingAttachmentIds.has(attachmentId);
  }

  downloadAttachment(
    ticketId: number,
    attachment: TicketAttachment
  ): void {
    this.downloadingAttachmentIds = new Set([
      ...this.downloadingAttachmentIds,
      attachment.id
    ]);

    this.ticketService
      .downloadAttachment(ticketId, attachment.id)
      .subscribe({
        next: (blob) => {
          const url = window.URL.createObjectURL(blob);

          const link = document.createElement('a');
          link.href = url;
          link.download = attachment.originalFileName;

          document.body.appendChild(link);
          link.click();
          link.remove();

          window.URL.revokeObjectURL(url);

          this.downloadingAttachmentIds = this.removeFromSet(
            this.downloadingAttachmentIds,
            attachment.id
          );
        },
        error: () => {
          this.attachmentErrors = {
            ...this.attachmentErrors,
            [ticketId]: `Unable to download ${attachment.originalFileName}.`
          };

          this.downloadingAttachmentIds = this.removeFromSet(
            this.downloadingAttachmentIds,
            attachment.id
          );
        }
      });
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  private removeFromSet<T>(
    currentSet: Set<T>,
    value: T
  ): Set<T> {
    const updatedSet = new Set(currentSet);
    updatedSet.delete(value);
    return updatedSet;
  }
}

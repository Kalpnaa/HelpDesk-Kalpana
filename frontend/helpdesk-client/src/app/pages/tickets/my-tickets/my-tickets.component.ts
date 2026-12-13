
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { TicketService } from '../../../services/ticket.service';
import {
  TicketResponse,
  TicketAttachment
} from '../../../models/ticket.model';

import { TicketChatComponent } from '../../../shared/ticket-chat/ticket-chat.component';

@Component({
  selector: 'app-my-tickets',
  standalone: true,
  imports: [CommonModule, TicketChatComponent],
  templateUrl: './my-tickets.component.html',
  styleUrl: './my-tickets.component.scss'
})
export class MyTicketsComponent implements OnInit {

  tickets: TicketResponse[] = [];
  loading = false;
  errorMessage = '';

  selectedTicketId: number | null = null;

  attachmentsByTicket: Record<number, TicketAttachment[]> = {};
  expandedTicketId: number | null = null;
  loadingAttachmentTicketIds = new Set<number>();

  downloadingAttachmentIds = new Set<number>();
  attachmentErrorMessage = '';

  constructor(private ticketService: TicketService) {}

  ngOnInit(): void {
    this.loadMyTickets();
  }

  openChat(ticketId: number): void {
    this.selectedTicketId = ticketId;
  }

  closeChat(): void {
    this.selectedTicketId = null;
  }

  loadMyTickets(): void {
    this.loading = true;
    this.errorMessage = '';

    this.ticketService.getMyTickets().subscribe({
      next: response => {
        this.tickets = response;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load your tickets.';
        this.loading = false;
      }
    });
  }

  toggleAttachments(ticketId: number): void {
    this.attachmentErrorMessage = '';

    if (this.expandedTicketId === ticketId) {
      this.expandedTicketId = null;
      return;
    }

    this.expandedTicketId = ticketId;

    // Avoid fetching the same ticket's attachments repeatedly.
    if (this.attachmentsByTicket[ticketId]) {
      return;
    }

    this.loadingAttachmentTicketIds.add(ticketId);

    this.ticketService.getAttachments(ticketId).subscribe({
      next: attachments => {
        this.attachmentsByTicket = {
          ...this.attachmentsByTicket,
          [ticketId]: attachments
        };

        this.loadingAttachmentTicketIds.delete(ticketId);
      },
      error: () => {
        this.attachmentErrorMessage =
          'Unable to load attachments for this ticket.';

        this.loadingAttachmentTicketIds.delete(ticketId);
      }
    });
  }

  isLoadingAttachments(ticketId: number): boolean {
    return this.loadingAttachmentTicketIds.has(ticketId);
  }

  downloadAttachment(
    ticketId: number,
    attachment: TicketAttachment
  ): void {
    this.attachmentErrorMessage = '';
    this.downloadingAttachmentIds.add(attachment.id);

    this.ticketService.downloadAttachment(
      ticketId,
      attachment.id
    ).subscribe({
      next: blob => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = attachment.originalFileName;
        link.click();

        window.URL.revokeObjectURL(url);

        this.downloadingAttachmentIds.delete(attachment.id);
      },
      error: () => {
        this.attachmentErrorMessage =
          `Unable to download ${attachment.originalFileName}.`;

        this.downloadingAttachmentIds.delete(attachment.id);
      }
    });
  }

  isDownloading(attachmentId: number): boolean {
    return this.downloadingAttachmentIds.has(attachmentId);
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
}

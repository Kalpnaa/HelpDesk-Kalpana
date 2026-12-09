
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { TicketService } from '../../../services/ticket.service';
import { TicketResponse } from '../../../models/ticket.model';
import { TicketChatComponent } from '../../../shared/ticket-chat/ticket-chat.component';

@Component({
  selector: 'app-my-tickets',
  standalone: true,
  imports: [CommonModule,TicketChatComponent],
  templateUrl: './my-tickets.component.html',
  styleUrl: './my-tickets.component.scss'
})
export class MyTicketsComponent implements OnInit {

  tickets: TicketResponse[] = [];
  loading = false;
  errorMessage = '';

  constructor(private ticketService: TicketService) {}

  ngOnInit(): void {
    this.loadMyTickets();
  }
   
  selectedTicketId: number | null = null;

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
      next: (response) => {
        this.tickets = response;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load your tickets.';
        this.loading = false;
      }
    });
  }
}

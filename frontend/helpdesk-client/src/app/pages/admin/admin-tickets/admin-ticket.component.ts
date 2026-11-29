import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { TicketService } from '../../../services/ticket.service';
import { TicketResponse } from '../../../models/ticket.model';


@Component({
  selector: 'app-manager-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-ticket.component.html',
  styleUrl: './admin-tickets.component.scss'
})
export class AdminTicketComponent implements OnInit {

  tickets: TicketResponse[] = [];
 

  selectedAgents: { [ticketId: number]: number | null } = {};

  loading = false;
  assigningTicketId: number | null = null;

  errorMessage = '';
  successMessage = '';

  constructor(private ticketService: TicketService) {}

  ngOnInit(): void {
    this.loadAllTickets();
  }

 

  loadAllTickets(): void {
    this.loading = true;
    this.errorMessage = '';

    this.ticketService.getAllTickets().subscribe({
      next: response => {
        this.tickets = response;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load tickets.';
        this.loading = false;
      }
    });
  }

}
   

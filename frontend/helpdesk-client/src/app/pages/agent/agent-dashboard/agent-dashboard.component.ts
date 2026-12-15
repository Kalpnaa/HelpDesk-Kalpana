import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../../../services/auth.service';
import { TicketService } from '../../../services/ticket.service';
import { UserData } from '../../../models/auth.model';
import { TicketResponse } from '../../../models/ticket.model';

@Component({
  selector: 'app-agent-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './agent-dashboard.component.html',
  styleUrl: './agent-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AgentDashboardComponent implements OnInit {

  currentUser: UserData | null = null;
  tickets: TicketResponse[] = [];

  loading = true;
  errorMessage = '';

  constructor(
    private authService: AuthService,
    private ticketService: TicketService,
    private router: Router,
     private cdr: ChangeDetectorRef 
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getUser();
    this.loadAssignedTickets();
  }

  loadAssignedTickets(): void {
    this.loading = true;
    this.errorMessage = '';

    this.ticketService.getAssignedTickets().subscribe({
      next: (response) => {
        this.tickets = response;
        this.loading = false;
         this.cdr.markForCheck();
      },
      error: () => {
     
        this.errorMessage = 'Unable to load assigned tickets. Please try again.';
        this.loading = false;
         this.cdr.markForCheck();
      }
    });
  }

  get totalTickets(): number {
    return this.tickets.length;
  }

  get newTickets(): number {
    return this.tickets.filter(ticket => ticket.status === 'New').length;
  }

  get openTickets(): number {
    return this.tickets.filter(ticket => ticket.status === 'Open').length;
  }

  get pendingTickets(): number {
    return this.tickets.filter(ticket => ticket.status === 'Pending').length;
  }

  get resolvedTickets(): number {
    return this.tickets.filter(
      ticket => ticket.status === 'Resolved' || ticket.status === 'Closed'
    ).length;
  }

  get criticalTickets(): number {
    return this.tickets.filter(ticket => ticket.priority === 'Critical').length;
  }

  get highPriorityTickets(): number {
    return this.tickets.filter(ticket => ticket.priority === 'High').length;
  }

  get recentTickets(): TicketResponse[] {
    return [...this.tickets]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      )
      .slice(0, 5);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  Category,
  CreateTicketRequest,
  TicketResponse,
} from '../models/ticket.model';

@Injectable({
  providedIn: 'root',
})
export class TicketService {

  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // Get all active categories
  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.apiUrl}/Categories`);
  }

  // Customer creates a ticket
  createTicket(data: CreateTicketRequest): Observable<TicketResponse> {
    return this.http.post<TicketResponse>(`${this.apiUrl}/Tickets`, data);
  }

  // Customer gets their own tickets
  getMyTickets(): Observable<TicketResponse[]> {
    return this.http.get<TicketResponse[]>(`${this.apiUrl}/Tickets/my-tickets`);
  }

  // Agent gets assigned tickets
  getAssignedTickets(): Observable<TicketResponse[]> {
    return this.http.get<TicketResponse[]>(`${this.apiUrl}/Tickets/assigned`);
  }

  // Manager/Admin gets all tickets
  getAllTickets(): Observable<TicketResponse[]> {
    return this.http.get<TicketResponse[]>(`${this.apiUrl}/Tickets`);
  }

  // Agent updates ticket status
  updateTicketStatus(
    ticketId: number,
    status: 'New' | 'Open' | 'Pending' | 'Resolved' | 'Closed',
  ): Observable<TicketResponse> {
    return this.http.put<TicketResponse>(
      `${this.apiUrl}/Tickets/${ticketId}/status`,
      { status },
    );
  }

  // Get all agents
  getAgents(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/User/agents`);
  }

  // Manager assigns a ticket to an agent
  assignTicket(ticketId: number, assignedToId: number): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/Tickets/${ticketId}/assign`,
      { assignedToId }
    );
  }
}

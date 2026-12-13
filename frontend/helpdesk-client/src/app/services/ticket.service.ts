
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  Category,
  CreateTicketRequest,
  TicketResponse,
  TicketAttachment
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


  // Upload multiple attachments for a ticket.
  uploadAttachments(
    ticketId: number,
    files: File[]
  ): Observable<TicketAttachment[]> {
    const formData = new FormData();

    files.forEach(file => {
      formData.append('files', file, file.name);
    });

    return this.http.post<TicketAttachment[]>(
      `${this.apiUrl}/Tickets/${ticketId}/attachments`,
      formData
    );
  }

  // Get attachments belonging to a ticket.
  getAttachments(
    ticketId: number
  ): Observable<TicketAttachment[]> {
    return this.http.get<TicketAttachment[]>(
      `${this.apiUrl}/Tickets/${ticketId}/attachments`
    );
  }

  // Download an attachment as a Blob.
  downloadAttachment(
    ticketId: number,
    attachmentId: number
  ): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/Tickets/${ticketId}/attachments/${attachmentId}/download`,
      { responseType: 'blob' }
    );
  }

}


import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { TicketService } from './ticket.service';
import { environment } from '../../environments/environment';

import {
  Category,
  CreateTicketRequest,
  TicketResponse
} from '../models/ticket.model';

describe('TicketService', () => {
  let service: TicketService;
  let httpMock: HttpTestingController;

  const apiUrl = environment.apiUrl;

  const mockCategories: Category[] = [
    {
      id: 1,
      name: 'Technical Support',
      description: 'Technical problems and support'
    },
    {
      id: 2,
      name: 'Network Issue',
      description: 'Internet and connectivity problems'
    }
  ];

  const mockTickets: TicketResponse[] = [
    {
      id: 1,
      ticketNumber: 'TKT-001',
      title: 'Internet issue',
      description: 'Internet is not working',
      categoryId: 1,
      categoryName: 'Technical Support',
      priority: 'High',
      status: 'Open',
      createdById: '1',
      createdByName: 'Test Customer',
      assignedToId: '2',
      assignedToName: 'Agent One',
      createdAt: '2026-12-02T09:00:00',
            updatedAt: null,
      ageInHours: 2,
      resolutionTimeInHours: null,
      deadlineAt: '2026-12-13T10:00:00Z',
      isOverdue: false,
      remainingHours: 22

    },
    {
      id: 2,
      ticketNumber: 'TKT-002',
      title: 'Login issue',
      description: 'Unable to log in',
      categoryId: 2,
      categoryName: 'Network Issue',
      priority: 'Medium',
      status: 'Pending',
      createdById: '1',
      createdByName: 'Test Customer',
      assignedToId: null,
      assignedToName: null,
      createdAt: '2026-12-02T10:00:00',
            updatedAt: null,
      ageInHours: 2,
      resolutionTimeInHours: null,
      deadlineAt: '2026-12-13T10:00:00Z',
      isOverdue: false,
      remainingHours: 22

    }
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(TicketService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // 1. Service creation
  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // 2. Get all categories
  it('should fetch all categories', () => {
    service.getCategories().subscribe(response => {
      expect(response).toEqual(mockCategories);
    });

    const request = httpMock.expectOne(`${apiUrl}/Categories`);

    expect(request.request.method).toBe('GET');
    request.flush(mockCategories);
  });

  // 3. Create a ticket
  it('should create a new ticket', () => {
    const ticketData: CreateTicketRequest = {
      title: 'Internet not working',
      description: 'Unable to access the internet',
      categoryId: 1,
      priority: 'High'
    };

    const mockResponse: TicketResponse = {
      id: 3,
      ticketNumber: 'TKT-003',
      title: 'Internet not working',
      description: 'Unable to access the internet',
      categoryId: 1,
      categoryName: 'Technical Support',
      priority: 'High',
      status: 'New',
      createdById: '1',
      createdByName: 'Test Customer',
      assignedToId: null,
      assignedToName: null,
      createdAt: '2026-12-02T11:00:00',
            updatedAt: null,
      ageInHours: 2,
      resolutionTimeInHours: null,
      deadlineAt: '2026-12-13T10:00:00Z',
      isOverdue: false,
      remainingHours: 22

    };

    service.createTicket(ticketData).subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    const request = httpMock.expectOne(`${apiUrl}/Tickets`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(ticketData);

    request.flush(mockResponse);
  });

  // 4. Get customer's own tickets
  it('should fetch tickets created by the current customer', () => {
    service.getMyTickets().subscribe(response => {
      expect(response).toEqual(mockTickets);
    });

    const request = httpMock.expectOne(
      `${apiUrl}/Tickets/my-tickets`
    );

    expect(request.request.method).toBe('GET');
    request.flush(mockTickets);
  });

  // 5. Get assigned tickets
  it('should fetch tickets assigned to the current agent', () => {
    service.getAssignedTickets().subscribe(response => {
      expect(response).toEqual([mockTickets[0]]);
    });

    const request = httpMock.expectOne(
      `${apiUrl}/Tickets/assigned`
    );

    expect(request.request.method).toBe('GET');
    request.flush([mockTickets[0]]);
  });

  // 6. Get all tickets
  it('should fetch all tickets', () => {
    service.getAllTickets().subscribe(response => {
      expect(response).toEqual(mockTickets);
    });

    const request = httpMock.expectOne(`${apiUrl}/Tickets`);

    expect(request.request.method).toBe('GET');
    request.flush(mockTickets);
  });

  // 7. Update ticket status
  it('should update the status of a ticket', () => {
    const ticketId = 1;
    const status = 'Resolved';

    const mockResponse: TicketResponse = {
      ...mockTickets[0],
      status: 'Resolved',
      updatedAt: '2026-12-02T12:00:00'
    };

    service.updateTicketStatus(ticketId, status).subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    const request = httpMock.expectOne(
      `${apiUrl}/Tickets/${ticketId}/status`
    );

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ status });

    request.flush(mockResponse);
  });

  // 8. Get all agents
  it('should fetch all agents', () => {
    const mockAgents = [
      { id: 1, fullName: 'Agent One', role: 'Agent' },
      { id: 2, fullName: 'Agent Two', role: 'Agent' }
    ];

    service.getAgents().subscribe(response => {
      expect(response).toEqual(mockAgents);
    });

    const request = httpMock.expectOne(`${apiUrl}/User/agents`);

    expect(request.request.method).toBe('GET');
    request.flush(mockAgents);
  });

  // 9. Assign ticket to an agent
  it('should assign a ticket to an agent', () => {
    const ticketId = 1;
    const assignedToId = 2;

    const mockResponse = {
      ticketId,
      assignedToId
    };

    service.assignTicket(ticketId, assignedToId).subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    const request = httpMock.expectOne(
      `${apiUrl}/Tickets/${ticketId}/assign`
    );

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ assignedToId });

    request.flush(mockResponse);
  });
});

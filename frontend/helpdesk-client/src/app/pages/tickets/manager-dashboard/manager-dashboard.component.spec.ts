
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';

import { ManagerDashboardComponent } from './manager-dashboard.component';
import { TicketService } from '../../../services/ticket.service';
import { TicketResponse } from '../../../models/ticket.model';

describe('ManagerDashboardComponent', () => {
  let component: ManagerDashboardComponent;
  let fixture: ComponentFixture<ManagerDashboardComponent>;
  let ticketServiceSpy: jasmine.SpyObj<TicketService>;

  const mockAgents = [
    {
      id: 1,
      fullName: 'Agent One',
      email: 'agent1@example.com'
    },
    {
      id: 2,
      fullName: 'Agent Two',
      email: 'agent2@example.com'
    }
  ];

  const createMockTicket = (): TicketResponse => ({
    id: 1,
    ticketNumber: 'TKT-001',
    title: 'Login issue',
    description: 'Unable to login',
    categoryId: 1,
    categoryName: 'Technical',
    priority: 'High',
    status: 'New',
    createdById: 'customer-1',
    createdByName: 'Customer One',
    assignedToId: null,
    assignedToName: null,
    createdAt: '2026-11-20T10:00:00',
          updatedAt: null,
      ageInHours: 2,
      resolutionTimeInHours: null,
      deadlineAt: '2026-12-13T10:00:00Z',
      isOverdue: false,
      remainingHours: 22

  });

  let mockTickets: TicketResponse[];

  beforeEach(async () => {
    ticketServiceSpy = jasmine.createSpyObj<TicketService>(
      'TicketService',
      ['getAgents', 'getAllTickets', 'assignTicket']
    );

    mockTickets = [createMockTicket()];

    ticketServiceSpy.getAgents.and.returnValue(of(mockAgents) as any);
    ticketServiceSpy.getAllTickets.and.returnValue(of(mockTickets));
    ticketServiceSpy.assignTicket.and.returnValue(of({}) as any);

    await TestBed.configureTestingModule({
      imports: [ManagerDashboardComponent],
      providers: [
        { provide: TicketService, useValue: ticketServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ManagerDashboardComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  // Component creation

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Initialization

  it('should load agents during initialization', () => {
    expect(ticketServiceSpy.getAgents).toHaveBeenCalled();
    expect(component.agents).toEqual(mockAgents);
  });

  it('should load all tickets during initialization', () => {
    expect(ticketServiceSpy.getAllTickets).toHaveBeenCalled();
    expect(component.tickets).toEqual(mockTickets);
  });

  // Agent loading

  it('should load agents successfully', () => {
    expect(component.agents.length).toBe(2);
    expect(component.agents[0].fullName).toBe('Agent One');
  });

  it('should display an error when loading agents fails', () => {
    ticketServiceSpy.getAgents.and.returnValue(
      throwError(() => new Error('Agent loading failed'))
    );

    component.loadAgents();

    expect(component.errorMessage).toBe('Unable to load agents.');
  });

  // Ticket loading

  it('should load all tickets successfully', () => {
    expect(component.tickets).toEqual(mockTickets);
    expect(component.loading).toBeFalse();
  });

  it('should set loading to true while waiting for tickets', () => {
    ticketServiceSpy.getAllTickets.and.returnValue(
      new Observable<TicketResponse[]>(() => {})
    );

    component.loadAllTickets();

    expect(component.loading).toBeTrue();
  });

  it('should display an error when loading tickets fails', () => {
    ticketServiceSpy.getAllTickets.and.returnValue(
      throwError(() => new Error('Ticket loading failed'))
    );

    component.loadAllTickets();

    expect(component.errorMessage).toBe('Unable to load tickets.');
    expect(component.loading).toBeFalse();
  });

  it('should clear the previous error when loading tickets again', () => {
    component.errorMessage = 'Previous error';

    component.loadAllTickets();

    expect(component.errorMessage).toBe('');
  });

  // Ticket assignment validation

  it('should display an error when no agent is selected', () => {
    const ticket = createMockTicket();

    component.selectedAgents[ticket.id] = null;

    component.assignTicket(ticket);

    expect(component.errorMessage).toBe('Please select an agent.');
    expect(ticketServiceSpy.assignTicket).not.toHaveBeenCalled();
  });

  it('should not assign a ticket when the selected agent ID is zero', () => {
    const ticket = createMockTicket();

    component.selectedAgents[ticket.id] = 0;

    component.assignTicket(ticket);

    expect(component.errorMessage).toBe('Please select an agent.');
    expect(ticketServiceSpy.assignTicket).not.toHaveBeenCalled();
  });

  // Successful assignment

  it('should call assignTicket with the correct ticket and agent IDs', () => {
    const ticket = createMockTicket();

    component.selectedAgents[ticket.id] = 1;

    component.assignTicket(ticket);

    expect(ticketServiceSpy.assignTicket).toHaveBeenCalledWith(1, 1);
  });

  it('should update the assigned agent ID after successful assignment', () => {
    const ticket = createMockTicket();

    component.selectedAgents[ticket.id] = 1;

    component.assignTicket(ticket);

    expect(ticket.assignedToId).toBe('1');
  });

  it('should update the assigned agent name after successful assignment', () => {
    const ticket = createMockTicket();

    component.selectedAgents[ticket.id] = 1;

    component.assignTicket(ticket);

    expect(ticket.assignedToName).toBe('Agent One');
  });

  it('should display a success message after assignment', () => {
    const ticket = createMockTicket();

    component.selectedAgents[ticket.id] = 1;

    component.assignTicket(ticket);

    expect(component.successMessage)
      .toBe('Ticket TKT-001 assigned successfully.');
  });

  it('should clear the selected agent after successful assignment', () => {
    const ticket = createMockTicket();

    component.selectedAgents[ticket.id] = 1;

    component.assignTicket(ticket);

    expect(component.selectedAgents[ticket.id]).toBeNull();
  });

  it('should reset assigningTicketId after successful assignment', () => {
    const ticket = createMockTicket();

    component.selectedAgents[ticket.id] = 1;

    component.assignTicket(ticket);

    expect(component.assigningTicketId).toBeNull();
  });

  it('should clear previous messages before assigning a ticket', () => {
    const ticket = createMockTicket();

    component.errorMessage = 'Previous error';
    component.successMessage = 'Previous success';
    component.selectedAgents[ticket.id] = 1;

    component.assignTicket(ticket);

    expect(component.errorMessage).toBe('');
    expect(component.successMessage)
      .toBe('Ticket TKT-001 assigned successfully.');
  });

  // Assignment failure

  it('should display an error when ticket assignment fails', () => {
    const ticket = createMockTicket();

    ticketServiceSpy.assignTicket.and.returnValue(
      throwError(() => new Error('Assignment failed')) as any
    );

    component.selectedAgents[ticket.id] = 1;

    component.assignTicket(ticket);

    expect(component.errorMessage)
      .toBe('Unable to assign ticket TKT-001.');
  });

  it('should reset assigningTicketId when assignment fails', () => {
    const ticket = createMockTicket();

    ticketServiceSpy.assignTicket.and.returnValue(
      throwError(() => new Error('Assignment failed')) as any
    );

    component.selectedAgents[ticket.id] = 1;

    component.assignTicket(ticket);

    expect(component.assigningTicketId).toBeNull();
  });

  it('should preserve ticket assignment details when assignment fails', () => {
    const ticket = createMockTicket();

    ticketServiceSpy.assignTicket.and.returnValue(
      throwError(() => new Error('Assignment failed')) as any
    );

    component.selectedAgents[ticket.id] = 1;

    component.assignTicket(ticket);

    expect(ticket.assignedToId).toBeNull();
    expect(ticket.assignedToName).toBeNull();
  });

  // Assignment loading state

  it('should set assigningTicketId while waiting for assignment response', () => {
    const ticket = createMockTicket();

    ticketServiceSpy.assignTicket.and.returnValue(
      new Observable(() => {}) as any
    );

    component.selectedAgents[ticket.id] = 1;

    component.assignTicket(ticket);

    expect(component.assigningTicketId).toBe(ticket.id);
  });

  // Agent lookup

  it('should set assigned agent name to null if the agent is not found', () => {
    const ticket = createMockTicket();

    component.selectedAgents[ticket.id] = 99;

    component.assignTicket(ticket);

    expect(ticket.assignedToId).toBe('99');
    expect(ticket.assignedToName).toBeNull();
  });
});

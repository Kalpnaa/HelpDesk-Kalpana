
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';

import { AssignedTicketsComponent } from './assigned-tickets.component';
import { TicketService } from '../../../services/ticket.service';
import { TicketResponse, TicketStatus } from '../../../models/ticket.model';

describe('AssignedTicketsComponent', () => {
  let component: AssignedTicketsComponent;
  let fixture: ComponentFixture<AssignedTicketsComponent>;
  let ticketServiceSpy: jasmine.SpyObj<TicketService>;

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
    assignedToId: 'agent-1',
    assignedToName: 'Agent One',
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
      ['getAssignedTickets', 'updateTicketStatus']
    );

    mockTickets = [createMockTicket()];

    ticketServiceSpy.getAssignedTickets.and.returnValue(of(mockTickets));
    ticketServiceSpy.updateTicketStatus.and.returnValue(
      of({ ...mockTickets[0], status: 'Open' }) as any
    );

    await TestBed.configureTestingModule({
      imports: [AssignedTicketsComponent],
      providers: [
        { provide: TicketService, useValue: ticketServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AssignedTicketsComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  // Component creation

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Initialization

  it('should load assigned tickets during initialization', () => {
    expect(ticketServiceSpy.getAssignedTickets).toHaveBeenCalled();
    expect(component.tickets).toEqual(mockTickets);
  });

  // Ticket loading

  it('should load assigned tickets successfully', () => {
    expect(component.tickets.length).toBe(1);
    expect(component.tickets[0].ticketNumber).toBe('TKT-001');
    expect(component.loading).toBeFalse();
  });

  it('should set loading to true while waiting for tickets', () => {
    ticketServiceSpy.getAssignedTickets.and.returnValue(
      new Observable<TicketResponse[]>(() => {})
    );

    component.loadAssignedTickets();

    expect(component.loading).toBeTrue();
  });

  it('should display an error when loading assigned tickets fails', () => {
    ticketServiceSpy.getAssignedTickets.and.returnValue(
      throwError(() => new Error('Loading failed'))
    );

    component.loadAssignedTickets();

    expect(component.errorMessage)
      .toBe('Unable to load assigned tickets.');
    expect(component.loading).toBeFalse();
  });

  it('should clear the previous error when loading tickets again', () => {
    component.errorMessage = 'Previous error';

    component.loadAssignedTickets();

    expect(component.errorMessage).toBe('');
  });

  // Updating state

  it('should return false when a ticket is not being updated', () => {
    expect(component.isUpdating(1)).toBeFalse();
  });

  it('should return true when a ticket ID is in the updating set', () => {
    component.updatingTicketIds.add(1);

    expect(component.isUpdating(1)).toBeTrue();
  });

  it('should return false for a different ticket ID', () => {
    component.updatingTicketIds.add(1);

    expect(component.isUpdating(2)).toBeFalse();
  });

  // Status validation

  it('should accept the New status', () => {
    const ticket = createMockTicket();

    component.updateStatus(ticket, 'New');

    expect(ticketServiceSpy.updateTicketStatus)
      .toHaveBeenCalledWith(1, 'New');
  });

  it('should accept the Open status', () => {
    const ticket = createMockTicket();

    component.updateStatus(ticket, 'Open');

    expect(ticketServiceSpy.updateTicketStatus)
      .toHaveBeenCalledWith(1, 'Open');
  });

  it('should accept the Pending status', () => {
    const ticket = createMockTicket();

    component.updateStatus(ticket, 'Pending');

    expect(ticketServiceSpy.updateTicketStatus)
      .toHaveBeenCalledWith(1, 'Pending');
  });

  it('should accept the Resolved status', () => {
    const ticket = createMockTicket();

    component.updateStatus(ticket, 'Resolved');

    expect(ticketServiceSpy.updateTicketStatus)
      .toHaveBeenCalledWith(1, 'Resolved');
  });

  it('should accept the Closed status', () => {
    const ticket = createMockTicket();

    component.updateStatus(ticket, 'Closed');

    expect(ticketServiceSpy.updateTicketStatus)
      .toHaveBeenCalledWith(1, 'Closed');
  });

  it('should not call the API for an invalid status', () => {
    const ticket = createMockTicket();

    component.updateStatus(ticket, 'InvalidStatus');

    expect(ticketServiceSpy.updateTicketStatus).not.toHaveBeenCalled();
  });

  it('should not change the ticket status for an invalid status', () => {
    const ticket = createMockTicket();

    component.updateStatus(ticket, 'InvalidStatus');

    expect(ticket.status).toBe('New');
  });

  // Successful status update

  it('should call updateTicketStatus with the correct ticket ID and status', () => {
    const ticket = createMockTicket();

    component.updateStatus(ticket, 'Open');

    expect(ticketServiceSpy.updateTicketStatus)
      .toHaveBeenCalledWith(ticket.id, 'Open');
  });

  it('should update the ticket status after a successful response', () => {
    const ticket = createMockTicket();

    ticketServiceSpy.updateTicketStatus.and.returnValue(
      of({ ...ticket, status: 'Resolved' }) as any
    );

    component.updateStatus(ticket, 'Resolved');

    expect(ticket.status).toBe('Resolved');
  });

  it('should remove the ticket ID from the updating set after success', () => {
    const ticket = createMockTicket();

    component.updateStatus(ticket, 'Open');

    expect(component.isUpdating(ticket.id)).toBeFalse();
  });

  it('should clear the previous error when updating a ticket', () => {
    const ticket = createMockTicket();

    component.errorMessage = 'Previous error';

    component.updateStatus(ticket, 'Open');

    expect(component.errorMessage).toBe('');
  });

  it('should set updating state while waiting for the API response', () => {
    const ticket = createMockTicket();

    ticketServiceSpy.updateTicketStatus.and.returnValue(
      new Observable<any>(() => {})
    );

    component.updateStatus(ticket, 'Open');

    expect(component.isUpdating(ticket.id)).toBeTrue();
  });

  // Failed status update

  it('should display an error when status update fails', () => {
    const ticket = createMockTicket();

    ticketServiceSpy.updateTicketStatus.and.returnValue(
      throwError(() => new Error('Update failed'))
    );

    component.updateStatus(ticket, 'Open');

    expect(component.errorMessage)
      .toBe('Unable to update ticket TKT-001.');
  });

  it('should remove the ticket ID from the updating set after failure', () => {
    const ticket = createMockTicket();

    ticketServiceSpy.updateTicketStatus.and.returnValue(
      throwError(() => new Error('Update failed'))
    );

    component.updateStatus(ticket, 'Open');

    expect(component.isUpdating(ticket.id)).toBeFalse();
  });

  it('should preserve the original ticket status when update fails', () => {
    const ticket = createMockTicket();

    ticketServiceSpy.updateTicketStatus.and.returnValue(
      throwError(() => new Error('Update failed'))
    );

    component.updateStatus(ticket, 'Open');

    expect(ticket.status).toBe('New');
  });

  // Multiple ticket updates

  it('should preserve other updating ticket IDs when one update succeeds', () => {
    const ticket = createMockTicket();

    component.updatingTicketIds.add(2);

    component.updateStatus(ticket, 'Open');

    expect(component.isUpdating(1)).toBeFalse();
    expect(component.isUpdating(2)).toBeTrue();
  });

  it('should preserve other updating ticket IDs when one update fails', () => {
    const ticket = createMockTicket();

    component.updatingTicketIds.add(2);

    ticketServiceSpy.updateTicketStatus.and.returnValue(
      throwError(() => new Error('Update failed'))
    );

    component.updateStatus(ticket, 'Open');

    expect(component.isUpdating(1)).toBeFalse();
    expect(component.isUpdating(2)).toBeTrue();
  });
});

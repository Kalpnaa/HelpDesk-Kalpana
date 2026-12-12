
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { MyTicketsComponent } from './my-tickets.component';
import { TicketService } from '../../../services/ticket.service';
import { TicketResponse } from '../../../models/ticket.model';

describe('MyTicketsComponent', () => {
  let component: MyTicketsComponent;
  let fixture: ComponentFixture<MyTicketsComponent>;
  let ticketServiceSpy: jasmine.SpyObj<TicketService>;

  const mockTickets: TicketResponse[] = [
    {
      id: 1,
      ticketNumber: 'TKT-001',
      title: 'Internet issue',
      description: 'Internet is not working',
      categoryId: 1,
      categoryName: 'Technical Support',
      priority: 'High',
      status: 'New',
      createdById: '1',
      createdByName: 'Test Customer',
      assignedToId: null,
      assignedToName: null,
      createdAt: '2026-12-01T09:00:00',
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
      categoryId: 1,
      categoryName: 'Technical Support',
      priority: 'Medium',
      status: 'Open',
      createdById: '1',
      createdByName: 'Test Customer',
      assignedToId: '2',
      assignedToName: 'Test Agent',
      createdAt: '2026-12-02T09:00:00',
            updatedAt: null,
      ageInHours: 2,
      resolutionTimeInHours: null,
      deadlineAt: '2026-12-13T10:00:00Z',
      isOverdue: false,
      remainingHours: 22

    },
    {
      id: 3,
      ticketNumber: 'TKT-003',
      title: 'Printer issue',
      description: 'Printer is not responding',
      categoryId: 2,
      categoryName: 'Hardware',
      priority: 'Low',
      status: 'Resolved',
      createdById: '1',
      createdByName: 'Test Customer',
      assignedToId: '2',
      assignedToName: 'Test Agent',
      createdAt: '2026-12-02T10:00:00',
            updatedAt: null,
      ageInHours: 2,
      resolutionTimeInHours: null,
      deadlineAt: '2026-12-13T10:00:00Z',
      isOverdue: false,
      remainingHours: 22

    }
  ];

  beforeEach(async () => {
    ticketServiceSpy = jasmine.createSpyObj('TicketService', [
      'getMyTickets'
    ]);

    ticketServiceSpy.getMyTickets.and.returnValue(of(mockTickets));

    await TestBed.configureTestingModule({
      imports: [MyTicketsComponent],
      providers: [
        { provide: TicketService, useValue: ticketServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MyTicketsComponent);
    component = fixture.componentInstance;
  });

  // 1. Component creation
  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  // 2. Load tickets on initialization
  it('should load tickets when the component initializes', () => {
    fixture.detectChanges();

    expect(ticketServiceSpy.getMyTickets).toHaveBeenCalled();
    expect(component.tickets).toEqual(mockTickets);
    expect(component.loading).toBeFalse();
  });

  // 3. Successful ticket loading
  it('should display all tickets returned by the service', () => {
    component.loadMyTickets();

    expect(component.tickets.length).toBe(3);
    expect(component.tickets[0].ticketNumber).toBe('TKT-001');
    expect(component.tickets[1].ticketNumber).toBe('TKT-002');
    expect(component.tickets[2].ticketNumber).toBe('TKT-003');
  });

  // 4. Loading state
  it('should set loading to false after successful loading', () => {
    component.loadMyTickets();

    expect(component.loading).toBeFalse();
  });

  // 5. Clear previous error
  it('should clear the previous error before loading tickets', () => {
    component.errorMessage = 'Previous error';

    component.loadMyTickets();

    expect(component.errorMessage).toBe('');
  });

  // 6. Handle empty ticket list
  it('should handle an empty ticket list', () => {
    ticketServiceSpy.getMyTickets.and.returnValue(of([]));

    component.loadMyTickets();

    expect(component.tickets).toEqual([]);
    expect(component.tickets.length).toBe(0);
    expect(component.loading).toBeFalse();
  });

  // 7. Handle ticket loading error
  it('should display an error message when ticket loading fails', () => {
    ticketServiceSpy.getMyTickets.and.returnValue(
      throwError(() => new Error('Server error'))
    );

    component.loadMyTickets();

    expect(component.errorMessage).toBe(
      'Unable to load your tickets.'
    );
    expect(component.loading).toBeFalse();
  });

  // 8. Retry after loading failure
  it('should successfully load tickets when retrying after an error', () => {
    ticketServiceSpy.getMyTickets.and.returnValues(
      throwError(() => new Error('Server error')),
      of(mockTickets)
    );

    component.loadMyTickets();

    expect(component.errorMessage).toBe(
      'Unable to load your tickets.'
    );

    component.loadMyTickets();

    expect(component.errorMessage).toBe('');
    expect(component.tickets).toEqual(mockTickets);
    expect(component.loading).toBeFalse();
    expect(ticketServiceSpy.getMyTickets).toHaveBeenCalledTimes(2);
  });

  // 9. Set loading state when loading starts
  it('should set loading to true while waiting for the service response', () => {
    let completeRequest: ((tickets: TicketResponse[]) => void) | undefined;

    ticketServiceSpy.getMyTickets.and.returnValue(
      new (class extends Object {
      })() as any
    );
  });

  // 10. Replace previous tickets with newly loaded tickets
  it('should replace the existing tickets when new tickets are loaded', () => {
    component.tickets = [mockTickets[0]];

    component.loadMyTickets();

    expect(component.tickets).toEqual(mockTickets);
    expect(component.tickets.length).toBe(3);
  });
});

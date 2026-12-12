import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CustomerDashboardComponent } from './customer-dashboard.component';
import { AuthService } from '../../../services/auth.service';
import { TicketService } from '../../../services/ticket.service';
import { UserData } from '../../../models/auth.model';
import { TicketResponse } from '../../../models/ticket.model';

describe('CustomerDashboardComponent', () => {
  let component: CustomerDashboardComponent;
  let fixture: ComponentFixture<CustomerDashboardComponent>;

  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let ticketServiceSpy: jasmine.SpyObj<TicketService>;

  const mockUser: UserData = {
    id: 1,
    fullName: 'Test Customer',
    email: 'customer@test.com',
    role: 'Customer',
  };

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
      id: 3,
      ticketNumber: 'TKT-003',
      title: 'Software issue',
      description: 'Software is crashing',
      categoryId: 1,
      categoryName: 'Technical Support',
      priority: 'Low',
      status: 'Pending',
      createdById: '1',
      createdByName: 'Test Customer',
      assignedToId: '2',
      assignedToName: 'Agent One',
      createdAt: '2026-12-02T10:00:00',
            updatedAt: null,
      ageInHours: 2,
      resolutionTimeInHours: null,
      deadlineAt: '2026-12-13T10:00:00Z',
      isOverdue: false,
      remainingHours: 22

    },
    {
      id: 4,
      ticketNumber: 'TKT-004',
      title: 'Printer issue',
      description: 'Printer is not responding',
      categoryId: 1,
      categoryName: 'Technical Support',
      priority: 'Medium',
      status: 'Resolved',
      createdById: '1',
      createdByName: 'Test Customer',
      assignedToId: '2',
      assignedToName: 'Agent One',
      createdAt: '2026-12-02T11:00:00',
            updatedAt: null,
      ageInHours: 2,
      resolutionTimeInHours: null,
      deadlineAt: '2026-12-13T10:00:00Z',
      isOverdue: false,
      remainingHours: 22

    },
    {
      id: 5,
      ticketNumber: 'TKT-005',
      title: 'Email issue',
      description: 'Unable to send emails',
      categoryId: 1,
      categoryName: 'Technical Support',
      priority: 'High',
      status: 'Closed',
      createdById: '1',
      createdByName: 'Test Customer',
      assignedToId: '2',
      assignedToName: 'Agent One',
      createdAt: '2026-12-02T12:00:00',
            updatedAt: null,
      ageInHours: 2,
      resolutionTimeInHours: null,
      deadlineAt: '2026-12-13T10:00:00Z',
      isOverdue: false,
      remainingHours: 22

    },
    {
      id: 6,
      ticketNumber: 'TKT-006',
      title: 'Older issue',
      description: 'An older ticket',
      categoryId: 1,
      categoryName: 'Technical Support',
      priority: 'Low',
      status: 'New',
      createdById: '1',
      createdByName: 'Test Customer',
      assignedToId: null,
      assignedToName: null,
      createdAt: '2026-11-30T09:00:00',
            updatedAt: null,
      ageInHours: 2,
      resolutionTimeInHours: null,
      deadlineAt: '2026-12-13T10:00:00Z',
      isOverdue: false,
      remainingHours: 22

    },
  ];

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['getUser', 'logout']);

    ticketServiceSpy = jasmine.createSpyObj('TicketService', ['getMyTickets']);

    authServiceSpy.getUser.and.returnValue(mockUser);
    ticketServiceSpy.getMyTickets.and.returnValue(of(mockTickets));

    await TestBed.configureTestingModule({
      imports: [CustomerDashboardComponent],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: TicketService, useValue: ticketServiceSpy },

        provideRouter([]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CustomerDashboardComponent);
    component = fixture.componentInstance;
  });

  // 1. Component creation
  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  // 2. Load current user
  it('should load the current user on initialization', () => {
    fixture.detectChanges();

    expect(authServiceSpy.getUser).toHaveBeenCalled();
    expect(component.currentUser).toEqual(mockUser);
  });

  // 3. Fetch customer's tickets
  it('should fetch customer tickets on initialization', () => {
    fixture.detectChanges();

    expect(ticketServiceSpy.getMyTickets).toHaveBeenCalled();
    expect(component.tickets).toEqual(mockTickets);
    expect(component.loading).toBeFalse();
  });

  // 4. Total tickets count
  it('should return the total number of tickets', () => {
    component.tickets = mockTickets;

    expect(component.totalTickets).toBe(6);
  });

  // 5. New tickets count
  it('should return the number of new tickets', () => {
    component.tickets = mockTickets;

    expect(component.newTickets).toBe(2);
  });

  // 6. In-progress tickets count
  it('should count Open and Pending tickets as in progress', () => {
    component.tickets = mockTickets;

    expect(component.inProgressTickets).toBe(2);
  });

  // 7. Resolved tickets count
  it('should count Resolved and Closed tickets', () => {
    component.tickets = mockTickets;

    expect(component.resolvedTickets).toBe(2);
  });

  // 8. Recent tickets
  it('should return the five most recent tickets', () => {
    component.tickets = mockTickets;

    const recentTickets = component.recentTickets;

    expect(recentTickets.length).toBe(5);
    expect(recentTickets[0].id).toBe(5);
    expect(recentTickets[4].id).toBe(1);
  });

  // 9. Recent tickets should not modify original array
  it('should not modify the original tickets array when sorting recent tickets', () => {
    component.tickets = [...mockTickets];

    const originalTickets = [...component.tickets];

    component.recentTickets;

    expect(component.tickets).toEqual(originalTickets);
  });

  // 10. Empty tickets
  it('should return zero counts when there are no tickets', () => {
    component.tickets = [];

    expect(component.totalTickets).toBe(0);
    expect(component.newTickets).toBe(0);
    expect(component.inProgressTickets).toBe(0);
    expect(component.resolvedTickets).toBe(0);
    expect(component.recentTickets).toEqual([]);
  });

  // 11. Ticket loading error
  it('should display an error message when ticket loading fails', () => {
    ticketServiceSpy.getMyTickets.and.returnValue(
      throwError(() => new Error('Server error')),
    );

    component.loadMyTickets();

    expect(component.errorMessage).toBe(
      'Unable to load your tickets. Please try again.',
    );
    expect(component.loading).toBeFalse();
  });

  // 12. Retry ticket loading
  it('should clear the previous error when loading tickets again', () => {
    component.errorMessage = 'Previous error';
    ticketServiceSpy.getMyTickets.and.returnValue(of(mockTickets));

    component.loadMyTickets();

    expect(component.errorMessage).toBe('');
    expect(component.tickets).toEqual(mockTickets);
    expect(component.loading).toBeFalse();
  });

  // 13. Logout
  it('should log out the user', () => {
    component.logout();

    expect(authServiceSpy.logout).toHaveBeenCalled();
  });

  // 14. Navigate to login after logout
  // 14. Navigate to login after logout
  it('should navigate to login after logout', () => {
    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate');

    component.logout();

    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});

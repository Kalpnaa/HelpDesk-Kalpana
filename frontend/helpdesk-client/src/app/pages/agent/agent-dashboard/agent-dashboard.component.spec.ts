
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AgentDashboardComponent } from './agent-dashboard.component';
import { AuthService } from '../../../services/auth.service';
import { TicketService } from '../../../services/ticket.service';
import { UserData } from '../../../models/auth.model';
import { TicketResponse } from '../../../models/ticket.model';

describe('AgentDashboardComponent', () => {
  let component: AgentDashboardComponent;
  let fixture: ComponentFixture<AgentDashboardComponent>;

  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let ticketServiceSpy: jasmine.SpyObj<TicketService>;

  const mockUser: UserData = {
    id: 2,
    fullName: 'Test Agent',
    email: 'agent@test.com',
    role: 'Agent'
  };

  const mockTickets: TicketResponse[] = [
    {
      id: 1,
      ticketNumber: 'TKT-001',
      title: 'Internet issue',
      description: 'Internet is not working',
      categoryId: 1,
      categoryName: 'Technical Support',
      priority: 'Critical',
      status: 'New',
      createdById: '1',
      createdByName: 'Customer One',
      assignedToId: '2',
      assignedToName: 'Test Agent',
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
      priority: 'High',
      status: 'Open',
      createdById: '1',
      createdByName: 'Customer One',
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
      title: 'Software issue',
      description: 'Software is crashing',
      categoryId: 1,
      categoryName: 'Technical Support',
      priority: 'High',
      status: 'Pending',
      createdById: '1',
      createdByName: 'Customer One',
      assignedToId: '2',
      assignedToName: 'Test Agent',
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
      createdByName: 'Customer One',
      assignedToId: '2',
      assignedToName: 'Test Agent',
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
      priority: 'Critical',
      status: 'Closed',
      createdById: '1',
      createdByName: 'Customer One',
      assignedToId: '2',
      assignedToName: 'Test Agent',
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
      createdByName: 'Customer One',
      assignedToId: '2',
      assignedToName: 'Test Agent',
      createdAt: '2026-11-30T09:00:00',
            updatedAt: null,
      ageInHours: 2,
      resolutionTimeInHours: null,
      deadlineAt: '2026-12-13T10:00:00Z',
      isOverdue: false,
      remainingHours: 22

    }
  ];

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', [
      'getUser',
      'logout'
    ]);

    ticketServiceSpy = jasmine.createSpyObj('TicketService', [
      'getAssignedTickets'
    ]);

    authServiceSpy.getUser.and.returnValue(mockUser);
    ticketServiceSpy.getAssignedTickets.and.returnValue(of(mockTickets));

    await TestBed.configureTestingModule({
      imports: [AgentDashboardComponent],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: TicketService, useValue: ticketServiceSpy },
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AgentDashboardComponent);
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

  // 3. Fetch assigned tickets
  it('should fetch assigned tickets on initialization', () => {
    fixture.detectChanges();

    expect(ticketServiceSpy.getAssignedTickets).toHaveBeenCalled();
    expect(component.tickets).toEqual(mockTickets);
    expect(component.loading).toBeFalse();
  });

  // 4. Total tickets count
  it('should return the total number of tickets', () => {
    component.tickets = mockTickets;

    expect(component.totalTickets).toBe(6);
  });

  // 5. New tickets count
  it('should count New tickets', () => {
    component.tickets = mockTickets;

    expect(component.newTickets).toBe(2);
  });

  // 6. Open tickets count
  it('should count Open tickets', () => {
    component.tickets = mockTickets;

    expect(component.openTickets).toBe(1);
  });

  // 7. Pending tickets count
  it('should count Pending tickets', () => {
    component.tickets = mockTickets;

    expect(component.pendingTickets).toBe(1);
  });

  // 8. Resolved and Closed tickets count
  it('should count Resolved and Closed tickets', () => {
    component.tickets = mockTickets;

    expect(component.resolvedTickets).toBe(2);
  });

  // 9. Critical priority tickets count
  it('should count Critical priority tickets', () => {
    component.tickets = mockTickets;

    expect(component.criticalTickets).toBe(2);
  });

  // 10. High priority tickets count
  it('should count High priority tickets', () => {
    component.tickets = mockTickets;

    expect(component.highPriorityTickets).toBe(2);
  });

  // 11. Recent tickets
  it('should return the five most recent tickets', () => {
    component.tickets = mockTickets;

    const recentTickets = component.recentTickets;

    expect(recentTickets.length).toBe(5);
    expect(recentTickets[0].id).toBe(5);
    expect(recentTickets[4].id).toBe(1);
  });

  // 12. Recent tickets should not modify original array
  it('should not modify the original tickets array when sorting recent tickets', () => {
    component.tickets = [...mockTickets];

    const originalTickets = [...component.tickets];

    component.recentTickets;

    expect(component.tickets).toEqual(originalTickets);
  });

  // 13. Empty tickets
  it('should return zero counts when there are no tickets', () => {
    component.tickets = [];

    expect(component.totalTickets).toBe(0);
    expect(component.newTickets).toBe(0);
    expect(component.openTickets).toBe(0);
    expect(component.pendingTickets).toBe(0);
    expect(component.resolvedTickets).toBe(0);
    expect(component.criticalTickets).toBe(0);
    expect(component.highPriorityTickets).toBe(0);
    expect(component.recentTickets).toEqual([]);
  });

  // 14. Ticket loading error
 // 14. Ticket loading error
it('should display an error message when loading assigned tickets fails', () => {

  ticketServiceSpy.getAssignedTickets.and.returnValue(
    throwError(() => new Error('Server error'))
  );

  component.loadAssignedTickets();

  expect(component.errorMessage).toBe(
    'Unable to load assigned tickets. Please try again.'
  );

  expect(component.loading).toBeFalse();
});

  // 15. Retry ticket loading
  it('should clear the previous error when loading tickets again', () => {
    component.errorMessage = 'Previous error';

    ticketServiceSpy.getAssignedTickets.and.returnValue(of(mockTickets));

    component.loadAssignedTickets();

    expect(component.errorMessage).toBe('');
    expect(component.tickets).toEqual(mockTickets);
    expect(component.loading).toBeFalse();
  });

  // 16. Logout
  it('should log out the user', () => {
    component.logout();

    expect(authServiceSpy.logout).toHaveBeenCalled();
  });

  // 17. Navigate to login after logout
  it('should navigate to login after logout', () => {
    const router = TestBed.inject(Router);
    const navigateSpy = spyOn(router, 'navigate');

    component.logout();

    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});

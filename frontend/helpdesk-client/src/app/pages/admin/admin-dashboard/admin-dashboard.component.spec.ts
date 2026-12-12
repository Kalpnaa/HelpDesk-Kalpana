
import { ComponentFixture,TestBed} from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Observable,of, throwError } from 'rxjs';

import { AdminDashboardComponent } from './admin-dashboard.component';
import { AuthService } from '../../../services/auth.service';
import { TicketService } from '../../../services/ticket.service';
import { TicketResponse } from '../../../models/ticket.model';


describe('AdminDashboardComponent', () => {
  let component: AdminDashboardComponent;
  let fixture: ComponentFixture<AdminDashboardComponent>;

  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let ticketServiceSpy: jasmine.SpyObj<TicketService>;
  let router: Router;

  const mockUser = {
    id: '1',
    name: 'Admin User',
    email: 'admin@example.com',
    role: 'Admin'
  } as any;

  const mockTickets: TicketResponse[] = [
    {
      id: 1,
      ticketNumber: 'TKT-001',
      title: 'Login issue',
      description: 'Unable to login',
      categoryId: 1,
      categoryName: 'Technical',
      priority: 'Critical',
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

    },
    {
      id: 2,
      ticketNumber: 'TKT-002',
      title: 'Network issue',
      description: 'Network is slow',
      categoryId: 2,
      categoryName: 'Network',
      priority: 'High',
      status: 'Open',
      createdById: 'customer-2',
      createdByName: 'Customer Two',
      assignedToId: 'agent-1',
      assignedToName: 'Agent One',
      createdAt: '2026-11-21T10:00:00',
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
      description: 'Application not opening',
      categoryId: 1,
      categoryName: 'Technical',
      priority: 'Medium',
      status: 'Pending',
      createdById: 'customer-1',
      createdByName: 'Customer One',
      assignedToId: 'agent-2',
      assignedToName: 'Agent Two',
      createdAt: '2026-11-22T10:00:00',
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
      title: 'Resolved issue',
      description: 'Issue fixed',
      categoryId: 1,
      categoryName: 'Technical',
      priority: 'Low',
      status: 'Resolved',
      createdById: 'customer-3',
      createdByName: 'Customer Three',
      assignedToId: 'agent-1',
      assignedToName: 'Agent One',
      createdAt: '2026-11-23T10:00:00',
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
      title: 'Closed issue',
      description: 'Ticket closed',
      categoryId: 2,
      categoryName: 'Network',
      priority: 'Critical',
      status: 'Closed',
      createdById: 'customer-4',
      createdByName: 'Customer Four',
      assignedToId: null,
      assignedToName: null,
      createdAt: '2026-11-24T10:00:00',
           updatedAt: null,
      ageInHours: 2,
      resolutionTimeInHours: null,
      deadlineAt: '2026-12-13T10:00:00Z',
      isOverdue: false,
      remainingHours: 22

    }
  ];

  const mockAgents = [
    { id: 'agent-1', name: 'Agent One' },
    { id: 'agent-2', name: 'Agent Two' }
  ];

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj<AuthService>(
      'AuthService',
      ['getUser', 'logout']
    );

    ticketServiceSpy = jasmine.createSpyObj<TicketService>(
      'TicketService',
      ['getAllTickets', 'getAgents']
    );

    authServiceSpy.getUser.and.returnValue(mockUser);
    ticketServiceSpy.getAllTickets.and.returnValue(of(mockTickets));
    ticketServiceSpy.getAgents.and.returnValue(of(mockAgents));

    spyOn(console, 'error');

    await TestBed.configureTestingModule({
      imports: [AdminDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy },
        { provide: TicketService, useValue: ticketServiceSpy }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);

    fixture = TestBed.createComponent(AdminDashboardComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  // Component creation

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Initialization

  it('should get the current user during initialization', () => {
    expect(authServiceSpy.getUser).toHaveBeenCalled();
    expect(component.currentUser).toEqual(mockUser);
  });

  it('should load dashboard data during initialization', () => {
    expect(ticketServiceSpy.getAllTickets).toHaveBeenCalled();
    expect(ticketServiceSpy.getAgents).toHaveBeenCalled();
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

  component.loadDashboard();

  expect(component.loading).toBeTrue();
});

  it('should display an error when ticket loading fails', () => {
    ticketServiceSpy.getAllTickets.and.returnValue(
      throwError(() => new Error('Ticket loading failed'))
    );

    component.loadDashboard();

    expect(component.errorMessage)
      .toBe('Unable to load dashboard information.');
    expect(component.loading).toBeFalse();
  });

  it('should clear the previous ticket error when loading again', () => {
    component.errorMessage = 'Previous error';

    component.loadDashboard();

    expect(component.errorMessage).toBe('');
  });

  // Agent loading

  it('should load support agents successfully', () => {
    expect(component.agents).toEqual(mockAgents);
    expect(component.totalAgents).toBe(2);
    expect(component.agentsError).toBe('');
  });

  it('should display an error when agent loading fails', () => {
    ticketServiceSpy.getAgents.and.returnValue(
      throwError(() => new Error('Agent loading failed'))
    );

    component.loadDashboard();

    expect(component.agentsError)
      .toBe('Unable to load agent information.');
  });

  it('should still load tickets when agent loading fails', () => {
    ticketServiceSpy.getAgents.and.returnValue(
      throwError(() => new Error('Agent loading failed'))
    );

    component.loadDashboard();

    expect(component.tickets).toEqual(mockTickets);
    expect(component.loading).toBeFalse();
  });

  it('should clear the agent error after a successful agent request', () => {
    component.agentsError = 'Previous agent error';

    component.loadDashboard();

    expect(component.agentsError).toBe('');
  });

  // Dashboard statistics

  it('should calculate total tickets correctly', () => {
    expect(component.totalTickets).toBe(5);
  });

  it('should calculate unassigned tickets correctly', () => {
    expect(component.unassignedTickets).toBe(2);
  });

  it('should calculate assigned tickets correctly', () => {
    expect(component.assignedTickets).toBe(3);
  });

  it('should calculate active tickets correctly', () => {
    expect(component.activeTickets).toBe(3);
  });

  it('should calculate resolved and closed tickets correctly', () => {
    expect(component.resolvedTickets).toBe(2);
  });

  it('should calculate critical tickets correctly', () => {
    expect(component.criticalTickets).toBe(2);
  });

  it('should count unique customers correctly', () => {
    expect(component.totalCustomers).toBe(4);
  });

  it('should calculate total agents correctly', () => {
    expect(component.totalAgents).toBe(2);
  });

  // Recent tickets

  it('should return the six most recent tickets in descending date order', () => {
    const tickets = [
      ...mockTickets,
      {
        ...mockTickets[0],
        id: 6,
        ticketNumber: 'TKT-006',
        createdAt: '2026-11-25T10:00:00'
      }
    ];

    component.tickets = tickets;

    expect(component.recentTickets.length).toBe(6);
    expect(component.recentTickets[0].id).toBe(6);
    expect(component.recentTickets[5].id).toBe(1);
  });

  it('should not modify the original tickets array when sorting recent tickets', () => {
    component.tickets = [...mockTickets];
    const originalOrder = component.tickets.map(ticket => ticket.id);

    component.recentTickets;

    expect(component.tickets.map(ticket => ticket.id))
      .toEqual(originalOrder);
  });

  // Empty data

  it('should return zero statistics when there are no tickets', () => {
    component.tickets = [];
    component.agents = [];

    expect(component.totalTickets).toBe(0);
    expect(component.unassignedTickets).toBe(0);
    expect(component.assignedTickets).toBe(0);
    expect(component.activeTickets).toBe(0);
    expect(component.resolvedTickets).toBe(0);
    expect(component.criticalTickets).toBe(0);
    expect(component.totalCustomers).toBe(0);
    expect(component.totalAgents).toBe(0);
    expect(component.recentTickets).toEqual([]);
  });

  // Logout

  it('should call AuthService logout when logging out', () => {
    component.logout();

    expect(authServiceSpy.logout).toHaveBeenCalled();
  });

  it('should navigate to login after logout', () => {
    const navigateSpy = spyOn(router, 'navigate');

    component.logout();

    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});


import { Routes } from '@angular/router';

import { authGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';

export const routes: Routes = [
  {
    path: 'register',
    loadComponent: () =>
      import('./pages/register/register.component')
        .then(m => m.RegisterComponent)
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login.component')
        .then(m => m.LoginComponent)
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/dashboard/dashboard.component')
        .then(m => m.DashboardComponent)
  },
  {
    path: '',
    loadComponent: () =>
      import('./pages/landing/landing.component')
        .then(m => m.LandingComponent)
  },
  {
    path: 'customer-dashboard',
    canActivate: [authGuard, roleGuard(['Customer'])],
    loadComponent: () =>
      import('./pages/customer/customer-dashboard/customer-dashboard.component')
        .then(m => m.CustomerDashboardComponent)
  },
  {
    path: 'customer/create-ticket',
    canActivate: [authGuard, roleGuard(['Customer'])],
    loadComponent: () =>
      import('./pages/tickets/create-ticket/create-ticket.component')
        .then(m => m.CreateTicketComponent)
  },
  {
    path: 'customer/my-tickets',
    canActivate: [authGuard, roleGuard(['Customer'])],
    loadComponent: () =>
      import('./pages/tickets/my-tickets/my-tickets.component')
        .then(m => m.MyTicketsComponent)
  },
  {
    path: 'agent-dashboard',
    canActivate: [authGuard, roleGuard(['Agent'])],
    loadComponent: () =>
      import('./pages/agent/agent-dashboard/agent-dashboard.component')
        .then(m => m.AgentDashboardComponent)
  },
  {
    path: 'agent/assigned-tickets',
    canActivate: [authGuard, roleGuard(['Agent'])],
    loadComponent: () =>
      import('./pages/tickets/assigned-tickets/assigned-tickets.component')
        .then(m => m.AssignedTicketsComponent)
  },
  {
    path: 'manager-dashboard',
    canActivate: [authGuard, roleGuard(['Manager'])],
    loadComponent: () =>
      import('./pages/manager/manager-dashboard/manager-dashboard.component')
        .then(m => m.ManagerDashboardComponent)
  },
  {
    path: 'manager/tickets',
    canActivate: [authGuard, roleGuard(['Manager', 'Admin'])],
    loadComponent: () =>
      import('./pages/tickets/manager-dashboard/manager-dashboard.component')
        .then(m => m.ManagerDashboardComponent)
  },
  {
    path: 'admin/tickets',
    canActivate: [authGuard, roleGuard(['Manager', 'Admin'])],
    loadComponent: () =>
      import('./pages/admin/admin-tickets/admin-ticket.component')
        .then(m => m.AdminTicketComponent)
  },
  {
    path: 'admin-dashboard',
    canActivate: [authGuard, roleGuard(['Admin'])],
    loadComponent: () =>
      import('./pages/admin/admin-dashboard/admin-dashboard.component')
        .then(m => m.AdminDashboardComponent)
  },
  {
    path: 'admin/users',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['Admin'] },
    loadComponent: () =>
      import('./pages/admin/admin-users/admin-users.component')
        .then(m => m.AdminUsersComponent)
  },
  {
    path: 'admin/create-user',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['Admin'] },
    loadComponent: () =>
      import('./pages/admin/create-user/create-user.component')
        .then(m => m.CreateUserComponent)
  },
  {
    path: 'admin/categories',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['Admin'] },
    loadComponent: () =>
      import('./pages/admin/create-categories/create-categories.component')
        .then(m => m.CreateCategoriesComponent)
  },
  {
    path: 'agent/knowledge-articles',
    canActivate: [authGuard, roleGuard(['Agent'])],
    loadComponent: () =>
      import('./pages/agent/knowledge-articles/agent-knowledge-articles.component')
        .then(m => m.AgentKnowledgeArticlesComponent)
  },
  {
    path: 'manager/knowledge-articles',
    canActivate: [authGuard, roleGuard(['Manager', 'Admin'])],
    loadComponent: () =>
      import('./pages/manager/knowledge-articles/manager-knowledge-articles.component')
        .then(m => m.ManagerKnowledgeArticlesComponent)
  },
  {
    path: 'knowledge-base',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/knowledge-base/knowledge-base.component')
        .then(m => m.KnowledgeBaseComponent)
  },
  {
    path: 'unauthorized',
    loadComponent: () =>
      import('./pages/unauthorized/unauthorized.component')
        .then(m => m.UnauthorizedComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];

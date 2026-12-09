import { Routes } from '@angular/router';
import { RegisterComponent } from './pages/register/register.component';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { authGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';
import { UnauthorizedComponent } from './pages/unauthorized/unauthorized.component';
import { CreateTicketComponent } from './pages/tickets/create-ticket/create-ticket.component';
import { MyTicketsComponent } from './pages/tickets/my-tickets/my-tickets.component';
import { AssignedTicketsComponent } from './pages/tickets/assigned-tickets/assigned-tickets.component';
import { LandingComponent } from './pages/landing/landing.component';
import { CustomerDashboardComponent } from './pages/customer/customer-dashboard/customer-dashboard.component';
import { AgentDashboardComponent } from './pages/agent/agent-dashboard/agent-dashboard.component';
import { ManagerDashboardComponent as ManagerTicketsComponent} from './pages/tickets/manager-dashboard/manager-dashboard.component';
import {  ManagerDashboardComponent} from './pages/manager/manager-dashboard/manager-dashboard.component';
import { AdminDashboardComponent } from './pages/admin/admin-dashboard/admin-dashboard.component';
import { AdminUsersComponent } from './pages/admin/admin-users/admin-users.component';
import { CreateUserComponent } from './pages/admin/create-user/create-user.component';
import { AdminTicketComponent } from './pages/admin/admin-tickets/admin-ticket.component';
import { CreateCategoriesComponent } from './pages/admin/create-categories/create-categories.component';
import { AgentKnowledgeArticlesComponent } from './pages/agent/knowledge-articles/agent-knowledge-articles.component';
import { ManagerKnowledgeArticlesComponent } from './pages/manager/knowledge-articles/manager-knowledge-articles.component';
import { KnowledgeBaseComponent } from './pages/knowledge-base/knowledge-base.component';


export const routes: Routes = [
  {
    path: 'register',
    component: RegisterComponent,
  },
  {
    path: 'login',
    component: LoginComponent,
  },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [authGuard],
  },
  {
  path: '',
  component: LandingComponent
},
 
  {
  path: 'customer-dashboard',
  component: CustomerDashboardComponent,
  canActivate: [authGuard, roleGuard(['Customer'])]
},
{
  path: 'customer/create-ticket',
  component: CreateTicketComponent,
  canActivate: [authGuard, roleGuard(['Customer'])]
},
{
  path: 'customer/my-tickets',
  component: MyTicketsComponent,
  canActivate: [authGuard, roleGuard(['Customer'])]
},
{
  path: 'agent-dashboard',
  component: AgentDashboardComponent,
  canActivate: [authGuard, roleGuard(['Agent'])]
},
{
  path: 'agent/assigned-tickets',
  component: AssignedTicketsComponent,
  canActivate: [authGuard, roleGuard(['Agent'])]
},
{
  path: 'manager-dashboard',
  component: ManagerDashboardComponent,
  canActivate: [authGuard, roleGuard(['Manager'])]
},
{
  path: 'manager/tickets',
  component: ManagerTicketsComponent,
  canActivate: [authGuard, roleGuard(['Manager', 'Admin'])]
},
{
  path: 'admin/tickets',
  component: AdminTicketComponent,
  canActivate: [authGuard, roleGuard(['Manager', 'Admin'])]
},
{
  path: 'admin-dashboard',
  component: AdminDashboardComponent,
  canActivate: [authGuard, roleGuard(['Admin'])]
},
{
  path: 'admin/users',
  component: AdminUsersComponent,
  canActivate: [authGuard, roleGuard],
  data: { roles: ['Admin'] }
},
{
  path: 'admin/create-user',
  component: CreateUserComponent,
  canActivate: [authGuard, roleGuard],
  data: { roles: ['Admin'] }
},
{
  path: 'admin/categories',
  component: CreateCategoriesComponent,
  canActivate: [authGuard, roleGuard],
  data: { roles: ['Admin'] }
},
{
  path: 'agent/knowledge-articles',
  component: AgentKnowledgeArticlesComponent,
  canActivate: [authGuard, roleGuard(['Agent'])]
},
{
  path: 'manager/knowledge-articles',
  component: ManagerKnowledgeArticlesComponent,
  canActivate: [authGuard, roleGuard(['Manager', 'Admin'])]
},
{
  path: 'knowledge-base',
  component: KnowledgeBaseComponent,
  canActivate: [authGuard]
},
{
  path: 'unauthorized',
  component: UnauthorizedComponent
},

 {
    path: '**',
    redirectTo: '',
  },
];

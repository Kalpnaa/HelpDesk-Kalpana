
# HelpDesk – IT Support Ticket Management System

A full-stack IT support ticket management application built using Angular, ASP.NET Core Web API, Entity Framework Core and Microsoft SQL Server.

HelpDesk provides a centralized platform where customers can raise support tickets, agents can manage assigned tickets, managers can monitor support operations, and administrators can manage users and application resources.

The application also includes real-time ticket communication, AI-powered knowledge-base generation, file attachments, SLA tracking, role-based security and Docker-based deployment.

---

## 1. Technology Stack

| Technology | Purpose |
|---|---|
| Angular 21 | Frontend application |
| TypeScript | Frontend programming language |
| SCSS | Application styling |
| ASP.NET Core Web API (.NET 10) | Backend REST APIs |
| C# | Backend programming language |
| Microsoft SQL Server | Relational database |
| Entity Framework Core 10 | ORM and database operations |
| JWT | Authentication |
| SignalR | Real-time ticket communication |
| Ollama | Local AI model integration |
| xUnit | Backend unit testing |
| Moq | Mocking dependencies |
| Jasmine and Karma | Angular unit testing |
| Swagger / OpenAPI | API documentation and testing |
| Git and GitHub | Version control and collaboration |
| GitHub Actions | Continuous Integration |
| Docker and Docker Compose | Containerization and deployment |
| Nginx | Frontend hosting and reverse proxy |

---

## 2. Project Overview

HelpDesk is a role-based IT support ticket management system.

It provides different functionality depending on the authenticated user's role.

### User Roles

| Role | Responsibilities |
|---|---|
| Customer | Create support tickets, view their own tickets, track progress and communicate with assigned support staff. |
| Agent | View assigned tickets, update ticket status, communicate with customers and manage ticket-related work. |
| Manager | View all tickets, assign tickets to agents and monitor ticket progress. |
| Admin | Manage users, access overall ticket-management functionality and administer application resources. |

### Main Features

- User registration and login.
- JWT-based authentication.
- Role-based authorization.
- Separate dashboards for Customer, Agent, Manager and Admin.
- Ticket creation and management.
- Ticket assignment and status updates.
- Category management.
- Real-time ticket chat using SignalR.
- AI-powered knowledge-base generation using Ollama.
- Ticket file attachments.
- UTC-based timestamp handling.
- Ticket time tracking and SLA deadline management.
- Efficient database queries and caching.
- Angular performance optimization.
- Centralized exception handling and logging.
- Backend and frontend unit testing.
- GitHub Actions CI.
- Security hardening.
- Docker Compose deployment.

---

## 3. Versions and Requirements

### Main Technologies

- Angular: 21
- ASP.NET Core: .NET 10
- Entity Framework Core: 10
- Microsoft SQL Server: SQL Server 2022
- Docker: Docker Desktop with Linux containers
- Ollama: Required only for local AI knowledge-base functionality.

### Development Requirements

- Node.js version compatible with Angular 21.
- npm.
- Angular CLI 21.
- .NET SDK 10.
- SQL Server or Docker Desktop.
- Git.
- Visual Studio / Visual Studio Code.
- SQL Server Management Studio (optional).

To check installed versions:

```bash
node --version
npm --version
ng version
dotnet --version
docker --version
docker compose version
```

---

## 4. Project Structure

The project is organized into separate frontend and backend applications.

```text
Helpdesk/
│
├── backend/
│   ├── HelpDesk.Api/
│   │   ├── Controllers/
│   │   ├── Data/
│   │   ├── DTOs/
│   │   ├── Enums/
│   │   ├── Hubs/
│   │   ├── Interfaces/
│   │   ├── Middleware/
│   │   ├── Models/
│   │   ├── Repositories/
│   │   ├── Services/
│   │   ├── Migrations/
│   │   └── Program.cs
│   │
│   ├── HelpDesk.Tests/
│   ├── Dockerfile
│   └── HelpDesk.slnx
│
├── frontend/
│   └── helpdesk-client/
│       ├── src/
│       │   ├── app/
│       │   ├── environments/
│       │   ├── assets/
│       │   └── styles.scss
│       ├── Dockerfile
│       └── nginx.conf
│
├── .env.example
├── .gitignore
├── docker-compose.yml
└── README.md
```

---

## 5. Initial Project Setup

### Step 1 – Create the Backend

Create an ASP.NET Core Web API project:

```bash
dotnet new webapi -n HelpDesk.Api
```

Restore dependencies:

```bash
dotnet restore
```

Run the backend:

```bash
dotnet run
```

Create a solution:

```bash
dotnet new sln -n HelpDesk
```

Add the API project:

```bash
dotnet sln add HelpDesk.Api/HelpDesk.Api.csproj
```

### Step 2 – Install Entity Framework Core

Install the SQL Server provider:

```bash
dotnet add package Microsoft.EntityFrameworkCore.SqlServer --version 10.0.15
```

Install the EF Core Design package:

```bash
dotnet add package Microsoft.EntityFrameworkCore.Design --version 10.0.15
```

Entity Framework Core is an Object-Relational Mapper (ORM). It allows the application to interact with SQL Server through C# entities and LINQ queries.

### Step 3 – Configure the Database Connection

Configure the database connection in `appsettings.json` for local development.

Example:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=YOUR_SERVER_NAME;Database=HelpDeskDb;Trusted_Connection=True;TrustServerCertificate=True;"
  }
}
```

Connection string properties:

- `Server`: SQL Server instance name.
- `Database`: Database name.
- `Trusted_Connection=True`: Uses Windows Authentication.
- `TrustServerCertificate=True`: Trusts the server certificate for the connection.

Replace `YOUR_SERVER_NAME` with your SQL Server instance name.

Never commit real database credentials to Git.

### Step 4 – Configure ApplicationDbContext

Create `ApplicationDbContext.cs` inside the Data folder.

```csharp
using Microsoft.EntityFrameworkCore;

namespace HelpDesk.Api.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(
            DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }
    }
}
```

Register the context in `Program.cs`:

```csharp
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")
    ));
```

### Step 5 – Install EF Core CLI

```bash
dotnet tool install --global dotnet-ef --version 10.0.15
```

Create a migration:

```bash
dotnet ef migrations add InitialCreate --project HelpDesk.Api
```

Apply the migration:

```bash
dotnet ef database update --project HelpDesk.Api
```

Migrations keep the database schema synchronized with application models.

### Step 6 – Create the Angular Frontend

```bash
ng new helpdesk-client --routing --style=scss
```

Run the frontend:

```bash
ng serve
```

The Angular development server runs at:

`http://localhost:4200`

### Step 7 – Connect Angular to ASP.NET Core

Angular communicates with the backend through HTTP requests.

Generate an API service:

```bash
ng generate service services/api
```

Angular services handle API communication and keep HTTP logic separate from components.

---

## 6. Backend Architecture and Development Standards

The backend follows a layered architecture to separate responsibilities.

### Implementation Flow

`Models → DTOs → Interfaces → Services → Repositories (when required) → Controllers`

| Layer | Responsibility |
|---|---|
| Models | Represent database entities. |
| DTOs | Define data transferred between frontend and backend. |
| Interfaces | Define service contracts. |
| Services | Contain business logic. |
| Repositories | Provide data-access abstraction where required. |
| Controllers | Handle HTTP requests and responses. |
| Middleware | Handle cross-cutting concerns such as exceptions. |
| Hubs | Handle real-time SignalR communication. |
| Data | Contains ApplicationDbContext and database configuration. |
| Program.cs | Configures dependency injection, middleware and application startup. |

### Development Standards

- Never return database entities directly from API endpoints.
- Use DTOs to control the information exposed through APIs.
- Validate incoming request data.
- Keep business logic inside services.
- Use dependency injection.
- Use asynchronous operations for database access.
- Use global exception-handling middleware.
- Apply `[Authorize]` to protected endpoints.
- Apply role restrictions using `[Authorize(Roles = "...")]`.
- Use database migrations to manage schema changes.
- Test endpoints using Swagger.

### General Feature Development Flow

1. Create or update the entity/model.
2. Update ApplicationDbContext.
3. Configure relationships, constraints and indexes.
4. Create and apply a migration if required.
5. Create request and response DTOs.
6. Define interfaces.
7. Implement business logic in services.
8. Register dependencies in Program.cs.
9. Implement API endpoints in controllers.
10. Apply authentication and authorization.
11. Integrate the frontend.
12. Test successful, invalid and unauthorized scenarios.

### Common Migration Commands

```bash
dotnet ef migrations add MigrationName --project HelpDesk.Api
```

```bash
dotnet ef database update --project HelpDesk.Api
```

---

## 7. Module 1 – Authentication

Authentication allows users to register and log in to HelpDesk.

### 7.1 User Entity

Created the User entity with the following information:

- Id
- FullName
- Email
- PasswordHash
- Role
- CreatedAt

Added the Users DbSet to ApplicationDbContext.

Configured a unique constraint on email addresses to prevent duplicate registrations.

### 7.2 Registration API

Created registration request and response DTOs.

Registration flow:

1. Receive registration details.
2. Validate the incoming request.
3. Check whether the email already exists.
4. Hash the password.
5. Assign the Customer role by default.
6. Save the user in SQL Server.
7. Return a response DTO.

Public registration does not allow users to select privileged roles such as Agent, Manager or Admin.

### 7.3 Login API

Implemented the login API.

Login flow:

1. Receive email and password.
2. Find the user using the registered email.
3. Verify the password against the stored password hash.
4. Generate a JWT token after successful authentication.
5. Return the token and relevant user information.
6. Return an appropriate error response when authentication fails.

### 7.4 Password Hashing

Implemented password hashing using ASP.NET Core password-hashing functionality.

Passwords are never stored as plain text.

### 7.5 JWT Authentication

Implemented JWT token generation and validation.

The JWT contains relevant claims such as:

- User ID.
- Name.
- Email.
- Role.

The frontend stores the authentication token in session storage and sends it with protected API requests.

JWT authentication allows the backend to identify the authenticated user without maintaining a traditional server-side login session.

### 7.6 Angular Authentication

Implemented:

- Authentication models.
- AuthService.
- Login component.
- Registration component.
- HTTP authentication interceptor.
- Authentication guard.
- Dashboard navigation.
- Logout and session clearing.

The interceptor automatically attaches the Bearer token to protected API requests.

The authentication guard prevents unauthenticated users from navigating to protected frontend routes.

### 7.7 Automatic Logout

Enhanced the HTTP authentication interceptor.

- Automatically attaches JWT tokens to protected requests.
- Handles HTTP 401 Unauthorized responses.
- Clears the stored token and user information.
- Redirects users to the login page when the session is invalid.
- Excludes login and registration requests from automatic logout handling.
- Preserves the existing session when HTTP 403 Forbidden responses occur.

### 7.8 Authentication Testing

Verified:

- Successful registration.
- Duplicate email handling.
- Password hashing.
- Successful login.
- Invalid login handling.
- JWT generation.
- Protected endpoint access.
- Logout and session clearing.
- Unauthorized request handling.

---

## 8. Module 2 – Role-Based Authorization

Authorization determines what an authenticated user can access or perform.

### 8.1 Application Roles

- Customer
- Agent
- Manager
- Admin

Centralized role constants are used throughout the backend to maintain consistent role names.

### 8.2 Backend Authorization

Implemented role-based authorization using ASP.NET Core authorization attributes.

Examples:

```csharp
[Authorize]
```

Allows authenticated users.

```csharp
[Authorize(Roles = UserRoles.Admin)]
```

Allows only Admin users.

Authorization is enforced on the backend. Angular route guards are not treated as a replacement for backend security.

### 8.3 Initial Admin Seeder

Implemented an initial administrator seeder.

The seeder:

1. Reads the configured administrator details.
2. Checks whether the administrator already exists.
3. Hashes the configured password.
4. Creates the Admin account if it does not already exist.

### 8.4 User Creation and Role Assignment

Created:

- CreateUserDto.
- IUserService.
- UserService.
- UserController.

Admin can create Manager and Agent accounts.

The backend validates the request, checks for duplicate email addresses, hashes passwords and saves the new account.

Public registration remains restricted to Customer accounts.

### 8.5 Angular Role-Based Routing

Implemented role-based route protection for:

- Customer Dashboard.
- Agent Dashboard.
- Manager Dashboard.
- Admin Dashboard.

After successful login, users are redirected to the dashboard associated with their role.

### 8.6 Customer-Only Authorization Policy

Implemented a dedicated `CustomerOnly` authorization policy.

This policy provides an additional server-side restriction for customer-specific operations.

Customer ticket access is also validated against the authenticated user's identity so customers cannot access another customer's tickets by changing a request ID.

### 8.7 Authorization Testing

Verified:

- Customer cannot access Agent-only endpoints.
- Agent cannot access Manager-only endpoints.
- Manager cannot access Admin-only endpoints.
- Unauthenticated requests receive 401 Unauthorized.
- Authenticated users without sufficient permissions receive 403 Forbidden.
- Customers cannot access other customers' tickets.
- Agents cannot update tickets assigned to other agents.

---

## 9. Global Error Handling and Swagger

### 9.1 Global Exception Middleware

Implemented custom middleware for centralized exception handling.

The middleware:

1. Catches unhandled exceptions.
2. Logs exception details.
3. Returns a standardized ProblemDetails response.
4. Includes a trace ID to help identify errors.

This avoids repeating exception-handling logic in individual controllers.

### 9.2 Swagger Configuration

Configured Swagger/OpenAPI for API documentation and testing.

JWT authentication is integrated into Swagger so protected endpoints can be tested using a Bearer token.

### 9.3 API Testing Approach

For every endpoint:

1. Start the backend.
2. Open Swagger UI.
3. Authenticate using the appropriate role.
4. Execute the endpoint.
5. Verify the HTTP status code.
6. Verify the response DTO.
7. Test invalid input.
8. Test unauthorized access.
9. Verify database changes where applicable.

### Common HTTP Status Codes

| Status Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 500 | Internal Server Error |

---

## 10. Module 3 – Ticket Management Backend

### 10.1 Ticket Enums

Created enums for ticket priorities and statuses.

**Priorities:**

- Low
- Medium
- High
- Critical

**Statuses:**

- New
- Open
- Pending
- Resolved
- Closed

Enums ensure consistent values throughout the application.

### 10.2 Category Entity

The Category entity contains:

- Id
- Name
- Description
- IsActive

Categories help classify support tickets.

### 10.3 Ticket Entity

The Ticket entity contains:

- Id
- TicketNumber
- Title
- Description
- CategoryId
- Priority
- Status
- CreatedById
- AssignedToId
- CreatedAt
- UpdatedAt
- ResolvedAt

The entity maintains relationships with Category and User.

`CreatedById` identifies the customer who created the ticket.

`AssignedToId` identifies the assigned Agent and can be null when the ticket is unassigned.

### 10.4 Database Configuration

Added the required DbSets:

- Tickets.
- Categories.

Configured:

- Primary keys.
- Foreign key relationships.
- Enum-to-string conversions.
- Unique category names.
- Unique ticket numbers.
- Appropriate delete behavior.
- Relevant indexes.

### 10.5 Category Management

Implemented category-management functionality.

Created:

- CreateCategoryDto.
- UpdateCategoryDto.
- CategoryResponseDto.
- CategoryService.
- ICategoryService.
- CategoriesController.

Implemented:

- Create categories.
- Retrieve active categories.
- Retrieve a category by ID.
- Update category information.
- Deactivate categories.

Category deactivation preserves existing ticket references.

### 10.6 Ticket DTOs

Created DTOs for ticket operations.

**CreateTicketDto**

Defines the information required when a Customer creates a ticket.

**TicketResponseDto**

Defines the ticket information returned to the frontend, including:

- Ticket ID and number.
- Title and description.
- Category information.
- Priority and status.
- Customer information.
- Assigned Agent information.
- Creation and update timestamps.
- Resolution timestamp where applicable.

**UpdateTicketStatusDto**

Defines the information required to update ticket status.

**AssignTicketDto**

Defines the Agent ID required for ticket assignment.

### 10.7 Ticket Service

Created ITicketService and TicketService.

Implemented operations including:

- CreateTicketAsync.
- GetMyTicketsAsync.
- GetAssignedTicketsAsync.
- GetAllTicketsAsync.
- GetTicketByIdAsync.
- UpdateTicketStatusAsync.
- AssignTicketAsync.

### 10.8 Ticket Creation Logic

1. Receive ticket details.
2. Validate the request.
3. Identify the authenticated Customer from user claims.
4. Generate a unique ticket number.
5. Set the initial status to New.
6. Apply the default priority when one is not supplied.
7. Save the ticket in SQL Server.
8. Return the response DTO.

Ticket numbers follow the format:

`HD-{yyyyMMdd}-{8-character-guid}`

### 10.9 Ticket Assignment Logic

1. Manager or Admin selects a ticket.
2. The selected Agent is validated.
3. AssignedToId is updated.
4. The ticket is saved.
5. The updated response DTO is returned.

### 10.10 Ticket Status Update Logic

1. Agent opens an assigned ticket.
2. Agent selects a new status.
3. Backend verifies that the Agent is assigned to the ticket.
4. Ticket status is updated.
5. UpdatedAt is refreshed.
6. Resolution information is updated when applicable.
7. Updated ticket DTO is returned.

### 10.11 Ticket API Endpoints

| HTTP Method | Endpoint | Authorized Role |
|---|---|---|
| POST | `/api/Tickets` | Customer |
| GET | `/api/Tickets/my-tickets` | Customer |
| GET | `/api/Tickets/assigned` | Agent |
| GET | `/api/Tickets` | Manager, Admin |
| GET | `/api/Tickets/{id}` | Authorized owner/assignee or Manager/Admin |
| PUT | `/api/Tickets/{id}/status` | Assigned Agent |
| PUT | `/api/Tickets/{id}/assign` | Manager, Admin |

### 10.12 Backend Testing

Verified:

- Category creation and retrieval.
- Duplicate category handling.
- Category updates and deactivation.
- Ticket creation.
- Ticket number generation.
- Customer ticket listing.
- Agent assigned-ticket listing.
- Manager and Admin ticket access.
- Ticket assignment.
- Agent status updates.
- Ownership and assignment restrictions.
- Unauthorized access.

---

## 11. Module 4 – Angular Frontend and Dashboards

The Angular frontend provides separate dashboards and workflows for the four application roles.

### 11.1 Frontend Architecture

`TypeScript Models → Angular Services → Components → Routing → API Integration`

Implemented standalone Angular components and organized application functionality into reusable services and components.

### 11.2 Global Styling

Created global SCSS styling to maintain a consistent visual design.

Configured:

- Global font family.
- Color variables.
- Background and text colors.
- Buttons.
- Cards.
- Form inputs.
- Tables.
- Status and priority indicators.
- Common spacing.
- Responsive layouts.

### 11.3 Public Landing Page

Created a public landing page with:

- HelpDesk branding.
- Navigation.
- Application introduction.
- Key benefits.
- Login and registration navigation.
- Call-to-action sections.
- Responsive styling.

### 11.4 Login and Registration

**Login page:**

- Email and password fields.
- Form validation.
- Password visibility toggle.
- AuthService integration.
- Loading and error states.
- Role-based redirection.

**Registration page:**

- Full name.
- Email.
- Password.
- Form validation.
- Registration API integration.
- Success and error messages.

Public registration creates Customer accounts only.

### 11.5 Customer Dashboard

Implemented:

- Total ticket statistics.
- New ticket statistics.
- In-progress ticket statistics.
- Resolved and closed ticket statistics.
- Recent tickets.
- Create Ticket navigation.
- My Tickets navigation.
- Logout.

**My Tickets** allows Customers to view tickets created by their own account, including ticket number, title, category, priority, status and timestamps.

### 11.6 Agent Dashboard

Implemented:

- Total assigned tickets.
- New tickets.
- Open and pending tickets.
- Resolved tickets.
- High-priority and critical tickets.
- Recent assigned tickets.
- Assigned Tickets navigation.
- Logout.

Agents can view assigned tickets, access ticket details and update ticket status.

### 11.7 Manager Dashboard

Implemented:

- Total ticket statistics.
- Assigned and unassigned tickets.
- Active tickets.
- Resolved tickets.
- Customer activity.
- Total Agents.
- Recent tickets.
- All Tickets navigation.

Managers can view tickets, inspect their progress and assign tickets to Agents.

### 11.8 Admin Dashboard

Implemented:

- Overall ticket statistics.
- Assigned and unassigned tickets.
- Active and resolved tickets.
- Critical-priority tickets.
- Customer activity.
- Total Agents.
- All Tickets navigation.
- User Management navigation.

### 11.9 Admin User Management

Implemented user-management functionality.

**User Directory:**

- View all registered users.
- View Customer, Agent and Manager details.
- View total user count.
- View role-wise user counts.
- Search by name, email or role.
- View account registration dates.

**Create User:**

Admin can create Manager and Agent accounts using:

- Full Name.
- Email.
- Password.
- Role.

The backend validates the request and hashes the password before storing the account.

### 11.10 Angular Routing and Guards

Configured:

- Public landing route.
- Login route.
- Registration route.
- Authentication-protected routes.
- Role-protected dashboard routes.
- Ticket-management routes.
- Admin user-management routes.
- Unauthorized page.
- Wildcard route handling.

Frontend guards control navigation, while backend authorization enforces actual access restrictions.

### 11.11 Angular API Services

**AuthService**

Handles registration, login, logout, token management and current-user information.

**TicketService**

Handles category retrieval, ticket creation, ticket retrieval, assignment, status updates and Agent information.

**UserService**

Handles retrieving users and creating Manager and Agent accounts.

**HTTP Interceptor**

Attaches the JWT Bearer token to protected API requests and handles unauthorized responses.

---

## 12. Module 5 – Ticket Time Tracking and SLA Management

Implemented ticket time tracking and SLA deadline management.

### Main Functionality

- Track ticket-related timestamps.
- Maintain ticket creation, update and resolution information.
- Calculate and manage ticket SLA deadlines.
- Support ticket progress monitoring.
- Make ticket timing information available to the application.

### Timestamp Fields

- CreatedAt.
- UpdatedAt.
- ResolvedAt.

These timestamps support ticket lifecycle tracking and SLA-related calculations.

SLA tracking helps the support team monitor ticket deadlines and identify tickets that require attention.

---

## 13. Module 6 – UTC Date and Time Handling

Implemented consistent UTC timestamp handling across the backend and frontend.

### Backend

- Use UTC timestamps for ticket-related operations.
- Store timestamp values consistently.
- Maintain creation, update and resolution timestamps.
- Avoid relying on the server's local timezone.

### Frontend

- Receive timestamps in ISO 8601 format.
- Parse timestamp values correctly.
- Display timestamps in the user's local timezone where appropriate.
- Maintain consistent date and time handling across ticket pages.

### Why UTC?

Different users and servers may operate in different timezones.

Storing timestamps in UTC avoids timezone inconsistencies and makes comparisons, reporting and deadline calculations more reliable.

---

## 14. Module 7 – Database Query Efficiency and Caching

Improved backend database access and query performance.

### 14.1 Asynchronous Database Operations

Used asynchronous EF Core operations to avoid unnecessarily blocking request-processing threads.

Examples include:

- ToListAsync.
- FirstOrDefaultAsync.
- AnyAsync.
- SaveChangesAsync.

### 14.2 Projection with Select

Used projection to retrieve only the required fields instead of loading complete database entities when possible.

This reduces unnecessary data retrieval and supports DTO-based responses.

### 14.3 AsNoTracking

Used `AsNoTracking()` for read-only queries where entity tracking is not required.

This reduces EF Core tracking overhead.

### 14.4 Query Optimization

Reviewed database queries to reduce unnecessary database operations and avoid N+1 query patterns.

Used appropriate relationships and indexes to support common lookup operations.

### 14.5 Memory Caching

Implemented `IMemoryCache` for category-related data.

Caching reduces repeated database reads for data that does not change frequently.

Cache invalidation is handled when relevant category data changes.

---

## 15. Module 8 – Secure Ticket File Attachments

Implemented file attachment functionality for support tickets.

### 15.1 Upload Storage

Files are stored outside the public web root.

Application storage directory:

`App_Data/TicketAttachments`

This prevents uploaded files from being directly exposed as public static files.

### 15.2 Upload Validation

Implemented restrictions for uploaded files.

Supported extensions:

- PDF.
- PNG.
- JPG.
- JPEG.
- TXT.
- DOCX.

Configured upload limits:

| Restriction | Limit |
|---|---|
| Maximum individual file size | 10 MB |
| Maximum total upload size | 50 MB |
| Maximum number of files | 5 |

### 15.3 Security Considerations

- Validate file extensions against an allowlist.
- Validate file size limits.
- Avoid trusting user-supplied file names.
- Store uploads outside the web root.
- Generate safe server-side file names.
- Enforce authorization before accessing ticket attachments.
- Avoid exposing internal filesystem paths.

### 15.4 Docker Persistence

Configured a persistent Docker volume for ticket attachments so uploaded files remain available when application containers are recreated.

---

## 16. Feature 1 – Real-Time Ticket Chat Using SignalR

Implemented real-time ticket-based communication using ASP.NET Core SignalR and Angular.

### 16.1 Objective

Allow Customers and their assigned Agents to communicate directly within a support ticket.

### 16.2 Backend Implementation

Created:

- TicketMessage model.
- ITicketMessageService.
- TicketMessageService.
- TicketChatHub.

Ticket messages are stored in SQL Server.

The message model includes:

- TicketId.
- SenderId.
- Message.
- SentAt.

### 16.3 SignalR Hub

Configured a SignalR hub at:

`/hubs/ticket-chat`

The hub supports ticket-specific communication.

Authenticated users join the appropriate ticket communication group after the backend verifies their access.

### 16.4 Access Control

Only authorized ticket participants can access ticket chat.

- Customers can access their own ticket conversations.
- Agents can access conversations for tickets assigned to them.
- Unauthorized users cannot join another ticket's conversation.

JWT authentication is configured for SignalR connections.

### 16.5 Angular Implementation

Implemented an Angular TicketChatComponent using the SignalR JavaScript client.

Features include:

- Connect to the SignalR hub.
- Join an authorized ticket conversation.
- Send messages.
- Receive messages in real time.
- Load previous message history.
- Display sender information.
- Display message timestamps.

### 16.6 Verification

Verified that Customer and assigned Agent accounts can communicate in real time and that previous messages are loaded when reopening a conversation.

---

## 17. Feature 2 – AI-Powered Knowledge Base Generation Using Ollama

Implemented AI-powered knowledge-base functionality using Ollama.

### 17.1 Objective

Use ticket-related information and conversations to assist in generating reusable knowledge-base articles.

The feature helps transform resolved support issues into structured documentation that can be reviewed and reused.

### 17.2 Technology

- Ollama for local AI model execution.
- ASP.NET Core services for backend integration.
- SQL Server for knowledge-article storage.
- Angular for application interaction.

Ollama allows the application to use a locally running language model without requiring a hosted AI API key.

### 17.3 Knowledge Article Model

Implemented a KnowledgeArticle entity with fields including:

- TicketId.
- Title.
- Problem.
- RootCause.
- Solution.
- StepsJson.
- Category.
- Status.
- ReviewComments.

A unique ticket relationship prevents duplicate knowledge articles for the same source ticket.

### 17.4 AI Knowledge-Base Workflow

1. A support ticket contains the problem and relevant conversation.
2. The backend collects the available ticket information.
3. The information is sent to the configured Ollama model.
4. Ollama generates structured knowledge-article content.
5. The backend processes the generated result.
6. The article is stored in SQL Server.
7. The article can be reviewed and managed through its status and review information.

### 17.5 Benefits

- Reduces repetitive documentation work.
- Helps convert support solutions into reusable knowledge.
- Encourages consistent troubleshooting documentation.
- Makes previously solved problems easier to reference.

AI-generated content should be reviewed before being treated as approved support documentation.

---

## 18. Angular Performance Optimization

Improved Angular application performance and maintainability.

### 18.1 Standalone Components

Used Angular standalone components to reduce unnecessary module dependencies and simplify component organization.

### 18.2 Lazy Loading

Configured lazy-loaded routes so feature pages can be loaded when required rather than loading the entire application upfront.

### 18.3 OnPush Change Detection

Applied `ChangeDetectionStrategy.OnPush` where appropriate to reduce unnecessary component change detection.

### 18.4 Modern Control Flow

Used Angular's modern template control-flow syntax, including `@for` with tracking, to improve rendering efficiency and maintainability.

### 18.5 Production Build

Reviewed production build output and optimized the frontend bundle.

---

## 19. Module – Backend and Frontend Testing

Implemented automated tests for backend and frontend functionality.

### 19.1 Backend Unit Testing with xUnit

Created a separate HelpDesk.Tests project.

Used:

- xUnit.
- Moq.
- Arrange–Act–Assert (AAA) testing pattern.

Tested service logic, controllers and middleware.

### 19.2 Backend Test Coverage

Backend tests cover areas including:

- Ticket services.
- Category services.
- Ticket controllers.
- Category controllers.
- Global exception middleware.
- Successful operations.
- Validation and error scenarios.
- Authorization-related behavior.

### 19.3 Mocking

Used Moq to isolate application components and mock dependencies.

This allows tests to verify application behavior without requiring every test to connect to a real database or external service.

### 19.4 Angular Testing

Used Jasmine and Karma for Angular unit testing.

Tested:

- Components.
- Services.
- HTTP interactions.
- Mocked dependencies.
- Successful and unsuccessful scenarios.
- Form and UI behavior.

### 19.5 Latest Recorded Test Results

| Test Suite | Passed | Failed |
|---|---:|---:|
| Backend | 122 | 0 |
| Angular | 298 | 0 |

These are the latest recorded successful results; rerun the test suites before creating a new release.

### Run Backend Tests

From the repository root:

```bash
dotnet test backend/HelpDesk.slnx -c Release
```

### Run Angular Tests

From the frontend directory:

```bash
cd frontend/helpdesk-client
npm test -- --watch=false
```

### Run Angular Production Build

```bash
npm run build -- --configuration production
```

---

## 20. Module – GitHub Actions Continuous Integration

Implemented a GitHub Actions CI workflow.

The workflow automates build and test verification when changes are pushed or pull requests are created.

### Backend CI

- Set up the .NET SDK.
- Restore NuGet dependencies.
- Build the backend.
- Run backend tests.

### Frontend CI

- Set up Node.js.
- Install dependencies.
- Run Angular tests.
- Generate the Angular production build.

### Benefits

- Detects build errors early.
- Verifies changes before merging.
- Reduces manual verification.
- Helps maintain code quality across feature branches.

---

## 21. Phase 4 – Security Hardening

Completed security-focused improvements to the application.

### 21.1 Role-Based API Protection

Reviewed protected API endpoints to ensure that the correct roles can access the required operations.

### 21.2 Customer Ticket Ownership

Implemented backend checks to ensure Customers can access only their own tickets.

Ticket ownership is determined using authenticated user information rather than trusting a user ID supplied by the frontend.

### 21.3 CustomerOnly Policy

Added a dedicated Customer authorization policy for customer-specific operations.

### 21.4 Agent Assignment Validation

Verified that Agents can only access and update tickets assigned to them.

### 21.5 Secure File Uploads

Implemented:

- Extension allowlisting.
- File size restrictions.
- File count restrictions.
- Server-generated file names.
- Storage outside the public web root.
- Authorization checks for ticket-related files.

### 21.6 JWT Configuration Validation

Added validation for important JWT configuration values during application startup.

The application requires valid authentication configuration rather than silently running with missing or invalid signing settings.

### 21.7 Secret Management

Sensitive configuration is supplied through environment variables or development secret storage.

Examples include:

- JWT signing key.
- SQL Server password.
- Initial administrator credentials.

Secrets must never be committed to the repository.

### 21.8 Dependency and Security Review

Reviewed application dependencies and security-sensitive implementation areas.

Avoid forcing major framework upgrades simply to remove every development-only audit warning, because this can introduce incompatible dependency versions.

---

## 22. Phase 5 – Release Management and Docker Deployment

Prepared the application for containerized deployment using Docker and Docker Compose.

### 22.1 Docker Architecture

The deployment consists of three primary containers:

| Container | Responsibility |
|---|---|
| Frontend | Angular application hosted by Nginx |
| API | ASP.NET Core Web API |
| Database | Microsoft SQL Server 2022 |

### 22.2 Backend Dockerfile

Implemented a multi-stage Docker build.

The build stage uses the .NET SDK image to restore dependencies and publish the API.

The final stage uses the smaller ASP.NET Core runtime image to run the published application.

Benefits:

- Smaller runtime image.
- Separation of build and runtime dependencies.
- Consistent deployment environment.

### 22.3 Frontend Dockerfile

Implemented a multi-stage Angular Docker build.

The build stage:

1. Uses Node.js.
2. Installs dependencies using `npm ci`.
3. Generates the Angular production build.

The final stage:

1. Uses Nginx.
2. Copies the production frontend files.
3. Serves the Angular application.

### 22.4 Nginx Reverse Proxy

Configured Nginx to:

- Serve the Angular application.
- Support Angular SPA route fallback.
- Forward `/api/` requests to the backend container.
- Forward `/hubs/` requests to the backend.
- Support WebSocket connections for SignalR.

This allows the frontend and API to be accessed through the same application origin.

### 22.5 Docker Compose

Configured Docker Compose to manage:

- Angular frontend container.
- ASP.NET Core API container.
- SQL Server container.
- Database persistent volume.
- Ticket attachment persistent volume.
- Container environment variables.
- Service dependencies and health checks.

### 22.6 Database Migrations and Initial Admin

The API performs database migrations during application startup and seeds the initial administrator using configured credentials.

This helps prepare the database automatically when deploying the application.

### 22.7 Persistent Storage

Configured named Docker volumes for:

- SQL Server database files.
- Ticket attachments.

This ensures that application data and uploaded files are not lost simply because containers are recreated.

---

## 23. Running HelpDesk with Docker Compose

### Prerequisites

- Docker Desktop installed.
- Docker Desktop running with the Linux container engine.
- Sufficient system resources for SQL Server and the application.

### Step 1 – Clone the Repository

```bash
git clone https://github.com/Kalpnaa/HelpDesk-Kalpana.git
```

Navigate to the repository:

```bash
cd HelpDesk-Kalpana
```

### Step 2 – Configure Environment Variables

Create a local `.env` file from the example:

**PowerShell:**

```powershell
Copy-Item .env.example .env
```

Open `.env` and configure strong, unique values.

Example structure:

```env
MSSQL_SA_PASSWORD=YOUR_STRONG_SQL_PASSWORD

JWT_KEY=YOUR_RANDOM_SECRET_AT_LEAST_32_BYTES
JWT_ISSUER=HelpDesk
JWT_AUDIENCE=HelpDeskClient
JWT_EXPIRY_MINUTES=60

INITIAL_ADMIN_NAME=HelpDesk Administrator
INITIAL_ADMIN_EMAIL=admin@example.com
INITIAL_ADMIN_PASSWORD=YOUR_STRONG_ADMIN_PASSWORD

OLLAMA_BASE_URL=http://host.docker.internal:11434/
```

**Important:**

- Replace all placeholder values.
- Use strong, unique passwords.
- Use a sufficiently long random JWT signing key.
- Never commit `.env` to Git.
- Keep `.env.example` free of real credentials.

### Step 3 – Validate Docker Compose Configuration

```bash
docker compose config --quiet
```

If the command completes successfully, the Compose configuration is valid.

### Step 4 – Build and Start the Application

```bash
docker compose up --build -d
```

This builds the required images and starts the containers in the background.

### Step 5 – Verify Container Status

```bash
docker compose ps
```

The frontend, API and database containers should be running.

### Step 6 – Open HelpDesk

Open:

`http://localhost`

The Nginx frontend serves the Angular application and forwards API requests to the backend.

### Step 7 – View Application Logs

All services:

```bash
docker compose logs -f
```

API logs:

```bash
docker compose logs -f api
```

Frontend logs:

```bash
docker compose logs -f frontend
```

Database logs:

```bash
docker compose logs -f db
```

### Step 8 – Stop the Application

```bash
docker compose down
```

This stops and removes the containers while preserving named volumes.

**Warning:** The following command also removes named volumes and therefore deletes persistent database and attachment data:

```bash
docker compose down -v
```

Use it only when intentionally resetting the deployment data.

---

## 24. Environment Variables

The Docker deployment uses environment variables to keep configuration separate from application code.

| Variable | Purpose |
|---|---|
| `MSSQL_SA_PASSWORD` | SQL Server administrator password |
| `JWT_KEY` | JWT signing key |
| `JWT_ISSUER` | JWT issuer |
| `JWT_AUDIENCE` | JWT audience |
| `JWT_EXPIRY_MINUTES` | JWT expiration duration |
| `INITIAL_ADMIN_NAME` | Initial administrator's name |
| `INITIAL_ADMIN_EMAIL` | Initial administrator's email |
| `INITIAL_ADMIN_PASSWORD` | Initial administrator's password |
| `OLLAMA_BASE_URL` | Ollama service URL |

The `.env` file is excluded from version control.

---

## 25. Application URLs and Ports

### Local Development

| Service | URL |
|---|---|
| Angular frontend | `http://localhost:4200` |
| ASP.NET Core API | `http://localhost:5029` |
| Swagger UI | `http://localhost:5029/swagger` |
| SignalR hub | `http://localhost:5029/hubs/ticket-chat` |

### Docker Deployment

| Service | URL |
|---|---|
| Angular frontend through Nginx | `http://localhost` |
| API through host port | `http://localhost:5029` |
| Swagger UI | `http://localhost:5029/swagger` |
| SignalR through Nginx | `http://localhost/hubs/ticket-chat` |
| SQL Server host binding | `127.0.0.1:1433` |

Inside Docker Compose, the API connects to SQL Server using the database service name rather than `localhost`.

---

## 26. Troubleshooting

### Docker Desktop Is Not Running

Start Docker Desktop and verify that the Linux container engine is available.

```bash
docker info
```

### Port Already in Use

Check whether another application is using the required ports:

- 80 – Nginx frontend.
- 1433 – SQL Server.
- 5029 – ASP.NET Core API.

Stop the conflicting process or update the relevant port mapping.

### API Container Is Not Starting

Inspect the API logs:

```bash
docker compose logs api
```

Check:

- Database connection settings.
- JWT configuration.
- Initial administrator settings.
- CORS allowed origins.
- Database readiness.

### Database Connection Problems

Verify that the database container is healthy:

```bash
docker compose ps
```

Inspect database logs:

```bash
docker compose logs db
```

### Ollama Is Not Available

AI knowledge-base functionality requires Ollama to be running and accessible from the API container.

For local Ollama running on the host machine, the configured Docker URL can use:

`http://host.docker.internal:11434/`

Verify that the required Ollama model is installed and available.

### Uploaded Files Are Missing

Verify that the ticket attachment volume is configured and mounted correctly.

### Different Local and Docker Data

The Docker deployment uses its own SQL Server container and persistent database volume.

Data in a separate local SQL Server instance is not automatically copied into the Docker database.

---

## 27. Overall System Architecture

```text
                      HelpDesk Application
                              |
                       Angular Frontend
                              |
                         Nginx Server
                              |
                 ---------------------------
                 |                         |
              REST API                 SignalR
                 |                         |
                 -------- ASP.NET Core ----
                              |
                ----------------------------
                |            |             |
            Controllers   Services       Hubs
                |            |             |
                ------------ DTOs ----------
                              |
                    Entity Framework Core
                              |
                      SQL Server Database
                              |
             --------------------------------
             |              |               |
          Tickets       Users & Roles    Knowledge Articles
             |
       Ticket Messages

          ASP.NET Core Services
                 |
          -----------------
          |               |
      File Storage      Ollama
          |
    Ticket Attachments

         Docker Compose
          |
    -------------------------
    |           |           |
  Frontend     API       SQL Server
  Container  Container   Container
```

### Communication Flow

1. Users interact with the Angular frontend.
2. Nginx serves the frontend and forwards API requests.
3. ASP.NET Core authenticates and authorizes requests.
4. Controllers communicate with application services.
5. Services use EF Core to access SQL Server.
6. SignalR handles real-time ticket communication.
7. Ollama provides local AI model functionality.
8. Ticket attachments are stored in persistent file storage.

---

## 28. Git and Release Workflow

The project follows a feature-branch workflow.

### Feature Development

1. Create a feature branch.
2. Implement the feature.
3. Run relevant tests.
4. Review the code changes.
5. Commit with a meaningful message.
6. Push the feature branch.
7. Create a Pull Request.
8. Review and merge into the main branch.

### Release Preparation

The release process includes:

1. Complete the planned modules.
2. Update project documentation.
3. Verify environment configuration.
4. Run backend tests.
5. Run Angular tests.
6. Build backend and frontend in Release/production configurations.
7. Validate Docker Compose configuration.
8. Verify the Docker deployment.
9. Create a release branch.
10. Commit and push release changes.
11. Create a Pull Request into main.
12. Merge the approved release.
13. Create and push a semantic version tag.

### Semantic Versioning

The project uses semantic versioning:

`MAJOR.MINOR.PATCH`

For example:

- `1.0.0` – Initial stable release.
- `1.0.1` – Backward-compatible bug fixes.
- `1.1.0` – Backward-compatible feature additions.
- `2.0.0` – Breaking changes.

---

## 29. Verification Commands

### Backend Build

From the repository root:

```bash
dotnet build backend/HelpDesk.slnx -c Release
```

### Backend Tests

```bash
dotnet test backend/HelpDesk.slnx -c Release
```

### Frontend Tests

```bash
cd frontend/helpdesk-client
npm test -- --watch=false
```

### Frontend Production Build

```bash
npm run build -- --configuration production
```

### Docker Compose Validation

From the repository root:

```bash
docker compose config --quiet
```

### Docker Container Status

```bash
docker compose ps
```

---

## 30. Overall Project Development Timeline

| Phase | Work Completed |
|---|---|
| Phase 1 | Initial setup, authentication, authorization, ticket backend and Angular UI |
| Phase 2 | API integration, automatic logout, backend testing, Angular testing and GitHub Actions CI |
| Phase 3 | Logging, frontend error handling, real-time chat, AI knowledge base, UTC handling, SLA tracking, query optimization, caching, file uploads and Angular performance |
| Phase 4 | Security hardening, authorization policies, ownership validation, secure uploads and configuration validation |
| Phase 5 | Release preparation, Dockerfiles, Nginx reverse proxy, Docker Compose, persistent volumes and deployment documentation |

---

## 31. Final Project Outcome

HelpDesk is a full-stack IT support ticket management system that provides centralized ticket handling and role-based support workflows.

The application supports:

- Customers creating and tracking support tickets.
- Agents managing assigned tickets.
- Managers assigning tickets and monitoring support operations.
- Admins managing users and accessing overall ticket information.
- Real-time communication between Customers and assigned Agents.
- AI-assisted knowledge-base article generation.
- Secure ticket file attachments.
- UTC timestamp handling and SLA deadline management.
- Efficient backend queries and caching.
- Optimized Angular rendering and lazy-loaded routes.
- Automated backend and frontend tests.
- CI through GitHub Actions.
- Containerized deployment using Docker Compose.

The application combines Angular, ASP.NET Core Web API, Entity Framework Core, SQL Server, SignalR and Ollama into a structured full-stack solution.

The implementation emphasizes separation of concerns, DTO-based communication, server-side authorization, secure configuration, maintainability, automated testing and deployment readiness.

---

## 32. Future Improvements

Potential future enhancements include:

- Email notifications for ticket updates.
- Advanced SLA escalation and reporting.
- More detailed ticket analytics.
- Knowledge-base search and recommendation improvements.
- Production cloud deployment.
- Centralized production monitoring.
- Additional automated integration and end-to-end tests.
- Automated database backup and recovery.

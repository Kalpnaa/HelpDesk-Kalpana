namespace HelpDesk.Api.Constants;

public static class AuthorizationPolicies
{
    public const string CustomerOnly = "CustomerOnly";
    public const string AgentOnly = "AgentOnly";
    public const string ManagerOrAdmin = "ManagerOrAdmin";
    public const string AgentOrManager = "AgentOrManager";
    public const string AdminOnly = "AdminOnly";
    public const string TicketAccess = "TicketAccess";
}

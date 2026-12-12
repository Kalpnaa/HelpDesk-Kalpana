
namespace HelpDesk.Api.Interfaces;

public interface IOllamaService
{
    Task<GeneratedArticleContent?> GenerateArticleAsync(
        string ticketTitle,
        string ticketDescription,
        string category,
        string conversation,
        CancellationToken cancellationToken = default);
}

public class GeneratedArticleContent
{
    public string Title { get; set; } = string.Empty;
    public string Problem { get; set; } = string.Empty;
    public string RootCause { get; set; } = string.Empty;
    public string Solution { get; set; } = string.Empty;
    public List<string> Steps { get; set; } = [];
    public string Category { get; set; } = string.Empty;
}

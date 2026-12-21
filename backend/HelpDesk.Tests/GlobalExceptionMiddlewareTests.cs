
using System.Text.Json;
using HelpDesk.Api.Middleware;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;

namespace HelpDesk.Tests;

public class GlobalExceptionMiddlewareTests
{
    private readonly Mock<ILogger<GlobalExceptionMiddleware>> _loggerMock = new();

    [Fact]
    public async Task InvokeAsync_DoesNotChangeResponse_WhenNoExceptionOccurs()
    {
        // Arrange
        RequestDelegate next = context => Task.CompletedTask;

        var middleware = new GlobalExceptionMiddleware(
            next,
            _loggerMock.Object);

        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();

        // Act
        await middleware.InvokeAsync(context);

        // Assert
        Assert.Equal(
            StatusCodes.Status200OK,
            context.Response.StatusCode);

        _loggerMock.Verify(
            logger => logger.Log(
                It.IsAny<LogLevel>(),
                It.IsAny<EventId>(),
                It.IsAny<It.IsAnyType>(),
                It.IsAny<Exception?>(),
                It.IsAny<Func<It.IsAnyType, Exception?, string>>()),
            Times.Never);
    }

    [Fact]
    public async Task InvokeAsync_Returns500_WhenExceptionOccurs()
    {
        // Arrange
        RequestDelegate next = context =>
            throw new InvalidOperationException("Something went wrong");

        var middleware = new GlobalExceptionMiddleware(
            next,
            _loggerMock.Object);

        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();

        // Act
        await middleware.InvokeAsync(context);

        // Assert
        Assert.Equal(
            StatusCodes.Status500InternalServerError,
            context.Response.StatusCode);

        Assert.StartsWith(
            "application/problem+json",
            context.Response.ContentType ?? string.Empty);

        _loggerMock.Verify(
            logger => logger.Log(
                LogLevel.Error,
                It.IsAny<EventId>(),
                It.Is<It.IsAnyType>((state, type) =>
                    state != null && state.ToString()!.Contains("unexpected error")),
                It.IsAny<Exception?>(),
                It.IsAny<Func<It.IsAnyType, Exception?, string>>()),
            Times.Once);
    }

    [Fact]
    public async Task InvokeAsync_ReturnsProblemDetails_WhenExceptionOccurs()
    {
        // Arrange
        RequestDelegate next = context =>
            throw new Exception("Test exception");

        var middleware = new GlobalExceptionMiddleware(
            next,
            _loggerMock.Object);

        var context = new DefaultHttpContext();
        context.Request.Path = "/api/tickets";
        context.TraceIdentifier = "test-trace-123";
        context.Response.Body = new MemoryStream();

        // Act
        await middleware.InvokeAsync(context);

        // Assert
        context.Response.Body.Position = 0;

        using var document = await JsonDocument.ParseAsync(
            context.Response.Body);

        var json = document.RootElement;

        Assert.Equal(
            500,
            json.GetProperty("status").GetInt32());

        Assert.Equal(
            "An unexpected error occurred.",
            json.GetProperty("title").GetString());

        Assert.Equal(
            "Please try again later.",
            json.GetProperty("detail").GetString());

        Assert.Equal(
            "/api/tickets",
            json.GetProperty("instance").GetString());

        Assert.Equal(
            "test-trace-123",
            json.GetProperty("traceId").GetString());
    }

    [Fact]
    public async Task InvokeAsync_RethrowsException_WhenResponseHasAlreadyStarted()
    {
        // Arrange
        RequestDelegate next = context =>
            throw new InvalidOperationException("Test exception");

        var middleware = new GlobalExceptionMiddleware(
            next,
            _loggerMock.Object);

        var context = new DefaultHttpContext();

        context.Features.Set<IHttpResponseFeature>(
            new StartedResponseFeature());

        // Act & Assert
        await Assert.ThrowsAsync<InvalidOperationException>(
            () => middleware.InvokeAsync(context));
    }

    // Simulates an HTTP response that has already started.
    private sealed class StartedResponseFeature : IHttpResponseFeature
    {
        public int StatusCode { get; set; } = 200;

        public string? ReasonPhrase { get; set; }

        public IHeaderDictionary Headers { get; set; } =
            new HeaderDictionary();

        public Stream Body { get; set; } = new MemoryStream();

        public bool HasStarted => true;

        public void OnStarting(Func<object, Task> callback, object state)
        {
        }

        public void OnCompleted(Func<object, Task> callback, object state)
        {
        }
    }
}

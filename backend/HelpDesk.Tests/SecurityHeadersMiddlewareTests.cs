using HelpDesk.Api.Middleware;
using Microsoft.AspNetCore.Http;
using Xunit;

namespace HelpDesk.Tests;

public class SecurityHeadersMiddlewareTests
{
    [Fact]
    public async Task InvokeAsync_AddsSecurityHeaders()
    {
        var middleware = new SecurityHeadersMiddleware(
            _ => Task.CompletedTask);

        var context = new DefaultHttpContext();

        await middleware.InvokeAsync(context);

        Assert.Equal(
            "nosniff",
            context.Response.Headers["X-Content-Type-Options"]);

        Assert.Equal(
            "DENY",
            context.Response.Headers["X-Frame-Options"]);

        Assert.Equal(
            "strict-origin-when-cross-origin",
            context.Response.Headers["Referrer-Policy"]);

        Assert.Contains(
            "camera=()",
            context.Response.Headers["Permissions-Policy"].ToString());

        Assert.Contains(
            "frame-ancestors 'none'",
            context.Response.Headers["Content-Security-Policy"].ToString());
    }

    [Fact]
    public async Task InvokeAsync_PreservesSwaggerUiFunctionality()
    {
        var middleware = new SecurityHeadersMiddleware(
            _ => Task.CompletedTask);

        var context = new DefaultHttpContext();
        context.Request.Path = "/swagger/index.html";

        await middleware.InvokeAsync(context);

        Assert.True(
            context.Response.Headers.ContainsKey("X-Frame-Options"));

        Assert.False(
            context.Response.Headers.ContainsKey("Content-Security-Policy"));
    }

    [Fact]
    public async Task InvokeAsync_CallsNextMiddleware()
    {
        var nextCalled = false;

        var middleware = new SecurityHeadersMiddleware(
            _ =>
            {
                nextCalled = true;
                return Task.CompletedTask;
            });

        await middleware.InvokeAsync(new DefaultHttpContext());

        Assert.True(nextCalled);
    }
}

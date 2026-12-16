using System.Net;
using System.Net.Http.Json;
using EssenceMvp.Application.Dtos;
using Microsoft.AspNetCore.Hosting;

namespace EssenceMvp.Tests.Integration;

// Login and register are public and each login costs a PBKDF2 hash: they must be rate limited.
public class AuthRateLimitTests
{
    private static HttpClient ClientWithLimit(int permits) =>
        new EssenceWebFactory()
            .WithWebHostBuilder(b => b.UseSetting("RateLimiting:AuthPermitPerMinute", permits.ToString()))
            .CreateClient();

    [Fact]
    public async Task Login_over_the_limit_is_429()
    {
        var client = ClientWithLimit(3);
        var bad = new LoginRequest("nobody@example.com", "wrong-password");

        for (var i = 0; i < 3; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync("/auth/login", bad)).StatusCode);

        Assert.Equal(HttpStatusCode.TooManyRequests, (await client.PostAsJsonAsync("/auth/login", bad)).StatusCode);
    }

    [Fact]
    public async Task Register_over_the_limit_is_429()
    {
        var client = ClientWithLimit(2);

        for (var i = 0; i < 2; i++)
            Assert.Equal(HttpStatusCode.Created,
                (await client.PostAsJsonAsync("/auth/register", new RegisterRequest($"u{i}@example.com", "Password123", "T"))).StatusCode);

        Assert.Equal(HttpStatusCode.TooManyRequests,
            (await client.PostAsJsonAsync("/auth/register", new RegisterRequest("u9@example.com", "Password123", "T"))).StatusCode);
    }
}

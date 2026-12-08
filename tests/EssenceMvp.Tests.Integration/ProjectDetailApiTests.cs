using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace EssenceMvp.Tests.Integration;

// Spec: odd/tasks/project-detail.md, T1 (S1, S2).
public class ProjectDetailApiTests : IClassFixture<EssenceWebFactory>
{
    private readonly EssenceWebFactory _factory;

    public ProjectDetailApiTests(EssenceWebFactory factory) => _factory = factory;

    private async Task<(int ProjectId, HttpClient Owner, HttpClient Other)> ArrangeAsync()
    {
        var id = Guid.NewGuid().ToString("N");
        var owner = _factory.CreateClientFor(await _factory.RegisterAsync($"owner-{id}@test.com"));
        var other = _factory.CreateClientFor(await _factory.RegisterAsync($"other-{id}@test.com"));
        var created = await owner.PostAsJsonAsync("/projects",
            new { name = "Billing", description = "Invoices", phase = "Discovery" });
        created.EnsureSuccessStatusCode();
        using var json = JsonDocument.Parse(await created.Content.ReadAsStringAsync());
        return (json.RootElement.GetProperty("id").GetInt32(), owner, other);
    }

    [Fact]
    public async Task Detail_without_session_is_401()
    {
        var (projectId, _, _) = await ArrangeAsync();
        var response = await _factory.CreateClientFor(null).GetAsync($"/projects/{projectId}");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Detail_of_another_users_project_is_404()
    {
        var (projectId, _, other) = await ArrangeAsync();
        var response = await other.GetAsync($"/projects/{projectId}");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Detail_of_missing_project_is_404()
    {
        var (_, owner, _) = await ArrangeAsync();
        var response = await owner.GetAsync("/projects/999999999");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}

using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace EssenceMvp.Tests.Integration;

// Needs the seeded alphas (db/essence_mvp_schema.sql), so it runs against real PostgreSQL.
// Spec: odd/tasks/project-detail.md, T1 (S1).
public class PostgresProjectDetailTests : IClassFixture<PostgresWebFactory>
{
    private readonly PostgresWebFactory _factory;

    public PostgresProjectDetailTests(PostgresWebFactory factory) => _factory = factory;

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

    [PostgresFact]
    public async Task Detail_returns_project_health_and_seven_alphas_with_checklists()
    {
        var (projectId, owner, _) = await ArrangeAsync();

        var response = await owner.GetAsync($"/projects/{projectId}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var root = json.RootElement;
        Assert.Equal(projectId, root.GetProperty("id").GetInt32());
        Assert.Equal("Billing", root.GetProperty("name").GetString());
        Assert.Equal("Invoices", root.GetProperty("description").GetString());
        Assert.Equal("Discovery", root.GetProperty("phase").GetString());
        Assert.Contains(root.GetProperty("overallHealth").GetString(), new[] { "green", "yellow", "red" });
        Assert.Equal(JsonValueKind.Number, root.GetProperty("healthScore").ValueKind);
        Assert.Equal(JsonValueKind.String, root.GetProperty("healthClassification").ValueKind);

        var alphas = root.GetProperty("alphas").EnumerateArray().ToList();
        Assert.Equal(7, alphas.Count);
        foreach (var alpha in alphas)
        {
            Assert.Equal(0, alpha.GetProperty("currentStateNumber").GetInt32());
            Assert.True(alpha.GetProperty("maxStateNumber").GetInt32() > 0);
            Assert.False(string.IsNullOrEmpty(alpha.GetProperty("alphaName").GetString()));
            var states = alpha.GetProperty("states").EnumerateArray().ToList();
            Assert.Equal(alpha.GetProperty("maxStateNumber").GetInt32(), states.Count);
            var criterion = states[0].GetProperty("criteria")[0];
            Assert.True(criterion.GetProperty("id").GetInt32() > 0);
            Assert.False(criterion.GetProperty("isAchieved").GetBoolean());
        }
    }

    [PostgresFact]
    public async Task Detail_reflects_a_saved_evaluation()
    {
        var (projectId, owner, _) = await ArrangeAsync();
        var detail = await owner.GetFromJsonAsync<JsonElement>($"/projects/{projectId}");
        var alpha = detail.GetProperty("alphas")[0];
        var alphaId = alpha.GetProperty("alphaId").GetInt32();
        var firstState = alpha.GetProperty("states")[0];
        var answers = firstState.GetProperty("criteria").EnumerateArray()
            .Select(c => new { stateChecklistId = c.GetProperty("id").GetInt32(), isAchieved = true })
            .ToArray();

        (await owner.PostAsJsonAsync("/evaluation/alpha", new { projectId, alphaId, answers }))
            .EnsureSuccessStatusCode();

        var after = await owner.GetFromJsonAsync<JsonElement>($"/projects/{projectId}");
        var updated = after.GetProperty("alphas").EnumerateArray()
            .Single(a => a.GetProperty("alphaId").GetInt32() == alphaId);
        Assert.Equal(firstState.GetProperty("stateNumber").GetInt32(),
            updated.GetProperty("currentStateNumber").GetInt32());
        Assert.All(updated.GetProperty("states")[0].GetProperty("criteria").EnumerateArray(),
            c => Assert.True(c.GetProperty("isAchieved").GetBoolean()));
    }
}

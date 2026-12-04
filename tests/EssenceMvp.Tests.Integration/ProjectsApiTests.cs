using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using EssenceMvp.Application.Dtos;

namespace EssenceMvp.Tests.Integration;

// Spec: gestion-proyectos, phase 1 (cases P1-P12 in PRUEBAS.md).
public class ProjectsApiTests : IClassFixture<EssenceWebFactory>
{
    private readonly EssenceWebFactory _factory;

    public ProjectsApiTests(EssenceWebFactory factory) => _factory = factory;

    private async Task<HttpClient> SignedInClientAsync()
    {
        var session = await _factory.RegisterAsync($"user-{Guid.NewGuid():N}@test.com");
        return _factory.CreateClientFor(session);
    }

    private static async Task<ProjectResponse> CreateAsync(HttpClient client, string name)
    {
        var response = await client.PostAsJsonAsync("/projects", new { name });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProjectResponse>())!;
    }

    private static async Task<List<ProjectResponse>> ListAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<List<ProjectResponse>>("/projects"))!;

    // Field names reported in a 400 validation response.
    private static async Task<IEnumerable<string>> ErrorFieldsAsync(HttpResponseMessage response)
    {
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return json.RootElement.GetProperty("errors").EnumerateObject().Select(p => p.Name).ToList();
    }

    [Fact] // P1
    public async Task List_without_session_is_401()
    {
        var response = await _factory.CreateClientFor(null).GetAsync("/projects");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact] // P2
    public async Task Create_without_session_is_401()
    {
        var response = await _factory.CreateClientFor(null).PostAsJsonAsync("/projects", new { name = "X" });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact] // P3
    public async Task Delete_without_session_is_401()
    {
        var owner = await SignedInClientAsync();
        var project = await CreateAsync(owner, "Mine");
        var response = await _factory.CreateClientFor(null).DeleteAsync($"/projects/{project.Id}");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact] // P4
    public async Task Create_returns_201_with_the_project()
    {
        var client = await SignedInClientAsync();
        var response = await client.PostAsJsonAsync("/projects",
            new { name = "Billing", description = "Invoices", phase = "Discovery" });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var project = (await response.Content.ReadFromJsonAsync<ProjectResponse>())!;
        Assert.True(project.Id > 0);
        Assert.Equal("Billing", project.Name);
        Assert.Equal("Invoices", project.Description);
        Assert.Equal("Discovery", project.Phase);
    }

    [Theory] // P5, P6, P7
    [InlineData("", null, "Name")]
    [InlineData(null, null, "Name")]
    [InlineData("201", null, "Name")]
    [InlineData("ok", "101", "Phase")]
    public async Task Create_with_invalid_data_is_400_naming_the_field(string? name, string? phase, string field)
    {
        // "201" / "101" stand for a text of that many characters.
        if (name == "201") name = new string('a', 201);
        if (phase == "101") phase = new string('a', 101);
        var client = await SignedInClientAsync();

        var response = await client.PostAsJsonAsync("/projects", new { name, phase });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains(field, await ErrorFieldsAsync(response), StringComparer.OrdinalIgnoreCase);
    }

    [Fact] // P8
    public async Task List_shows_only_own_projects_newest_first()
    {
        var me = await SignedInClientAsync();
        var other = await SignedInClientAsync();
        var first = await CreateAsync(me, "First");
        var second = await CreateAsync(me, "Second");
        await CreateAsync(other, "Not mine");

        var list = await ListAsync(me);

        Assert.Equal(new[] { second.Id, first.Id }, list.Select(p => p.Id));
    }

    [Fact] // P9
    public async Task New_project_starts_with_its_essence_alphas()
    {
        var client = await SignedInClientAsync();
        var project = await CreateAsync(client, "Fresh");

        var response = await client.GetAsync($"/evaluation/health/{project.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact] // P10
    public async Task Owner_deletes_project_and_it_leaves_the_list()
    {
        var client = await SignedInClientAsync();
        var project = await CreateAsync(client, "Temporary");

        var response = await client.DeleteAsync($"/projects/{project.Id}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.DoesNotContain(await ListAsync(client), p => p.Id == project.Id);
    }

    [Fact] // P11
    public async Task Deleting_another_users_project_is_404_and_keeps_it()
    {
        var owner = await SignedInClientAsync();
        var other = await SignedInClientAsync();
        var project = await CreateAsync(owner, "Mine");

        var response = await other.DeleteAsync($"/projects/{project.Id}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Contains(await ListAsync(owner), p => p.Id == project.Id);
    }

    [Fact] // P12
    public async Task Deleting_a_missing_project_is_404()
    {
        var client = await SignedInClientAsync();
        var response = await client.DeleteAsync("/projects/999999");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}

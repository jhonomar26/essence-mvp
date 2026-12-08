using EssenceMvp.Domain.Entities;

namespace EssenceMvp.Application.Dtos;

public record CreateProjectRequest(string Name, string? Description, string? Phase);

public record ProjectResponse(int Id, string Name, string? Description, string? Phase, DateTimeOffset CreatedAt)
{
    public static ProjectResponse From(Project project) =>
        new(project.Id, project.Name, project.Description, project.Phase, project.CreatedAt);
}

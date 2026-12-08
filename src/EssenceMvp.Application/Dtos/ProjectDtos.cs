using EssenceMvp.Domain.Entities;

namespace EssenceMvp.Application.Dtos;

public record CreateProjectRequest(string Name, string? Description, string? Phase);

public record ProjectResponse(int Id, string Name, string? Description, string? Phase, DateTimeOffset CreatedAt)
{
    public static ProjectResponse From(Project project) =>
        new(project.Id, project.Name, project.Description, project.Phase, project.CreatedAt);
}

public record ProjectDetailResponse(
    int Id, string Name, string? Description, string? Phase,
    string OverallHealth, decimal HealthScore, string HealthClassification,
    decimal AverageProgress, decimal ProgressDispersion,
    List<AlphaDetailResponse> Alphas)
{
    public static ProjectDetailResponse From(ProjectDetailComposerResult detail)
    {
        var vm = detail.ViewModel;
        return new(vm.Id, vm.Name, vm.Description, vm.Phase,
            // Lowercase like the DB enum; mapped here so other endpoints keep their shape.
            vm.OverallHealth.ToString().ToLowerInvariant(),
            vm.HealthScore, vm.HealthClassification, vm.AverageProgress, vm.ProgressDispersion,
            vm.AlphaProgress.Select(a => new AlphaDetailResponse(
                a.AlphaId, a.AlphaName, a.AreaOfConcern, a.CurrentStateNumber, a.MaxStateNumber,
                a.CurrentStateName, a.Progress,
                detail.AlphaChecklists.GetValueOrDefault(a.AlphaId) ?? new())).ToList());
    }
}

public record AlphaDetailResponse(
    int AlphaId, string AlphaName, string AreaOfConcern,
    short CurrentStateNumber, short MaxStateNumber, string CurrentStateName, decimal Progress,
    List<AlphaChecklistDto> States);

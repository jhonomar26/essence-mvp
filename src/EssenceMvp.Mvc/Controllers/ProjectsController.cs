using System.Security.Claims;
using EssenceMvp.Application.Dtos;
using EssenceMvp.Application.Exceptions;
using EssenceMvp.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EssenceMvp.Mvc.Controllers;

// The signed-in user's projects. A foreign project answers like a missing one (404).
[Authorize]
[Route("projects")]
[ApiController]
public class ProjectsController : ControllerBase
{
    private readonly IProjectService _projectService;
    private readonly IProjectDetailComposerService _detailComposer;

    public ProjectsController(IProjectService projectService, IProjectDetailComposerService detailComposer)
    {
        _projectService = projectService;
        _detailComposer = detailComposer;
    }

    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET /projects — newest first
    [HttpGet("")]
    public async Task<IActionResult> List()
    {
        var projects = await _projectService.GetUserProjectsAsync(UserId);
        return Ok(projects.Select(ProjectResponse.From));
    }

    // GET /projects/{projectId} — project, health and its 7 alphas with every state's checklist
    [HttpGet("{projectId}")]
    public async Task<IActionResult> Detail(int projectId)
    {
        var detail = await _detailComposer.GetProjectDetailAsync(projectId, UserId)
            ?? throw new NotFoundException("Project not found");
        return Ok(ProjectDetailResponse.From(detail));
    }

    // POST /projects — also starts the project's Essence alphas at state 0
    [HttpPost("")]
    public async Task<IActionResult> Create(CreateProjectRequest request)
    {
        var project = await _projectService.CreateProjectAsync(
            UserId, request.Name, request.Description, request.Phase);
        return StatusCode(StatusCodes.Status201Created, ProjectResponse.From(project));
    }

    // DELETE /projects/{projectId} — cascades to everything that depends on the project
    [HttpDelete("{projectId}")]
    public async Task<IActionResult> Delete(int projectId)
    {
        if (!await _projectService.DeleteProjectAsync(projectId, UserId))
            throw new NotFoundException("Project not found");
        return NoContent();
    }
}

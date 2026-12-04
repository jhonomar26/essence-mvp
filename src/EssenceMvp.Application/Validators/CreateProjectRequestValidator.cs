using EssenceMvp.Application.Dtos;
using FluentValidation;

namespace EssenceMvp.Application.Validators;

// Length limits mirror the `project` table columns (name VARCHAR(200), phase VARCHAR(100)).
public class CreateProjectRequestValidator : AbstractValidator<CreateProjectRequest>
{
    public CreateProjectRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Phase).MaximumLength(100).When(x => x.Phase is not null);
    }
}

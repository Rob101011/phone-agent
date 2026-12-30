using Microsoft.AspNetCore.Http.HttpResults;
using PhoneAgent.Api.Data;

namespace PhoneAgent.Api.Endpoints;

public static class HealthEndpoints
{
    public static void MapHealthEndpoints(this WebApplication app)
    {
        app.MapGet("/health/ready", CheckReadinessAsync)
            .WithName("GetReadiness")
            .WithTags("Health");
    }

    private static async Task<Results<Ok<ReadinessResponse>, ProblemHttpResult>> CheckReadinessAsync(
        PhoneAgentDbContext dbContext,
        CancellationToken cancellationToken)
    {
        if (!await dbContext.Database.CanConnectAsync(cancellationToken))
        {
            return TypedResults.Problem(statusCode: StatusCodes.Status503ServiceUnavailable,
                title: "Database unavailable");
        }

        return TypedResults.Ok(new ReadinessResponse("ready", "connected"));
    }
}

/// <summary>Reports API and database readiness.</summary>
public sealed record ReadinessResponse(string Status, string Database);
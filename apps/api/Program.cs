using Microsoft.EntityFrameworkCore;
using PhoneAgent.Api.Data;
using PhoneAgent.Api.Endpoints;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("PhoneAgent")
    ?? throw new InvalidOperationException("Connection string 'PhoneAgent' is required.");

builder.Services.AddProblemDetails();
builder.Services.AddHealthChecks();
builder.Services.AddDbContext<PhoneAgentDbContext>(options => options.UseNpgsql(connectionString));
builder.Services.AddCors(options =>
{
    var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
        ?? ["http://localhost:5173"];

    options.AddDefaultPolicy(policy =>
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();

app.UseExceptionHandler();
app.UseCors();

app.MapGet("/", () => TypedResults.Ok(new { name = "Phone Agent API", status = "ready" }))
    .WithName("GetApiStatus");

app.MapHealthChecks("/health");
app.MapHealthEndpoints();

app.Run();

public partial class Program { }

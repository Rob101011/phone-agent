using Microsoft.EntityFrameworkCore;

namespace PhoneAgent.Api.Data;

public sealed class PhoneAgentDbContext : DbContext
{
    public PhoneAgentDbContext(DbContextOptions<PhoneAgentDbContext> options)
        : base(options)
    {
    }
}
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Serilog;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.Extensions;
using TPCS.Api.Filters;
using TPCS.Api.Middleware;

// Bootstrap logger — captures startup errors before appsettings is loaded
Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    Log.Information("Starting TPCS API");

    var builder = WebApplication.CreateBuilder(args);

    // Replace default .NET logging with Serilog (reads config from appsettings.json)
    builder.Host.UseSerilog((ctx, svc, cfg) =>
        cfg.ReadFrom.Configuration(ctx.Configuration)
           .ReadFrom.Services(svc)
           .Enrich.FromLogContext());

    // Add services to the container
    builder.Services.AddControllers(options =>
    {
        options.Filters.Add<ValidationFilter>();
    })
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
    });

    // Suppress [ApiController]'s built-in ProblemDetails on validation failure
    // so our ValidationFilter can return ApiResponse<object> instead
    builder.Services.Configure<Microsoft.AspNetCore.Mvc.ApiBehaviorOptions>(options =>
    {
        options.SuppressModelStateInvalidFilter = true;
    });

    // MySQL database connection via EF Core
    var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
    builder.Services.AddDbContext<AppDbContext>(options =>
        options.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString)));

    // Thepvimol remote database connection (vw_order)
    var thepvimolConnectionString = builder.Configuration.GetConnectionString("ThepvimolConnection");
    builder.Services.AddDbContext<ThepvimolDbContext>(options =>
        options.UseMySql(thepvimolConnectionString, ServerVersion.AutoDetect(thepvimolConnectionString)));

    // Repository & Business layers
    builder.Services.AddRepositories();
    builder.Services.AddBusinessServices();

    // CORS policy (frontend origins are configured in appsettings.json → "Cors:AllowedOrigins")
    var corsOrigins = builder.Configuration
        .GetSection("Cors:AllowedOrigins")
        .Get<string[]>() ?? Array.Empty<string>();
    builder.Services.AddCors(options =>
    {
        options.AddPolicy("AllowFrontend", policy =>
        {
            policy.WithOrigins(corsOrigins)
                .AllowAnyHeader()
                .AllowAnyMethod();
        });
    });

    // JWT Authentication
    var jwtConfig = builder.Configuration.GetSection("Jwt");
    var secretKey = Encoding.UTF8.GetBytes(jwtConfig["SecretKey"]!);
    builder.Services.AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtConfig["Issuer"],
            ValidAudience = jwtConfig["Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(secretKey)
        };
    });
    builder.Services.AddAuthorization();

    // Swagger/OpenAPI
    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen();

    var app = builder.Build();

    // Configure the HTTP request pipeline
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "TPCS API v1");
        options.RoutePrefix = "swagger";
    });

    // Global exception handler — must be first in the pipeline
    app.UseGlobalExceptionHandler();

    // Serilog HTTP request logging (after exception handler, before CORS/Auth)
    app.UseSerilogRequestLogging(options =>
    {
        options.MessageTemplate = "HTTP {RequestMethod} {RequestPath} → {StatusCode} ({Elapsed:0.0}ms)";
    });

    app.UseCors("AllowFrontend");

    app.UseAuthentication();
    app.UseAuthorization();
    app.UseSessionValidation();

    app.MapControllers();

    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "TPCS API failed to start");
}
finally
{
    Log.CloseAndFlush();
}

using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using TPCS.Api.DataAccess.Context;
using TPCS.Api.Extensions;

var builder = WebApplication.CreateBuilder(args);

// ✅ IMPORTANT: Bind to 0.0.0.0:5002 for LAN access
builder.WebHost.UseUrls("http://0.0.0.0:5002");

// --------------------
// Controllers
// --------------------
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
    });

// --------------------
// Database (MySQL)
// --------------------
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString)));

// --------------------
// Layers
// --------------------
// Thepvimol remote database connection (vw_order)
var thepvimolConnectionString = builder.Configuration.GetConnectionString("ThepvimolConnection");
builder.Services.AddDbContext<ThepvimolDbContext>(options =>
    options.UseMySql(thepvimolConnectionString, ServerVersion.AutoDetect(thepvimolConnectionString)));

// Repository & Business layers
builder.Services.AddRepositories();
builder.Services.AddBusinessServices();

// --------------------
// CORS
// --------------------
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(
                "http://localhost:3000",
                "http://192.168.1.63:3000",
                "http://100.116.98.5:3000"
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

// --------------------
// JWT Authentication
// --------------------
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

// --------------------
// Swagger
// --------------------
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// --------------------
// Middleware Order
// --------------------

app.UseCors("AllowFrontend");

app.UseAuthentication();
app.UseAuthorization();

app.UseSwagger();
app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint("/swagger/v1/swagger.json", "TPCS API v1");
    options.RoutePrefix = "swagger";
});

app.MapGet("/", () => "TPCS API is running");

app.MapControllers();

app.Run();

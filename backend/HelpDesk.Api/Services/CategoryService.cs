
using HelpDesk.Api.Data;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Interfaces;
using HelpDesk.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace HelpDesk.Api.Services;

public class CategoryService : ICategoryService
{
    private readonly ApplicationDbContext _context;
    private readonly IMemoryCache _cache;

    private const string ActiveCategoriesCacheKey = "ActiveCategories";
    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(10);

    public CategoryService(
        ApplicationDbContext context,
        IMemoryCache cache)
    {
        _context = context;
        _cache = cache;
    }

    public async Task<CategoryResponseDto?> CreateCategoryAsync(
        CreateCategoryDto dto)
    {
        var name = dto.Name.Trim();

        var exists = await _context.Categories
            .AnyAsync(c => c.Name.ToLower() == name.ToLower());

        if (exists)
            return null;

        var category = new Category
        {
            Name = name,
            Description = dto.Description?.Trim() ?? string.Empty,
            IsActive = true
        };

        _context.Categories.Add(category);
        await _context.SaveChangesAsync();

        _cache.Remove(ActiveCategoriesCacheKey);

        return MapToDto(category);
    }

    public async Task<List<CategoryResponseDto>> GetAllCategoriesAsync()
    {
        return await _cache.GetOrCreateAsync(
            ActiveCategoriesCacheKey,
            async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = CacheDuration;

                var categories = await _context.Categories
                    .AsNoTracking()
                    .Where(c => c.IsActive)
                    .ToListAsync();

                return categories.Select(MapToDto).ToList();
            }) ?? new List<CategoryResponseDto>();
    }

    public async Task<CategoryResponseDto?> GetCategoryByIdAsync(int id)
    {
        var category = await _context.Categories
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == id && c.IsActive);

        return category == null ? null : MapToDto(category);
    }

    public async Task<CategoryResponseDto?> UpdateCategoryAsync(
        int id,
        UpdateCategoryDto dto)
    {
        var category = await _context.Categories
            .FirstOrDefaultAsync(c => c.Id == id && c.IsActive);

        if (category == null)
            return null;

        var name = dto.Name.Trim();

        var duplicateExists = await _context.Categories.AnyAsync(
            c => c.Id != id &&
                 c.Name.ToLower() == name.ToLower());

        if (duplicateExists)
            return null;

        category.Name = name;
        category.Description = dto.Description?.Trim() ?? string.Empty;

        await _context.SaveChangesAsync();

        _cache.Remove(ActiveCategoriesCacheKey);

        return MapToDto(category);
    }

    public async Task<bool> DeactivateCategoryAsync(int id)
    {
        var category = await _context.Categories
            .FirstOrDefaultAsync(c => c.Id == id);

        if (category == null)
            return false;

        category.IsActive = false;

        await _context.SaveChangesAsync();

        _cache.Remove(ActiveCategoriesCacheKey);

        return true;
    }

    private static CategoryResponseDto MapToDto(Category category)
    {
        return new CategoryResponseDto
        {
            Id = category.Id,
            Name = category.Name,
            Description = category.Description,
            IsActive = category.IsActive
        };
    }
}

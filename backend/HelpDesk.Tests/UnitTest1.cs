
using HelpDesk.Api.Data;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Models;
using HelpDesk.Api.Services;
using HelpDesk.Tests.Helpers;
using Xunit;
using Microsoft.Extensions.Caching.Memory;

namespace HelpDesk.Tests;

public class CategoryServiceTests
{
    // Helper method to add test categories to the database
    private static async Task<Category> AddCategoryAsync(
        ApplicationDbContext context,
        string name,
        bool isActive = true,
        string? description = null)
    {
        var category = new Category
        {
            Name = name,
            Description = description ?? string.Empty,
            IsActive = isActive
        };

        context.Categories.Add(category);
        await context.SaveChangesAsync();

        return category;
    }

    // 1. Create category successfully
    [Fact]
    public async Task CreateCategoryAsync_ShouldCreateCategory_WhenNameIsUnique()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();
        var service = new CategoryService(
    context,
    new MemoryCache(new MemoryCacheOptions()));

        var dto = new CreateCategoryDto
        {
            Name = "Technical Support",
            Description = "Technical issues and support"
        };

        // Act
        var result = await service.CreateCategoryAsync(dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("Technical Support", result.Name);
        Assert.Equal("Technical issues and support", result.Description);
        Assert.True(result.IsActive);
    }

    // 2. Prevent duplicate category creation
    [Fact]
    public async Task CreateCategoryAsync_ShouldReturnNull_WhenNameAlreadyExists()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();
        await AddCategoryAsync(context, "Technical Support");

        var service = new CategoryService(
    context,
    new MemoryCache(new MemoryCacheOptions()));

        var dto = new CreateCategoryDto
        {
            Name = " technical support ",
            Description = "Duplicate category"
        };

        // Act
        var result = await service.CreateCategoryAsync(dto);

        // Assert
        Assert.Null(result);
    }

    // 3. Return only active categories
    [Fact]
    public async Task GetAllCategoriesAsync_ShouldReturnOnlyActiveCategories()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        await AddCategoryAsync(context, "Technical Support", true);
        await AddCategoryAsync(context, "Hardware Issues", false);
        await AddCategoryAsync(context, "Software Issues", true);

        var service = new CategoryService(
    context,
    new MemoryCache(new MemoryCacheOptions()));

        // Act
        var result = await service.GetAllCategoriesAsync();

        // Assert
        Assert.Equal(2, result.Count);
        Assert.All(result, category => Assert.True(category.IsActive));
    }

    // 4. Get an existing active category
    [Fact]
    public async Task GetCategoryByIdAsync_ShouldReturnCategory_WhenCategoryExists()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var category = await AddCategoryAsync(
            context, "Technical Support", true, "Technical help");

        var service = new CategoryService(
    context,
    new MemoryCache(new MemoryCacheOptions()));

        // Act
        var result = await service.GetCategoryByIdAsync(category.Id);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(category.Id, result.Id);
        Assert.Equal("Technical Support", result.Name);
    }

    // 5. Return null for inactive category
    [Fact]
    public async Task GetCategoryByIdAsync_ShouldReturnNull_WhenCategoryIsInactive()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var category = await AddCategoryAsync(
            context, "Hardware Issues", false);

        var service = new CategoryService(
    context,
    new MemoryCache(new MemoryCacheOptions()));

        // Act
        var result = await service.GetCategoryByIdAsync(category.Id);

        // Assert
        Assert.Null(result);
    }

    // 6. Return null when category does not exist
    [Fact]
    public async Task GetCategoryByIdAsync_ShouldReturnNull_WhenCategoryDoesNotExist()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();
        var service = new CategoryService(
    context,
    new MemoryCache(new MemoryCacheOptions()));

        // Act
        var result = await service.GetCategoryByIdAsync(999);

        // Assert
        Assert.Null(result);
    }

    // 7. Update an existing category
    [Fact]
    public async Task UpdateCategoryAsync_ShouldUpdateCategory_WhenCategoryExists()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var category = await AddCategoryAsync(
            context, "Technical Support", true);

        var service = new CategoryService(
    context,
    new MemoryCache(new MemoryCacheOptions()));

        var dto = new UpdateCategoryDto
        {
            Name = "Software Support",
            Description = "Software-related problems"
        };

        // Act
        var result = await service.UpdateCategoryAsync(category.Id, dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("Software Support", result.Name);
        Assert.Equal("Software-related problems", result.Description);
        Assert.True(result.IsActive);
    }

    // 8. Return null when updating a missing category
    [Fact]
    public async Task UpdateCategoryAsync_ShouldReturnNull_WhenCategoryDoesNotExist()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();
        var service = new CategoryService(
    context,
    new MemoryCache(new MemoryCacheOptions()));

        var dto = new UpdateCategoryDto
        {
            Name = "New Category",
            Description = "New description"
        };

        // Act
        var result = await service.UpdateCategoryAsync(999, dto);

        // Assert
        Assert.Null(result);
    }

    // 9. Prevent duplicate names during update
    [Fact]
    public async Task UpdateCategoryAsync_ShouldReturnNull_WhenNameAlreadyExists()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var firstCategory = await AddCategoryAsync(
            context, "Technical Support");

        var secondCategory = await AddCategoryAsync(
            context, "Hardware Issues");

        var service = new CategoryService(
    context,
    new MemoryCache(new MemoryCacheOptions()));

        var dto = new UpdateCategoryDto
        {
            Name = "Technical Support",
            Description = "Updated description"
        };

        // Act
        var result = await service.UpdateCategoryAsync(
            secondCategory.Id, dto);

        // Assert
        Assert.Null(result);
    }

    // 10. Deactivate an existing category
    [Fact]
    public async Task DeactivateCategoryAsync_ShouldDeactivateCategory_WhenCategoryExists()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();

        var category = await AddCategoryAsync(
            context, "Technical Support");

        var service = new CategoryService(
    context,
    new MemoryCache(new MemoryCacheOptions()));

        // Act
        var result = await service.DeactivateCategoryAsync(category.Id);

        // Assert
        Assert.True(result);
        Assert.False(category.IsActive);
    }

    // 11. Return false when category does not exist
    [Fact]
    public async Task DeactivateCategoryAsync_ShouldReturnFalse_WhenCategoryDoesNotExist()
    {
        // Arrange
        using var context = TestDbContextFactory.Create();
        var service = new CategoryService(
    context,
    new MemoryCache(new MemoryCacheOptions()));

        // Act
        var result = await service.DeactivateCategoryAsync(999);

        // Assert
        Assert.False(result);
    }
    // 12. Verify repeated calls use cached data
[Fact]
public async Task GetAllCategoriesAsync_ShouldReturnCachedData_OnRepeatedCalls()
{
    // Arrange
    using var context = TestDbContextFactory.Create();
    using var cache = new MemoryCache(new MemoryCacheOptions());

    await AddCategoryAsync(context, "Technical Support");

    var service = new CategoryService(context, cache);

    // Act - first call populates the cache
    var firstResult = await service.GetAllCategoriesAsync();

    // Add another category directly to the database
    await AddCategoryAsync(context, "Hardware Issues");

    // Second call should return cached data
    var secondResult = await service.GetAllCategoriesAsync();

    // Assert
    Assert.Single(firstResult);
    Assert.Single(secondResult);
    Assert.Equal("Technical Support", secondResult[0].Name);
}

// 13. Verify creating a category invalidates the cache
[Fact]
public async Task CreateCategoryAsync_ShouldInvalidateCache()
{
    // Arrange
    using var context = TestDbContextFactory.Create();
    using var cache = new MemoryCache(new MemoryCacheOptions());

    var service = new CategoryService(context, cache);

    // Populate cache with an empty category list
    var initialResult = await service.GetAllCategoriesAsync();

    Assert.Empty(initialResult);

    var dto = new CreateCategoryDto
    {
        Name = "Technical Support",
        Description = "Technical support"
    };

    // Act
    await service.CreateCategoryAsync(dto);

    var updatedResult = await service.GetAllCategoriesAsync();

    // Assert
    Assert.Single(updatedResult);
    Assert.Equal("Technical Support", updatedResult[0].Name);
}

// 14. Verify updating a category invalidates the cache
[Fact]
public async Task UpdateCategoryAsync_ShouldInvalidateCache()
{
    // Arrange
    using var context = TestDbContextFactory.Create();
    using var cache = new MemoryCache(new MemoryCacheOptions());

    var category = await AddCategoryAsync(
        context, "Technical Support");

    var service = new CategoryService(context, cache);

    // Populate cache
    var initialResult = await service.GetAllCategoriesAsync();

    Assert.Equal("Technical Support", initialResult[0].Name);

    var dto = new UpdateCategoryDto
    {
        Name = "Software Support",
        Description = "Software-related support"
    };

    // Act
    await service.UpdateCategoryAsync(category.Id, dto);

    var updatedResult = await service.GetAllCategoriesAsync();

    // Assert
    Assert.Equal("Software Support", updatedResult[0].Name);
}

// 15. Verify deactivating a category invalidates the cache
[Fact]
public async Task DeactivateCategoryAsync_ShouldInvalidateCache()
{
    // Arrange
    using var context = TestDbContextFactory.Create();
    using var cache = new MemoryCache(new MemoryCacheOptions());

    var category = await AddCategoryAsync(
        context, "Technical Support");

    var service = new CategoryService(context, cache);

    // Populate cache
    var initialResult = await service.GetAllCategoriesAsync();

    Assert.Single(initialResult);

    // Act
    await service.DeactivateCategoryAsync(category.Id);

    var updatedResult = await service.GetAllCategoriesAsync();

    // Assert
    Assert.Empty(updatedResult);
}
}

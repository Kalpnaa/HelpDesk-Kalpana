
using HelpDesk.Api.Data;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Models;
using HelpDesk.Api.Services;
using HelpDesk.Tests.Helpers;
using Xunit;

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
        var service = new CategoryService(context);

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

        var service = new CategoryService(context);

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

        var service = new CategoryService(context);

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

        var service = new CategoryService(context);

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

        var service = new CategoryService(context);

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
        var service = new CategoryService(context);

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

        var service = new CategoryService(context);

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
        var service = new CategoryService(context);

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

        var service = new CategoryService(context);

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

        var service = new CategoryService(context);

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
        var service = new CategoryService(context);

        // Act
        var result = await service.DeactivateCategoryAsync(999);

        // Assert
        Assert.False(result);
    }
}

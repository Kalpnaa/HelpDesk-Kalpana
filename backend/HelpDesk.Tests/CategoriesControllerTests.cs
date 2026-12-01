
using HelpDesk.Api.Controllers;
using HelpDesk.Api.DTOs;
using HelpDesk.Api.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Moq;
using Xunit;

namespace HelpDesk.Tests;

public class CategoriesControllerTests
{
    // Reusable sample category
    private static CategoryResponseDto GetSampleCategory()
    {
        return new CategoryResponseDto
        {
            Id = 1,
            Name = "Technical Support",
            Description = "Technical issues",
            IsActive = true
        };
    }

    // 1. GET: api/Categories
    [Fact]
    public async Task GetAllCategories_ReturnsOkResult()
    {
        // Arrange
        var categories = new List<CategoryResponseDto>
        {
            GetSampleCategory()
        };

        var mockService = new Mock<ICategoryService>();

        mockService
            .Setup(service => service.GetAllCategoriesAsync())
            .ReturnsAsync(categories);

        var controller = new CategoriesController(mockService.Object);

        // Act
        var result = await controller.GetAllCategories();

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        var returnedCategories =
            Assert.IsType<List<CategoryResponseDto>>(okResult.Value);

        Assert.Single(returnedCategories);
        Assert.Equal("Technical Support", returnedCategories[0].Name);

        mockService.Verify(
            service => service.GetAllCategoriesAsync(),
            Times.Once
        );
    }

    // 2. GET: api/Categories/1 - Category exists
    [Fact]
    public async Task GetCategoryById_ReturnsOkResult_WhenCategoryExists()
    {
        // Arrange
        var category = GetSampleCategory();

        var mockService = new Mock<ICategoryService>();

        mockService
            .Setup(service => service.GetCategoryByIdAsync(1))
            .ReturnsAsync(category);

        var controller = new CategoriesController(mockService.Object);

        // Act
        var result = await controller.GetCategoryById(1);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        var returnedCategory =
            Assert.IsType<CategoryResponseDto>(okResult.Value);

        Assert.Equal(1, returnedCategory.Id);
        Assert.Equal("Technical Support", returnedCategory.Name);

        mockService.Verify(
            service => service.GetCategoryByIdAsync(1),
            Times.Once
        );
    }

    // 3. GET: api/Categories/1 - Category does not exist
    [Fact]
    public async Task GetCategoryById_ReturnsNotFound_WhenCategoryDoesNotExist()
    {
        // Arrange
        var mockService = new Mock<ICategoryService>();

        mockService
            .Setup(service => service.GetCategoryByIdAsync(1))
            .ReturnsAsync((CategoryResponseDto?)null);

        var controller = new CategoriesController(mockService.Object);

        // Act
        var result = await controller.GetCategoryById(1);

        // Assert
        Assert.IsType<NotFoundObjectResult>(result);

        mockService.Verify(
            service => service.GetCategoryByIdAsync(1),
            Times.Once
        );
    }

    // 4. POST: api/Categories - Successful creation
    [Fact]
    public async Task CreateCategory_ReturnsCreatedAtAction_WhenCategoryIsCreated()
    {
        // Arrange
        var dto = new CreateCategoryDto
        {
            Name = "Network Support",
            Description = "Network-related issues"
        };

        var category = new CategoryResponseDto
        {
            Id = 2,
            Name = "Network Support",
            Description = "Network-related issues",
            IsActive = true
        };

        var mockService = new Mock<ICategoryService>();

        mockService
            .Setup(service => service.CreateCategoryAsync(dto))
            .ReturnsAsync(category);

        var controller = new CategoriesController(mockService.Object);

        // Act
        var result = await controller.CreateCategory(dto);

        // Assert
        var createdResult = Assert.IsType<CreatedAtActionResult>(result);

        Assert.Equal(
            nameof(CategoriesController.GetCategoryById),
            createdResult.ActionName
        );

        var returnedCategory =
            Assert.IsType<CategoryResponseDto>(createdResult.Value);

        Assert.Equal(2, returnedCategory.Id);
        Assert.Equal("Network Support", returnedCategory.Name);

        mockService.Verify(
            service => service.CreateCategoryAsync(dto),
            Times.Once
        );
    }

    // 5. POST: api/Categories - Duplicate category
    [Fact]
    public async Task CreateCategory_ReturnsConflict_WhenCategoryAlreadyExists()
    {
        // Arrange
        var dto = new CreateCategoryDto
        {
            Name = "Technical Support",
            Description = "Technical issues"
        };

        var mockService = new Mock<ICategoryService>();

        mockService
            .Setup(service => service.CreateCategoryAsync(dto))
            .ReturnsAsync((CategoryResponseDto?)null);

        var controller = new CategoriesController(mockService.Object);

        // Act
        var result = await controller.CreateCategory(dto);

        // Assert
        Assert.IsType<ConflictObjectResult>(result);

        mockService.Verify(
            service => service.CreateCategoryAsync(dto),
            Times.Once
        );
    }

    // 6. PUT: api/Categories/1 - Successful update
    [Fact]
    public async Task UpdateCategory_ReturnsOkResult_WhenCategoryIsUpdated()
    {
        // Arrange
        var dto = new UpdateCategoryDto
        {
            Name = "Updated Technical Support",
            Description = "Updated description"
        };

        var existingCategory = GetSampleCategory();

        var updatedCategory = new CategoryResponseDto
        {
            Id = 1,
            Name = "Updated Technical Support",
            Description = "Updated description",
            IsActive = true
        };

        var mockService = new Mock<ICategoryService>();

        mockService
            .Setup(service => service.GetCategoryByIdAsync(1))
            .ReturnsAsync(existingCategory);

        mockService
            .Setup(service => service.UpdateCategoryAsync(1, dto))
            .ReturnsAsync(updatedCategory);

        var controller = new CategoriesController(mockService.Object);

        // Act
        var result = await controller.UpdateCategory(1, dto);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        var returnedCategory =
            Assert.IsType<CategoryResponseDto>(okResult.Value);

        Assert.Equal("Updated Technical Support", returnedCategory.Name);

        mockService.Verify(
            service => service.GetCategoryByIdAsync(1),
            Times.Once
        );

        mockService.Verify(
            service => service.UpdateCategoryAsync(1, dto),
            Times.Once
        );
    }

    // 7. PUT: api/Categories/1 - Category does not exist
    [Fact]
    public async Task UpdateCategory_ReturnsNotFound_WhenCategoryDoesNotExist()
    {
        // Arrange
        var dto = new UpdateCategoryDto
        {
            Name = "Updated Category",
            Description = "Updated description"
        };

        var mockService = new Mock<ICategoryService>();

        mockService
            .Setup(service => service.GetCategoryByIdAsync(1))
            .ReturnsAsync((CategoryResponseDto?)null);

        var controller = new CategoriesController(mockService.Object);

        // Act
        var result = await controller.UpdateCategory(1, dto);

        // Assert
        Assert.IsType<NotFoundObjectResult>(result);

        mockService.Verify(
            service => service.GetCategoryByIdAsync(1),
            Times.Once
        );

        mockService.Verify(
            service => service.UpdateCategoryAsync(
                It.IsAny<int>(),
                It.IsAny<UpdateCategoryDto>()
            ),
            Times.Never
        );
    }

    // 8. PUT: api/Categories/1 - Duplicate category name
    [Fact]
    public async Task UpdateCategory_ReturnsConflict_WhenNameAlreadyExists()
    {
        // Arrange
        var dto = new UpdateCategoryDto
        {
            Name = "Existing Category",
            Description = "Updated description"
        };

        var existingCategory = GetSampleCategory();

        var mockService = new Mock<ICategoryService>();

        mockService
            .Setup(service => service.GetCategoryByIdAsync(1))
            .ReturnsAsync(existingCategory);

        mockService
            .Setup(service => service.UpdateCategoryAsync(1, dto))
            .ReturnsAsync((CategoryResponseDto?)null);

        var controller = new CategoriesController(mockService.Object);

        // Act
        var result = await controller.UpdateCategory(1, dto);

        // Assert
        Assert.IsType<ConflictObjectResult>(result);

        mockService.Verify(
            service => service.GetCategoryByIdAsync(1),
            Times.Once
        );

        mockService.Verify(
            service => service.UpdateCategoryAsync(1, dto),
            Times.Once
        );
    }

    // 9. DELETE: api/Categories/1 - Successful deactivation
    [Fact]
    public async Task DeactivateCategory_ReturnsOkResult_WhenCategoryIsDeactivated()
    {
        // Arrange
        var mockService = new Mock<ICategoryService>();

        mockService
            .Setup(service => service.DeactivateCategoryAsync(1))
            .ReturnsAsync(true);

        var controller = new CategoriesController(mockService.Object);

        // Act
        var result = await controller.DeactivateCategory(1);

        // Assert
        Assert.IsType<OkObjectResult>(result);

        mockService.Verify(
            service => service.DeactivateCategoryAsync(1),
            Times.Once
        );
    }

    // 10. DELETE: api/Categories/1 - Category does not exist
    [Fact]
    public async Task DeactivateCategory_ReturnsNotFound_WhenCategoryDoesNotExist()
    {
        // Arrange
        var mockService = new Mock<ICategoryService>();

        mockService
            .Setup(service => service.DeactivateCategoryAsync(1))
            .ReturnsAsync(false);

        var controller = new CategoriesController(mockService.Object);

        // Act
        var result = await controller.DeactivateCategory(1);

        // Assert
        Assert.IsType<NotFoundObjectResult>(result);

        mockService.Verify(
            service => service.DeactivateCategoryAsync(1),
            Times.Once
        );
    }
}

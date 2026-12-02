
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';

import { CreateCategoriesComponent } from './create-categories.component';
import { CategoryService } from '../../../services/category.service';
import { Category } from '../../../models/category.model';

describe('CreateCategoriesComponent', () => {
  let component: CreateCategoriesComponent;
  let fixture: ComponentFixture<CreateCategoriesComponent>;
  let categoryServiceSpy: jasmine.SpyObj<CategoryService>;

  const mockCategories: Category[] = [
    {
      id: 1,
      name: 'Technical Support',
      description: 'Technical problems and issues',
      isActive: false
    },
    {
      id: 2,
      name: 'Hardware',
      description: 'Hardware related issues',
      isActive: false
    },
    {
      id: 3,
      name: 'Software',
      description: 'Software related issues',
      isActive: true
    }
  ];

  beforeEach(async () => {
    categoryServiceSpy = jasmine.createSpyObj('CategoryService', [
      'getCategories',
      'createCategory',
      'updateCategory',
      'deactivateCategory'
    ]);

    categoryServiceSpy.getCategories.and.returnValue(of(mockCategories));
    categoryServiceSpy.createCategory.and.returnValue(of(mockCategories[0]));
    categoryServiceSpy.updateCategory.and.returnValue(of(mockCategories[0]));
    categoryServiceSpy.deactivateCategory.and.returnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [CreateCategoriesComponent],
      providers: [
        { provide: CategoryService, useValue: categoryServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CreateCategoriesComponent);
    component = fixture.componentInstance;
  });

  // 1. Component creation
  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  // 2. Load categories on initialization
  it('should load categories on initialization', () => {
    fixture.detectChanges();

    expect(categoryServiceSpy.getCategories).toHaveBeenCalled();
    expect(component.categories).toEqual(mockCategories);
    expect(component.isLoading).toBeFalse();
  });

  // 3. Loading categories successfully
  it('should update the categories list when categories are loaded', () => {
    component.loadCategories();

    expect(component.categories.length).toBe(3);
    expect(component.categories[0].name).toBe('Technical Support');
  });

  // 4. Handle category loading error
  it('should display an error when categories cannot be loaded', () => {
    categoryServiceSpy.getCategories.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    component.loadCategories();

    expect(component.errorMessage).toBe('Unable to load categories.');
    expect(component.isLoading).toBeFalse();
  });

  // 5. Clear previous error before loading
  it('should clear the previous error when loading categories', () => {
    component.errorMessage = 'Previous error';

    component.loadCategories();

    expect(component.errorMessage).toBe('');
  });

  // 6. Reject category name shorter than 2 characters
  it('should reject a category name shorter than 2 characters', () => {
    component.categoryForm.name = 'A';
    component.categoryForm.description = 'Test description';

    component.saveCategory();

    expect(component.errorMessage).toBe(
      'Category name must contain 2 to 100 characters.'
    );
    expect(categoryServiceSpy.createCategory).not.toHaveBeenCalled();
  });

  // 7. Reject empty category name
  it('should reject an empty category name', () => {
    component.categoryForm.name = '   ';

    component.saveCategory();

    expect(component.errorMessage).toBe(
      'Category name must contain 2 to 100 characters.'
    );
    expect(categoryServiceSpy.createCategory).not.toHaveBeenCalled();
  });

  // 8. Reject category name longer than 100 characters
  it('should reject a category name longer than 100 characters', () => {
    component.categoryForm.name = 'A'.repeat(101);

    component.saveCategory();

    expect(component.errorMessage).toBe(
      'Category name must contain 2 to 100 characters.'
    );
    expect(categoryServiceSpy.createCategory).not.toHaveBeenCalled();
  });

  // 9. Reject description longer than 500 characters
  it('should reject a description longer than 500 characters', () => {
    component.categoryForm.name = 'Hardware';
    component.categoryForm.description = 'A'.repeat(501);

    component.saveCategory();

    expect(component.errorMessage).toBe(
      'Description cannot exceed 500 characters.'
    );
    expect(categoryServiceSpy.createCategory).not.toHaveBeenCalled();
  });

  // 10. Create category successfully
  it('should create a category successfully', () => {
    component.categoryForm.name = '  Network Support  ';
    component.categoryForm.description = '  Network related issues  ';

    component.saveCategory();

    expect(categoryServiceSpy.createCategory).toHaveBeenCalledWith({
      name: 'Network Support',
      description: 'Network related issues'
    });

    expect(component.successMessage).toBe(
      'Category created successfully.'
    );
    expect(component.categoryForm.name).toBe('');
    expect(component.editingCategoryId).toBeNull();
    expect(component.isSaving).toBeFalse();
    expect(categoryServiceSpy.getCategories).toHaveBeenCalled();
  });

  // 11. Create category without description
  it('should create a category with a null description when description is empty', () => {
    component.categoryForm.name = 'Network Support';
    component.categoryForm.description = '   ';

    component.saveCategory();

    expect(categoryServiceSpy.createCategory).toHaveBeenCalledWith({
      name: 'Network Support',
      description: null
    });
  });

  // 12. Handle duplicate category error
  it('should display an error when a category already exists', () => {
    categoryServiceSpy.createCategory.and.returnValue(
      throwError(() => new HttpErrorResponse({
        status: 409,
        error: { detail: 'Duplicate category' }
      }))
    );

    component.categoryForm.name = 'Hardware';

    component.saveCategory();

    expect(component.errorMessage).toBe(
      'A category with this name already exists.'
    );
    expect(component.isSaving).toBeFalse();
  });

  // 13. Handle unauthorized creation
  it('should display an error when the session has expired', () => {
    categoryServiceSpy.createCategory.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 401 }))
    );

    component.categoryForm.name = 'Network Support';

    component.saveCategory();

    expect(component.errorMessage).toBe(
      'Your session has expired. Please log in again.'
    );
  });

  // 14. Handle forbidden creation
  it('should display an error when the user cannot manage categories', () => {
    categoryServiceSpy.createCategory.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 403 }))
    );

    component.categoryForm.name = 'Network Support';

    component.saveCategory();

    expect(component.errorMessage).toBe(
      'You do not have permission to manage categories.'
    );
  });

  // 15. Handle category creation server error
  it('should display a fallback error when category creation fails', () => {
    categoryServiceSpy.createCategory.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    component.categoryForm.name = 'Network Support';

    component.saveCategory();

    expect(component.errorMessage).toBe('Unable to create category.');
    expect(component.isSaving).toBeFalse();
  });

  // 16. Load category details for editing
  it('should load category details into the form when editing', () => {
    spyOn(window, 'scrollTo');

    component.editCategory(mockCategories[0]);

    expect(component.editingCategoryId).toBe(1);
    expect(component.categoryForm).toEqual({
      name: 'Technical Support',
      description: 'Technical problems and issues'
    });
    expect(window.scrollTo).toHaveBeenCalled();
  });

  // 17. Clear messages when editing
  it('should clear success and error messages when editing a category', () => {
    component.successMessage = 'Previous success';
    component.errorMessage = 'Previous error';

    spyOn(window, 'scrollTo');

    component.editCategory(mockCategories[0]);

    expect(component.successMessage).toBe('');
    expect(component.errorMessage).toBe('');
  });

  // 18. Update category successfully
  it('should update an existing category successfully', () => {
    component.editingCategoryId = 1;
    component.categoryForm.name = 'Updated Hardware';
    component.categoryForm.description = 'Updated description';

    component.saveCategory();

    expect(categoryServiceSpy.updateCategory).toHaveBeenCalledWith(1, {
      name: 'Updated Hardware',
      description: 'Updated description'
    });

    expect(component.successMessage).toBe(
      'Category updated successfully.'
    );
    expect(component.editingCategoryId).toBeNull();
    expect(component.isSaving).toBeFalse();
    expect(categoryServiceSpy.getCategories).toHaveBeenCalled();
  });

  // 19. Handle category update error
  it('should display an error when updating a category fails', () => {
    categoryServiceSpy.updateCategory.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    component.editingCategoryId = 1;
    component.categoryForm.name = 'Updated Hardware';

    component.saveCategory();

    expect(component.errorMessage).toBe('Unable to update category.');
    expect(component.isSaving).toBeFalse();
  });

  // 20. Cancel editing
  it('should reset the form when cancelling an edit', () => {
    component.editingCategoryId = 1;
    component.categoryForm.name = 'Updated Hardware';
    component.categoryForm.description = 'Updated description';
    component.successMessage = 'Previous success';
    component.errorMessage = 'Previous error';

    component.cancelEdit();

    expect(component.categoryForm).toEqual({
      name: '',
      description: ''
    });
    expect(component.editingCategoryId).toBeNull();
    expect(component.successMessage).toBe('');
    expect(component.errorMessage).toBe('');
  });

  // 21. Reset form
  it('should reset all form fields and saving state', () => {
    component.editingCategoryId = 1;
    component.categoryForm.name = 'Hardware';
    component.categoryForm.description = 'Hardware issues';
    component.isSaving = true;

    component.resetForm();

    expect(component.categoryForm.name).toBe('');
    expect(component.categoryForm.description).toBe('');
    expect(component.editingCategoryId).toBeNull();
    expect(component.isSaving).toBeFalse();
  });

  // 22. Cancel category deactivation
  it('should not deactivate a category when confirmation is cancelled', () => {
    spyOn(window, 'confirm').and.returnValue(false);

    component.deactivateCategory(mockCategories[0]);

    expect(categoryServiceSpy.deactivateCategory).not.toHaveBeenCalled();
    expect(component.categories).toEqual([]);
  });

  // 23. Deactivate category successfully
  it('should deactivate a category after confirmation', () => {
    spyOn(window, 'confirm').and.returnValue(true);

    component.categories = [...mockCategories];

    component.deactivateCategory(mockCategories[0]);

    expect(categoryServiceSpy.deactivateCategory).toHaveBeenCalledWith(1);
    expect(component.successMessage).toBe(
      'Category deactivated successfully.'
    );
    expect(component.categories.length).toBe(2);
    expect(component.categories).not.toContain(mockCategories[0]);
  });

  // 24. Reset form when deactivating the category being edited
  it('should reset the form when the currently edited category is deactivated', () => {
    spyOn(window, 'confirm').and.returnValue(true);

    component.categories = [...mockCategories];
    component.editingCategoryId = 1;
    component.categoryForm.name = 'Technical Support';

    component.deactivateCategory(mockCategories[0]);

    expect(component.editingCategoryId).toBeNull();
    expect(component.categoryForm.name).toBe('');
  });

  // 25. Handle category deactivation error
  it('should display an error when category deactivation fails', () => {
    spyOn(window, 'confirm').and.returnValue(true);

    categoryServiceSpy.deactivateCategory.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    component.deactivateCategory(mockCategories[0]);

    expect(component.errorMessage).toBe(
      'Unable to deactivate category.'
    );
  });

  // 26. Handle bad request error
  it('should display validation details returned by the API', () => {
    categoryServiceSpy.createCategory.and.returnValue(
      throwError(() => new HttpErrorResponse({
        status: 400,
        error: { detail: 'Invalid category details' }
      }))
    );

    component.categoryForm.name = 'Network Support';

    component.saveCategory();

    expect(component.errorMessage).toBe('Invalid category details');
  });
});

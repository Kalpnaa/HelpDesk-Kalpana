
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { CategoryService } from '../../../services/category.service';

import {
  Category,
  CreateCategoryRequest
} from '../../../models/category.model';

@Component({
  selector: 'app-create-categories',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './create-categories.component.html',
  styleUrl: './create-categories.component.scss'
})
export class CreateCategoriesComponent implements OnInit {

  categories: Category[] = [];

  categoryForm = {
    name: '',
    description: ''
  };

  editingCategoryId: number | null = null;

  isLoading = false;
  isSaving = false;

  successMessage = '';
  errorMessage = '';

  constructor(private categoryService: CategoryService) {}

  ngOnInit(): void {
    this.loadCategories();
  }

  // Load all categories
  loadCategories(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.categoryService.getCategories().subscribe({
      next: (response) => {
        this.categories = response;
        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = this.getErrorMessage(
          error,
          'Unable to load categories.'
        );
        this.isLoading = false;
      }
    });
  }

  // Create or update a category
  saveCategory(): void {
    this.successMessage = '';
    this.errorMessage = '';

    const name = this.categoryForm.name.trim();
    const description = this.categoryForm.description.trim();

    if (name.length < 2 || name.length > 100) {
      this.errorMessage = 'Category name must contain 2 to 100 characters.';
      return;
    }

    if (description.length > 500) {
      this.errorMessage = 'Description cannot exceed 500 characters.';
      return;
    }

    const categoryData: CreateCategoryRequest = {
      name,
      description: description || null
    };

    this.isSaving = true;

    if (this.editingCategoryId !== null) {
      this.categoryService.updateCategory(
        this.editingCategoryId,
        categoryData
      ).subscribe({
        next: () => {
          this.successMessage = 'Category updated successfully.';
          this.resetForm();
          this.loadCategories();
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage = this.getErrorMessage(
            error,
            'Unable to update category.'
          );
          this.isSaving = false;
        }
      });

    } else {
      this.categoryService.createCategory(categoryData).subscribe({
        next: () => {
          this.successMessage = 'Category created successfully.';
          this.resetForm();
          this.loadCategories();
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage = this.getErrorMessage(
            error,
            'Unable to create category.'
          );
          this.isSaving = false;
        }
      });
    }
  }

  // Load category details into the form for editing
  editCategory(category: Category): void {
    this.editingCategoryId = category.id;

    this.categoryForm = {
      name: category.name,
      description: category.description ?? ''
    };

    this.successMessage = '';
    this.errorMessage = '';

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Cancel editing
  cancelEdit(): void {
    this.resetForm();
    this.successMessage = '';
    this.errorMessage = '';
  }

  // Deactivate a category
  deactivateCategory(category: Category): void {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate "${category.name}"?`
    );

    if (!confirmed) {
      return;
    }

    this.successMessage = '';
    this.errorMessage = '';

    this.categoryService.deactivateCategory(category.id).subscribe({
      next: () => {
        this.successMessage = 'Category deactivated successfully.';

        this.categories = this.categories.filter(
          item => item.id !== category.id
        );

        if (this.editingCategoryId === category.id) {
          this.resetForm();
        }
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = this.getErrorMessage(
          error,
          'Unable to deactivate category.'
        );
      }
    });
  }

  // Reset the category form
  resetForm(): void {
    this.categoryForm = {
      name: '',
      description: ''
    };

    this.editingCategoryId = null;
    this.isSaving = false;
  }

  // Handle API errors
  private getErrorMessage(
    error: HttpErrorResponse,
    fallback: string
  ): string {

    if (error.status === 409) {
      return 'A category with this name already exists.';
    }

    if (error.status === 400) {
      return error.error?.detail
        || error.error?.title
        || 'Please check the category details.';
    }

    if (error.status === 401) {
      return 'Your session has expired. Please log in again.';
    }

    if (error.status === 403) {
      return 'You do not have permission to manage categories.';
    }

    return error.error?.detail || fallback;
  }

}

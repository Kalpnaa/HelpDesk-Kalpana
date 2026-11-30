import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  Category,
  CreateCategoryRequest
} from '../models/category.model';

@Injectable({
  providedIn: 'root'
})
export class CategoryService {

  private apiUrl = `${environment.apiUrl}/Categories`;

  constructor(private http: HttpClient) {}

  // Get all categories
  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(this.apiUrl);
  }

  // Create a new category
  createCategory(data: CreateCategoryRequest): Observable<unknown> {
    return this.http.post<unknown>(this.apiUrl, data);
  }

  // Update an existing category
  updateCategory(
    id: number,
    data: CreateCategoryRequest
  ): Observable<unknown> {
    return this.http.put<unknown>(`${this.apiUrl}/${id}`, data);
  }

  // Deactivate a category
  deactivateCategory(id: number): Observable<unknown> {
    return this.http.delete<unknown>(`${this.apiUrl}/${id}`);
  }
}
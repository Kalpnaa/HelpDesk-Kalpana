
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import {
  KnowledgeArticle,
  UpdateKnowledgeArticleRequest,
  ReviewKnowledgeArticleRequest
} from '../models/knowledge-article.model';

@Injectable({
  providedIn: 'root'
})
export class KnowledgeArticleService {

  private apiUrl = `${environment.apiUrl}/KnowledgeArticles`;

  constructor(private http: HttpClient) {}

  generate(ticketId: number): Observable<KnowledgeArticle> {
    return this.http.post<KnowledgeArticle>(
      `${this.apiUrl}/generate/${ticketId}`,
      {}
    );
  }

  getDrafts(): Observable<KnowledgeArticle[]> {
    return this.http.get<KnowledgeArticle[]>(`${this.apiUrl}/drafts`);
  }

  search(query: string = ''): Observable<KnowledgeArticle[]> {
    const params = new HttpParams().set('query', query);

    return this.http.get<KnowledgeArticle[]>(
      `${this.apiUrl}/search`,
      { params }
    );
  }

  getById(id: number): Observable<KnowledgeArticle> {
    return this.http.get<KnowledgeArticle>(`${this.apiUrl}/${id}`);
  }

  update(
    id: number,
    article: UpdateKnowledgeArticleRequest
  ): Observable<KnowledgeArticle> {
    return this.http.put<KnowledgeArticle>(
      `${this.apiUrl}/${id}`,
      article
    );
  }

  review(
    id: number,
    request: ReviewKnowledgeArticleRequest
  ): Observable<KnowledgeArticle> {
    return this.http.put<KnowledgeArticle>(
      `${this.apiUrl}/${id}/review`,
      request
    );
  }
}

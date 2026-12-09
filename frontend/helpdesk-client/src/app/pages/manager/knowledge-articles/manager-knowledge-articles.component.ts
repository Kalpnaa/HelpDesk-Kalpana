
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { KnowledgeArticleService } from '../../../services/knowledge-article.service';
import {
  KnowledgeArticle,
  UpdateKnowledgeArticleRequest
} from '../../../models/knowledge-article.model';

@Component({
  selector: 'app-manager-knowledge-articles',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './manager-knowledge-articles.component.html',
  styleUrl: './manager-knowledge-articles.component.scss'
})
export class ManagerKnowledgeArticlesComponent implements OnInit {

  articles: KnowledgeArticle[] = [];
  selectedArticle: KnowledgeArticle | null = null;

  editedSteps = '';
  reviewComments = '';

  loading = true;
  saving = false;
  reviewing = false;

  errorMessage = '';
  successMessage = '';

  constructor(private articleService: KnowledgeArticleService) {}

  ngOnInit(): void {
    this.loadArticles();
  }

  loadArticles(): void {
    this.loading = true;
    this.errorMessage = '';

    this.articleService.getDrafts().subscribe({
      next: (articles) => {
        this.articles = articles;
        this.loading = false;

        if (this.selectedArticle) {
          const refreshed = articles.find(
            article => article.id === this.selectedArticle?.id
          );

          if (refreshed) {
            this.selectArticle(refreshed);
          } else {
            this.selectedArticle = null;
          }
        }
      },
      error: () => {
        this.errorMessage = 'Unable to load knowledge article drafts.';
        this.loading = false;
      }
    });
  }

  selectArticle(article: KnowledgeArticle): void {
    this.selectedArticle = { ...article, steps: [...article.steps] };
    this.editedSteps = article.steps.join('\n');
    this.reviewComments = article.reviewComments || '';
    this.errorMessage = '';
    this.successMessage = '';
  }

  saveArticle(): void {
    if (!this.selectedArticle) {
      return;
    }

    const request: UpdateKnowledgeArticleRequest = {
      title: this.selectedArticle.title.trim(),
      problem: this.selectedArticle.problem.trim(),
      rootCause: this.selectedArticle.rootCause.trim(),
      solution: this.selectedArticle.solution.trim(),
      steps: this.editedSteps
        .split('\n')
        .map(step => step.trim())
        .filter(step => step.length > 0),
      category: this.selectedArticle.category.trim()
    };

    if (
      !request.title ||
      !request.problem ||
      !request.rootCause ||
      !request.solution ||
      !request.category ||
      request.steps.length === 0
    ) {
      this.errorMessage = 'Please complete all article fields and add at least one step.';
      return;
    }

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.articleService.update(this.selectedArticle.id, request).subscribe({
      next: (updated) => {
        this.selectedArticle = updated;
        this.editedSteps = updated.steps.join('\n');

        this.articles = this.articles.map(article =>
          article.id === updated.id ? updated : article
        );

        this.saving = false;
        this.successMessage = 'Article changes saved successfully.';
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage =
          error.error?.message || 'Unable to save article changes.';
      }
    });
  }

  reviewArticle(status: 'Approved' | 'Rejected'): void {
    if (!this.selectedArticle) {
      return;
    }

    if (status === 'Rejected' && !this.reviewComments.trim()) {
      this.errorMessage = 'Please provide a reason before rejecting an article.';
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to ${status.toLowerCase()} this article?`
    );

    if (!confirmed) {
      return;
    }

    this.reviewing = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.articleService.review(this.selectedArticle.id, {
      status,
      reviewComments: this.reviewComments.trim()
    }).subscribe({
      next: (updated) => {
        this.reviewing = false;
        this.successMessage = `Article ${status.toLowerCase()} successfully.`;

        this.articles = this.articles.filter(
          article => article.id !== updated.id
        );

        this.selectedArticle = null;
        this.editedSteps = '';
        this.reviewComments = '';
      },
      error: (error) => {
        this.reviewing = false;
        this.errorMessage =
          error.error?.message || `Unable to ${status.toLowerCase()} article.`;
      }
    });
  }
}

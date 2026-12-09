
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { KnowledgeArticleService } from '../../services/knowledge-article.service';
import { KnowledgeArticle } from '../../models/knowledge-article.model';

@Component({
  selector: 'app-knowledge-base',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './knowledge-base.component.html',
  styleUrl: './knowledge-base.component.scss'
})
export class KnowledgeBaseComponent implements OnInit {

  articles: KnowledgeArticle[] = [];
  selectedArticle: KnowledgeArticle | null = null;

  searchQuery = '';
  loading = true;
  errorMessage = '';

  constructor(private articleService: KnowledgeArticleService) {}

  ngOnInit(): void {
    this.searchArticles();
  }

  searchArticles(): void {
    this.loading = true;
    this.errorMessage = '';
    this.selectedArticle = null;

    this.articleService.search(this.searchQuery.trim()).subscribe({
      next: (articles) => {
        this.articles = articles;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load knowledge articles. Please try again.';
        this.loading = false;
      }
    });
  }

  openArticle(article: KnowledgeArticle): void {
    this.articleService.getById(article.id).subscribe({
      next: (response) => {
        this.selectedArticle = response;
      },
      error: () => {
        this.errorMessage = 'Unable to open this article.';
      }
    });
  }

  closeArticle(): void {
    this.selectedArticle = null;
  }
}

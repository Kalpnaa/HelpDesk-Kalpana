
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import { TicketService } from '../../../services/ticket.service';
import { KnowledgeArticleService } from '../../../services/knowledge-article.service';
import { TicketResponse } from '../../../models/ticket.model';
import { KnowledgeArticle } from '../../../models/knowledge-article.model';

@Component({
  selector: 'app-agent-knowledge-articles',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './agent-knowledge-articles.component.html',
  styleUrl: './agent-knowledge-articles.component.scss'
})
export class AgentKnowledgeArticlesComponent implements OnInit {

  resolvedTickets: TicketResponse[] = [];
  drafts: KnowledgeArticle[] = [];
  generatedArticle: KnowledgeArticle | null = null;

  loadingTickets = true;
  loadingDrafts = true;
  generatingTicketId: number | null = null;

  errorMessage = '';
  successMessage = '';

  constructor(
    private ticketService: TicketService,
    private articleService: KnowledgeArticleService
  ) {}

  ngOnInit(): void {
    this.loadResolvedTickets();
    this.loadDrafts();
  }

  loadResolvedTickets(): void {
    this.loadingTickets = true;

    this.ticketService.getAssignedTickets().subscribe({
      next: (tickets) => {
        this.resolvedTickets = tickets.filter(
          ticket => ticket.status === 'Resolved'
        );
        this.loadingTickets = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load your assigned tickets.';
        this.loadingTickets = false;
      }
    });
  }

  loadDrafts(): void {
    this.loadingDrafts = true;

    this.articleService.getDrafts().subscribe({
      next: (articles) => {
        this.drafts = articles;
        this.loadingDrafts = false;
      },
      error: () => {
        this.loadingDrafts = false;
      }
    });
  }

  generateArticle(ticket: TicketResponse): void {
    this.generatingTicketId = ticket.id;
    this.errorMessage = '';
    this.successMessage = '';
    this.generatedArticle = null;

    this.articleService.generate(ticket.id).subscribe({
      next: (article) => {
        this.generatedArticle = article;
        this.successMessage = 'Knowledge article generated successfully!';
        this.generatingTicketId = null;
        this.loadDrafts();
      },
      error: (error) => {
        this.errorMessage =
          error.error?.message ||
          'Unable to generate the article. Please check that Ollama is running and try again.';

        this.generatingTicketId = null;
      }
    });
  }

  isGenerating(ticketId: number): boolean {
    return this.generatingTicketId === ticketId;
  }
}

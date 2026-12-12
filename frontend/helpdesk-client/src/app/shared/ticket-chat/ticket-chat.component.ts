
import {
  Component,
  Input,
  OnInit,
  OnDestroy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { TicketChatService } from '../../services/ticket-chat.service';
import { AuthService } from '../../services/auth.service';
import { TicketMessage } from '../../models/ticket-message-model';

@Component({
  selector: 'app-ticket-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ticket-chat.component.html',
  styleUrl: './ticket-chat.component.scss'
})
export class TicketChatComponent implements OnInit, OnDestroy {
  @Input({ required: true }) ticketId!: number;

  messages: TicketMessage[] = [];
  newMessage = '';

  loading = true;
  sending = false;
  connected = false;
  errorMessage = '';

  currentUserId: number | null = null;

  constructor(
    private chatService: TicketChatService,
    private authService: AuthService
  ) {}

  async ngOnInit(): Promise<void> {
    this.currentUserId = this.authService.getUser()?.id ?? null;

    try {
      // 1. Connect to SignalR and join the ticket conversation.
      await this.chatService.connect(this.ticketId);
      this.connected = true;

      // 2. Listen for incoming messages.
      this.chatService.onReceiveMessage(message => {
        this.addMessage(message);
      });

      // 3. Load previously saved messages.
      this.chatService.getMessages(this.ticketId).subscribe({
        next: messages => {
          messages.forEach(message => this.addMessage(message));
          this.loading = false;
        },
        error: () => {
          this.errorMessage = 'Unable to load chat history.';
          this.loading = false;
        }
      });

    } catch {
      this.connected = false;
      this.loading = false;
      this.errorMessage =
        'Unable to connect to the ticket conversation.';
    }
  }

  private addMessage(message: TicketMessage): void {
    if (
      message.ticketId === this.ticketId &&
      !this.messages.some(existing => existing.id === message.id)
    ) {
      this.messages = [...this.messages, message];
    }
  }

  async sendMessage(): Promise<void> {
    const message = this.newMessage.trim();

    if (!message || this.sending || !this.connected) {
      return;
    }

    this.sending = true;
    this.errorMessage = '';

    try {
      await this.chatService.sendMessage(this.ticketId, message);
      this.newMessage = '';
    } catch {
      this.errorMessage =
        'Message could not be sent. Please try again.';
    } finally {
      this.sending = false;
    }
  }

  isMyMessage(message: TicketMessage): boolean {
    return message.senderId === this.currentUserId;
  }

  async ngOnDestroy(): Promise<void> {
    await this.chatService.disconnect();
  }
}

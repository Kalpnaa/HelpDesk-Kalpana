
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { HubConnection, HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { TicketMessage } from '../models/ticket-message-model';

@Injectable({
  providedIn: 'root'
})
export class TicketChatService {
  private connection: HubConnection | null = null;
  private currentTicketId: number | null = null;

  private apiUrl = environment.apiUrl;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  getMessages(ticketId: number): Observable<TicketMessage[]> {
    return this.http.get<TicketMessage[]>(
      `${this.apiUrl}/tickets/${ticketId}/messages`
    );
  }

  async connect(ticketId: number): Promise<void> {
    if (
      this.connection &&
      this.connection.state !== 'Disconnected' &&
      this.currentTicketId === ticketId
    ) {
      return;
    }

    await this.disconnect();

    const hubUrl = `${this.apiUrl.replace(/\/api\/?$/, '')}/hubs/ticket-chat`;

    this.connection = new HubConnectionBuilder()
      .withUrl(hubUrl, {
        accessTokenFactory: () => this.authService.getToken() ?? ''
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Information)
      .build();

    this.currentTicketId = ticketId;

    await this.connection.start();

    await this.connection.invoke('JoinTicket', ticketId);
  }

  onReceiveMessage(
    callback: (message: TicketMessage) => void
  ): void {
    this.connection?.off('ReceiveMessage');

    this.connection?.on('ReceiveMessage', callback);
  }

  async sendMessage(ticketId: number, message: string): Promise<void> {
    if (!this.connection || this.connection.state !== 'Connected') {
      throw new Error('Chat is not connected.');
    }

    await this.connection.invoke('SendMessage', ticketId, message);
  }

  async disconnect(): Promise<void> {
    const oldConnection = this.connection;
    const oldTicketId = this.currentTicketId;

    this.connection = null;
    this.currentTicketId = null;

    if (!oldConnection) {
      return;
    }

    if (oldConnection.state === 'Connected' && oldTicketId !== null) {
      try {
        await oldConnection.invoke('LeaveTicket', oldTicketId);
      } catch {
        // The connection may already have been interrupted.
      }
    }

    await oldConnection.stop();
  }
}

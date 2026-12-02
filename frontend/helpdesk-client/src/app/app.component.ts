import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { ApiService } from './services/api.service';


@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {

  apiMessage = 'Connecting to backend...';

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.apiService.checkHealth().subscribe({
      next: (response: any) => {
        this.apiMessage = response.message;
      },
      error: () => {
        this.apiMessage = 'Backend connection failed!';
      }
    });
  }
}
import { Injectable } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { Router } from '@angular/router';

import { HelpersService } from './helpers.service';
import { LoadingService } from './loading.service';

import { ACCESS_TOKEN, USER_PROFILE, TOKEN_EXPIRE_DATE } from '../constants/general.constant';
import { apiUrl } from '@constants/api.constant';

@Injectable({ providedIn: 'root' })
export class SignalRService {
  private hubConnection: signalR.HubConnection;

  constructor(
    private router: Router,
    private helpers: HelpersService,
    private loadingService: LoadingService
  ) {}

  /**
   * Initializes and starts the SignalR connection.
   */
  public startConnection(): void {
    const accessToken = this.helpers.getItemFromLocalStorage(ACCESS_TOKEN);

    if (!accessToken) {
      console.warn('No access token found, skipping SignalR connection');
      return;
    }

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(`${apiUrl}/SessionHub`, {
        accessTokenFactory: () => accessToken || ''
      })
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: retryContext =>
          Math.min(1000 * Math.pow(2, retryContext.previousRetryCount), 30000) // Exponential backoff, max 30 seconds
      })
      .configureLogging(signalR.LogLevel.Information)
      .build();

    this.hubConnection
      .start()
      .then(() => console.log('✅ SignalR connection started'))
      .catch(err => console.error('❌ Error while starting SignalR connection:', err));

    this.registerOnServerEvents();
  }

  /**
   * Stops the SignalR connection if it exists.
   */
  public stopConnection(): void {
    if (this.hubConnection) {
      this.hubConnection
        .stop()
        .then(() => console.log('🛑 SignalR connection stopped'))
        .catch(err => console.error('❌ Error while stopping SignalR connection:', err));
    }
  }

  /**
   * Registers listeners for server events.
   */
  private registerOnServerEvents(): void {
    this.hubConnection.on('SessionInvalidated', (message: string) => {
      console.warn('⚠️ Session invalidated:', message);
      this.loadingService.stop();
      this.logout();
      this.router.navigate(['/auth/login']);
    });

    this.hubConnection.onclose(err => {
      console.error('🔌 SignalR connection closed:', err);
    });
  }

  /**
   * Clears local storage and logs out the user.
   */
  private logout(): void {
    this.helpers.removeItemFromLocalStorage(ACCESS_TOKEN);
    this.helpers.removeItemFromLocalStorage(USER_PROFILE);
    this.helpers.removeItemFromLocalStorage(TOKEN_EXPIRE_DATE);
  }
}

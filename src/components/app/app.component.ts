import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SessionCleanupService } from '@app/session-cleanup.service';

/** Корневой компонент приложения. */
@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.component.scss',
  templateUrl: './app.component.html',
})
export class AppComponent {
  // region Dependencies

  private readonly sessionCleanup = inject(SessionCleanupService);

  // endregion
}

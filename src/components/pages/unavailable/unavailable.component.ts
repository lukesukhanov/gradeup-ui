import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { getSitePathFromUrl } from '../../../shared/utils/auth-utils';

/** Страница недоступного сервиса. */
@Component({
  selector: 'app-unavailable',
  styleUrl: './unavailable.component.scss',
  templateUrl: './unavailable.component.html',
})
export class UnavailableComponent {
  // region Dependencies

  private readonly _router = inject(Router);

  // endregion
  // region Inputs

  readonly returnUrl = input<string>();

  // endregion
  // region Protected

  protected retry(): void {
    void this._router.navigateByUrl(getSitePathFromUrl(this.returnUrl()));
  }

  // endregion
}

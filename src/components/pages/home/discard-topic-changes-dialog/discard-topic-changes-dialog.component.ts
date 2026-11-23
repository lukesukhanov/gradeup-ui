import { DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';

/** Диалог подтверждения выхода из редактирования топика без сохранения. */
@Component({
  selector: 'app-discard-topic-changes-dialog',
  styleUrl: './discard-topic-changes-dialog.component.scss',
  templateUrl: './discard-topic-changes-dialog.component.html',
})
export class DiscardTopicChangesDialogComponent {
  // region Dependencies

  private readonly dialogRef = inject<DialogRef<boolean>>(DialogRef);

  // endregion
  // region Protected

  /** Остаётся в режиме редактирования. */
  protected close(): void {
    this.dialogRef.close(false);
  }

  /** Выходит из режима редактирования без сохранения. */
  protected discard(): void {
    this.dialogRef.close(true);
  }

  // endregion
}

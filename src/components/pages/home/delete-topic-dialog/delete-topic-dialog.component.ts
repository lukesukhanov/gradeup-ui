import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TopicDTO } from '../../../../shared/dtos/service/topic-dto';
import { TopicService } from '../../../../shared/services/topic-service';
import { TOPIC_TREE_STORE } from '../../../../shared/stores/topic-tree-store';
import {
  getApiErrorMessage,
  isOutdatedVersionError,
} from '../../../../shared/utils/api-error-utils';

export type DeleteTopicDialogResult = 'deleted' | 'reload';

/** Диалог с подтверждением удаления топика. */
@Component({
  selector: 'app-delete-topic-dialog',
  styleUrl: './delete-topic-dialog.component.scss',
  templateUrl: './delete-topic-dialog.component.html',
})
export class DeleteTopicDialogComponent {
  // region Dependencies

  protected readonly topic = inject<TopicDTO>(DIALOG_DATA);

  private readonly dialogRef = inject<DialogRef<DeleteTopicDialogResult>>(DialogRef);

  private readonly destroyRef = inject(DestroyRef);

  private readonly topicService = inject(TopicService);

  private readonly topicTreeStore = inject(TOPIC_TREE_STORE);

  // endregion
  // region Signals

  protected readonly errorMessage = signal<string | null>(null);

  protected readonly outdated = signal(false);

  protected readonly submitting = signal(false);

  // endregion
  // region Protected

  /** Закрывает диалог, пока запрос не отправлен. */
  protected close(): void {
    if (!this.submitting()) {
      this.dialogRef.close();
    }
  }

  /** Запрашивает актуальную версию топика перед повторным подтверждением. */
  protected reloadTopic(): void {
    if (!this.submitting()) {
      this.dialogRef.close('reload');
    }
  }

  /** Удаляет топик. */
  protected deleteTopic(): void {
    if (this.submitting() || this.outdated()) {
      return;
    }

    this.errorMessage.set(null);
    this.submitting.set(true);
    this.dialogRef.disableClose = true;
    this.topicService
      .deleteTopic(this.topic.id, this.topic.version)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.topicTreeStore.loadTopicTree();
          this.dialogRef.close('deleted');
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          this.dialogRef.disableClose = false;
          const outdated = isOutdatedVersionError(error);
          this.outdated.set(outdated);

          if (outdated) {
            this.errorMessage.set(
              'Топик изменён в другой вкладке. Загрузите актуальную версию, чтобы продолжить.',
            );
            return;
          }

          this.errorMessage.set(
            getApiErrorMessage(error, 'Не удалось удалить топик. Попробуйте ещё раз.'),
          );
        },
      });
  }

  // endregion
}

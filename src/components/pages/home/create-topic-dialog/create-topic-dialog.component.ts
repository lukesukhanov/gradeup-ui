import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { TopicNodeDTO } from '../../../../shared/dtos/service/topic-node-dto';
import { TopicService } from '../../../../shared/services/topic-service';
import { TOPIC_TREE_STORE } from '../../../../shared/stores/topic-tree-store';

/** Диалог для создания топика. */
@Component({
  imports: [FormField],
  selector: 'app-create-topic-dialog',
  styleUrl: './create-topic-dialog.component.scss',
  templateUrl: './create-topic-dialog.component.html',
})
export class CreateTopicDialogComponent {
  // region Dependencies

  private readonly destroyRef = inject(DestroyRef);

  private readonly dialogData = inject<{ parentId: string | null } | null>(DIALOG_DATA, {
    optional: true,
  });

  private readonly dialogRef = inject<DialogRef<string>>(DialogRef);

  private readonly topicService = inject(TopicService);

  private readonly topicTreeStore = inject(TOPIC_TREE_STORE);

  // endregion
  // region Signals

  /** Нажал ли пользователь на кнопку "Создать топик"? */
  protected readonly submitting = signal(false);

  /** Текст ошибки. */
  protected readonly errorMessage = signal<string | null>(null);

  /** Топики для выбора родительского топика. */
  protected readonly parentTopics = computed<TopicNodeDTO[]>(() => [
    ...this.topicTreeStore.topicNodesById().values(),
  ]);

  /** Топик для создания. */
  protected readonly topicToCreate = signal({
    parentId: this.dialogData?.parentId ?? '',
    title: '',
  });

  // endregion
  // region Fields

  /** Форма для создания топика. */
  protected readonly topicForm = form<{ parentId: string; title: string }>(
    this.topicToCreate,
    (path) => {
      required(path.title, { message: 'Введите название топика.' });
      disabled(path.title, { when: () => this.submitting() });
      disabled(path.parentId, { when: () => this.submitting() });
    },
  );

  // endregion
  // region Protected

  /** Закрывает диалог. */
  protected close(): void {
    if (!this.submitting()) {
      this.dialogRef.close();
    }
  }

  /**
   * Создаёт топик.
   *
   * @param event Событие запроса на создание топика.
   */
  protected createTopic(event: Event): void {
    event.preventDefault();

    if (this.submitting()) {
      return;
    }

    const parentId = this.topicToCreate().parentId || null;
    const title = this.topicToCreate().title.trim();

    if (!title) {
      this.errorMessage.set('Введите название темы.');
      return;
    }

    this.errorMessage.set(null);
    this.submitting.set(true);
    this.dialogRef.disableClose = true;
    this.topicService
      .createTopic(parentId, title)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (id) => {
          let ancestorId = parentId;

          while (ancestorId) {
            this.topicTreeStore.updateTopicNodeExpandedStatus(ancestorId, true);
            ancestorId = this.topicTreeStore.topicNodesById().get(ancestorId)?.parentId ?? null;
          }

          this.topicTreeStore.loadTopicTree();
          this.dialogRef.close(id);
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          this.dialogRef.disableClose = false;
          const errorMessage =
            error instanceof HttpErrorResponse ? error.error?.errorMessage : undefined;
          this.errorMessage.set(
            errorMessage ? errorMessage : 'Не удалось создать топик. Попробуйте ещё раз.',
          );
        },
      });
  }

  // endregion
}

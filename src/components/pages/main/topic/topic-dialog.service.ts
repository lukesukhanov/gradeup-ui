import { Dialog } from '@angular/cdk/dialog';
import { inject, Service } from '@angular/core';
import { EMPTY, Observable } from 'rxjs';
import { DIALOG_MAX_WIDTH } from '@shared/constants/dialog';
import { Topic } from '@shared/models/topic';
import { CreateTopicDialogComponent } from '@pages/main/create-topic-dialog/create-topic-dialog.component';
import {
  DeleteTopicDialogComponent,
  DeleteTopicDialogResult,
} from '@pages/main/delete-topic-dialog/delete-topic-dialog.component';
import {
  DiscardTopicChangesDialogComponent,
  DiscardTopicChangesDialogResult,
} from '@pages/main/discard-topic-changes-dialog/discard-topic-changes-dialog.component';

/** Сервис для открытия диалогов топика. */
@Service()
export class TopicDialogService {
  // region Dependencies

  private readonly _dialog = inject(Dialog);

  // endregion
  // region Public

  /**
   * Открывает диалог создания топика.
   *
   * @param parentId ID родительского топика.
   * @returns ID созданного топика или `undefined`.
   */
  openCreate(parentId: string | null = null): Observable<string | undefined> {
    if (this._dialog.getDialogById('create-topic')) {
      return EMPTY;
    }

    return this._dialog.open<string>(CreateTopicDialogComponent, {
      id: 'create-topic',
      data: parentId ? { parentId } : undefined,
      autoFocus: '#topic-name',
      maxWidth: DIALOG_MAX_WIDTH,
    }).closed;
  }

  /**
   * Открывает диалог удаления топика.
   *
   * @param topic Топик.
   * @returns Результат удаления или `undefined`.
   */
  openDelete(topic: Topic): Observable<DeleteTopicDialogResult | undefined> {
    if (this._dialog.getDialogById('delete-topic')) {
      return EMPTY;
    }

    return this._dialog.open<DeleteTopicDialogResult>(DeleteTopicDialogComponent, {
      id: 'delete-topic',
      data: topic,
      autoFocus: '#delete-topic-cancel',
      maxWidth: DIALOG_MAX_WIDTH,
    }).closed;
  }

  /**
   * Открывает диалог подтверждения выхода без сохранения.
   *
   * @returns Результат подтверждения или `undefined`.
   */
  openDiscardChanges(): Observable<DiscardTopicChangesDialogResult | undefined> {
    if (this._dialog.getDialogById('discard-topic-changes')) {
      return EMPTY;
    }

    return this._dialog.open<DiscardTopicChangesDialogResult>(DiscardTopicChangesDialogComponent, {
      id: 'discard-topic-changes',
      autoFocus: '#discard-topic-changes-cancel',
      maxWidth: DIALOG_MAX_WIDTH,
    }).closed;
  }

  // endregion
}

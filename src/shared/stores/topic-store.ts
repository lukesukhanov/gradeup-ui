import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, Observable, catchError, of, pipe, switchMap, tap, throwError } from 'rxjs';
import { TopicDTO } from '../dtos/service/topic-dto';
import { LoadingStatus } from '../enums/loading-status';
import { TopicService } from '../services/topic-service';

/** Состояние хранилища топика. */
type State = {
  /** Топик. */
  _topic: TopicDTO | null;

  /** Статус загрузки топика. */
  _loadingStatus: LoadingStatus;

  /** Ошибка загрузки топика. */
  _loadingError: string | null;
};

/** Начальное состояние хранилища топика. */
const initialState: State = {
  _topic: null,
  _loadingStatus: LoadingStatus.IDLE,
  _loadingError: null,
};

/** Хранилище топика. */
export const TOPIC_STORE = signalStore(
  withState(initialState),

  withComputed((store) => ({
    /** Топик. */
    topic: computed(() => store._topic()),
  })),

  withComputed((store) => ({
    /** Статус загрузки топика. */
    loadingStatus: computed(() => store._loadingStatus()),
  })),

  withMethods((store, topicService = inject(TopicService)) => ({
    /** Загружает топик. */
    loadTopic: rxMethod<string>(
      pipe(
        switchMap((topicId) => {
          patchState(store, {
            _topic: null,
            _loadingStatus: LoadingStatus.LOADING,
            _loadingError: null,
          });
          return topicService.getTopic(topicId).pipe(
            tap((topic) => {
              patchState(store, {
                _topic: topic,
                _loadingStatus: LoadingStatus.LOADED,
              });
            }),
            catchError((error: HttpErrorResponse) => {
              patchState(store, {
                _loadingStatus: LoadingStatus.ERROR,
                _loadingError: 'Не удалось загрузить топик. Попробуйте ещё раз.',
              });
              return EMPTY;
            }),
          );
        }),
      ),
    ),

    /**
     * Сохраняет топик.
     *
     * @param title Название топика.
     * @param content Содержимое топика.
     * @returns Версия данных после сохранения.
     */
    saveTopic(title: string, content: string): Observable<number> {
      const topic = store._topic();

      if (!topic) {
        return throwError(() => new Error('Топик не загружен'));
      }

      const normalizedTitle = title.trim();

      if (normalizedTitle === topic.title && content === topic.content) {
        return of(topic.version);
      }

      return topicService.patchTopic(topic.id, normalizedTitle, content, topic.version).pipe(
        tap((version) => {
          const currentTopic = store._topic();

          if (currentTopic?.id !== topic.id) {
            return;
          }

          patchState(store, {
            _topic: {
              ...currentTopic,
              title: normalizedTitle,
              content: content,
              version: version,
            },
          });
        }),
      );
    },
  })),
);

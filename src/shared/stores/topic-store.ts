import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, catchError, pipe, switchMap, tap } from 'rxjs';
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
  _error: string | null;
};

/** Начальное состояние хранилища топика. */
const initialState: State = {
  _topic: null,
  _loadingStatus: LoadingStatus.IDLE,
  _error: null,
};

/** Хранилище топика. */
export const TOPIC_STORE = signalStore(
  withState(initialState),

  withMethods((store, topicService = inject(TopicService)) => ({
    /** Загружает топик. */
    loadTopic: rxMethod<string>(
      pipe(
        switchMap((topicId) => {
          patchState(store, {
            _topic: null,
            _loadingStatus: LoadingStatus.LOADING,
            _error: null,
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
                _error: 'Не удалось загрузить топик. Попробуйте ещё раз.',
              });
              return EMPTY;
            }),
          );
        }),
      ),
    ),
  })),
);

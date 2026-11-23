import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { GradeupLearningClient } from '@shared/clients/gradeup-learning-client';
import { ShortTopicResponseDTO } from '@shared/dtos/response/short-topic-response-dto';
import { Topic } from '@shared/models/topic';

/** Сервис для работы с топиками. */
@Service()
export class TopicService {
  // region Dependencies

  private readonly _gradeupLearningClient = inject(GradeupLearningClient);

  // endregion
  // region Public

  /**
   * Создаёт топик.
   *
   * @param parentId ID родительского топика.
   * @param title Название топика.
   * @returns ID созданного топика.
   */
  createTopic(parentId: string | null, title: string): Observable<string> {
    const requestBody = { parentId, title };
    return this._gradeupLearningClient
      .createTopic(requestBody)
      .pipe(map((responseBody) => responseBody.topic.id));
  }

  /**
   * Удаляет топик.
   *
   * @param topicId ID топика.
   * @param version Версия данных.
   */
  deleteTopic(topicId: string, version: number): Observable<void> {
    const requestBody = { version };
    return this._gradeupLearningClient.deleteTopic(topicId, requestBody);
  }

  /**
   * Возвращает топики текущего пользователя.
   *
   * @returns Топики текущего пользователя.
   */
  getCurrentUserTopics(): Observable<ShortTopicResponseDTO[]> {
    return this._gradeupLearningClient
      .getCurrentUserTopics()
      .pipe(map((responseBody) => responseBody.topics));
  }

  /**
   * Возвращает топик.
   *
   * @param topicId ID топика.
   * @returns Топик.
   */
  getTopic(topicId: string): Observable<Topic> {
    return this._gradeupLearningClient.getTopic(topicId).pipe(
      map((responseBody) => {
        const topic = responseBody.topic;

        return {
          id: topic.id,
          parentId: topic.parentId,
          title: topic.title,
          content: topic.content,
          version: topic.version,
        };
      }),
    );
  }

  /**
   * Обновляет топик.
   *
   * @param topicId ID топика.
   * @param title Название топика.
   * @param content Содержимое топика.
   * @param version Версия данных.
   * @returns Версия данных.
   */
  patchTopic(
    topicId: string,
    title: string | null,
    content: string | null,
    version: number,
  ): Observable<number> {
    return this._gradeupLearningClient
      .patchTopic(topicId, { title, content, version })
      .pipe(map((responseBody) => responseBody.topic.version));
  }

  // endregion
}

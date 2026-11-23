import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CREATE_TOPIC_URL,
  DELETE_TOPIC_URL,
  GET_CURRENT_USER_TOPICS_URL,
  GET_TOPIC_URL,
  PATCH_TOPIC_URL,
} from '@shared/constants/urls';
import { CreateTopicRequestDTO } from '@shared/dtos/request/create-topic-request-dto';
import { DeleteTopicRequestDTO } from '@shared/dtos/request/delete-topic-request-dto';
import { PatchTopicRequestDTO } from '@shared/dtos/request/patch-topic-request-dto';
import { CreateTopicResponseDTO } from '@shared/dtos/response/create-topic-response-dto';
import { GetCurrentUserTopicsResponseDTO } from '@shared/dtos/response/get-current-user-topics-response-dto';
import { GetTopicResponseDTO } from '@shared/dtos/response/get-topic-response-dto';
import { PatchTopicResponseDTO } from '@shared/dtos/response/patch-topic-response-dto';

/** Клиент сервиса gradeup-learning. */
@Service()
export class GradeupLearningClient {
  // region Dependencies

  private readonly http = inject(HttpClient);

  // endregion
  // region Public

  /**
   * Создаёт топик.
   *
   * @param requestBody Тело запроса.
   * @returns Тело ответа.
   */
  createTopic(requestBody: CreateTopicRequestDTO): Observable<CreateTopicResponseDTO> {
    return this.http.post<CreateTopicResponseDTO>(CREATE_TOPIC_URL, requestBody);
  }

  /**
   * Удаляет топик.
   *
   * @param topicId ID топика.
   * @param requestBody Тело запроса.
   */
  deleteTopic(topicId: string, requestBody: DeleteTopicRequestDTO): Observable<void> {
    return this.http.delete<void>(DELETE_TOPIC_URL(topicId), { body: requestBody });
  }

  /**
   * Возвращает топики, принадлежащие текущему пользователю.
   *
   * @returns Тело ответа.
   */
  getCurrentUserTopics(): Observable<GetCurrentUserTopicsResponseDTO> {
    return this.http.get<GetCurrentUserTopicsResponseDTO>(GET_CURRENT_USER_TOPICS_URL);
  }

  /**
   * Возвращает топик.
   *
   * @param topicId ID топика.
   * @returns Тело ответа.
   */
  getTopic(topicId: string): Observable<GetTopicResponseDTO> {
    return this.http.get<GetTopicResponseDTO>(GET_TOPIC_URL(topicId));
  }

  /**
   * Обновляет топик.
   *
   * @param topicId ID топика.
   * @param requestBody Тело запроса.
   * @returns Тело ответа.
   */
  patchTopic(
    topicId: string,
    requestBody: PatchTopicRequestDTO,
  ): Observable<PatchTopicResponseDTO> {
    return this.http.patch<PatchTopicResponseDTO>(PATCH_TOPIC_URL(topicId), requestBody);
  }

  // endregion
}

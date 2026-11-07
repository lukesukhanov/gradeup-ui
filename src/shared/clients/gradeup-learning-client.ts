import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { CREATE_TOPIC_URL, GET_CURRENT_USER_TOPICS_URL } from '../constants/urls';
import { CreateTopicRequestDTO } from '../dtos/request/create-topic-request-dto';
import { CreateTopicResponseDTO } from '../dtos/response/create-topic-response-dto';
import { GetCurrentUserTopicsResponseDTO } from '../dtos/response/get-user-topics-response-dto';

/** Клиент сервиса gradeup-learning. */
@Service()
export class GradeupLearningClient {
  // region Dependencies

  private readonly http = inject(HttpClient);

  // endregion
  // region Public

  /** Создаёт топик. */
  createTopic(request: CreateTopicRequestDTO): Observable<CreateTopicResponseDTO> {
    return this.http.post<CreateTopicResponseDTO>(CREATE_TOPIC_URL, request);
  }

  /**
   * Возвращает топики, принадлежащие текущему пользователю.
   *
   * @returns Тело ответа.
   */
  getCurrentUserTopics(): Observable<GetCurrentUserTopicsResponseDTO> {
    return this.http.get<GetCurrentUserTopicsResponseDTO>(GET_CURRENT_USER_TOPICS_URL);
  }

  // endregion
}

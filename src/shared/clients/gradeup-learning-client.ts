import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { GetCurrentUserTopicsResponseDTO } from '../dtos/response/get-user-topics-response-dto';

/** Клиент сервиса gradeup-learning. */
@Service()
export class GradeupLearningClient {
  // region Dependencies

  private readonly http = inject(HttpClient);

  // endregion
  // region Public

  /**
   * Возвращает топики, принадлежащие текущему пользователю.
   *
   * @returns Тело ответа.
   */
  getCurrentUserTopics(): Observable<GetCurrentUserTopicsResponseDTO> {
    return this.http.get<GetCurrentUserTopicsResponseDTO>(`/api/v1/me/topics`);
  }

  // endregion
}

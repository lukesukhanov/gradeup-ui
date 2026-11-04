import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { GetUserTopicsResponseDTO } from '../dtos/response/get-user-topics-response-dto';

/** Клиент сервиса gradeup-learning. */
@Service()
export class GradeupLearningClient {
  // region Dependencies

  private readonly http = inject(HttpClient);

  // endregion
  // region Public

  /**
   * Возвращает топики, принадлежащие указанному пользователю.
   *
   * @param userId ID пользователя.
   * @returns Тело ответа.
   */
  getUserTopics(userId: string): Observable<GetUserTopicsResponseDTO> {
    return this.http.get<GetUserTopicsResponseDTO>(
      `/api/v1/users/${encodeURIComponent(userId)}/topics`,
    );
  }

  // endregion
}

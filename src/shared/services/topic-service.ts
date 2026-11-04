import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { GradeupLearningClient } from '../clients/gradeup-learning-client';
import { TopicNodeDTO } from '../dtos/service/topic-node-dto';

/** Сервис для работы с топиками. **/
@Service()
export class TopicService {
  // region Dependencies

  private readonly _gradeupLearningClient = inject(GradeupLearningClient);

  // endregion
  // region Public

  /**
   * Возвращает ноды в дереве топиков для указанного пользователя.
   *
   * @param userId ID пользователя.
   * @returns Ноды в дереве топиков для указанного пользователя..
   */
  getUserTopicNodes(userId: string): Observable<TopicNodeDTO[]> {
    return this._gradeupLearningClient
      .getUserTopics(userId)
      .pipe(map((responseBosy) => responseBosy.topics))
      .pipe(map((topics) => topics));;
  }

  // endregion
}

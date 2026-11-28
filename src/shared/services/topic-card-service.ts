import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { TopicCardClient } from '@shared/clients/topic-card-client';
import { RepetitionTopicCard } from '@shared/models/repetition-card';

/** Сервис для работы с карточками топиков. */
@Service()
export class RepetitionService {
  // region Dependencies

  private readonly _topicCardClient = inject(TopicCardClient);

  // endregion
  // region Public

  /**
   * Возвращает карточки в случайном порядке для повторения.
   *
   * @param topicIds ID топиков. Пустой список означает все топики.
   * @returns Карточки в случайном порядке для повторения.
   */
  getCards(topicIds: readonly string[]): Observable<RepetitionTopicCard[]> {
    return this._topicCardClient.getRepetitionTopicCards(topicIds).pipe(
      map((responseBody) =>
        responseBody.cards.map((card) => ({
          id: card.id,
          topicId: card.topicId,
          topicTitle: card.topicTitle,
          question: card.question,
          answer: card.answer,
        })),
      ),
    );
  }

  // endregion
}

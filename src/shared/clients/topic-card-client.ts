import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { GET_REPETITION_TOPIC_CARDS_URL } from '@shared/constants/urls';
import { GetRepetitionTopicCardsResponseDTO } from '@shared/dtos/response/get-repetition-topic-cards-response-dto';
import { Observable } from 'rxjs';

/** Клиент для работы с карточками топиков. */
@Service()
export class TopicCardClient {
  // region Dependencies

  private readonly http = inject(HttpClient);

  // endregion
  // region Public

  /**
   * Возвращает карточки топиков в случайном порядке для повторения.
   *
   * @param topicIds ID топиков. Пустой список означает все топики.
   * @returns Тело ответа.
   */
  getRepetitionTopicCards(
    topicIds: readonly string[],
  ): Observable<GetRepetitionTopicCardsResponseDTO> {
    let params = new HttpParams();

    for (const topicId of topicIds) {
      params = params.append('topicIds', topicId);
    }

    return this.http.get<GetRepetitionTopicCardsResponseDTO>(GET_REPETITION_TOPIC_CARDS_URL, {
      params,
    });
  }

  // endregion
}

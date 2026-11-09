import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { GradeupLearningClient } from '../clients/gradeup-learning-client';
import { ShortTopicResponseDTO } from '../dtos/response/short-topic-response-dto';
import { TopicDTO } from '../dtos/service/topic-dto';
import { TopicNodeDTO } from '../dtos/service/topic-node-dto';

/** Сервис для работы с топиками. **/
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
    const requestBody = { parentId: parentId, title: title };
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
    const requestBody = { version: version };
    return this._gradeupLearningClient.deleteTopic(topicId, requestBody);
  }

  /**
   * Возвращает ноды дерева топиков для текущего пользователя.
   *
   * @returns Ноды дерева топиков для текущего пользователя.
   */
  getCurrentUserTopicNodes(): Observable<TopicNodeDTO[]> {
    return this._gradeupLearningClient
      .getCurrentUserTopics()
      .pipe(map((responseBosy) => responseBosy.topics))
      .pipe(map((topics) => this.buildTopicNodes(topics)));
  }

  /**
   * Возвращает топик.
   *
   * @param topicId ID топика.
   * @returns Топик.
   */
  getTopic(topicId: string): Observable<TopicDTO> {
    return this._gradeupLearningClient
      .getTopic(topicId)
      .pipe(map((responseBosy) => responseBosy.topic));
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
      .patchTopic(topicId, { title: title, content: content, version: version })
      .pipe(map((responseBosy) => responseBosy.topic.version));
  }

  // endregion
  // region Private

  /**
   * Строит ноды дерева топиков.
   *
   * @param topics Топики.
   * @returns Ноды дерева топиков.
   */
  private buildTopicNodes(topics: ShortTopicResponseDTO[]): TopicNodeDTO[] {
    const topicsById = new Map<string, ShortTopicResponseDTO>();
    const childrenTopicsByParent = new Map<string | null, ShortTopicResponseDTO[]>();

    for (const topic of topics) {
      if (topicsById.has(topic.id)) {
        throw new Error(`Topics with ID '${topic.id}' are duplicated`);
      }

      topicsById.set(topic.id, topic);
      const siblings = childrenTopicsByParent.get(topic.parentId) ?? [];
      siblings.push(topic);
      childrenTopicsByParent.set(topic.parentId, siblings);
    }

    for (const topic of topics) {
      if (topic.parentId !== null && !topicsById.has(topic.parentId)) {
        throw new Error(`Parent not found for topic with ID '${topic.id}'`);
      }
    }

    const collator = new Intl.Collator('ru', { numeric: true });

    for (const siblings of childrenTopicsByParent.values()) {
      siblings.sort((a, b) => collator.compare(a.title, b.title) || a.id.localeCompare(b.id));
    }

    const topicNodes: TopicNodeDTO[] = [];
    let topicsToVisit: { id: string; height: number }[] = (
      childrenTopicsByParent.get(null) ?? []
    ).map((topic) => ({ id: topic.id, height: 0 }));
    const visitedTopicIds = new Set<string>();
    let currentTopic = topicsToVisit?.length && topicsToVisit.length > 0 ? topicsToVisit[0] : null;

    while (currentTopic) {
      if (visitedTopicIds.has(currentTopic.id)) {
        throw new Error(`Topic tree has cycle containing topic with id '${currentTopic.id}'`);
      }

      const currentTopicData = topicsById.get(currentTopic.id)!;
      const currentTopicNode: TopicNodeDTO = {
        id: currentTopic.id,
        parentId: currentTopicData.parentId,
        title: currentTopicData.title,
        level: currentTopic.height,
        expandable: childrenTopicsByParent.has(currentTopic.id),
        cardsCount: currentTopicData.cardsCount,
      };
      topicNodes.push(currentTopicNode);
      visitedTopicIds.add(currentTopic.id);
      topicsToVisit = topicsToVisit.slice(1);
      const currentTopicChildren: ShortTopicResponseDTO[] | undefined =
        childrenTopicsByParent.get(currentTopic.id) ?? [];

      topicsToVisit.unshift(
        ...currentTopicChildren.map((currentTopicChild) => ({
          id: currentTopicChild.id,
          height: currentTopic!.height + 1,
        })),
      );

      currentTopic = topicsToVisit?.length && topicsToVisit.length > 0 ? topicsToVisit[0] : null;
    }

    if (visitedTopicIds.size !== topics.length) {
      throw new Error('Not all of the topics are reachable from the tree roots');
    }

    return topicNodes;
  }

  // endregion
}

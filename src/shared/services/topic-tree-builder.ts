import { Service } from '@angular/core';
import { ShortTopicResponseDTO } from '@shared/dtos/response/short-topic-response-dto';
import { TopicNode } from '@shared/models/topic-node';

/** Коллатор для сортировки названий топиков. */
const TOPIC_TITLE_COLLATOR = new Intl.Collator('ru', { numeric: true });

/** Построитель дерева топиков. */
@Service()
export class TopicTreeBuilder {
  // region Public

  /**
   * Строит ноды дерева топиков.
   *
   * @param topics Топики.
   * @returns Ноды дерева топиков.
   */
  build(topics: ShortTopicResponseDTO[]): TopicNode[] {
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

    for (const siblings of childrenTopicsByParent.values()) {
      siblings.sort(
        (a, b) => TOPIC_TITLE_COLLATOR.compare(a.title, b.title) || a.id.localeCompare(b.id),
      );
    }

    const topicNodes: TopicNode[] = [];
    let topicsToVisit: { id: string; height: number }[] = (
      childrenTopicsByParent.get(null) ?? []
    ).map((topic) => ({ id: topic.id, height: 0 }));
    const visitedTopicIds = new Set<string>();
    let currentTopic = topicsToVisit.length > 0 ? topicsToVisit[0] : null;

    while (currentTopic) {
      if (visitedTopicIds.has(currentTopic.id)) {
        throw new Error(`Topic tree has cycle containing topic with id '${currentTopic.id}'`);
      }

      const currentTopicData = topicsById.get(currentTopic.id)!;
      const currentTopicNode: TopicNode = {
        id: currentTopic.id,
        parentId: currentTopicData.parentId,
        title: currentTopicData.title,
        level: currentTopic.height,
        expandable: childrenTopicsByParent.has(currentTopic.id),
      };
      topicNodes.push(currentTopicNode);
      visitedTopicIds.add(currentTopic.id);
      topicsToVisit = topicsToVisit.slice(1);
      const currentTopicHeight = currentTopic.height;
      const currentTopicChildren: ShortTopicResponseDTO[] =
        childrenTopicsByParent.get(currentTopic.id) ?? [];

      topicsToVisit.unshift(
        ...currentTopicChildren.map((currentTopicChild) => ({
          id: currentTopicChild.id,
          height: currentTopicHeight + 1,
        })),
      );

      currentTopic = topicsToVisit.length > 0 ? topicsToVisit[0] : null;
    }

    if (visitedTopicIds.size !== topics.length) {
      throw new Error('Not all of the topics are reachable from the tree roots');
    }

    return topicNodes;
  }

  // endregion
}

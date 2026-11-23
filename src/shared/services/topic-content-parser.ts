import { Service } from '@angular/core';
import { TopicContentBlockDTO } from '../dtos/service/topic-content-block-dto';

/** Парсер содержимого топика. */
@Service()
export class TopicContentParser {
  // region Public

  /**
   * Разбирает содержимое топика на текстовые блоки и карточки.
   *
   * @param content Содержимое топика.
   * @returns Блоки содержимого топика.
   */
  parse(content: string): TopicContentBlockDTO[] {
    return content
      .replace(/\r\n?/g, '\n')
      .split(/\n[ \t]*\n/)
      .map((block) => block.trim())
      .filter((block) => block.length > 0)
      .map((block) => this.parseBlock(block));
  }

  // endregion
  // region Private

  /**
   * Разбирает блок содержимого топика.
   *
   * @param block Блок содержимого топика.
   * @returns Блок содержимого топика.
   */
  private parseBlock(block: string): TopicContentBlockDTO {
    if (block.includes('\n')) {
      return { type: 'text', text: block };
    }

    const separatorIndex = block.indexOf(' :: ');

    if (separatorIndex === -1) {
      return { type: 'text', text: block };
    }

    const question = block.slice(0, separatorIndex).trim();
    const answer = block.slice(separatorIndex + ' :: '.length).trim();

    if (!question || !answer) {
      return { type: 'text', text: block };
    }

    return { type: 'card', question: question, answer: answer };
  }

  // endregion
}

import { Service } from '@angular/core';
import { TopicContentBlockDTO } from '../dtos/service/topic-content-block-dto';

/** Разделитель однострочной карточки. */
const CARD_SEPARATOR = ' :: ';

/** Разделитель многострочной карточки. */
const MULTILINE_CARD_SEPARATOR = '?';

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
    const multilineCard = this.parseMultilineCard(block);

    if (multilineCard) {
      return multilineCard;
    }

    if (block.includes('\n')) {
      return { type: 'text', text: block };
    }

    const separatorIndex = block.indexOf(CARD_SEPARATOR);

    if (separatorIndex === -1) {
      return { type: 'text', text: block };
    }

    const question = block.slice(0, separatorIndex).trim();
    const answer = block.slice(separatorIndex + CARD_SEPARATOR.length).trim();

    if (!question || !answer) {
      return { type: 'text', text: block };
    }

    return { type: 'card', question, answer };
  }

  /**
   * Разбирает многострочную карточку с разделителем `?`.
   *
   * @param block Блок содержимого топика.
   * @returns Карточка или `null`, если блок не является многострочной карточкой.
   */
  private parseMultilineCard(block: string): TopicContentBlockDTO | null {
    const lines = block.split('\n');
    const separatorIndex = lines.findIndex((line) => line.trim() === MULTILINE_CARD_SEPARATOR);

    if (separatorIndex <= 0 || separatorIndex === lines.length - 1) {
      return null;
    }

    const question = lines.slice(0, separatorIndex).join('\n').trim();
    const answer = lines
      .slice(separatorIndex + 1)
      .join('\n')
      .trim();

    if (!question || !answer) {
      return null;
    }

    return { type: 'card', question, answer };
  }

  // endregion
}

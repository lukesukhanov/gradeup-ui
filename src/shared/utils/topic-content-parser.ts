import { TopicContentBlock } from '@shared/models/topic-content-block';

/** Алфавит для генерации ID блока. */
const BLOCK_ID_ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';

/** Маркер блока в конце блока. */
const BLOCK_ID_SUFFIX_PATTERN = /\s*<!--b:([0-9a-z]{8})-->\s*$/;

/** Разделитель однострочной карточки. */
const CARD_SEPARATOR = ' :: ';

/** Разделитель многострочной карточки. */
const MULTILINE_CARD_SEPARATOR = '?';

/** Идентичность блока-карточки. */
export interface TopicCardBlockIdentity {
  /** ID блока. */
  blockId: string;

  /** Вопрос. */
  question: string;

  /** Ответ. */
  answer: string;
}

/** Содержимое блока-карточки. */
interface TopicCardBlockContent {
  /** Вопрос. */
  question: string;

  /** Ответ. */
  answer: string;
}

/** Совпадение блоков по содержимому. */
interface BlockMatch {
  /** Индекс старого блока. */
  oldIndex: number;

  /** Индекс нового блока. */
  newIndex: number;
}

/**
 * Разбирает содержимое топика на текстовые блоки и карточки.
 *
 * @param content Содержимое топика.
 * @returns Блоки содержимого топика.
 */
export function parseTopicContent(content: string): TopicContentBlock[] {
  return splitTopicBlocks(content).map((block) =>
    parseBlock(removeTopicCardBlockIds(block).trim()),
  );
}

/**
 * Удаляет маркеры блоков из содержимого.
 *
 * @param content Содержимое топика.
 * @returns Содержимое топика без маркеров.
 */
export function removeTopicCardBlockIds(content: string): string {
  return content.replace(/[ \t]*<!--b:[^>\n]*-->/g, '');
}

/**
 * Возвращает идентичности карточек из содержимого топика.
 *
 * @param content Содержимое топика.
 * @returns Идентичности карточек в порядке следования.
 */
export function parseTopicCardBlockIdentities(content: string): TopicCardBlockIdentity[] {
  const identities: TopicCardBlockIdentity[] = [];

  for (const block of splitTopicBlocks(content)) {
    const markerMatch = block.match(BLOCK_ID_SUFFIX_PATTERN);

    if (!markerMatch) {
      continue;
    }

    const card = parseBlock(block.replace(BLOCK_ID_SUFFIX_PATTERN, '').trim());

    if (card.type === 'card') {
      identities.push({
        blockId: markerMatch[1],
        question: card.question,
        answer: card.answer,
      });
    }
  }

  return identities;
}

/**
 * Добавляет маркеры блоков к карточкам.
 *
 * @param content Содержимое топика без маркеров.
 * @param existingBlocks Идентичности существующих карточек.
 * @returns Содержимое топика с маркерами.
 */
export function ensureTopicCardBlockIds(
  content: string,
  existingBlocks: readonly TopicCardBlockIdentity[] = [],
): string {
  const visibleContent = removeTopicCardBlockIds(content);
  const identities =
    existingBlocks.length > 0 ? existingBlocks : parseTopicCardBlockIdentities(content);
  const cardBlocks = parseTopicCardContents(visibleContent);
  const blockIds = assignTopicCardBlockIds(cardBlocks, identities);

  return addTopicCardBlockIds(visibleContent, blockIds);
}

/**
 * Добавляет маркеры к блокам содержимого.
 *
 * @param content Содержимое топика без маркеров.
 * @param blockIds ID блоков в порядке карточек.
 * @returns Содержимое топика с маркерами.
 */
function addTopicCardBlockIds(content: string, blockIds: readonly string[]): string {
  const normalizedContent = content.replace(/\r\n?/g, '\n');
  const resultLines: string[] = [];
  let currentBlockLines: string[] = [];
  let fence: string | null = null;
  let cardIndex = 0;

  const flushBlock = (): void => {
    if (currentBlockLines.length === 0) {
      return;
    }

    const block = currentBlockLines.join('\n');
    const card = parseBlock(block);

    if (card.type === 'card') {
      resultLines.push(appendBlockId(block, blockIds[cardIndex]));
      cardIndex++;
    } else {
      resultLines.push(block);
    }

    currentBlockLines = [];
  };

  for (const line of normalizedContent.split('\n')) {
    const trimmedLine = line.trim();

    if (fence) {
      currentBlockLines.push(line);

      if (trimmedLine.startsWith(fence)) {
        fence = null;
      }

      continue;
    }

    if (trimmedLine.startsWith('```') || trimmedLine.startsWith('~~~')) {
      currentBlockLines.push(line);
      fence = trimmedLine.startsWith('```') ? '```' : '~~~';
      continue;
    }

    if (!trimmedLine) {
      flushBlock();
      resultLines.push(line);
      continue;
    }

    currentBlockLines.push(line);
  }

  flushBlock();
  return resultLines.join('\n');
}

/**
 * Добавляет маркер в конец блока.
 *
 * @param block Блок содержимого топика.
 * @param blockId ID блока.
 * @returns Блок с маркером.
 */
function appendBlockId(block: string, blockId: string): string {
  const blockWithoutTrailingWhitespace = block.replace(/\s+$/, '');
  const trailingWhitespace = block.slice(blockWithoutTrailingWhitespace.length);

  return `${blockWithoutTrailingWhitespace}<!--b:${blockId}-->${trailingWhitespace}`;
}

/**
 * Разбивает содержимое топика на блоки.
 *
 * @param content Содержимое топика.
 * @returns Блоки содержимого топика.
 */
function splitTopicBlocks(content: string): string[] {
  const normalizedContent = content.replace(/\r\n?/g, '\n');
  const blocks: string[] = [];
  let currentBlockLines: string[] = [];
  let fence: string | null = null;

  const flushBlock = (): void => {
    const block = currentBlockLines.join('\n').trim();

    if (block) {
      blocks.push(block);
    }

    currentBlockLines = [];
  };

  for (const line of normalizedContent.split('\n')) {
    const trimmedLine = line.trim();

    if (fence) {
      currentBlockLines.push(line);

      if (trimmedLine.startsWith(fence)) {
        fence = null;
      }

      continue;
    }

    if (trimmedLine.startsWith('```') || trimmedLine.startsWith('~~~')) {
      currentBlockLines.push(line);
      fence = trimmedLine.startsWith('```') ? '```' : '~~~';
      continue;
    }

    if (!trimmedLine) {
      flushBlock();
      continue;
    }

    currentBlockLines.push(line);
  }

  flushBlock();
  return blocks;
}

/**
 * Возвращает карточки из содержимого топика.
 *
 * @param content Содержимое топика без маркеров.
 * @returns Содержимое карточек в порядке следования.
 */
function parseTopicCardContents(content: string): TopicCardBlockContent[] {
  const cards: TopicCardBlockContent[] = [];

  for (const block of splitTopicBlocks(content)) {
    const card = parseBlock(block);

    if (card.type === 'card') {
      cards.push({ question: card.question, answer: card.answer });
    }
  }

  return cards;
}

/**
 * Назначает ID блоков карточкам.
 *
 * @param newBlocks Новые блоки-карточки.
 * @param existingBlocks Идентичности существующих карточек.
 * @returns ID блоков в порядке новых карточек.
 */
function assignTopicCardBlockIds(
  newBlocks: readonly TopicCardBlockContent[],
  existingBlocks: readonly TopicCardBlockIdentity[],
): string[] {
  const blockIds = new Array<string>(newBlocks.length);
  const usedBlockIds = new Set(existingBlocks.map((block) => block.blockId));
  const assignedBlockIds = new Set<string>();
  const matches = findExactMatches(existingBlocks, newBlocks);
  let oldStart = 0;
  let newStart = 0;

  const assignExistingBlock = (newIndex: number, oldBlock: TopicCardBlockIdentity): void => {
    if (assignedBlockIds.has(oldBlock.blockId)) {
      blockIds[newIndex] = createBlockId(usedBlockIds);
      return;
    }

    blockIds[newIndex] = oldBlock.blockId;
    assignedBlockIds.add(oldBlock.blockId);
  };

  const assignGap = (oldEnd: number, newEnd: number): void => {
    const oldCount = oldEnd - oldStart;
    const newCount = newEnd - newStart;
    const pairedCount = Math.min(oldCount, newCount);

    for (let offset = 0; offset < pairedCount; offset++) {
      assignExistingBlock(newStart + offset, existingBlocks[oldStart + offset]);
    }

    for (let offset = pairedCount; offset < newCount; offset++) {
      blockIds[newStart + offset] = createBlockId(usedBlockIds);
    }

    oldStart = oldEnd;
    newStart = newEnd;
  };

  for (const match of matches) {
    assignGap(match.oldIndex, match.newIndex);
    assignExistingBlock(match.newIndex, existingBlocks[match.oldIndex]);
    oldStart = match.oldIndex + 1;
    newStart = match.newIndex + 1;
  }

  assignGap(existingBlocks.length, newBlocks.length);
  return blockIds;
}

/**
 * Ищет точные совпадения блоков по содержимому.
 *
 * @param oldBlocks Старые блоки.
 * @param newBlocks Новые блоки.
 * @returns Совпадения блоков.
 */
function findExactMatches(
  oldBlocks: readonly TopicCardBlockContent[],
  newBlocks: readonly TopicCardBlockContent[],
): BlockMatch[] {
  const oldFingerprints = oldBlocks.map(blockFingerprint);
  const newFingerprints = newBlocks.map(blockFingerprint);
  const table = Array.from({ length: oldBlocks.length + 1 }, () =>
    new Array<number>(newBlocks.length + 1).fill(0),
  );

  for (let oldIndex = oldBlocks.length - 1; oldIndex >= 0; oldIndex--) {
    for (let newIndex = newBlocks.length - 1; newIndex >= 0; newIndex--) {
      table[oldIndex][newIndex] =
        oldFingerprints[oldIndex] === newFingerprints[newIndex]
          ? table[oldIndex + 1][newIndex + 1] + 1
          : Math.max(table[oldIndex + 1][newIndex], table[oldIndex][newIndex + 1]);
    }
  }

  const matches: BlockMatch[] = [];
  let oldIndex = 0;
  let newIndex = 0;

  while (oldIndex < oldBlocks.length && newIndex < newBlocks.length) {
    if (oldFingerprints[oldIndex] === newFingerprints[newIndex]) {
      matches.push({ oldIndex, newIndex });
      oldIndex++;
      newIndex++;
    } else if (table[oldIndex + 1][newIndex] >= table[oldIndex][newIndex + 1]) {
      oldIndex++;
    } else {
      newIndex++;
    }
  }

  return matches;
}

/**
 * Возвращает отпечаток содержимого блока.
 *
 * @param block Блок-карточка.
 * @returns Отпечаток.
 */
function blockFingerprint(block: TopicCardBlockContent): string {
  return `${block.question}\u0000${block.answer}`;
}

/**
 * Разбирает блок содержимого топика.
 *
 * @param block Блок содержимого топика.
 * @returns Блок содержимого топика.
 */
function parseBlock(block: string): TopicContentBlock {
  const firstLine = block.split('\n')[0].trimStart();

  if (
    firstLine.startsWith('#') ||
    firstLine.startsWith('|') ||
    firstLine.startsWith('```') ||
    firstLine.startsWith('~~~')
  ) {
    return { type: 'text', text: block };
  }

  const multilineCard = parseMultilineCard(block);

  if (multilineCard) {
    return multilineCard;
  }

  if (block.includes('\n')) {
    return { type: 'text', text: block };
  }

  const separatorIndex = findCardSeparator(block);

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
function parseMultilineCard(block: string): TopicContentBlock | null {
  const lines = block.split('\n');
  const separatorIndex = findMultilineSeparator(lines);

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

/**
 * Ищет строку-разделитель многострочной карточки.
 *
 * @param lines Строки блока.
 * @returns Индекс разделителя или `-1`.
 */
function findMultilineSeparator(lines: string[]): number {
  let fence: string | null = null;

  for (let index = 0; index < lines.length; index++) {
    const trimmedLine = lines[index].trim();

    if (fence) {
      if (trimmedLine.startsWith(fence)) {
        fence = null;
      }

      continue;
    }

    if (trimmedLine.startsWith('```') || trimmedLine.startsWith('~~~')) {
      fence = trimmedLine.startsWith('```') ? '```' : '~~~';
      continue;
    }

    if (trimmedLine === MULTILINE_CARD_SEPARATOR) {
      return index;
    }
  }

  return -1;
}

/**
 * Ищет разделитель однострочной карточки.
 *
 * @param block Блок содержимого топика.
 * @returns Индекс разделителя или `-1`.
 */
function findCardSeparator(block: string): number {
  let inInlineCode = false;

  for (let index = 0; index <= block.length - CARD_SEPARATOR.length; index++) {
    if (block[index] === '`') {
      inInlineCode = !inInlineCode;
      continue;
    }

    if (!inInlineCode && block.startsWith(CARD_SEPARATOR, index) && block[index - 1] !== '\\') {
      return index;
    }
  }

  return -1;
}

/**
 * Создаёт новый уникальный ID блока.
 *
 * @param usedBlockIds Использованные ID блоков.
 * @returns ID блока.
 */
function createBlockId(usedBlockIds: Set<string>): string {
  let blockId = '';

  do {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    blockId = Array.from(bytes, (byte) => BLOCK_ID_ALPHABET[byte % BLOCK_ID_ALPHABET.length]).join(
      '',
    );
  } while (usedBlockIds.has(blockId));

  usedBlockIds.add(blockId);
  return blockId;
}

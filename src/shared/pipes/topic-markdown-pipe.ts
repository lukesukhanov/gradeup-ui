import { Pipe, PipeTransform } from '@angular/core';
import { Marked } from 'marked';

/** Рендерер Markdown содержимого топика. */
const marked = new Marked({
  breaks: true,
  gfm: true,
});

/** Рендерит Markdown содержимого топика в HTML. */
@Pipe({ name: 'topicMarkdown' })
export class TopicMarkdownPipe implements PipeTransform {
  /**
   * Преобразует Markdown в HTML.
   *
   * @param markdown Markdown-содержимое.
   * @returns HTML-разметка.
   */
  transform(markdown: string): string {
    return marked.parse(markdown, { async: false });
  }
}

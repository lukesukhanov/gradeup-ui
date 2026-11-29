import { CdkMenuModule } from '@angular/cdk/menu';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { LoadingStatus } from '@shared/enums/loading-status';
import { TopicNode } from '@shared/models/topic-node';
import { TopicMarkdownPipe } from '@shared/pipes/topic-markdown-pipe';
import { TOPIC_EDITOR_STORE } from '@shared/stores/topic-editor-store';
import { TOPIC_READER_STORE } from '@shared/stores/topic-reader-store';
import { TOPIC_STORE } from '@shared/stores/topic-store';
import { TOPIC_TREE_STORE } from '@shared/stores/topic-tree-store';
import { TopicDialogService } from '@shared/services/topic-dialog.service';
import { removeTopicCardBlockIds } from '@shared/utils/topic-content-parser';

/** Селектор заголовков текста топика. */
const TOPIC_HEADING_SELECTOR = [
  '.topic-text h1',
  '.topic-text h2',
  '.topic-text h3',
  '.topic-text h4',
  '.topic-text h5',
  '.topic-text h6',
].join(', ');

/** Заголовок в содержании топика. */
interface TopicTocItem {
  /** Индекс заголовка среди заголовков текста топика. */
  index: number;

  /** Уровень заголовка. */
  level: number;

  /** Текст заголовка. */
  text: string;
}

/** Топик. */
@Component({
  imports: [CdkMenuModule, FormField, NgTemplateOutlet, RouterLink, TopicMarkdownPipe],
  providers: [TOPIC_EDITOR_STORE, TOPIC_READER_STORE, TOPIC_STORE],
  selector: 'app-topic',
  styleUrl: './topic.component.scss',
  templateUrl: './topic.component.html',
})
export class TopicComponent {
  // region Dependencies

  protected readonly editorStore = inject(TOPIC_EDITOR_STORE);

  protected readonly readerStore = inject(TOPIC_READER_STORE);

  protected readonly topicStore = inject(TOPIC_STORE);

  protected readonly topicTreeStore = inject(TOPIC_TREE_STORE);

  private readonly destroyRef = inject(DestroyRef);

  private readonly router = inject(Router);

  private readonly title = inject(Title);

  private readonly topicDialogService = inject(TopicDialogService);

  // endregion
  // region Signals

  /** Открыт ли режим редактирования? */
  protected readonly editing = this.editorStore.editing;

  /** Идёт ли сохранение топика? */
  protected readonly saving = this.editorStore.saving;

  /** Ошибка сохранения топика. */
  protected readonly saveError = this.editorStore.saveError;

  /** Устарела ли версия топика? */
  protected readonly outdated = this.editorStore.outdated;

  /** Черновик топика. */
  protected readonly draft = this.editorStore.draft;

  /** Блоки содержимого топика. */
  protected readonly contentBlocks = this.readerStore.contentBlocks;

  /** Цепочка родительских топиков. */
  protected readonly breadcrumbs = computed<TopicNode[]>(() => {
    const topic = this.topicStore.topic();
    return topic ? this.topicTreeStore.getAncestors(topic.id) : [];
  });

  /** Число карточек в топике. */
  protected readonly cardCount = this.readerStore.cardCount;

  /** Индексы раскрытых ответов карточек. */
  protected readonly openAnswerIndexes = this.readerStore.openAnswerIndexes;

  /** Заголовки для содержания топика. */
  protected readonly tocItems = signal<readonly TopicTocItem[]>([]);

  /** Показывать ли содержание топика? */
  protected readonly hasToc = computed(() => !this.editing() && this.tocItems().length > 0);

  /** Содержание над текстом на узких экранах. */
  private readonly mobileToc = viewChild<ElementRef<HTMLDetailsElement>>('mobileToc');

  /** Прокручиваемое содержимое топика. */
  private readonly body = viewChild<ElementRef<HTMLElement>>('topicBody');

  /** Есть ли несохранённые изменения? */
  protected readonly hasChanges = computed(() => {
    const topic = this.topicStore.topic();

    if (!topic) {
      return false;
    }

    const title = this.draft().title.trim().normalize('NFC');
    return title !== topic.title || this.draft().content !== removeTopicCardBlockIds(topic.content);
  });

  /** Можно ли сохранить топик? */
  protected readonly canSave = computed(() => {
    if (!this.topicStore.topic() || this.outdated()) {
      return false;
    }

    return this.draft().title.trim().length > 0 && this.hasChanges();
  });

  // endregion
  // region Fields

  protected readonly LoadingStatus = LoadingStatus;

  /** Форма редактирования топика. */
  protected readonly topicForm = form(this.draft, (path) => {
    required(path.title, { message: 'Введите название топика.' });
    disabled(path.title, { when: () => this.saving() });
    disabled(path.content, { when: () => this.saving() });
  });

  // endregion
  // region Inputs

  /** ID топика. */
  readonly topicId = input.required<string>();

  // endregion
  // region Constructor

  constructor() {
    this.topicStore.loadTopic(this.topicId);

    effect(() => {
      const topic = this.topicStore.topic();
      this.title.setTitle(topic ? `${topic.title}` : 'База знаний');
    });

    effect(() => {
      const topicId = this.topicId();
      const nodesById = this.topicTreeStore.topicNodesById();

      if (nodesById.has(topicId)) {
        untracked(() => this.topicTreeStore.expandAncestors(topicId));
      }
    });

    effect(() => {
      this.topicId();

      untracked(() => this.editorStore.reset());
    });

    effect(() => {
      this.topicStore.topic()?.content;

      untracked(() => this.readerStore.resetAnswers());
    });

    afterRenderEffect({
      read: () => this.updateToc(),
    });
  }

  // endregion
  // region Protected

  /** Включает режим редактирования. */
  protected startEditing(): void {
    this.editorStore.startEditing();
  }

  /** Выходит из режима редактирования без сохранения. */
  protected cancelEditing(): void {
    this.editorStore.cancelEditing();
  }

  /** Переключает в режим чтения с подтверждением потери изменений. */
  protected requestReadingMode(): void {
    if (this.saving() || this.outdated() || !this.editing()) {
      return;
    }

    if (!this.hasChanges()) {
      this.cancelEditing();
      return;
    }

    const topicId = this.topicId();
    this.topicDialogService
      .openDiscardChanges()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result === 'discard' && this.topicId() === topicId) {
          this.cancelEditing();
        }
      });
  }

  /**
   * Переключает видимость ответа карточки.
   *
   * @param index Индекс блока содержимого.
   */
  protected toggleAnswer(index: number): void {
    this.readerStore.toggleAnswer(index);
  }

  /**
   * Прокручивает содержимое топика к заголовку.
   *
   * @param index Индекс заголовка.
   */
  protected scrollToHeading(index: number): void {
    const mobileToc = this.mobileToc()?.nativeElement;

    if (mobileToc) {
      mobileToc.open = false;
    }

    this.getHeadingElements()[index]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /**
   * Сохраняет топик.
   *
   * @param event Событие отправки формы.
   */
  protected saveTopic(event: Event): void {
    event.preventDefault();
    this.editorStore.save(this.topicId());
  }

  /** Загружает актуальную версию топика. */
  protected reloadTopic(): void {
    this.editorStore.reload(this.topicId());
  }

  /** Открывает диалог создания дочернего топика. */
  protected openCreateChildTopicDialog(): void {
    const topic = this.topicStore.topic();

    if (!topic) {
      return;
    }

    this.topicDialogService
      .openCreate(topic.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((id) => {
        if (id) {
          void this.router.navigate(['/knowledge-base/topics', id]);
        }
      });
  }

  /** Открывает диалог с подтверждением удаления топика. */
  protected openDeleteTopicDialog(): void {
    const topic = this.topicStore.topic();

    if (!topic) {
      return;
    }

    this.topicDialogService
      .openDelete(topic)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (this.topicId() !== topic.id) {
          return;
        }

        if (result === 'reload') {
          this.topicStore.loadTopic(topic.id);
        } else if (result === 'deleted') {
          void this.router.navigate(
            topic.parentId ? ['/knowledge-base/topics', topic.parentId] : ['/knowledge-base'],
          );
        }
      });
  }

  // endregion
  // region Private

  /** Обновляет содержание по отрендеренным заголовкам. */
  private updateToc(): void {
    // Зависимости, при изменении которых содержание нужно пересчитать.
    this.editing();
    this.contentBlocks();

    this.tocItems.set(
      this.getHeadingElements()
        .map((element, index) => ({
          index,
          level: Number(element.tagName.slice(1)),
          text: element.textContent?.trim() ?? '',
        }))
        .filter((item) => item.text.length > 0),
    );
  }

  /** Возвращает заголовки текста топика в порядке следования. */
  private getHeadingElements(): HTMLElement[] {
    const body = this.body()?.nativeElement;

    return body ? Array.from(body.querySelectorAll<HTMLElement>(TOPIC_HEADING_SELECTOR)) : [];
  }

  // endregion
}

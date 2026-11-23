import { CdkMenuModule } from '@angular/cdk/menu';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { LoadingStatus } from '@shared/enums/loading-status';
import { TopicContentBlock } from '@shared/models/topic-content-block';
import { TopicNode } from '@shared/models/topic-node';
import { TOPIC_EDITOR_STORE } from '@shared/stores/topic-editor-store';
import { TOPIC_STORE } from '@shared/stores/topic-store';
import { TOPIC_TREE_STORE } from '@shared/stores/topic-tree-store';
import { TopicDialogService } from '@pages/main/topic/topic-dialog.service';
import { parseTopicContent } from '@shared/utils/topic-content-parser';

/** Топик. */
@Component({
  imports: [CdkMenuModule, FormField, RouterLink],
  providers: [TOPIC_EDITOR_STORE, TOPIC_STORE],
  selector: 'app-topic',
  styleUrl: './topic.component.scss',
  templateUrl: './topic.component.html',
})
export class TopicComponent {
  // region Dependencies

  protected readonly editorStore = inject(TOPIC_EDITOR_STORE);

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
  protected readonly contentBlocks = computed<TopicContentBlock[]>(() => {
    const topic = this.topicStore.topic();
    return topic ? parseTopicContent(topic.content) : [];
  });

  /** Цепочка родительских топиков. */
  protected readonly breadcrumbs = computed<TopicNode[]>(() => {
    const topic = this.topicStore.topic();

    if (!topic) {
      return [];
    }

    const nodesById = this.topicTreeStore.topicNodesById();
    const breadcrumbs: TopicNode[] = [];
    let parentId = topic.parentId;

    while (parentId) {
      const parent = nodesById.get(parentId);

      if (!parent) {
        break;
      }

      breadcrumbs.unshift(parent);
      parentId = parent.parentId;
    }

    return breadcrumbs;
  });

  /** Число карточек в топике. */
  protected readonly cardCount = computed(() => {
    const topic = this.topicStore.topic();
    const content = this.editing() ? this.draft().content : topic?.content;

    return content ? parseTopicContent(content).filter((block) => block.type === 'card').length : 0;
  });

  /** Индексы раскрытых ответов карточек. */
  protected readonly openAnswerIndexes = signal<ReadonlySet<number>>(new Set<number>());

  /** Есть ли несохранённые изменения? */
  protected readonly hasChanges = computed(() => {
    const topic = this.topicStore.topic();

    if (!topic) {
      return false;
    }

    const title = this.draft().title.trim();
    return title !== topic.title || this.draft().content !== topic.content;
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

      untracked(() => this.openAnswerIndexes.set(new Set<number>()));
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
    const openAnswerIndexes = new Set(this.openAnswerIndexes());

    if (openAnswerIndexes.has(index)) {
      openAnswerIndexes.delete(index);
    } else {
      openAnswerIndexes.add(index);
    }

    this.openAnswerIndexes.set(openAnswerIndexes);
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
}

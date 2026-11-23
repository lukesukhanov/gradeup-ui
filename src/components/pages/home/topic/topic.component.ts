import { Dialog } from '@angular/cdk/dialog';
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
import { DIALOG_MAX_WIDTH } from '../../../../shared/constants/dialog';
import { TopicContentBlockDTO } from '../../../../shared/dtos/service/topic-content-block-dto';
import { TopicNodeDTO } from '../../../../shared/dtos/service/topic-node-dto';
import { LoadingStatus } from '../../../../shared/enums/loading-status';
import { TopicContentParser } from '../../../../shared/services/topic-content-parser';
import { TOPIC_STORE } from '../../../../shared/stores/topic-store';
import { TOPIC_TREE_STORE } from '../../../../shared/stores/topic-tree-store';
import {
  getApiErrorMessage,
  isOutdatedVersionError,
} from '../../../../shared/utils/api-error-utils';
import { CreateTopicDialogComponent } from '../create-topic-dialog/create-topic-dialog.component';
import {
  DeleteTopicDialogComponent,
  DeleteTopicDialogResult,
} from '../delete-topic-dialog/delete-topic-dialog.component';
import {
  DiscardTopicChangesDialogComponent,
  DiscardTopicChangesDialogResult,
} from '../discard-topic-changes-dialog/discard-topic-changes-dialog.component';

/** Топик. */
@Component({
  imports: [CdkMenuModule, FormField, RouterLink],
  providers: [TOPIC_STORE],
  selector: 'app-topic',
  styleUrl: './topic.component.scss',
  templateUrl: './topic.component.html',
})
export class TopicComponent {
  // region Dependencies

  protected readonly topicStore = inject(TOPIC_STORE);

  protected readonly topicTreeStore = inject(TOPIC_TREE_STORE);

  private readonly dialog = inject(Dialog);

  private readonly destroyRef = inject(DestroyRef);

  private readonly router = inject(Router);

  private readonly title = inject(Title);

  private readonly topicContentParser = inject(TopicContentParser);

  // endregion
  // region Signals

  /** Открыт ли режим редактирования? */
  protected readonly editing = signal(false);

  /** Идёт ли сохранение топика? */
  protected readonly saving = signal(false);

  /** Ошибка сохранения топика. */
  protected readonly saveError = signal<string | null>(null);

  /** Устарела ли версия топика? */
  protected readonly outdated = signal(false);

  /** Черновик топика. */
  protected readonly draft = signal({ title: '', content: '' });

  /** Блоки содержимого топика. */
  protected readonly contentBlocks = computed<TopicContentBlockDTO[]>(() => {
    const topic = this.topicStore.topic();
    return topic ? this.topicContentParser.parse(topic.content) : [];
  });

  /** Цепочка родительских топиков. */
  protected readonly breadcrumbs = computed<TopicNodeDTO[]>(() => {
    const topic = this.topicStore.topic();

    if (!topic) {
      return [];
    }

    const nodesById = this.topicTreeStore.topicNodesById();
    const breadcrumbs: TopicNodeDTO[] = [];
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

    return content
      ? this.topicContentParser.parse(content).filter((block) => block.type === 'card').length
      : 0;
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

      untracked(() => {
        this.editing.set(false);
        this.saving.set(false);
        this.saveError.set(null);
        this.outdated.set(false);
        this.openAnswerIndexes.set(new Set<number>());
      });
    });
  }

  // endregion
  // region Protected

  /** Включает режим редактирования. */
  protected startEditing(): void {
    const topic = this.topicStore.topic();

    if (!topic || this.editing() || this.saving()) {
      return;
    }

    this.draft.set({ title: topic.title, content: topic.content });
    this.saveError.set(null);
    this.outdated.set(false);
    this.editing.set(true);
  }

  /** Выходит из режима редактирования без сохранения. */
  protected cancelEditing(): void {
    if (this.saving()) {
      return;
    }

    this.saveError.set(null);
    this.outdated.set(false);
    this.editing.set(false);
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

    if (this.dialog.getDialogById('discard-topic-changes')) {
      return;
    }

    const topicId = this.topicId();
    this.dialog
      .open<DiscardTopicChangesDialogResult>(DiscardTopicChangesDialogComponent, {
        id: 'discard-topic-changes',
        autoFocus: '#discard-topic-changes-cancel',
        maxWidth: DIALOG_MAX_WIDTH,
      })
      .closed.pipe(takeUntilDestroyed(this.destroyRef))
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
    this.saveDraft();
  }

  /** Загружает актуальную версию топика. */
  protected reloadTopic(): void {
    if (this.saving()) {
      return;
    }

    this.saveError.set(null);
    this.outdated.set(false);
    this.editing.set(false);
    this.openAnswerIndexes.set(new Set<number>());
    this.topicStore.loadTopic(this.topicId());
  }

  /** Открывает диалог создания дочернего топика. */
  protected openCreateChildTopicDialog(): void {
    const topic = this.topicStore.topic();

    if (!topic || this.dialog.getDialogById('create-topic')) {
      return;
    }

    this.dialog
      .open<string>(CreateTopicDialogComponent, {
        id: 'create-topic',
        data: { parentId: topic.id },
        autoFocus: '#topic-name',
        maxWidth: DIALOG_MAX_WIDTH,
      })
      .closed.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((id) => {
        if (id) {
          void this.router.navigate(['/knowledge-base/topics', id]);
        }
      });
  }

  /** Открывает диалог с подтверждением удаления топика. */
  protected openDeleteTopicDialog(): void {
    const topic = this.topicStore.topic();

    if (!topic || this.dialog.getDialogById('delete-topic')) {
      return;
    }

    this.dialog
      .open<DeleteTopicDialogResult>(DeleteTopicDialogComponent, {
        id: 'delete-topic',
        data: topic,
        autoFocus: '#delete-topic-cancel',
        maxWidth: DIALOG_MAX_WIDTH,
      })
      .closed.pipe(takeUntilDestroyed(this.destroyRef))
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

  /** Сохраняет топик. */
  private saveDraft(): void {
    if (this.saving() || this.outdated()) {
      return;
    }

    const topic = this.topicStore.topic();
    const title = this.draft().title.trim();

    if (!topic) {
      return;
    }

    if (!title) {
      this.saveError.set('Введите название топика.');
      return;
    }

    const topicId = topic.id;
    const titleChanged = title !== topic.title;
    this.saveError.set(null);
    this.outdated.set(false);
    this.saving.set(true);
    this.topicStore
      .saveTopic(title, this.draft().content)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          if (titleChanged) {
            this.topicTreeStore.loadTopicTree();
          }

          if (this.topicId() !== topicId) {
            return;
          }

          this.saving.set(false);
          this.outdated.set(false);
          this.editing.set(false);
          this.openAnswerIndexes.set(new Set<number>());
        },
        error: (error: unknown) => {
          if (this.topicId() !== topicId) {
            return;
          }

          this.saving.set(false);
          const outdated = isOutdatedVersionError(error);
          this.outdated.set(outdated);

          if (outdated) {
            this.saveError.set(null);
            return;
          }

          this.saveError.set(
            getApiErrorMessage(error, 'Не удалось сохранить топик. Попробуйте ещё раз.'),
          );
        },
      });
  }

  // endregion
}

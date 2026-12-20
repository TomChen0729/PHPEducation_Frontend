<template>
  <q-page class="student-learning-history-page">
    <div class="student-learning-history-page__shell">
      <q-btn
        flat
        dense
        color="teal-8"
        icon="arrow_back"
        label="返回課程內容"
        no-caps
        class="student-learning-history-page__back"
        @click="goBack"
      />

      <header class="student-learning-history-page__header">
        <div>
          <div class="student-learning-history-page__eyebrow">學習進度追蹤</div>
          <h1>學習歷程</h1>
          <p>{{ courseTree?.name || '課程學習狀態' }}</p>
        </div>

        <div v-if="progress" class="student-learning-history-page__header-progress">
          <strong>{{ progressPercent }}%</strong>
          <span>{{ progress.completed }} / {{ progress.total }} 張知識卡完成</span>
        </div>
      </header>

      <q-banner v-if="pageError" rounded class="bg-red-1 text-negative q-mb-lg">
        <template #avatar><q-icon name="error_outline" /></template>
        {{ pageError }}
      </q-banner>

      <div v-if="loadingState" class="student-learning-history-page__loading">
        <q-spinner color="teal" size="42px" />
        <span>學習歷程載入中...</span>
      </div>

      <template v-else-if="progress">
        <q-card flat bordered class="student-learning-history-page__current-card">
          <q-card-section>
            <div class="student-learning-history-page__section-kicker">目前學到</div>

            <div v-if="currentLocation" class="student-learning-history-page__current-grid">
              <div>
                <div class="student-learning-history-page__current-path">
                  {{ currentLocation.chapter.name }} · {{ currentLocation.unit.name }}
                </div>
                <div class="student-learning-history-page__current-title">
                  {{ currentLocation.card.title }}
                  <q-badge
                    :color="statusColor(currentLocation.card.status)"
                    :label="statusLabel(currentLocation.card.status)"
                  />
                </div>
                <div class="student-learning-history-page__current-meta">
                  小試身手 {{ currentLocation.card.answered_count }} /
                  {{ currentLocation.card.question_total }} 題
                </div>
              </div>

              <q-btn
                unelevated
                color="teal"
                icon-right="arrow_forward"
                label="繼續這裡"
                no-caps
                @click="continueCurrentCard"
              />
            </div>

            <div v-else class="student-learning-history-page__empty-copy">
              尚未開始教材學習，可以先從第一張知識卡開始。
            </div>
          </q-card-section>
        </q-card>

        <div class="student-learning-history-page__next-grid">
          <q-card flat bordered class="student-learning-history-page__next-card">
            <q-card-section>
              <div class="student-learning-history-page__next-label">
                <q-icon name="bolt" />
                小試身手
              </div>
              <template v-if="currentLocation && currentLocation.card.has_quiz">
                <strong>{{ currentLocation.card.title }}</strong>
                <p>
                  已作答 {{ currentLocation.card.answered_count }} /
                  {{ currentLocation.card.question_total }} 題
                </p>
                <q-btn
                  flat
                  color="teal-8"
                  icon-right="arrow_forward"
                  label="前往小試身手"
                  no-caps
                  @click="openCurrentQuiz"
                />
              </template>
              <p v-else>目前沒有需要接續的小試身手。</p>
            </q-card-section>
          </q-card>

          <q-card flat bordered class="student-learning-history-page__next-card">
            <q-card-section>
              <div class="student-learning-history-page__next-label">
                <q-icon name="quiz" />
                正式題目
              </div>
              <template v-if="continueTarget">
                <strong>Q{{ continueTarget.question_id }} {{ continueTarget.title }}</strong>
                <p>下一題可繼續作答的正式題目</p>
                <q-btn
                  unelevated
                  color="teal"
                  icon="play_arrow"
                  label="繼續正式題目"
                  no-caps
                  @click="continueFormalQuestion"
                />
              </template>
              <p v-else>目前沒有可接續的正式題目。</p>
            </q-card-section>
          </q-card>
        </div>

        <q-card flat bordered class="student-learning-history-page__timeline">
          <q-card-section class="student-learning-history-page__timeline-head">
            <div>
              <div class="student-learning-history-page__timeline-title">知識卡順序</div>
              <div class="student-learning-history-page__timeline-caption">
                依章節與單元查看已完成、學習中與未開始的知識卡
              </div>
            </div>
            <div class="student-learning-history-page__legend">
              <span><i class="is-completed"></i>已完成</span>
              <span><i class="is-progress"></i>學習中</span>
              <span><i class="is-not-started"></i>未開始</span>
            </div>
          </q-card-section>

          <q-separator />

          <q-card-section class="student-learning-history-page__chapters">
            <section
              v-for="(chapter, chapterIndex) in progress.chapters"
              :key="chapter.id"
              class="student-learning-history-page__chapter"
            >
              <div class="student-learning-history-page__chapter-head">
                <div>
                  <div class="student-learning-history-page__chapter-title">
                    {{ chapterIndex + 1 }} {{ chapter.name }}
                  </div>
                  <div class="student-learning-history-page__chapter-count">
                    {{ chapter.completed }} / {{ chapter.total }} 張完成
                  </div>
                </div>
                <q-linear-progress
                  rounded
                  size="8px"
                  :value="ratio(chapter.completed, chapter.total)"
                  :color="
                    chapter.completed >= chapter.total && chapter.total > 0 ? 'positive' : 'red-4'
                  "
                  track-color="grey-2"
                />
              </div>

              <div
                v-for="(unit, unitIndex) in chapter.units"
                :key="unit.id"
                class="student-learning-history-page__unit"
              >
                <div class="student-learning-history-page__unit-head">
                  <span>{{ chapterIndex + 1 }}.{{ unitIndex + 1 }} {{ unit.name }}</span>
                  <span>{{ unit.completed }} / {{ unit.total }}</span>
                </div>

                <div class="student-learning-history-page__cards">
                  <button
                    v-for="(card, cardIndex) in unit.knowledge_cards"
                    :key="card.id"
                    type="button"
                    class="student-learning-history-page__card-row"
                    :class="[
                      `student-learning-history-page__card-row--${card.status}`,
                      {
                        'student-learning-history-page__card-row--current':
                          currentLocation?.card.id === card.id,
                      },
                    ]"
                    @click="openCard(card.id)"
                  >
                    <span class="student-learning-history-page__status-dot">
                      <q-icon
                        :name="
                          card.status === 'completed'
                            ? 'check'
                            : card.status === 'in_progress' || card.status === 'retry'
                              ? 'more_horiz'
                              : 'radio_button_unchecked'
                        "
                      />
                    </span>

                    <span class="student-learning-history-page__card-main">
                      <span class="student-learning-history-page__card-title">
                        {{ chapterIndex + 1 }}.{{ unitIndex + 1 }}.{{ cardIndex + 1 }}
                        {{ card.title }}
                        <q-badge
                          v-if="currentLocation?.card.id === card.id"
                          color="teal"
                          label="你在這裡"
                        />
                      </span>
                      <span class="student-learning-history-page__card-caption">
                        {{
                          card.has_quiz
                            ? `小試身手 ${card.answered_count} / ${card.question_total} 題`
                            : '尚未開放小試身手'
                        }}
                      </span>
                    </span>

                    <q-badge
                      outline
                      :color="statusColor(card.status)"
                      :label="statusLabel(card.status)"
                    />
                  </button>
                </div>
              </div>
            </section>
          </q-card-section>
        </q-card>
      </template>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { studentQuestionApi } from '../../../../api/student-question.api';
import { useStudentLearningProgress } from '../../../../composables/useStudentLearningProgress';
import { useStudentMaterial } from '../../../../composables/useStudentMaterial';

import type {
  StudentLearningProgressCard,
  StudentLearningProgressChapter,
  // StudentLearningProgressUnit,
} from '../../../../types/student-learning';
import type { StudentQuestionContinueTarget } from '../../../../types/student-question';

definePage({
  meta: {
    requiresAuth: true,
    roles: ['student'],
  },
});

const router = useRouter();

const rawCourseId = computed(() => {
  const raw = (router.currentRoute.value.params as { courseId?: string | string[] }).courseId;
  return Number(Array.isArray(raw) ? raw[0] : raw);
});

const validCourseId = computed(() => Number.isInteger(rawCourseId.value) && rawCourseId.value > 0);

const {
  progress,
  loading: progressLoading,
  errorMessage: progressError,
  progressPercent,
  fetchProgress,
} = useStudentLearningProgress();

const {
  courseTree,
  loading: materialLoading,
  errorMessage: materialError,
  fetchMaterial,
} = useStudentMaterial();

const continueTarget = ref<StudentQuestionContinueTarget | null>(null);
const questionLoading = ref(false);
const questionError = ref('');

const loadingState = computed(
  () => progressLoading.value || materialLoading.value || questionLoading.value,
);

const pageError = computed(() => progressError.value || materialError.value || questionError.value);

const currentLocation = computed(() => {
  const p = progress.value;
  if (!p) return null;

  const currentCardId = p.last_activity?.knowledge_card?.id ?? firstIncompleteCardId(p.chapters);
  if (!currentCardId) return null;

  for (const chapter of p.chapters) {
    for (const unit of chapter.units) {
      const card = unit.knowledge_cards.find((item) => item.id === currentCardId);
      if (card) return { chapter, unit, card };
    }
  }
  return null;
});

onMounted(async () => {
  if (!validCourseId.value) return;

  questionLoading.value = true;
  try {
    const [, , questionResponse] = await Promise.all([
      fetchProgress(rawCourseId.value),
      fetchMaterial(rawCourseId.value),
      studentQuestionApi.getQuestions(rawCourseId.value, { status: 'all' }),
    ]);
    continueTarget.value = questionResponse.data.continue ?? null;
  } catch (error) {
    questionError.value = error instanceof Error ? error.message : '題目進度取得失敗';
  } finally {
    questionLoading.value = false;
  }
});

function firstIncompleteCardId(chapters: StudentLearningProgressChapter[]): number | null {
  for (const chapter of chapters) {
    for (const unit of chapter.units) {
      const card = unit.knowledge_cards.find((item) => item.status !== 'completed');
      if (card) return card.id;
    }
  }
  return null;
}

function ratio(done: number, total: number): number {
  return total > 0 ? Math.min(1, done / total) : 0;
}

function statusLabel(status: StudentLearningProgressCard['status']): string {
  switch (status) {
    case 'completed':
      return '已完成';
    case 'in_progress':
      return '學習中';
    case 'retry':
      return '需再練習';
    default:
      return '未開始';
  }
}

function statusColor(status: StudentLearningProgressCard['status']): string {
  switch (status) {
    case 'completed':
      return 'positive';
    case 'in_progress':
      return 'teal';
    case 'retry':
      return 'orange-7';
    default:
      return 'grey-6';
  }
}

function openCard(cardId: number) {
  void router.push({
    path: `/student/course/${rawCourseId.value}`,
    query: { cardId: String(cardId) },
  });
}

function continueCurrentCard() {
  const card = currentLocation.value?.card;
  if (!card) return;
  openCard(card.id);
}

function openCurrentQuiz() {
  const card = currentLocation.value?.card;
  if (!card?.has_quiz) return;
  void router.push(`/student/course/${rawCourseId.value}/knowledge-card/${card.id}/quiz`);
}

function continueFormalQuestion() {
  const target = continueTarget.value;
  if (!target) return;
  void router.push({
    path: `/student/question/${target.question_id}`,
    query: {
      courseId: String(rawCourseId.value),
      scope: target.scope,
      status: 'all',
    },
  });
}

function goBack() {
  void router.push(`/student/course/${rawCourseId.value}`);
}
</script>

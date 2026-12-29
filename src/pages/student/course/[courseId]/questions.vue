<template>
  <div class="student-question-page">
    <header class="student-question-page__header">
      <div class="student-question-page__header-main">
        <q-btn flat round icon="arrow_back" color="grey-8" @click="goBack">
          <q-tooltip>返回教材</q-tooltip>
        </q-btn>

        <div>
          <div class="student-question-page__title">題目練習</div>
        </div>
      </div>

      <div v-if="!loading && validCourseId" class="student-question-page__header-counts">
        <q-btn
          flat
          color="teal-8"
          icon="history_edu"
          label="學習歷程"
          no-caps
          @click="openLearningHistory"
        />
        <q-badge outline color="teal-7"> 顯示 {{ questionCount }} 題 </q-badge>
        <span v-if="overviewQuestions.length > 0" class="student-question-page__header-total">
          全部 {{ overviewQuestions.length }} 題
        </span>
      </div>
    </header>

    <q-card
      v-if="validCourseId && continueTarget"
      flat
      bordered
      class="student-question-page__continue-card"
    >
      <q-card-section class="student-question-page__continue-card-content">
        <div class="student-question-page__continue-main">
          <div class="student-question-page__continue-icon">
            <q-icon name="play_circle" size="26px" />
          </div>
          <div>
            <div class="student-question-page__continue-title">繼續題目練習</div>
            <div class="student-question-page__continue-caption">
              接續：Q{{ continueTarget.question_id }} {{ continueTarget.title }}
            </div>
          </div>
        </div>

        <q-btn
          unelevated
          color="teal"
          icon-right="arrow_forward"
          label="繼續作答"
          no-caps
          @click="continuePractice"
        />
      </q-card-section>
    </q-card>

    <q-banner
      v-if="!validCourseId"
      rounded
      class="bg-red-1 text-negative student-question-page__error"
    >
      <template #avatar>
        <q-icon name="error_outline" />
      </template>
      課程編號錯誤，無法取得題目。
    </q-banner>

    <template v-else>
      <section class="student-question-page__scope-section">
        <div class="student-question-page__section-header">
          <div>
            <div class="student-question-page__section-title">選擇練習範圍</div>
          </div>

          <q-btn
            flat
            color="teal-8"
            icon="apps"
            label="查看全部正式題目"
            no-caps
            :class="{ 'student-question-page__all-scope--active': filters.scope === null }"
            @click="selectAllScopes"
          />
        </div>

        <div class="student-question-page__scope-grid">
          <button
            v-for="item in scopeCards"
            :key="item.value"
            type="button"
            class="student-question-page__scope-card"
            :class="{
              'student-question-page__scope-card--active': filters.scope === item.value,
            }"
            @click="selectScope(item.value)"
          >
            <div class="student-question-page__scope-card-icon">
              <q-icon :name="item.icon" size="24px" />
            </div>

            <div class="student-question-page__scope-card-main">
              <div class="student-question-page__scope-card-title">{{ item.label }}</div>
              <div class="student-question-page__scope-card-caption">{{ item.caption }}</div>
            </div>

            <div class="student-question-page__scope-card-stats">
              <template v-if="overviewLoading">
                <q-spinner size="18px" color="teal" />
              </template>
              <template v-else>
                <strong>{{ scopeStats(item.value).answered }}</strong>
                <span>/ {{ scopeStats(item.value).total }} 已作答</span>
              </template>
            </div>
          </button>
        </div>
      </section>

      <div
        class="student-question-page__section-header student-question-page__section-header--compact"
      >
        <div>
          <div class="student-question-page__section-title">作答情況</div>
        </div>

        <q-btn
          flat
          color="grey-7"
          icon="restart_alt"
          label="清除條件"
          no-caps
          :disable="loading"
          @click="resetFilters"
        />
      </div>

      <q-btn-toggle
        v-model="filters.status"
        no-caps
        unelevated
        spread
        toggle-color="teal"
        color="grey-2"
        text-color="grey-8"
        :options="statusOptions"
        @update:model-value="handleStatusChange"
      />

      <q-expansion-item
        v-model="advancedSearchOpen"
        class="student-question-page__advanced-search"
        icon="tune"
        label="進階搜尋"
        caption="依章節、單元、知識卡、題型或關鍵字縮小範圍"
        header-class="student-question-page__advanced-search-header"
        expand-icon-class="text-teal-8"
      >
        <q-card-section class="student-question-page__advanced-search-body">
          <div class="student-question-page__filter-grid">
            <q-select
              v-model="filters.chapter_id"
              outlined
              dense
              clearable
              emit-value
              map-options
              label="章節"
              :options="chapterOptions"
              :disable="!hierarchyFilterEnabled"
              @update:model-value="handleChapterChange"
            >
              <template #prepend>
                <q-icon name="menu_book" size="19px" />
              </template>
            </q-select>

            <q-select
              v-if="showUnitFilter"
              v-model="filters.unit_id"
              outlined
              dense
              clearable
              emit-value
              map-options
              label="單元"
              :options="unitOptions"
              :disable="!unitFilterEnabled"
              @update:model-value="handleUnitChange"
            >
              <template #prepend>
                <q-icon name="view_list" size="19px" />
              </template>
            </q-select>

            <q-select
              v-if="showKnowledgeCardFilter"
              v-model="filters.knowledge_card_id"
              outlined
              dense
              clearable
              emit-value
              map-options
              label="知識卡"
              :options="knowledgeCardOptions"
              :disable="!knowledgeCardFilterEnabled"
            >
              <template #prepend>
                <q-icon name="description" size="19px" />
              </template>
            </q-select>

            <q-select
              v-model="filters.type"
              outlined
              dense
              clearable
              emit-value
              map-options
              label="題型"
              :options="questionTypeOptions"
            >
              <template #prepend>
                <q-icon name="quiz" size="19px" />
              </template>
            </q-select>

            <q-input
              v-model="filters.keyword"
              outlined
              dense
              clearable
              label="搜尋題目名稱"
              maxlength="100"
              @clear="clearKeyword"
              @keyup.enter="applyFilters"
            >
              <template #prepend>
                <q-icon name="search" size="19px" />
              </template>
            </q-input>
          </div>

          <div
            v-if="hierarchyGuide"
            class="student-question-page__filter-guide text-caption text-grey-7"
          >
            <q-icon name="info_outline" size="17px" class="q-mr-xs" />
            {{ hierarchyGuide }}
          </div>

          <div class="student-question-page__filter-actions">
            <q-btn
              unelevated
              color="teal"
              icon="filter_alt"
              label="套用篩選"
              no-caps
              :loading="loading"
              @click="applyFilters"
            />
          </div>
        </q-card-section>
      </q-expansion-item>

      <div v-if="activeFilterLabels.length > 0" class="student-question-page__active-filters"></div>

      <q-card flat bordered class="student-question-page__content">
        <q-card-section class="student-question-page__result-header">
          <div>
            <div class="student-question-page__result-title">{{ selectedScopeLabel }}</div>
            <div class="student-question-page__result-caption">
              共找到 {{ questionCount }} 題；鎖定題目請先回教材完成相關知識卡。
            </div>
          </div>
        </q-card-section>

        <q-separator />

        <q-card-section>
          <StudentQuestionList
            :questions="questions"
            :loading="loading"
            :error-message="errorMessage"
            @open-question="handleOpenQuestion"
            @open-locked-card="handleOpenLockedCard"
            @open-result="openQuestionResult"
          />
        </q-card-section>
      </q-card>
    </template>

    <q-dialog v-model="resultDialogOpen">
      <q-card class="student-question-page__history-dialog">
        <q-card-section class="student-question-page__history-header">
          <div>
            <div class="student-question-page__history-title">
              Q{{ selectedResultQuestion?.id }} 作答結果
            </div>
            <div class="student-question-page__history-caption">
              {{ selectedResultQuestion?.title }}
            </div>
          </div>
          <q-btn flat round dense icon="close" @click="resultDialogOpen = false" />
        </q-card-section>
        <q-separator />
        <q-card-section
          class="student-question-page__history-body student-question-page__history-body--single"
        >
          <div v-if="resultLoading" class="student-question-page__history-state">
            <q-spinner color="teal" size="34px" />
            <div>作答結果載入中...</div>
          </div>
          <q-banner v-else-if="resultErrorMessage" rounded class="bg-red-1 text-negative">
            <template #avatar><q-icon name="error_outline" /></template>
            {{ resultErrorMessage }}
          </q-banner>
          <div
            v-else-if="selectedResultQuestion?.practice"
            class="student-question-page__history-detail"
          >
            <div class="student-question-page__history-question">
              <div class="student-question-page__history-label">題目內容</div>
              <template
                v-if="
                  selectedResultQuestion.type === 'fill' || selectedResultQuestion.type === 'debug'
                "
              >
                <CodeExampleViewer
                  :code="selectedResultQuestion.question_content ?? ''"
                  theme="student"
                />
              </template>
              <template
                v-else-if="
                  selectedResultQuestion.type === 'interpret' && resultInterpretQuestionCode
                "
              >
                <div v-if="resultInterpretQuestionPrompt">
                  {{ resultInterpretQuestionPrompt }}
                </div>
                <CodeExampleViewer :code="resultInterpretQuestionCode" theme="student" />
              </template>
              <div v-else class="student-question-page__history-question-content">
                {{ selectedResultQuestion.question_content || '—' }}
              </div>
              <div
                v-if="selectedResultQuestion.options?.length"
                class="student-question-page__history-options"
              >
                <div
                  v-for="(option, index) in selectedResultQuestion.options"
                  :key="option.id"
                  class="student-question-page__history-option"
                >
                  {{ String.fromCharCode(65 + index) }}. {{ option.title }}
                </div>
              </div>
            </div>

            <div class="student-question-page__history-summary">
              <div>
                <div class="student-question-page__history-label">作答狀態</div>
                <q-badge
                  :color="
                    selectedResultQuestion.practice.status === 'correct'
                      ? 'positive'
                      : selectedResultQuestion.practice.status === 'wrong'
                        ? 'negative'
                        : 'orange-7'
                  "
                  :label="
                    selectedResultQuestion.practice.status === 'correct'
                      ? '答對'
                      : selectedResultQuestion.practice.status === 'wrong'
                        ? '答錯'
                        : '待批改'
                  "
                />
              </div>
              <div>
                <div class="student-question-page__history-label">題型</div>
                <strong>{{ getQuestionTypeLabel(selectedResultQuestion.type) }}</strong>
              </div>
              <div>
                <div class="student-question-page__history-label">作答時間</div>
                <strong>{{
                  selectedResultQuestion.practice.answered_at
                    ? formatHistoryTime(selectedResultQuestion.practice.answered_at)
                    : '—'
                }}</strong>
              </div>
            </div>

            <template v-if="selectedResultQuestion.practice.review">
              <div
                v-if="selectedResultQuestion.practice.review.subs.length"
                class="student-question-page__history-subs"
              >
                <div class="student-question-page__history-label">答案對照</div>
                <div
                  v-for="sub in selectedResultQuestion.practice.review.subs"
                  :key="sub.sub_id"
                  class="student-question-page__history-sub student-question-page__history-sub--stack"
                >
                  <div>
                    <strong>第 {{ sub.sub_id }} 題</strong>
                  </div>
                  <div>我的答案：{{ sub.my_answer || '（未作答）' }}</div>
                  <div>正確答案：{{ sub.correct_answer || '—' }}</div>
                  <div v-if="sub.description" class="text-grey-7">{{ sub.description }}</div>
                </div>
              </div>
              <div v-else class="student-question-page__history-answer">
                <div class="student-question-page__history-label">我的答案</div>
                <pre>{{ selectedResultQuestion.practice.review.my_answer || '—' }}</pre>
                <div class="student-question-page__history-label q-mt-md">正確答案</div>
                <pre>{{ selectedResultQuestion.practice.review.correct_answer || '—' }}</pre>
              </div>
              <div
                v-if="selectedResultQuestion.practice.review.explanation"
                class="student-question-page__history-answer"
              >
                <div class="student-question-page__history-label">答案說明</div>
                <div>{{ selectedResultQuestion.practice.review.explanation }}</div>
              </div>
            </template>
          </div>
        </q-card-section>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import StudentQuestionList from '../../../../components/student/question/StudentQuestionList.vue';
import CodeExampleViewer from '../../../../components/common/CodeExampleViewer.vue';
import { studentQuestionApi } from '../../../../api/student-question.api.js';
import { useStudentQuestions } from '../../../../composables/useStudentQuestions.js';
import type {
  StudentPracticeScope,
  StudentQuestion,
  StudentQuestionFilters,
  StudentQuestionStatusFilter,
  StudentQuestionType,
} from '../../../../types/student-question.js';

definePage({
  meta: {
    requiresAuth: true,
    roles: ['student'],
  },
});

const route = useRoute();
const router = useRouter();

const courseId = computed(() => {
  const rawCourseId = (route.params as { courseId?: string | string[] }).courseId;
  return Number(Array.isArray(rawCourseId) ? rawCourseId[0] : rawCourseId);
});

const validCourseId = computed(() => Number.isInteger(courseId.value) && courseId.value > 0);

const {
  questions,
  questionStructure,
  continueTarget,
  loading,
  errorMessage,
  questionCount,
  loadQuestions,
} = useStudentQuestions();

const overviewQuestions = ref<StudentQuestion[]>([]);
const overviewLoading = ref(false);
const advancedSearchOpen = ref(false);
const resultDialogOpen = ref(false);
const resultLoading = ref(false);
const resultErrorMessage = ref('');
const selectedResultQuestion = ref<StudentQuestion | null>(null);

const RESULT_INTERPRET_CODE_MARKER = '<!--code-stem-->';

const resultInterpretQuestionPrompt = computed(() => {
  if (selectedResultQuestion.value?.type !== 'interpret') {
    return '';
  }

  const content = selectedResultQuestion.value.question_content ?? '';
  const markerIndex = content.indexOf(RESULT_INTERPRET_CODE_MARKER);
  return markerIndex < 0 ? '' : content.slice(0, markerIndex).trim();
});

const resultInterpretQuestionCode = computed(() => {
  if (selectedResultQuestion.value?.type !== 'interpret') {
    return '';
  }

  const content = selectedResultQuestion.value.question_content ?? '';
  const markerIndex = content.indexOf(RESULT_INTERPRET_CODE_MARKER);
  return markerIndex < 0 ? '' : content.slice(markerIndex + RESULT_INTERPRET_CODE_MARKER.length).trim();
});

const filters = reactive<{
  scope: StudentPracticeScope | null;
  chapter_id: number | null;
  unit_id: number | null;
  knowledge_card_id: number | null;
  type: StudentQuestionType | null;
  status: StudentQuestionStatusFilter;
  keyword: string;
}>({
  scope: null,
  chapter_id: null,
  unit_id: null,
  knowledge_card_id: null,
  type: null,
  status: 'all',
  keyword: '',
});

const scopeCards: Array<{
  value: StudentPracticeScope;
  label: string;
  caption: string;
  icon: string;
}> = [
  {
    value: 'card',
    label: '知識卡練習',
    caption: '聚焦單一知識卡，確認基礎概念。',
    icon: 'description',
  },
  {
    value: 'unit',
    label: '單元練習',
    caption: '同單元跨知識卡，練習概念串聯。',
    icon: 'view_list',
  },
  {
    value: 'chapter',
    label: '章節練習',
    caption: '同章節跨單元，檢查章節整合能力。',
    icon: 'menu_book',
  },
  {
    value: 'course',
    label: '綜合練習',
    caption: '跨章節整合題，進行完整應用。',
    icon: 'hub',
  },
];

const statusOptions: Array<{ label: string; value: StudentQuestionStatusFilter }> = [
  { label: '全部', value: 'all' },
  { label: '未作答', value: 'unanswered' },
  { label: '答對', value: 'correct' },
  { label: '答錯', value: 'wrong' },
];

const questionTypeOptions: Array<{ label: string; value: StudentQuestionType }> = [
  { label: '選擇題', value: 'choice' },
  { label: '是非題', value: 'true_false' },
  { label: '填空題', value: 'fill' },
  { label: '除錯題', value: 'debug' },
  { label: '程式解讀', value: 'interpret' },
  { label: '程式實作', value: 'coding' },
];

const hierarchyFilterEnabled = computed(() =>
  ['card', 'unit', 'chapter'].includes(filters.scope ?? ''),
);

const unitFilterEnabled = computed(
  () => ['card', 'unit'].includes(filters.scope ?? '') && filters.chapter_id !== null,
);

const knowledgeCardFilterEnabled = computed(
  () => filters.scope === 'card' && filters.chapter_id !== null && filters.unit_id !== null,
);

const showUnitFilter = computed(() => ['card', 'unit'].includes(filters.scope ?? ''));

const showKnowledgeCardFilter = computed(() => filters.scope === 'card');

const hierarchyGuide = computed(() => {
  if (!['card', 'unit'].includes(filters.scope ?? '')) {
    return '';
  }

  if (filters.chapter_id === null) {
    return filters.scope === 'card'
      ? '請先選擇章節；選取章節後即可選擇單元，選取單元後即可選擇知識卡。'
      : '請先選擇章節；選取章節後即可選擇單元。';
  }

  if (filters.scope === 'card' && filters.unit_id === null) {
    return '請先選擇單元；選取後即可選擇知識卡。';
  }

  return '';
});

function displayOrder(order: number | undefined, index: number) {
  return order && order > 0 ? order : index + 1;
}

function normalizedKeyword() {
  return (filters.keyword ?? '').trim();
}

function clearKeyword() {
  filters.keyword = '';
}

const chapterOptions = computed(() =>
  questionStructure.value.map((chapter, chapterIndex) => ({
    label: `${displayOrder(chapter.sort_order, chapterIndex)} ${chapter.name}`,
    value: chapter.id,
  })),
);

const selectedChapter = computed(() =>
  questionStructure.value.find((chapter) => chapter.id === filters.chapter_id),
);

const selectedChapterNumber = computed(() => {
  const index = questionStructure.value.findIndex((chapter) => chapter.id === filters.chapter_id);
  if (index < 0) return null;
  return displayOrder(questionStructure.value[index]?.sort_order, index);
});

const unitOptions = computed(() =>
  (selectedChapter.value?.units ?? []).map((unit, unitIndex) => ({
    label: `${selectedChapterNumber.value ?? 1}.${displayOrder(unit.sort_order, unitIndex)} ${unit.name}`,
    value: unit.id,
  })),
);

const selectedUnit = computed(() =>
  selectedChapter.value?.units.find((unit) => unit.id === filters.unit_id),
);

const selectedUnitNumber = computed(() => {
  const unitIndex =
    selectedChapter.value?.units.findIndex((unit) => unit.id === filters.unit_id) ?? -1;
  if (unitIndex < 0) return null;
  const unit = selectedChapter.value?.units[unitIndex];
  return `${selectedChapterNumber.value ?? 1}.${displayOrder(unit?.sort_order, unitIndex)}`;
});

const knowledgeCardOptions = computed(() =>
  (selectedUnit.value?.knowledge_cards ?? []).map((card, cardIndex) => ({
    label: `${selectedUnitNumber.value ?? '1.1'}.${displayOrder(card.sort_order, cardIndex)} ${card.title}${
      card.completed ? '（已完成）' : '（尚未完成）'
    }`,
    value: card.id,
  })),
);

const selectedScopeLabel = computed(() => {
  if (filters.scope === null) {
    return '全部正式題目';
  }

  return scopeCards.find((item) => item.value === filters.scope)?.label ?? '題目練習';
});

// const selectedScopeDescription = computed(() => {
//   if (filters.scope === null) {
//     return '目前顯示所有正式題目；章節、單元與知識卡條件需先選擇一種練習範圍。';
//   }

//   return scopeCards.find((item) => item.value === filters.scope)?.caption ?? '';
// });

const activeFilterLabels = computed(() => {
  const labels: string[] = [];

  if (filters.scope !== null) {
    labels.push(selectedScopeLabel.value);
  }

  if (selectedChapter.value) {
    labels.push(selectedChapter.value.name);
  }

  if (selectedUnit.value) {
    labels.push(selectedUnit.value.name);
  }

  const selectedCard = selectedUnit.value?.knowledge_cards.find(
    (card) => card.id === filters.knowledge_card_id,
  );
  if (selectedCard) {
    labels.push(selectedCard.title);
  }

  const selectedType = questionTypeOptions.find((item) => item.value === filters.type);
  if (selectedType) {
    labels.push(selectedType.label);
  }

  if (filters.status === 'unanswered') {
    labels.push('未作答');
  } else if (filters.status === 'correct') {
    labels.push('答對');
  } else if (filters.status === 'wrong') {
    labels.push('答錯');
  }

  const keyword = normalizedKeyword();
  if (keyword) {
    labels.push(`關鍵字：${keyword}`);
  }

  return labels;
});

watch(
  courseId,
  async (id) => {
    if (!Number.isInteger(id) || id <= 0) {
      return;
    }

    restoreFiltersFromQuery();
    await Promise.all([loadOverview(id), loadQuestions(id, buildFilters())]);
  },
  { immediate: true },
);

function getQueryValue(key: string): string | null {
  const value = route.query[key];

  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return typeof value === 'string' ? value : null;
}

function parsePositiveNumber(value: string | null): number | null {
  if (!value) {
    return null;
  }

  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function restoreFiltersFromQuery() {
  const scope = getQueryValue('scope');
  const status = getQueryValue('status');
  const type = getQueryValue('type');

  filters.scope =
    scope === 'all'
      ? null
      : scope === 'card' || scope === 'unit' || scope === 'chapter' || scope === 'course'
        ? scope
        : null;

  filters.chapter_id = parsePositiveNumber(getQueryValue('chapter_id'));
  filters.unit_id = parsePositiveNumber(getQueryValue('unit_id'));
  filters.knowledge_card_id = parsePositiveNumber(getQueryValue('knowledge_card_id'));

  filters.type =
    type === 'choice' ||
    type === 'true_false' ||
    type === 'fill' ||
    type === 'debug' ||
    type === 'interpret' ||
    type === 'coding'
      ? type
      : null;

  filters.status =
    status === 'unanswered' || status === 'correct' || status === 'wrong' || status === 'all'
      ? status
      : 'all';

  filters.keyword = getQueryValue('keyword') ?? '';

  advancedSearchOpen.value = Boolean(
    filters.chapter_id ||
    filters.unit_id ||
    filters.knowledge_card_id ||
    filters.type ||
    normalizedKeyword(),
  );
}

function buildFilterQuery(): Record<string, string> {
  const query: Record<string, string> = {
    scope: filters.scope ?? 'all',
    status: filters.status,
  };

  if (filters.chapter_id !== null) {
    query.chapter_id = String(filters.chapter_id);
  }

  if (filters.unit_id !== null) {
    query.unit_id = String(filters.unit_id);
  }

  if (filters.knowledge_card_id !== null) {
    query.knowledge_card_id = String(filters.knowledge_card_id);
  }

  if (filters.type !== null) {
    query.type = filters.type;
  }

  const keyword = normalizedKeyword();
  if (keyword) {
    query.keyword = keyword;
  }

  return query;
}

async function syncFilterQuery() {
  await router.replace({
    path: route.path,
    query: buildFilterQuery(),
  });
}

function buildFilters(): StudentQuestionFilters {
  return {
    scope: filters.scope,
    chapter_id: filters.chapter_id,
    unit_id: filters.unit_id,
    knowledge_card_id: filters.knowledge_card_id,
    type: filters.type,
    status: filters.status,
    keyword: normalizedKeyword() || null,
  };
}

async function loadOverview(id: number) {
  overviewLoading.value = true;

  try {
    const response = await studentQuestionApi.getQuestions(id, { status: 'all' });
    overviewQuestions.value = response.data.questions ?? [];
  } catch {
    overviewQuestions.value = [];
  } finally {
    overviewLoading.value = false;
  }
}

function scopeStats(scope: StudentPracticeScope) {
  const scopedQuestions = overviewQuestions.value.filter((question) => question.scope === scope);

  return {
    total: scopedQuestions.length,
    answered: scopedQuestions.filter(
      (question) => question.practice !== null && question.practice !== undefined,
    ).length,
  };
}

async function applyFilters() {
  if (!validCourseId.value) {
    return;
  }

  await syncFilterQuery();
  await loadQuestions(courseId.value, buildFilters());
}

async function handleStatusChange() {
  await applyFilters();
}

async function resetFilters() {
  resetFilterValues();
  await applyFilters();
}

function resetFilterValues() {
  filters.scope = null;
  filters.chapter_id = null;
  filters.unit_id = null;
  filters.knowledge_card_id = null;
  filters.type = null;
  filters.status = 'all';
  filters.keyword = '';
  advancedSearchOpen.value = false;
}

async function selectScope(scope: StudentPracticeScope) {
  if (filters.scope === scope) {
    return;
  }

  filters.scope = scope;
  filters.chapter_id = null;
  filters.unit_id = null;
  filters.knowledge_card_id = null;
  await applyFilters();
}

async function selectAllScopes() {
  filters.scope = null;
  filters.chapter_id = null;
  filters.unit_id = null;
  filters.knowledge_card_id = null;
  await applyFilters();
}

function handleChapterChange() {
  filters.unit_id = null;
  filters.knowledge_card_id = null;
}

function handleUnitChange() {
  filters.knowledge_card_id = null;
}

async function openQuestionResult(questionId: number) {
  resultDialogOpen.value = true;
  selectedResultQuestion.value = null;
  resultErrorMessage.value = '';
  resultLoading.value = true;

  try {
    const response = await studentQuestionApi.getQuestion(questionId);
    selectedResultQuestion.value = response.data.question;
  } catch (error) {
    resultErrorMessage.value =
      error instanceof Error ? error.message : '取得作答結果失敗，請稍後再試。';
  } finally {
    resultLoading.value = false;
  }
}

function continuePractice() {
  const target = continueTarget.value;

  if (!target || !validCourseId.value) {
    return;
  }

  void router.push({
    path: `/student/question/${target.question_id}`,
    query: {
      courseId: String(courseId.value),
      scope: target.scope,
      status: 'all',
    },
  });
}

function getQuestionTypeLabel(type: StudentQuestionType | null | undefined): string {
  switch (type) {
    case 'choice':
      return '選擇題';
    case 'true_false':
      return '是非題';
    case 'fill':
      return '填空題';
    case 'debug':
      return '除錯題';
    case 'interpret':
      return '程式解讀';
    case 'coding':
      return '程式實作';
    default:
      return '題目';
  }
}

function formatHistoryTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

function openLearningHistory() {
  if (!validCourseId.value) return;
  void router.push(`/student/course/${courseId.value}/history`);
}

function goBack() {
  if (!validCourseId.value) {
    void router.push('/student/courses');
    return;
  }

  void router.push(`/student/course/${courseId.value}`);
}

function handleOpenQuestion(questionId: number) {
  void router.push({
    path: `/student/question/${questionId}`,
    query: {
      courseId: String(courseId.value),
      ...buildFilterQuery(),
    },
  });
}

function handleOpenLockedCard(cardId: number) {
  if (!validCourseId.value) {
    return;
  }

  void router.push({
    path: `/student/course/${courseId.value}`,
    query: { cardId: String(cardId) },
  });
}
</script>

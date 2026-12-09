import { computed, ref } from 'vue';

import axios from 'axios';

import { teacherQuestionApi } from '../api/teacher-question.api';

import type {
  TeacherBloom,
  TeacherQuestion,
  TeacherQuestionKnowledgeCardOption,
  TeacherSolo,
  TeacherQuestionRequest,
  TeacherQuestionType,
} from '../types/teacher-question';

/*
 * ============================================================
 * Filter
 * ============================================================
 */

export type TeacherQuestionTypeFilter = 'all' | TeacherQuestionType;

export function useTeacherQuestions() {
  /*
   * ==========================================================
   * Data
   * ==========================================================
   */

  const questions = ref<TeacherQuestion[]>([]);

  const blooms = ref<TeacherBloom[]>([]);

  const solos = ref<TeacherSolo[]>([]);

  const knowledgeCards = ref<TeacherQuestionKnowledgeCardOption[]>([]);

  /*
   * ==========================================================
   * Filter
   * ==========================================================
   */

  const searchKeyword = ref('');

  const typeFilter = ref<TeacherQuestionTypeFilter>('all');

  const bloomFilter = ref<string>('all');

  const chapterFilter = ref<string | null>(null);

  const unitFilter = ref<string | null>(null);

  const knowledgeCardIdFilter = ref<number | null>(null);

  /*
   * ==========================================================
   * Loading
   * ==========================================================
   */

  const loading = ref(false);

  const saving = ref(false);

  const deletingQuestionId = ref<number | null>(null);

  /*
   * ==========================================================
   * Error
   * ==========================================================
   */

  const errorMessage = ref('');

  /*
   * ==========================================================
   * Filtered Questions
   * ==========================================================
   */

  const bloomFilterOptions = computed(() => {
    const options = blooms.value.map((bloom) => ({
      label: `${bloom.id}｜${bloom.title}`,
      value: bloom.id,
    }));

    return [{ label: '全部 Bloom', value: 'all' as const }, ...options];
  });

  const chapterFilterOptions = computed(() => {
    const names = [
      ...new Set(
        knowledgeCards.value
          .map((card) => card.chapter_name?.trim() || null)
          .filter((name): name is string => Boolean(name)),
      ),
    ].sort((a, b) => a.localeCompare(b, 'zh-Hant'));

    return names.map((name) => ({
      label: name,
      value: name,
    }));
  });

  const unitFilterOptions = computed(() => {
    const cards = chapterFilter.value
      ? knowledgeCards.value.filter((card) => card.chapter_name === chapterFilter.value)
      : [];

    const names = [
      ...new Set(
        cards
          .map((card) => card.unit_name?.trim() || null)
          .filter((name): name is string => Boolean(name)),
      ),
    ].sort((a, b) => a.localeCompare(b, 'zh-Hant'));

    return names.map((name) => ({
      label: name,
      value: name,
    }));
  });

  const knowledgeCardFilterOptions = computed(() => {
    let cards = knowledgeCards.value;

    if (chapterFilter.value) {
      cards = cards.filter((card) => card.chapter_name === chapterFilter.value);
    }

    if (unitFilter.value) {
      cards = cards.filter((card) => card.unit_name === unitFilter.value);
    }

    return [...cards]
      .sort((a, b) => a.title.localeCompare(b.title, 'zh-Hant'))
      .map((card) => ({
        label: card.title,
        value: card.id,
      }));
  });

  const filteredQuestions = computed(() => {
    const keyword = searchKeyword.value.trim().toLowerCase();

    return questions.value.filter((question) => {
      if (typeFilter.value !== 'all' && question.type !== typeFilter.value) {
        return false;
      }

      if (bloomFilter.value !== 'all' && question.bloom_id !== bloomFilter.value) {
        return false;
      }

      if (knowledgeCardIdFilter.value !== null) {
        const hasCard = question.knowledge_cards.some(
          (card) => card.id === knowledgeCardIdFilter.value,
        );

        if (!hasCard) {
          return false;
        }
      } else if (chapterFilter.value || unitFilter.value) {
        const matchedCardIds = new Set(
          knowledgeCards.value
            .filter((card) => {
              if (chapterFilter.value && card.chapter_name !== chapterFilter.value) {
                return false;
              }

              if (unitFilter.value && card.unit_name !== unitFilter.value) {
                return false;
              }

              return true;
            })
            .map((card) => card.id),
        );

        const hasMatchedCard = question.knowledge_cards.some((card) =>
          matchedCardIds.has(card.id),
        );

        if (!hasMatchedCard) {
          return false;
        }
      }

      if (!keyword) {
        return true;
      }

      const cardText = question.knowledge_cards.map((card) => card.title).join(' ');

      const searchableText = [
        question.title,
        question.question_content,
        question.bloom_id ?? '',
        cardText,
      ]
        .join(' ')
        .toLowerCase();

      return searchableText.includes(keyword);
    });
  });

  /*
   * ==========================================================
   * Initial Data
   * ==========================================================
   */

  async function fetchQuestionData(courseId: number): Promise<boolean> {
    loading.value = true;

    errorMessage.value = '';

    /*
     * 新增 solos 狀態
     * 載入題目資料時，同時呼叫 SOLO API
     * 載入失敗時清空 SOLO 選項
     */
    try {
      const [questionResponse, bloomResponse, knowledgeCardResponse, soloResponse] = await Promise.all([
        teacherQuestionApi.getQuestions(courseId),

        teacherQuestionApi.getBlooms(),

        teacherQuestionApi.getKnowledgeCards(courseId),

        teacherQuestionApi.getSolos(),
      ]);

      questions.value = questionResponse.data.questions;

      blooms.value = bloomResponse.data.blooms;

      knowledgeCards.value = knowledgeCardResponse.data.knowledge_cards;

      solos.value = soloResponse.data.solos;

      return true;
    } catch (error: unknown) {
      errorMessage.value = getApiErrorMessage(error, '題庫資料取得失敗');

      questions.value = [];

      blooms.value = [];

      knowledgeCards.value = [];

      solos.value = [];

      return false;
    } finally {
      loading.value = false;
    }
  }

  /*
   * ==========================================================
   * Refresh Questions
   * ==========================================================
   */

  async function fetchQuestions(courseId: number): Promise<boolean> {
    try {
      const response = await teacherQuestionApi.getQuestions(courseId);

      questions.value = response.data.questions;

      return true;
    } catch (error: unknown) {
      errorMessage.value = getApiErrorMessage(error, '題目取得失敗');

      return false;
    }
  }

  /*
   * ==========================================================
   * Create
   * ==========================================================
   */

  async function createQuestion(
    courseId: number,

    data: TeacherQuestionRequest,
  ): Promise<boolean> {
    saving.value = true;

    errorMessage.value = '';

    try {
      await teacherQuestionApi.createQuestion(courseId, data);

      await fetchQuestions(courseId);

      return true;
    } catch (error: unknown) {
      errorMessage.value = getApiErrorMessage(error, '題目新增失敗');

      return false;
    } finally {
      saving.value = false;
    }
  }

  /*
   * ==========================================================
   * Update
   * ==========================================================
   */

  async function updateQuestion(
    courseId: number,

    questionId: number,

    data: TeacherQuestionRequest,
  ): Promise<boolean> {
    saving.value = true;

    errorMessage.value = '';

    try {
      await teacherQuestionApi.updateQuestion(questionId, data);

      await fetchQuestions(courseId);

      return true;
    } catch (error: unknown) {
      errorMessage.value = getApiErrorMessage(error, '題目修改失敗');

      return false;
    } finally {
      saving.value = false;
    }
  }

  /*
   * ==========================================================
   * Delete
   * ==========================================================
   */

  async function deleteQuestion(
    courseId: number,

    questionId: number,
  ): Promise<boolean> {
    deletingQuestionId.value = questionId;

    errorMessage.value = '';

    try {
      await teacherQuestionApi.deleteQuestion(questionId);

      await fetchQuestions(courseId);

      return true;
    } catch (error: unknown) {
      errorMessage.value = getApiErrorMessage(error, '題目刪除失敗');

      return false;
    } finally {
      deletingQuestionId.value = null;
    }
  }

  /*
   * ==========================================================
   * Filter
   * ==========================================================
   */

  function setSearchKeyword(value: string) {
    searchKeyword.value = value;
  }

  function setTypeFilter(value: TeacherQuestionTypeFilter) {
    typeFilter.value = value;
  }

  function setBloomFilter(value: string) {
    bloomFilter.value = value;
  }

  function setChapterFilter(value: string | null) {
    chapterFilter.value = value;
    unitFilter.value = null;
    knowledgeCardIdFilter.value = null;
  }

  function setUnitFilter(value: string | null) {
    unitFilter.value = value;
    knowledgeCardIdFilter.value = null;
  }

  function setKnowledgeCardIdFilter(value: number | null) {
    knowledgeCardIdFilter.value = value;
  }

  /*
   * ==========================================================
   * Clear
   * ==========================================================
   */

  function clearErrorMessage() {
    errorMessage.value = '';
  }

  function clearQuestions() {
    questions.value = [];

    searchKeyword.value = '';

    typeFilter.value = 'all';

    bloomFilter.value = 'all';

    chapterFilter.value = null;

    unitFilter.value = null;

    knowledgeCardIdFilter.value = null;

    errorMessage.value = '';
  }

  return {
    /*
     * Data
     */
    questions,

    blooms,

    solos,

    knowledgeCards,

    filteredQuestions,

    /*
     * Filters
     */
    searchKeyword,

    typeFilter,

    bloomFilter,

    chapterFilter,

    unitFilter,

    knowledgeCardIdFilter,

    bloomFilterOptions,

    chapterFilterOptions,

    unitFilterOptions,

    knowledgeCardFilterOptions,

    /*
     * Status
     */
    loading,

    saving,

    deletingQuestionId,

    errorMessage,

    /*
     * Actions
     */
    fetchQuestionData,

    fetchQuestions,

    createQuestion,

    updateQuestion,

    deleteQuestion,

    setSearchKeyword,

    setTypeFilter,

    setBloomFilter,

    setChapterFilter,

    setUnitFilter,

    setKnowledgeCardIdFilter,

    clearErrorMessage,

    clearQuestions,
  };
}

/*
 * ============================================================
 * Error Helper
 * ============================================================
 */

function getApiErrorMessage(
  error: unknown,

  fallback: string,
): string {
  if (!axios.isAxiosError(error)) {
    return fallback;
  }

  const data = error.response?.data as
    | {
        message?: string;

        errors?: Record<string, string[]>;
      }
    | undefined;

  /*
   * Laravel Validation Error
   */
  if (data?.errors) {
    const firstError = Object.values(data.errors).flat()[0];

    if (firstError) {
      return firstError;
    }
  }

  /*
   * General Backend Message
   */
  if (data?.message) {
    return data.message;
  }

  /*
   * Status
   */
  if (error.response?.status === 404) {
    return '找不到此課程或題目';
  }

  if (error.response?.status === 403) {
    return '你沒有操作此題庫的權限';
  }

  return fallback;
}

import type { TeacherQuestionKnowledgeCardOption } from '../types/teacher-question';

interface HierarchyOption {
  label: string;
  value: string;
}

function positiveOrder(order: number | null | undefined): number | null {
  return typeof order === 'number' && order > 0 ? order : null;
}

function compareHierarchy(
  leftOrder: number | null,
  rightOrder: number | null,
  leftName: string,
  rightName: string,
) {
  if (leftOrder !== null && rightOrder !== null && leftOrder !== rightOrder) {
    return leftOrder - rightOrder;
  }

  if (leftOrder !== null && rightOrder === null) {
    return -1;
  }

  if (leftOrder === null && rightOrder !== null) {
    return 1;
  }

  return leftName.localeCompare(rightName, 'zh-Hant');
}

export function teacherChapterFilterOptions(
  cards: TeacherQuestionKnowledgeCardOption[],
): HierarchyOption[] {
  const chapters = new Map<string, { name: string; sortOrder: number | null }>();

  for (const card of cards) {
    const name = card.chapter_name?.trim() || null;
    if (!name) {
      continue;
    }

    const sortOrder = positiveOrder(card.chapter_sort_order);
    const existing = chapters.get(name);
    if (
      !existing ||
      (sortOrder !== null && (existing.sortOrder === null || sortOrder < existing.sortOrder))
    ) {
      chapters.set(name, { name, sortOrder });
    }
  }

  return [...chapters.values()]
    .sort((left, right) => compareHierarchy(left.sortOrder, right.sortOrder, left.name, right.name))
    .map((chapter) => ({
      label: chapter.sortOrder !== null ? `${chapter.sortOrder} ${chapter.name}` : chapter.name,
      value: chapter.name,
    }));
}

export function teacherUnitFilterOptions(
  cards: TeacherQuestionKnowledgeCardOption[],
  chapterName: string | null,
): HierarchyOption[] {
  if (!chapterName) {
    return [];
  }

  const units = new Map<
    string,
    { name: string; chapterOrder: number | null; unitOrder: number | null }
  >();

  for (const card of cards) {
    if (card.chapter_name !== chapterName) {
      continue;
    }

    const name = card.unit_name?.trim() || null;
    if (!name) {
      continue;
    }

    const chapterOrder = positiveOrder(card.chapter_sort_order);
    const unitOrder = positiveOrder(card.unit_sort_order);
    const existing = units.get(name);
    if (
      !existing ||
      (unitOrder !== null && (existing.unitOrder === null || unitOrder < existing.unitOrder))
    ) {
      units.set(name, { name, chapterOrder, unitOrder });
    }
  }

  return [...units.values()]
    .sort((left, right) => compareHierarchy(left.unitOrder, right.unitOrder, left.name, right.name))
    .map((unit) => ({
      label:
        unit.chapterOrder !== null && unit.unitOrder !== null
          ? `${unit.chapterOrder}.${unit.unitOrder} ${unit.name}`
          : unit.name,
      value: unit.name,
    }));
}

import type { UserRole } from './auth';

export type BoardCategory = 'NOTICE' | 'BASIC_DATA' | 'ASSO_DATA' | 'QNA';

export const BOARD_CATEGORIES: {
  key: BoardCategory;
  label: string;
  description: string;
}[] = [
  { key: 'NOTICE', label: '공지사항', description: '스터디 운영 공지 및 일정 안내' },
  {
    key: 'BASIC_DATA',
    label: 'AICE Basic 자료실',
    description: 'Basic 실습 데이터 및 요약 자료',
  },
  {
    key: 'ASSO_DATA',
    label: 'AICE Associate 자료실',
    description: 'Associate Python 코드 및 실습 자료',
  },
  { key: 'QNA', label: '질문과 답변', description: '학습 중 궁금한 점을 자유롭게 질문하세요' },
];

export const CATEGORY_LABELS: Record<BoardCategory, string> = {
  NOTICE: '공지사항',
  BASIC_DATA: 'AICE Basic 자료실',
  ASSO_DATA: 'AICE Associate 자료실',
  QNA: '질문과 답변',
};

export function isValidCategory(value: string): value is BoardCategory {
  return ['NOTICE', 'BASIC_DATA', 'ASSO_DATA', 'QNA'].includes(value);
}

export function canReadCategory(role: UserRole, category: BoardCategory): boolean {
  if (role === 'PENDING') return false;
  if (category === 'ASSO_DATA') {
    return role === 'ASSO' || role === 'ADMIN';
  }
  return role === 'BASIC' || role === 'ASSO' || role === 'ADMIN';
}

export function canWriteCategory(role: UserRole, category: BoardCategory): boolean {
  if (role === 'PENDING') return false;
  if (category === 'QNA') {
    return role === 'BASIC' || role === 'ASSO' || role === 'ADMIN';
  }
  return role === 'ADMIN';
}

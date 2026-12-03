import { describe, expect, it, vi } from 'vitest';

const { getActiveDegreeLevelRule } = vi.hoisted(() => ({ getActiveDegreeLevelRule: vi.fn() }));

vi.mock('@/services/academicModuleService', () => ({
  getActiveDegreeLevelLookupOptions: vi.fn(),
  getActiveDegreeLevelRule,
  getActiveDepartmentLookupOptions: vi.fn(),
}));

import { programsConfig } from './programsConfig';

describe('program minimum graduation CGPA validation', () => {
  it('rejects a program minimum below the active degree-level minimum', async () => {
    getActiveDegreeLevelRule.mockResolvedValue({
      minCgpa: 2.5,
      defaultDurationSemesters: 8,
      defaultMaxDurationSemesters: 14,
      defaultTotalCreditHours: 120,
    });

    const validate = programsConfig.validateValues;
    expect(validate).toBeDefined();
    await expect(validate!({
      degreeLevelId: '4',
      minGraduationCgpa: 2.49,
    })).resolves.toEqual([{
      name: 'minGraduationCgpa',
      message: 'Program minimum CGPA cannot be below the degree-level minimum of 2.50.',
    }]);
  });

  it('allows an empty program override to inherit the degree-level rule', async () => {
    const validate = programsConfig.validateValues;
    expect(validate).toBeDefined();
    await expect(validate!({
      degreeLevelId: '4',
      minGraduationCgpa: '',
    })).resolves.toEqual([]);
    expect(getActiveDegreeLevelRule).not.toHaveBeenCalled();
  });
});

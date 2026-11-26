import { useState, useEffect, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  DollarSign,
  GraduationCap,
  RefreshCw,
  Save,
  Settings2,
  Users,
} from 'lucide-react';
import { getLibrarySettings, saveLibrarySettings } from '@/services/libraryService';
import type { LibraryMemberType, LibrarySetting } from '@/types/library';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getApiErrorMessage } from '@/services/apiErrors';

const settingFormSchema = z.object({
  loanDays: z.coerce.number().int().positive('Loan days must be at least 1').max(365),
  maxLoans: z.coerce.number().int().positive('Max loans must be at least 1').max(100),
  maxRenewals: z.coerce.number().int().min(0).max(50),
  finePerDay: z.coerce.number().min(0, 'Fine per day cannot be negative'),
  fineCap: z.coerce.number().min(0, 'Fine cap cannot be negative'),
  unpaidFineThreshold: z.coerce.number().min(0, 'Threshold cannot be negative'),
  overdueBlockDays: z.coerce.number().int().min(0).max(365),
});

type SettingFormData = z.infer<typeof settingFormSchema>;

export function LibrarySettingsTab() {
  const queryClient = useQueryClient();
  const [selectedType, setSelectedType] = useState<LibraryMemberType>('STUDENT');
  const [formData, setFormData] = useState<SettingFormData>({
    loanDays: 14,
    maxLoans: 3,
    maxRenewals: 2,
    finePerDay: 5,
    fineCap: 200,
    unpaidFineThreshold: 50,
    overdueBlockDays: 7,
  });
  const [currentVersion, setCurrentVersion] = useState<number | undefined>(undefined);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [saveSuccessMessage, setSaveSuccessMessage] = useState('');
  const [saveErrorMessage, setSaveErrorMessage] = useState('');

  const settingsQuery = useQuery({
    queryKey: ['library', 'settings'],
    queryFn: getLibrarySettings,
  });

  const settingsList = settingsQuery.data ?? [];
  const currentSetting = settingsList.find((s) => s.memberType === selectedType);

  useEffect(() => {
    if (currentSetting) {
      setFormData({
        loanDays: currentSetting.loanDays,
        maxLoans: currentSetting.maxLoans,
        maxRenewals: currentSetting.maxRenewals,
        finePerDay: currentSetting.finePerDay,
        fineCap: currentSetting.fineCap,
        unpaidFineThreshold: currentSetting.unpaidFineThreshold ?? 0,
        overdueBlockDays: currentSetting.overdueBlockDays,
      });
      setCurrentVersion(currentSetting.version);
    } else {
      setFormData({
        loanDays: selectedType === 'STUDENT' ? 14 : 30,
        maxLoans: selectedType === 'STUDENT' ? 3 : 10,
        maxRenewals: selectedType === 'STUDENT' ? 2 : 5,
        finePerDay: 5,
        fineCap: 200,
        unpaidFineThreshold: 50,
        overdueBlockDays: 7,
      });
      setCurrentVersion(undefined);
    }
    setSaveSuccessMessage('');
    setSaveErrorMessage('');
    setValidationErrors({});
  }, [currentSetting, selectedType]);

  const saveMutation = useMutation({
    mutationFn: (data: { type: LibraryMemberType; values: SettingFormData; version?: number }) =>
      saveLibrarySettings(data.type, {
        version: data.version,
        ...data.values,
      }),
    onSuccess: (updated) => {
      setSaveSuccessMessage(`Library policies for ${selectedType} saved successfully (v${updated.version}).`);
      setSaveErrorMessage('');
      setCurrentVersion(updated.version);
      void queryClient.invalidateQueries({ queryKey: ['library', 'settings'] });
    },
    onError: (err: unknown) => {
      setSaveSuccessMessage('');
      setSaveErrorMessage(getApiErrorMessage(err, 'Failed to save settings.'));
      void queryClient.invalidateQueries({ queryKey: ['library', 'settings'] });
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaveSuccessMessage('');
    setSaveErrorMessage('');
    setValidationErrors({});

    const result = settingFormSchema.safeParse(formData);
    if (!result.success) {
      const errors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) errors[String(err.path[0])] = err.message;
      });
      setValidationErrors(errors);
      return;
    }

    saveMutation.mutate({
      type: selectedType,
      values: result.data,
      version: currentVersion,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Circulation & Fine Policies</h2>
          <p className="text-sm text-slate-500">Configure loan durations, borrowing quotas, renewal allowances, and overdue fine caps.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void settingsQuery.refetch()}
          disabled={settingsQuery.isLoading}
        >
          <RefreshCw className={`mr-1.5 size-4 ${settingsQuery.isLoading ? 'animate-spin' : ''}`} />
          Reload Settings
        </Button>
      </div>

      {/* Member Type Switcher */}
      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setSelectedType('STUDENT')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
            selectedType === 'STUDENT'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <GraduationCap className="size-4" />
          Student Policies
        </button>
        <button
          type="button"
          onClick={() => setSelectedType('STAFF')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
            selectedType === 'STAFF'
              ? 'bg-teal-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Users className="size-4" />
          Staff Policies
        </button>
      </div>

      {/* Form Container */}
      <div className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <Settings2 className="size-5 text-blue-600" />
            <h3 className="font-bold text-slate-900">{selectedType} Library Policy Configuration</h3>
          </div>
          {currentVersion !== undefined && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs text-slate-600">
              Version {currentVersion}
            </span>
          )}
        </div>

        {saveSuccessMessage && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
            <CheckCircle className="size-4 shrink-0 text-emerald-600" />
            <span>{saveSuccessMessage}</span>
          </div>
        )}

        {saveErrorMessage && (
          <div role="alert" className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 p-4 text-xs text-rose-800">
            <AlertCircle className="size-4 shrink-0 text-rose-600" />
            <span>{saveErrorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Loan Period (Days)</label>
              <Input
                type="number"
                min={1}
                max={365}
                value={formData.loanDays}
                onChange={(e) => setFormData({ ...formData, loanDays: Number(e.target.value) })}
                className="mt-1"
                required
              />
              {validationErrors.loanDays && <p className="mt-1 text-xs text-rose-600">{validationErrors.loanDays}</p>}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Maximum Simultaneous Loans</label>
              <Input
                type="number"
                min={1}
                max={100}
                value={formData.maxLoans}
                onChange={(e) => setFormData({ ...formData, maxLoans: Number(e.target.value) })}
                className="mt-1"
                required
              />
              {validationErrors.maxLoans && <p className="mt-1 text-xs text-rose-600">{validationErrors.maxLoans}</p>}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Maximum Allowed Renewals</label>
              <Input
                type="number"
                min={0}
                max={50}
                value={formData.maxRenewals}
                onChange={(e) => setFormData({ ...formData, maxRenewals: Number(e.target.value) })}
                className="mt-1"
                required
              />
              {validationErrors.maxRenewals && (
                <p className="mt-1 text-xs text-rose-600">{validationErrors.maxRenewals}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700">Fine Per Overdue Day ($)</label>
              <Input
                type="number"
                step="0.01"
                min={0}
                value={formData.finePerDay}
                onChange={(e) => setFormData({ ...formData, finePerDay: Number(e.target.value) })}
                className="mt-1"
                required
              />
              {validationErrors.finePerDay && (
                <p className="mt-1 text-xs text-rose-600">{validationErrors.finePerDay}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Maximum Fine Cap ($)</label>
              <Input
                type="number"
                step="0.01"
                min={0}
                value={formData.fineCap}
                onChange={(e) => setFormData({ ...formData, fineCap: Number(e.target.value) })}
                className="mt-1"
                required
              />
              {validationErrors.fineCap && <p className="mt-1 text-xs text-rose-600">{validationErrors.fineCap}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700">Unpaid Fine Threshold ($)</label>
              <Input
                type="number"
                step="0.01"
                min={0}
                value={formData.unpaidFineThreshold}
                onChange={(e) => setFormData({ ...formData, unpaidFineThreshold: Number(e.target.value) })}
                className="mt-1"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Borrowing is blocked if unpaid fines exceed this amount (0 blocks on any unpaid fine).
              </p>
              {validationErrors.unpaidFineThreshold && (
                <p className="mt-1 text-xs text-rose-600">{validationErrors.unpaidFineThreshold}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Overdue Block Days (Grace Days)</label>
              <Input
                type="number"
                min={0}
                max={365}
                value={formData.overdueBlockDays}
                onChange={(e) => setFormData({ ...formData, overdueBlockDays: Number(e.target.value) })}
                className="mt-1"
                required
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Days past due date before patron is blocked from borrowing new copies.
              </p>
              {validationErrors.overdueBlockDays && (
                <p className="mt-1 text-xs text-rose-600">{validationErrors.overdueBlockDays}</p>
              )}
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <Button type="submit" disabled={saveMutation.isPending} className="gap-2">
              <Save className="size-4" />
              {saveMutation.isPending ? 'Saving Policies…' : 'Save Policy Settings'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

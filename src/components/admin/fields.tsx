import { ICON_NAMES } from '@/lib/icons';
import { Field } from './action-form';
import { inputCls } from './styles';

type Common = { name: string; label: string; hint?: string; required?: boolean };

export function TextField({
  name,
  label,
  hint,
  required,
  defaultValue,
  type = 'text',
  maxLength,
  placeholder,
  autoComplete,
}: Common & {
  defaultValue?: string | number | null;
  type?: string;
  maxLength?: number;
  placeholder?: string;
  autoComplete?: string;
}) {
  return (
    <Field name={name} label={label} hint={hint} required={required}>
      <input
        id={`f-${name}`}
        name={name}
        type={type}
        defaultValue={defaultValue ?? ''}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={inputCls}
      />
    </Field>
  );
}

export function TextAreaField({
  name,
  label,
  hint,
  required,
  defaultValue,
  rows = 3,
  maxLength,
}: Common & { defaultValue?: string | null; rows?: number; maxLength?: number }) {
  return (
    <Field name={name} label={label} hint={hint} required={required}>
      <textarea
        id={`f-${name}`}
        name={name}
        rows={rows}
        defaultValue={defaultValue ?? ''}
        maxLength={maxLength}
        className={inputCls}
      />
    </Field>
  );
}

export function SelectField({
  name,
  label,
  hint,
  required,
  defaultValue,
  options,
}: Common & { defaultValue?: string | null; options: Array<{ value: string; label: string }> }) {
  return (
    <Field name={name} label={label} hint={hint} required={required}>
      <select
        id={`f-${name}`}
        name={name}
        defaultValue={defaultValue ?? options[0]?.value}
        className={inputCls}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function IconField({
  name = 'icon',
  label = 'Ikon',
  defaultValue,
}: {
  name?: string;
  label?: string;
  defaultValue?: string | null;
}) {
  return (
    <SelectField
      name={name}
      label={label}
      defaultValue={defaultValue ?? ''}
      options={[
        { value: '', label: '— Tanpa ikon —' },
        ...ICON_NAMES.map((n) => ({ value: n, label: n })),
      ]}
    />
  );
}

export function CheckboxField({
  name,
  label,
  hint,
  defaultChecked,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultChecked?: boolean;
}) {
  return (
    <div>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          className="h-4 w-4 accent-[#d91a2b]"
        />
        {label}
      </label>
      {hint && <p className="text-muted mt-1 text-xs">{hint}</p>}
    </div>
  );
}

export function SortOrderField({ defaultValue }: { defaultValue?: number }) {
  return (
    <TextField
      name="sortOrder"
      label="Urutan"
      type="number"
      defaultValue={defaultValue ?? ''}
      hint="Kosongkan/0 untuk menaruh di urutan paling akhir. Bisa digeser dengan tombol ↑ ↓ di daftar."
    />
  );
}

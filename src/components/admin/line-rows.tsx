import { FieldError } from './action-form';
import { CheckboxField, TextField } from './fields';

/** Beberapa baris judul tetap; baris kosong diabaikan server. Centang "merah" untuk penekanan warna. */
export function LineRows({
  name,
  label,
  hint,
  rows,
  lines,
}: {
  name: string;
  label: string;
  hint?: string;
  rows: number;
  lines: Array<{ text: string; accent: boolean }>;
}) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">{label}</legend>
      <div className="space-y-2">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
            <TextField
              name={`${name}.${i}.text`}
              label={`Baris ${i + 1}`}
              defaultValue={lines[i]?.text}
              maxLength={120}
            />
            <div className="pb-2">
              <CheckboxField
                name={`${name}.${i}.accent`}
                label="Merah"
                defaultChecked={lines[i]?.accent ?? false}
              />
            </div>
          </div>
        ))}
      </div>
      {hint && <p className="text-muted mt-1 text-xs">{hint}</p>}
      <FieldError name={name} />
    </fieldset>
  );
}

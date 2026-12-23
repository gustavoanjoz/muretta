import { Switch } from '@/components/lime/ui/switch';
import { Input } from '@/components/lime/ui/input';
import { maskTime } from './lib/format';

const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export type HourRow = { open: boolean; from: string; to: string };

/** Dias e horários de funcionamento. Usado na configuração da loja e no cadastro. */
export function HoursList({ value, onChange, errors = {}, size = 'sm' }: {
  value: HourRow[];
  onChange: (day: number, patch: Partial<HourRow>) => void;
  errors?: Record<string, string>;
  size?: 'sm' | 'lg';
}) {
  const text = size === 'lg' ? 'text-base' : 'text-sm';
  const box = size === 'lg' ? 'w-[4.5rem] px-1 text-center tabular-nums sm:w-20' : 'w-20 text-center tabular-nums';
  return (
    <ul className="flex flex-col divide-y divide-line rounded-panel bg-surface">
      {value.map((h, d) => {
        const error = h.open ? errors[`h${d}`] : undefined;
        const time = (k: 'from' | 'to', label: string) => (
          <Input
            size={size}
            inputMode="numeric"
            aria-label={`${DAYS[d]}, ${label}`}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `erro-h${d}` : undefined}
            value={h[k]}
            onChange={(e) => onChange(d, { [k]: maskTime(e.target.value) })}
            className={box}
          />
        );
        return (
          <li key={d} data-field={`h${d}`} className={`flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 sm:px-4 ${text}`}>
            <label className="flex w-28 items-center gap-2 font-medium sm:w-36 sm:gap-3">
              <Switch checked={h.open} onCheckedChange={(on) => onChange(d, { open: on })} />
              {DAYS[d]}
            </label>
            {h.open
              ? <span className="flex items-center gap-2 text-fg-2">{time('from', 'abre às')}até{time('to', 'fecha às')}</span>
              : <span className="text-fg-3">Fechada</span>}
            {error && <p id={`erro-h${d}`} className="basis-full text-sm text-danger-text">{error}</p>}
          </li>
        );
      })}
    </ul>
  );
}

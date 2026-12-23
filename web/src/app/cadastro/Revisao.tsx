import { applications, type ApplicationSection } from '@/lib/api/applications';
import { Checkbox } from '@/components/lime/ui/checkbox';
import { onLinkClick } from '../lib/router';
import { STEPS, toInput, type Form } from './form';
import { summarize, SummaryList } from './resumo';

export function Review({ f, agreed, onAgree, agreeError, hasAccount }: {
  f: Form; agreed: boolean; onAgree: (v: boolean) => void; agreeError: boolean; hasAccount: boolean;
}) {
  const groups = summarize(toInput(f, true));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col divide-y divide-line border-y border-line">
        {STEPS.filter((s) => s.id !== 'revisao').map((s) => (
          <section key={s.id} aria-labelledby={`rev-${s.id}`} className="py-5">
            <div className="flex items-center justify-between gap-4">
              <h2 id={`rev-${s.id}`} className="font-brand text-lg font-bold">{s.label}</h2>
              <a href={`/cadastro/${s.id}?volta=1`} onClick={onLinkClick} className="-my-2 rounded-control px-3 py-2 text-base font-medium underline underline-offset-4 hover:bg-surface-2">
                Editar<span className="sr-only"> {s.label}</span>
              </a>
            </div>
            <SummaryList rows={groups[s.id as ApplicationSection]} />
          </section>
        ))}
      </div>
      <div data-field="agreed" className="flex flex-col gap-1.5">
        <label className="flex cursor-pointer items-start gap-3 text-base text-pretty">
          <Checkbox className="mt-0.5" checked={agreed} onCheckedChange={onAgree} aria-invalid={agreeError || undefined} aria-describedby={agreeError ? 'aceite-erro' : undefined} />
          Posso representar esta empresa e os dados acima estão certos.
        </label>
        {agreeError && <p id="aceite-erro" className="text-sm text-danger-text">Marque esta opção para {hasAccount ? 'enviar de novo' : 'enviar'}.</p>}
      </div>
      {applications.mode === 'demo' && <p className="text-sm text-fg-2">Demonstração: o cadastro não é enviado a ninguém e fica só neste navegador.</p>}
    </div>
  );
}

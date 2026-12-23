// Campo de texto do cadastro. Controles de 48 px e ajuda em 14 px: muita gente vai preencher pelo celular.
import { useState, type ReactNode } from 'react';
import { Input, type InputProps } from '@/components/lime/ui/input';
import { Field, FieldDescription, FieldLabel } from '@/components/lime/ui/field';
import { cn } from '@/lib/lime/utils';

export interface TextFieldProps extends Omit<InputProps, 'size' | 'value' | 'onChange' | 'name' | 'prefix'> {
  name: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
  prefix?: string;
}

export function TextField({ name, label, value, onChange, error, hint, optional, prefix, className, type, ...input }: TextFieldProps) {
  const [visible, setVisible] = useState(false);
  const secret = type === 'password';
  return (
    <Field data-field={name} invalid={!!error} className={className}>
      <FieldLabel className="text-base">{label}{optional && <span className="font-normal text-fg-3"> (opcional)</span>}</FieldLabel>
      <span className="relative block">
        {prefix && <span aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-base text-fg-3">{prefix}</span>}
        <Input
          size="lg"
          name={name}
          type={secret && visible ? 'text' : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-required={!optional}
          className={cn(prefix && 'ps-10', secret && 'pe-24')}
          {...input}
        />
        {secret && (
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            className="absolute end-1 top-1/2 h-10 -translate-y-1/2 rounded-control px-3 text-sm font-medium text-fg-2 hover:text-fg"
          >
            {visible ? 'Ocultar' : 'Mostrar'}<span className="sr-only"> senha</span>
          </button>
        )}
      </span>
      {error ? <FieldDescription className="text-sm text-danger-text">{error}</FieldDescription>
        : hint && <FieldDescription className="text-sm text-fg-2">{hint}</FieldDescription>}
    </Field>
  );
}

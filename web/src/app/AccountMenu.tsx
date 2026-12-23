import { cloneElement, type ReactElement } from 'react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/lime/ui/dropdown-menu';
import { navigate } from './lib/router';
import { setTheme, useTheme, type ThemeChoice } from './lib/theme';

export default function AccountMenu({ trigger, defaultOpen }: { trigger: ReactElement<{ onClick?: unknown }>; defaultOpen: boolean }) {
  const theme = useTheme();
  return (
    <DropdownMenu defaultOpen={defaultOpen}>
      <DropdownMenuTrigger render={cloneElement(trigger, { onClick: undefined })} />
      <DropdownMenuContent side="top" align="start" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Aparência</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as ThemeChoice)}>
            <DropdownMenuRadioItem value="system">Igual ao computador</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="light">Claro</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark">Escuro</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate('/loja')}>Editar dados da loja</DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate('/cadastro')}>Ver o cadastro de loja nova</DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate('/admin')}>Ver a tela da equipe</DropdownMenuItem>
        <DropdownMenuItem disabled>Sair (modo demonstração)</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

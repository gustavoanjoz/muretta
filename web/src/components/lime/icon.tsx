import type {Icon as PhosphorIcon, IconProps as PhosphorProps} from '@phosphor-icons/react';
import {forwardRef} from 'react';
import {cn} from '@/lib/lime/utils';

// The one place Lime imports icons from. Components import from here, never from the icon package, so
// the set can be swapped in one file.
//
// Muretta: Phosphor Icons (@phosphor-icons/react), pedido do Gustavo. Os nomes exportados seguem os do
// Carbon que o Lime usava, então os componentes não mudam. Regra: item selecionado usa o ícone preenchido
// (<Icon filled />); o resto usa o traço normal.
import {
  Plus, ArrowDown, ArrowRight, ArrowUp, Paperclip, Check, CheckCircle, CaretDown, CaretRight, CaretUpDown, CaretUp,
  X, Copy, XCircle, Image, Info, List, Play, Receipt, ArrowsClockwise, MagnifyingGlass, PaperPlaneRight, Minus,
  Clock, UploadSimple, Wallet, PiggyBank, Warning, CaretLeft, ArrowLeft, Pause, DotsThree, Folder, Star, Trash,
  Coffee, ShoppingBag, Bell, Lock, ArrowCounterClockwise, PencilSimple, CircleDashed, MapPin, SquaresFour, Truck,
  Package, Storefront, Sun, Moon, CircleHalf, SpeakerHigh, SpeakerSlash, Phone, Money, SignOut, Cube, Printer, User,
  Timer, PushPin, EyeSlash, Funnel, Receipt as ReceiptIcon, ArrowSquareOut, Camera, MapTrifold, ClipboardText, RadioButton
} from '@phosphor-icons/react';

function filledByDefault(Glyph: PhosphorIcon, name: string): PhosphorIcon {
  const C = forwardRef<SVGSVGElement, PhosphorProps>((p, ref) => <Glyph ref={ref} weight="fill" {...p} />);
  C.displayName = name;
  return C as PhosphorIcon;
}

export {
  Plus as Add, ArrowDown, ArrowRight, ArrowUp, Paperclip as Attachment, Check as Checkmark, CaretDown as ChevronDown,
  CaretRight as ChevronRight, CaretUpDown as ChevronSort, CaretUp as ChevronUp, X as Close, Copy, Image,
  Info as Information, List as Menu, Play, Receipt, ArrowsClockwise as Renew, MagnifyingGlass as Search,
  PaperPlaneRight as Send, Minus as Subtract, Clock as Time, UploadSimple as Upload, Wallet, PiggyBank, Warning,
  CaretLeft as ChevronLeft, ArrowLeft, Pause, DotsThree as OverflowMenuHorizontal, Folder, Star, Plus, Trash as Delete,
  Coffee as Cafe, ShoppingBag, Bell as Notification, Lock as Locked, ArrowCounterClockwise as Undo, PencilSimple as Edit,
  CircleDashed as CircleDash, MapPin as Location,
  // Muretta: ícones do portal da loja.
  SquaresFour as Dashboard, Truck as DeliveryTruck, Package as Catalog, Storefront as Store, Sun as Light,
  Moon as Asleep, CircleHalf as Contrast, SpeakerHigh as VolumeUp, SpeakerSlash as VolumeMute, Phone, Money,
  SignOut as Logout, Cube as Box, Printer, User, Timer, PushPin as Pin, EyeSlash as ViewOff, Funnel as Filter,
  ReceiptIcon as Orders, ArrowSquareOut as Launch, Camera, MapTrifold as Map, ClipboardText as Clipboard,
  RadioButton as StepCurrent
};

export const CheckmarkFilled = filledByDefault(CheckCircle, 'CheckmarkFilled');
export const ErrorFilled = filledByDefault(XCircle, 'ErrorFilled');
export const WarningFilled = filledByDefault(Warning, 'WarningFilled');
export const StarFilled = filledByDefault(Star, 'StarFilled');

export type LimeIcon = PhosphorIcon;

type IconProps = Omit<PhosphorProps, 'size' | 'weight'> & {
  /** The icon, imported from this file. */
  icon: LimeIcon;
  /** px. 12, 14, 16, 18, 20, 24 or 32. */
  size?: 12 | 14 | 16 | 18 | 20 | 24 | 32;
  /** Selected state: draws the filled glyph. */
  filled?: boolean;
  /** Accessible name. Without one the icon is decorative and hidden from assistive tech. */
  label?: string;
};

export function Icon({icon: Glyph, size = 16, filled, label, className, ...props}: IconProps) {
  return <Glyph
    size={size}
    {...(filled === undefined ? {} : {weight: filled ? 'fill' : 'regular'})}
    aria-hidden={label ? undefined : true}
    aria-label={label}
    role={label ? 'img' : undefined}
    className={cn('shrink-0', className)}
    {...props}
  />;
}

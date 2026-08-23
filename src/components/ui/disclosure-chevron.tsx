import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { useLocaleStore } from '@/stores/localeStore';

export interface DisclosureChevronProps {
  size?: number;
  color?: string;
}

/**
 * The ">" affordance for "this row navigates somewhere". A flex-row's own
 * layout mirrors automatically under native RTL, but the chevron glyph itself
 * does not -- a bare ChevronRight still points right (visually backwards,
 * into the row's start edge) once the row has flipped. Use this instead of a
 * raw lucide chevron icon anywhere the meaning is "forward" / "into", so it
 * always points toward where the row leads.
 */
export function DisclosureChevron({ size = 18, color }: DisclosureChevronProps) {
  const isRtl = useLocaleStore((state) => state.isRtl);
  const Icon = isRtl ? ChevronLeft : ChevronRight;
  return <Icon size={size} color={color} />;
}

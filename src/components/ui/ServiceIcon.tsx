import { Baby, Brush, Crown, Eye, Palette, PenLine, Scissors } from "lucide-react";
import type { ServiceIcon as Kind } from "@/data/services";

const ICONS = {
  corte: Scissors,
  nino: Baby,
  "corte-barba": Crown,
  cerquillo: PenLine,
  cejas: Eye,
  barba: Brush,
  color: Palette,
} satisfies Record<Kind, unknown>;

export function ServiceIcon({ kind, className }: { kind: Kind; className?: string }) {
  const Icon = ICONS[kind];
  return <Icon className={className} aria-hidden="true" />;
}

import { Orbit } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return <span className="brand"><span className="brand-mark"><Orbit size={17} strokeWidth={2.3} /></span>{!compact && <span className="brand-text">orbitdesk</span>}</span>;
}

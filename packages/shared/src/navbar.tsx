import { FolderKanban, LayoutDashboard, Presentation } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { zones, type ZoneId } from "./zones";
import styles from "./navbar.module.css";

const icons: Record<ZoneId, LucideIcon> = {
  dashboards: LayoutDashboard,
  whiteboards: Presentation,
  projects: FolderKanban,
};

export const shellClassName = styles.shell;

export function Navbar({ current }: { current: ZoneId }) {
  return (
    <nav className={styles.navbar} aria-label="Applications">
      {zones.map((zone) => {
        const Icon = icons[zone.id];
        const isCurrent = zone.id === current;
        const tooltipId = `nav-tooltip-${zone.id}`;

        return (
          <a
            key={zone.id}
            href={zone.path}
            className={isCurrent ? `${styles.link} ${styles.current}` : styles.link}
            aria-current={isCurrent ? "page" : undefined}
            aria-describedby={tooltipId}
          >
            <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
            <span id={tooltipId} role="tooltip" className={styles.tooltip}>
              {zone.label}
            </span>
          </a>
        );
      })}
    </nav>
  );
}

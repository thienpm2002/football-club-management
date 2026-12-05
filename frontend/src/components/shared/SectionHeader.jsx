import { Link } from "react-router-dom";
import Icon from "./Icon";

const BADGE_TONES = {
  primary: "bg-primary-fixed/30 text-primary",
  secondary: "bg-secondary-fixed text-secondary",
};

// align: "left" | "center" — action: { label, to, icon } — aside: nội dung tùy ý ở bên phải (vd: số lượng)
export default function SectionHeader({
  badge,
  title,
  description,
  tone = "primary",
  align = "left",
  action,
  aside,
}) {
  const isCenter = align === "center";

  return (
    <div
      className={
        isCenter
          ? "mx-auto mb-space-xl flex max-w-3xl flex-col items-center text-center"
          : "mb-space-xl flex flex-col justify-between gap-space-md sm:flex-row sm:items-end"
      }
    >
      <div className={`flex flex-col gap-space-sm ${isCenter ? "items-center" : ""}`}>
        {badge && (
          <span
            className={`w-fit rounded-full px-3 py-1 text-label-sm font-bold uppercase tracking-wider ${BADGE_TONES[tone]}`}
          >
            {badge}
          </span>
        )}
        <h2 className="text-headline-lg font-bold tracking-tight text-on-surface">{title}</h2>
        {description && (
          <p className={`text-on-surface-variant ${isCenter ? "text-body-lg" : "max-w-xl text-body-md"}`}>
            {description}
          </p>
        )}
      </div>

      {aside}

      {action && (
        <Link
          to={action.to}
          className="inline-flex items-center gap-space-xs text-title-md font-semibold text-primary hover:underline"
        >
          <span>{action.label}</span>
          {action.icon && <Icon name={action.icon} className="text-[20px]" />}
        </Link>
      )}
    </div>
  );
}
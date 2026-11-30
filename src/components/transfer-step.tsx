import { Plane, TrainFront, Car, Ship, Navigation } from "lucide-react";
import type { Ride } from "@/lib/trip";
import { bookingStatusOf, formatLegDuration } from "@/lib/trip-read";
import { getLocale, t } from "@/lib/i18n";
import { BookChip, CalloutList } from "./trip-chrome";

function ModeIcon({ mode }: { mode: string }) {
  if (/飛機|航班|flight|plane/i.test(mode)) return <Plane size={18} aria-hidden="true" />;
  if (/火車|特快|高鐵|train|express/i.test(mode)) return <TrainFront size={18} aria-hidden="true" />;
  if (/的士|計程車|taxi|車/i.test(mode)) return <Car size={18} aria-hidden="true" />;
  if (/地鐵|捷運|metro/i.test(mode)) return <TrainFront size={18} aria-hidden="true" />;
  if (/船|渡輪/i.test(mode)) return <Ship size={18} aria-hidden="true" />;
  return <Navigation size={18} aria-hidden="true" />;
}

export function TransferStep({ ride, onToggleBooking }: { ride: Ride; onToggleBooking?: () => void }) {
  const status = bookingStatusOf({ name: `${ride.from} ${ride.to}`, detail: `${ride.detail} ${ride.note}`, bookingStatus: ride.bookingStatus });
  const mins = ride.travelMin;
  const buffer = ride.bufferMin;
  return (
    <article className="transfer-step">
      <span className="transfer-ico" aria-hidden="true">
        <ModeIcon mode={ride.mode} />
      </span>
      <div className="transfer-body">
        <header>
          {ride.at ? <time>{ride.at}</time> : null}
          <strong className="transfer-route">
            {ride.mode} {ride.from} → {ride.to}
          </strong>
          <BookChip status={status} onToggle={status && onToggleBooking ? onToggleBooking : undefined} />
        </header>
        {mins ? <p className="transfer-meta">{formatLegDuration(mins, { at: ride.at, locale: getLocale() })}</p> : null}
        {buffer ? <p className="transfer-buffer">{t("read.buffer", { mins: buffer })}</p> : null}
        {ride.detail || ride.note || ride.price ? (
          <p className="transfer-detail">{[ride.detail, ride.note, ride.price].filter(Boolean).join(" · ")}</p>
        ) : null}
        <CalloutList callouts={ride.callouts} />
      </div>
    </article>
  );
}

"use client";

import * as React from "react";
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  type Variants,
} from "motion/react";
import {
  Activity,
  Eye,
  HandCoins,
  Landmark,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";

interface NetworkImpactStats {
  totalDonors: number;
  successfulDonations: number;
  activeRequests: number;
  activeDistricts: number;
  totalFundsRaised: number;
}

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: "easeOut" } },
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function CountUp({
  value,
  prefix = "",
  reduceMotion,
}: {
  value: number | null;
  prefix?: string;
  reduceMotion: boolean | null;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [display, setDisplay] = React.useState(0);

  React.useEffect(() => {
    if (value === null || !inView || reduceMotion) return;
    const controls = animate(0, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, value, reduceMotion]);

  const shownValue = value === null ? null : reduceMotion ? value : display;

  return (
    <span ref={ref} className="tabular-nums">
      {shownValue === null ? "—" : `${prefix}${formatNumber(shownValue)}`}
    </span>
  );
}

export default function NetworkImpactSectionPage() {
  const reduceMotion = useReducedMotion();
  const [stats, setStats] = React.useState<NetworkImpactStats | null>(null);

  React.useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/api/v1/donations/network-impact`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return;
        const payload: unknown = await response.json().catch(() => null);
        const data =
          payload && typeof payload === "object" && "data" in payload
            ? (payload as { data?: NetworkImpactStats }).data
            : undefined;
        if (data) setStats(data);
      })
      .catch(() => {
        // Stats simply stay unavailable ("—") if the API is unreachable.
      });
    return () => controller.abort();
  }, []);

  const statCards: {
    label: string;
    value: number | null;
    prefix?: string;
    hint: string;
    hintIcon?: LucideIcon;
    hintClassName?: string;
    Icon: LucideIcon;
    iconClasses: string;
    valueClassName?: string;
  }[] = [
    {
      label: "Total Registered Donors",
      value: stats?.totalDonors ?? null,
      hint: "Verified & active profiles",
      hintIcon: TrendingUp,
      hintClassName: "text-teal-600 dark:text-teal-400",
      Icon: Users,
      iconClasses: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
    },
    {
      label: "Successful Donations",
      value: stats?.successfulDonations ?? null,
      hint: "Confirmed hospital handoffs",
      Icon: HandCoins,
      iconClasses: "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
    },
    {
      label: "Active Donation Requests",
      value: stats?.activeRequests ?? null,
      hint:
        stats === null
          ? "Open across districts"
          : `Open across ${stats.activeDistricts} ${
              stats.activeDistricts === 1 ? "district" : "districts"
            }`,
      Icon: Activity,
      iconClasses: "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400",
      valueClassName: "text-red-600 dark:text-red-400",
    },
    {
      label: "Total Funds Raised",
      value: stats === null ? null : Math.round(stats.totalFundsRaised),
      prefix: "$",
      hint: "Supporting cold-chain & screening",
      Icon: Landmark,
      iconClasses: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    },
  ];

  return (
    <section
      aria-labelledby="network-impact-heading"
      className="bg-slate-100 dark:bg-slate-900/60"
    >
      <motion.div
        variants={containerVariants}
        initial={reduceMotion ? false : "hidden"}
        whileInView="show"
        viewport={{ once: true, margin: "-80px" }}
        className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <motion.div variants={fadeUpVariants}>
            <h2
              id="network-impact-heading"
              className="text-3xl font-bold tracking-tight text-foreground"
            >
              Collective Impact Across the Network
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Tracking verified donor readiness, completed transfusions, and
              community logistics funding.
            </p>
          </motion.div>
          <motion.span
            variants={fadeUpVariants}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm"
          >
            <Eye aria-hidden="true" className="size-3.5" />
            Live Network Metrics
          </motion.span>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card) => (
            <motion.article
              key={card.label}
              variants={fadeUpVariants}
              className="rounded-3xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-medium text-muted-foreground">
                  {card.label}
                </h3>
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${card.iconClasses}`}
                >
                  <card.Icon aria-hidden="true" className="size-5" />
                </span>
              </div>
              <p
                className={`mt-3 text-4xl font-bold tracking-tight text-foreground ${card.valueClassName ?? ""}`}
              >
                <CountUp
                  value={card.value}
                  prefix={card.prefix ?? ""}
                  reduceMotion={reduceMotion}
                />
              </p>
              <p className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                {card.hintIcon ? (
                  <card.hintIcon
                    aria-hidden="true"
                    className={`size-3.5 shrink-0 ${card.hintClassName ?? ""}`}
                  />
                ) : null}
                {card.hint}
              </p>
            </motion.article>
          ))}
        </div>
      </motion.div>
    </section>
  );
}

"use client";

type MonthlyRentData = {
  month: string;
  expected: number;
  collected: number;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatShortCurrency(value: number) {
  const amount = Number(value) || 0;

  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`;
  }

  if (amount >= 1000) {
    return `₹${Math.round(amount / 1000)}K`;
  }

  return `₹${Math.round(amount)}`;
}

export default function MonthlyRentChart({
  data = [],
}: {
  data?: MonthlyRentData[];
}) {
  /*
   * Always normalize the incoming data.
   * This prevents the dashboard from crashing
   * if the data is temporarily undefined/null.
   */
  const safeData: MonthlyRentData[] =
    Array.isArray(data) ? data : [];

  /*
   * Find the largest value used by the chart.
   */
  const maximum = Math.max(
    ...safeData.flatMap((item) => [
      Number(item.expected) || 0,
      Number(item.collected) || 0,
    ]),
    1,
  );

  /*
   * Total expected rent.
   */
  const totalExpected = safeData.reduce(
    (sum, item) =>
      sum + (Number(item.expected) || 0),
    0,
  );

  /*
   * Total collected rent.
   */
  const totalCollected = safeData.reduce(
    (sum, item) =>
      sum + (Number(item.collected) || 0),
    0,
  );

  /*
   * Overall collection percentage.
   */
  const collectionRate =
    totalExpected > 0
      ? Math.min(
          100,
          Math.round(
            (totalCollected / totalExpected) *
              100,
          ),
        )
      : 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-lg">
            📈
          </div>

          <div>
            <h2 className="font-bold text-slate-900">
              Monthly Rent Collection
            </h2>

            <p className="text-xs text-slate-400">
              Expected vs actual collections
            </p>
          </div>
        </div>

        {/* LEGEND */}

        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />

            <span className="text-slate-500">
              Expected
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />

            <span className="text-slate-500">
              Collected
            </span>
          </div>
        </div>
      </div>

      {/* SUMMARY CARDS */}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-50 p-4">
          <div className="text-xs text-slate-400">
            6-Month Expected
          </div>

          <div className="mt-1 text-xl font-bold text-slate-900">
            {formatCurrency(totalExpected)}
          </div>
        </div>

        <div className="rounded-xl bg-emerald-50 p-4">
          <div className="text-xs text-emerald-600">
            6-Month Collected
          </div>

          <div className="mt-1 text-xl font-bold text-emerald-700">
            {formatCurrency(totalCollected)}
          </div>

          <div className="mt-1 text-[11px] text-emerald-600">
            {collectionRate}% collection rate
          </div>
        </div>
      </div>

      {/* CHART */}

      <div className="mt-8">
        {safeData.length === 0 ? (
          <div className="flex h-[250px] items-center justify-center rounded-xl bg-slate-50">
            <div className="text-center">
              <div className="text-4xl opacity-40">
                📊
              </div>

              <p className="mt-3 text-sm font-semibold text-slate-600">
                No rent data available
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Monthly rent information will appear
                here.
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[620px]">
              {/* GRAPH AREA */}

              <div className="relative h-[270px]">
                {/* HORIZONTAL GRID */}

                <div className="absolute inset-0 flex flex-col justify-between">
                  {[1, 0.75, 0.5, 0.25, 0].map(
                    (percentage) => (
                      <div
                        key={percentage}
                        className="flex items-center gap-3"
                      >
                        <div className="w-12 text-right text-[10px] text-slate-400">
                          {formatShortCurrency(
                            maximum * percentage,
                          )}
                        </div>

                        <div className="h-px flex-1 bg-slate-100" />
                      </div>
                    ),
                  )}
                </div>

                {/* BARS */}

                <div className="absolute bottom-0 left-[64px] right-0 top-0 flex items-end justify-around gap-4">
                  {safeData.map((item) => {
                    const expected =
                      Number(item.expected) ||
                      0;

                    const collected =
                      Number(item.collected) ||
                      0;

                    const expectedHeight =
                      maximum > 0
                        ? (expected / maximum) *
                          100
                        : 0;

                    const collectedHeight =
                      maximum > 0
                        ? (collected /
                            maximum) *
                          100
                        : 0;

                    return (
                      <div
                        key={item.month}
                        className="flex h-full flex-1 items-end justify-center gap-1.5"
                      >
                        {/* EXPECTED */}

                        <div className="group relative flex h-full w-5 max-w-[28px] items-end">
                          <div
                            className="w-full rounded-t-md bg-slate-200 transition-all duration-500 hover:bg-slate-300"
                            style={{
                              height: `${Math.max(
                                expectedHeight,
                                expected > 0
                                  ? 3
                                  : 0,
                              )}%`,
                            }}
                          >
                            <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-800 px-2.5 py-1.5 text-[10px] font-medium text-white shadow-lg group-hover:block">
                              Expected:{" "}
                              {formatCurrency(
                                expected,
                              )}
                            </div>
                          </div>
                        </div>

                        {/* COLLECTED */}

                        <div className="group relative flex h-full w-5 max-w-[28px] items-end">
                          <div
                            className="w-full rounded-t-md bg-gradient-to-t from-emerald-500 to-teal-400 transition-all duration-500 hover:from-emerald-600 hover:to-teal-500"
                            style={{
                              height: `${Math.max(
                                collectedHeight,
                                collected > 0
                                  ? 3
                                  : 0,
                              )}%`,
                            }}
                          >
                            <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-800 px-2.5 py-1.5 text-[10px] font-medium text-white shadow-lg group-hover:block">
                              Collected:{" "}
                              {formatCurrency(
                                collected,
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* MONTH LABELS */}

              <div className="ml-[64px] mt-3 flex justify-around gap-4">
                {safeData.map((item) => (
                  <div
                    key={item.month}
                    className="flex-1 text-center text-xs font-medium text-slate-400"
                  >
                    {item.month}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FOOTER */}

      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-xs text-slate-400">
          Based on rental invoices and payment dates
        </span>

        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-semibold text-emerald-700">
          LIVE DATA
        </span>
      </div>
    </section>
  );
}
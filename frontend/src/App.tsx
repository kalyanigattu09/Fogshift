import { useEffect, useRef, useState } from 'react';
import {
  fetchDelays,
  fetchEmployees,
  fetchShifts,
  getDefaultFogDelays,
  isDemoMode,
  rebuildRoster,
} from './api';
import { DemoBanner } from './components/DemoBanner';
import { DemoControls, DemoSelection } from './components/DemoControls';
import { DelayedEmployeesPanel } from './components/DelayedEmployeesPanel';
import { DiffRail } from './components/DiffRail';
import { ExplanationsPanel } from './components/ExplanationsPanel';
import { Header } from './components/Header';
import { Horizon } from './components/Horizon';
import { OriginalRosterPanel } from './components/OriginalRosterPanel';
import { RevisedRosterPanel } from './components/RevisedRosterPanel';
import { ScanSweep } from './components/ScanSweep';
import { Scorecard } from './components/Scorecard';
import { UncoveredShiftsPanel } from './components/UncoveredShiftsPanel';
import { Delay, Employee, RebuildResult, Shift } from './types';

export function App() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [delays, setDelays] = useState<Delay[]>([]);
  const [rebuildResult, setRebuildResult] = useState<RebuildResult | null>(
    null
  );
  const [isRebuilding, setIsRebuilding] = useState(false);
  const [highlightedShiftId, setHighlightedShiftId] = useState<string | null>(
    null
  );
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    async function loadInitial() {
      const [emps, shfs, dels] = await Promise.all([
        fetchEmployees(),
        fetchShifts(),
        fetchDelays(),
      ]);
      setEmployees(emps);
      setShifts(shfs);
      setDelays(dels);
      const initialResult = await rebuildRoster(dels);
      setRebuildResult(initialResult);
    }
    loadInitial();
  }, []);

  async function handleRebuild(nextDelays: Delay[] = delays) {
    setIsRebuilding(true);
    try {
      const result = await rebuildRoster(nextDelays);
      setRebuildResult(result);
    } finally {
      setIsRebuilding(false);
    }
  }

  async function handleReset() {
    setDelays([]);
    await handleRebuild([]);
  }

  async function handleMarkFiveDelayed() {
    const fiveDelays = getDefaultFogDelays();
    setDelays(fiveDelays);
    await handleRebuild(fiveDelays);
  }

  async function handleShowViolations() {
    const violationDelays: Delay[] = [
      ...getDefaultFogDelays(),
      {
        id: 'delay-extra-1',
        employeeId: 'emp-6',
        delayMinutes: 150,
        reason: 'Severe fog on expressway (150 min delay)',
      },
    ];
    setDelays(violationDelays);
    await handleRebuild(violationDelays);
  }

  const delayedIds = new Set(delays.map((d) => d.employeeId));

  // ---- Presentational derivations (read-only; no new app state) ----
  const firstResultId = useRef<string | null>(null);
  if (rebuildResult && firstResultId.current === null) {
    firstResultId.current = rebuildResult.id;
  }
  const isInitialResult = !!rebuildResult && rebuildResult.id === firstResultId.current;
  const resultId = rebuildResult?.id ?? '';
  // while the page intro plays, delay row/trace choreography so it lands after it
  const motionBase = isInitialResult ? 600 : 0;

  const selected: DemoSelection =
    delays.some((d) => d.id === 'delay-extra-1')
      ? 'violations'
      : delays.length === 0
        ? 'reset'
        : delays.length === 5
          ? 'five'
          : null;

  const uncoveredCount = rebuildResult?.uncoveredShifts.length ?? 0;
  const announcement = rebuildResult
    ? `Roster rebuilt. Coverage ${rebuildResult.scorecard.coveragePercent} percent, ${uncoveredCount} uncovered ${
        uncoveredCount === 1 ? 'shift' : 'shifts'
      }.`
    : '';

  const idx = (n: number) => ({ ['--i' as string]: n }) as React.CSSProperties;

  return (
    <div className="app">
      <Horizon />
      <Header
        onRebuild={() => handleRebuild()}
        isRebuilding={isRebuilding}
        delayCount={delays.length}
        delayMinutes={delays.map((d) => d.delayMinutes)}
      />
      {isDemoMode && <DemoBanner />}

      <main className="page" id="main">
        <div className="sr-only" role="status" aria-live="polite">
          {announcement}
        </div>

        {rebuildResult && (
          <Scorecard
            metrics={rebuildResult.scorecard}
            totalShifts={shifts.length}
            resultId={resultId}
            initial={isInitialResult}
          />
        )}

        {/* Workspace:
            Mobile (<768px): single column: Revised, Delayed, Original
            Tablet (768-1199px): 2 cols: Revised left; Delayed above Original on the right
            Desktop (>=1200px): Original | Delayed | trace gutter | Revised, with the amber trace overlay */}
        <div ref={workspaceRef} className="workspace">
          {rebuildResult && !isInitialResult && <ScanSweep key={resultId} />}
          <DiffRail
            containerRef={workspaceRef}
            shifts={shifts}
            assignments={rebuildResult?.assignments ?? []}
            uncoveredShifts={rebuildResult?.uncoveredShifts ?? []}
            highlightedShiftId={highlightedShiftId}
            resultId={resultId}
            motionBase={motionBase}
          />

          <div className="ws-orig intro-panel" style={idx(0)}>
            <OriginalRosterPanel
              shifts={shifts}
              employees={employees}
              delayedIds={delayedIds}
              assignments={rebuildResult?.assignments ?? []}
            />
          </div>

          <div className="ws-del intro-panel" style={idx(1)}>
            <DelayedEmployeesPanel delays={delays} employees={employees} />
          </div>

          <div className="ws-rev intro-panel" style={idx(2)}>
            <RevisedRosterPanel
              shifts={shifts}
              employees={employees}
              assignments={rebuildResult?.assignments ?? []}
              highlightedShiftId={highlightedShiftId}
              resultId={resultId}
              motionBase={motionBase}
            />
          </div>
        </div>

        {/* Bottom panels: Desktop 1.6fr | 1fr, Tablet/Mobile stacked */}
        {rebuildResult && (
          <div className="bottom-grid">
            <div className="intro-panel" style={idx(3)}>
              <ExplanationsPanel
                assignments={rebuildResult.assignments}
                onHoverShift={setHighlightedShiftId}
                employees={employees}
                shifts={shifts}
              />
            </div>
            <div className="intro-panel" style={idx(4)}>
              <UncoveredShiftsPanel uncoveredShifts={rebuildResult.uncoveredShifts} shifts={shifts} />
            </div>
          </div>
        )}
      </main>

      <DemoControls
        onReset={handleReset}
        onMarkFiveDelayed={handleMarkFiveDelayed}
        onRebuild={() => handleRebuild()}
        onShowViolations={handleShowViolations}
        selected={selected}
      />
    </div>
  );
}

export default App;

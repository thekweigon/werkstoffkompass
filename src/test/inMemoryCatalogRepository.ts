import type { CatalogRepository, CatalogSnapshot, CheckOutcome } from '../catalog';
import type { Catalog } from '../domain/catalog';

type Outcome = Catalog | Error;

/**
 * Test double: returns the queued outcomes in order (the last one repeats).
 * `gate()` makes load() wait until the returned release function is called.
 */
export class InMemoryCatalogRepository implements CatalogRepository {
  loadCount = 0;
  private outcomes: Outcome[];
  private gated: Promise<void> | null = null;

  constructor(...outcomes: Outcome[]) {
    this.outcomes = outcomes;
  }

  setOutcomes(...outcomes: Outcome[]): void {
    this.outcomes = outcomes;
  }

  gate(): () => void {
    let release!: () => void;
    this.gated = new Promise<void>((resolve) => {
      release = () => {
        this.gated = null;
        resolve();
      };
    });
    return release;
  }

  async load(): Promise<Catalog> {
    const index = this.loadCount++;
    if (this.gated) await this.gated;
    const outcome = this.outcomes[Math.min(index, this.outcomes.length - 1)];
    if (!outcome) throw new Error('InMemoryCatalogRepository: no outcome configured');
    if (outcome instanceof Error) throw outcome;
    return outcome;
  }
}

/**
 * Test double with the offline behaviour (open/check) for component tests of US-006 to US-008.
 * `open` returns the configured snapshot (or throws the error); `check` returns the queued
 * outcomes in order (the last one repeats; default 'unchanged'). `gateCheck()` holds a check back.
 */
export class InMemorySyncingCatalogRepository implements CatalogRepository {
  openCount = 0;
  checkCount = 0;
  private checkOutcomes: CheckOutcome[] = [];
  private checkGate: Promise<void> | null = null;

  constructor(private opened: CatalogSnapshot | Error) {}

  setOpened(opened: CatalogSnapshot | Error): void {
    this.opened = opened;
  }

  setCheckOutcomes(...outcomes: CheckOutcome[]): void {
    this.checkOutcomes = outcomes;
  }

  gateCheck(): () => void {
    let release!: () => void;
    this.checkGate = new Promise<void>((resolve) => {
      release = () => {
        this.checkGate = null;
        resolve();
      };
    });
    return release;
  }

  async open(): Promise<CatalogSnapshot> {
    this.openCount++;
    if (this.opened instanceof Error) throw this.opened;
    return this.opened;
  }

  async load(): Promise<Catalog> {
    return (await this.open()).catalog;
  }

  async check(): Promise<CheckOutcome> {
    const index = this.checkCount++;
    if (this.checkGate) await this.checkGate;
    return (
      this.checkOutcomes[Math.min(index, this.checkOutcomes.length - 1)] ?? { kind: 'unchanged' }
    );
  }
}

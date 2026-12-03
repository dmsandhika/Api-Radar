import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import type {
  EndpointStats,
  RadarRequest,
  RadarRequestType,
  RadarStats,
} from '@dmsandhika/api-radar';
import { filterRequests } from './filter';
import { endpointOf, formatDuration, formatTimestamp, successRate, typeLabel } from './format';
import type { RadarDashboardSource } from './types';

export type RadarDashboardTheme = 'light' | 'dark';

const EMPTY_STATS: RadarStats = {
  total: 0,
  success: 0,
  httpError: 0,
  networkError: 0,
  aborted: 0,
  slow: 0,
  duplicates: 0,
  averageDuration: 0,
  p50: 0,
  p95: 0,
  p99: 0,
};

const REQUEST_TYPES: Array<RadarRequestType | 'all'> = [
  'all',
  'success',
  'http-error',
  'network-error',
  'aborted',
];

export const RADAR_DASHBOARD_TAG = 'radar-dashboard';

export class ApiRadarDashboard extends LitElement {
  static properties = {
    radar: { attribute: false },
  };

  static styles = css`
    :host {
      display: block;
      color-scheme: light;
      --paper: #e9edf0;
      --surface: #f7f9f9;
      --ink: #17242b;
      --muted: #586a70;
      --rule: #c9d4d7;
      --rule-strong: #9fb0b4;
      --cobalt: #2457d6;
      --amber: #c77718;
      --green: #22735a;
      --red: #b23a3a;
      --tint: rgb(36 87 214 / 6%);
      --font-ui: 'Avenir Next', Avenir, 'Segoe UI', sans-serif;
      --font-display: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;
      --font-mono: 'SFMono-Regular', Menlo, Consolas, 'Liberation Mono', monospace;
      font: 14px/1.5 var(--font-ui);
      color: var(--ink);
      background: var(--paper);
      padding: 26px 28px 40px;
      min-height: 100%;
      box-sizing: border-box;
      border-top: 3px solid var(--cobalt);
    }

    :host([data-theme='dark']) {
      color-scheme: dark;
      --paper: #0d1519;
      --surface: #111d22;
      --ink: #dde7e9;
      --muted: #8ca0a5;
      --rule: #25363c;
      --rule-strong: #3d5359;
      --cobalt: #7fa0ff;
      --amber: #e0a052;
      --green: #68c9a7;
      --red: #e07a7a;
      --tint: rgb(127 160 255 / 10%);
    }

    * {
      box-sizing: border-box;
    }

    h1,
    h2,
    h3,
    p {
      margin: 0;
    }

    button {
      font: 12px/1 var(--font-ui);
      color: var(--ink);
      background: transparent;
      border: 1px solid var(--rule-strong);
      border-radius: 4px;
      padding: 7px 10px;
      cursor: pointer;
      transition:
        border-color 120ms ease,
        color 120ms ease,
        background 120ms ease;
    }

    button:hover {
      border-color: var(--cobalt);
      color: var(--cobalt);
    }

    button:focus-visible,
    input:focus-visible,
    select:focus-visible,
    tr[tabindex]:focus-visible {
      outline: 2px solid var(--cobalt);
      outline-offset: 2px;
    }

    .frame {
      max-width: 1420px;
      margin: 0 auto;
    }

    .masthead {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 20px;
      flex-wrap: wrap;
      padding-bottom: 18px;
    }

    .identity {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .mark {
      position: relative;
      width: 38px;
      height: 38px;
      flex: none;
      border: 1px solid var(--rule-strong);
      border-radius: 50%;
    }

    .mark::before,
    .mark::after {
      content: '';
      position: absolute;
      border: 1px solid var(--rule);
      border-radius: 50%;
    }

    .mark::before {
      inset: 8px;
    }

    .mark::after {
      inset: 15px;
    }

    .mark i {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 1px;
      height: 17px;
      background: var(--cobalt);
      transform-origin: top center;
      transform: rotate(38deg);
    }

    .identity h1 {
      font: 400 28px/1 var(--font-display);
      letter-spacing: -0.02em;
    }

    .identity p {
      margin-top: 3px;
      color: var(--muted);
      font-size: 12px;
    }

    .masthead-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .state {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      margin-right: 4px;
      font-size: 12px;
      color: var(--muted);
      white-space: nowrap;
    }

    .state i {
      width: 7px;
      height: 7px;
      background: var(--rule-strong);
      border-radius: 1px;
    }

    .state.live {
      color: var(--green);
    }

    .state.live i {
      background: var(--green);
    }

    .instrument {
      display: grid;
      grid-template-columns: 190px minmax(0, 1fr);
      gap: 28px;
      padding: 20px 0 18px;
      border-top: 1px solid var(--rule);
      border-bottom: 1px solid var(--rule);
    }

    .readout-label {
      color: var(--muted);
      font-size: 12px;
    }

    .readout-value {
      margin: 2px 0 6px;
      font: 500 58px/1 var(--font-mono);
      letter-spacing: -0.06em;
      font-variant-numeric: tabular-nums;
    }

    .readout-note {
      max-width: 30ch;
      color: var(--muted);
      font-size: 12px;
      line-height: 1.45;
    }

    .section-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 12px;
    }

    .section-head h2 {
      font: 400 20px/1.1 var(--font-display);
      letter-spacing: -0.01em;
    }

    .section-head p {
      color: var(--muted);
      font-size: 11px;
    }

    .trace-block {
      min-width: 0;
    }

    .trace-shell {
      display: grid;
      gap: 6px;
    }

    .trace {
      position: relative;
      display: flex;
      align-items: flex-end;
      gap: 2px;
      height: 104px;
      padding-top: 10px;
      border-bottom: 1px solid var(--rule-strong);
    }

    .trace-bar {
      flex: 1 1 0;
      min-width: 2px;
      max-width: 14px;
      background: var(--green);
      border-radius: 1px 1px 0 0;
      opacity: 0.9;
    }

    .trace-bar.success {
      background: var(--green);
    }

    .trace-bar.http-error {
      background: var(--amber);
    }

    .trace-bar.network-error {
      background: var(--red);
    }

    .trace-bar.aborted {
      background: var(--cobalt);
    }

    .trace-bar:hover {
      opacity: 1;
      box-shadow: 0 0 0 1px var(--ink);
    }

    .trace-threshold {
      position: absolute;
      left: 0;
      right: 0;
      height: 1px;
      background: var(--amber);
      opacity: 0.65;
    }

    .trace-threshold span {
      position: absolute;
      right: 0;
      top: -15px;
      color: var(--amber);
      font-size: 10px;
      white-space: nowrap;
    }

    .trace-axis {
      display: flex;
      justify-content: space-between;
      color: var(--muted);
      font-size: 10px;
    }

    .trace-empty {
      display: grid;
      place-items: center;
      height: 104px;
      border: 1px dashed var(--rule-strong);
      color: var(--muted);
      font-size: 12px;
    }

    .metrics {
      grid-column: 1 / -1;
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 18px;
      margin: 4px 0 0;
      padding-top: 14px;
      border-top: 1px solid var(--rule);
    }

    .metrics div {
      min-width: 0;
    }

    .metrics dt {
      color: var(--muted);
      font-size: 11px;
    }

    .metrics dd {
      margin: 2px 0 1px;
      font: 500 17px/1.25 var(--font-mono);
      letter-spacing: -0.03em;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .metrics small {
      display: block;
      color: var(--muted);
      font-size: 10px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .latency-block {
      padding: 18px 0 20px;
      border-bottom: 1px solid var(--rule);
    }

    .ruler {
      display: grid;
      gap: 8px;
    }

    .ruler-track {
      position: relative;
      height: 2px;
      margin: 10px 6px 2px;
      background: var(--rule);
    }

    .ruler-mark {
      position: absolute;
      top: 50%;
      width: 9px;
      height: 9px;
      border-radius: 50%;
      transform: translate(-50%, -50%);
      border: 2px solid var(--paper);
      background: var(--cobalt);
    }

    .ruler-mark.p95 {
      background: var(--amber);
    }

    .ruler-mark.p99 {
      background: var(--ink);
    }

    .ruler-scale {
      display: flex;
      justify-content: space-between;
      color: var(--muted);
      font-size: 10px;
    }

    .ruler-legend {
      display: flex;
      gap: 20px;
      flex-wrap: wrap;
      font-size: 11px;
      color: var(--muted);
    }

    .ruler-legend span {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .ruler-legend i {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--cobalt);
    }

    .ruler-legend i.p95 {
      background: var(--amber);
    }

    .ruler-legend i.p99 {
      background: var(--ink);
    }

    .ruler-legend b {
      color: var(--ink);
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 500;
    }

    .controls {
      display: flex;
      align-items: flex-end;
      gap: 14px;
      flex-wrap: wrap;
      padding: 14px 0;
      border-bottom: 1px solid var(--rule);
    }

    .control {
      display: grid;
      gap: 4px;
    }

    .control > span {
      color: var(--muted);
      font-size: 10px;
    }

    input[type='search'],
    select {
      font: 12px/1.2 var(--font-ui);
      color: var(--ink);
      background: var(--surface);
      border: 1px solid var(--rule-strong);
      border-radius: 4px;
      padding: 7px 8px;
      min-height: 32px;
    }

    input[type='search'] {
      width: 260px;
      max-width: 100%;
    }

    .control.grow {
      flex: 1 1 260px;
    }

    .control.grow input {
      width: 100%;
    }

    .check {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 32px;
      color: var(--muted);
      font-size: 12px;
      white-space: nowrap;
    }

    .check input {
      accent-color: var(--cobalt);
    }

    .result-count {
      margin-left: auto;
      color: var(--muted);
      font: 11px/1 var(--font-mono);
      white-space: nowrap;
    }

    .workspace {
      display: grid;
      grid-template-columns: minmax(0, 1.65fr) minmax(320px, 1fr);
      border-bottom: 1px solid var(--rule);
    }

    .stream {
      min-width: 0;
      padding: 18px 22px 18px 0;
    }

    .detail-panel {
      min-width: 0;
      padding: 18px 0 18px 22px;
      border-left: 1px solid var(--rule);
    }

    .table-wrap {
      overflow: auto;
      max-height: 560px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }

    th {
      position: sticky;
      top: 0;
      z-index: 1;
      padding: 7px 9px;
      text-align: left;
      color: var(--muted);
      background: var(--paper);
      border-bottom: 1px solid var(--rule-strong);
      font-size: 10px;
      font-weight: 600;
      white-space: nowrap;
    }

    td {
      padding: 8px 9px;
      border-bottom: 1px solid var(--rule);
      vertical-align: top;
    }

    .request-row {
      cursor: pointer;
      transition: background 100ms ease;
    }

    .request-row:hover,
    .request-row:focus-visible {
      background: var(--tint);
    }

    .request-row.selected {
      background: var(--tint);
      box-shadow: inset 2px 0 0 var(--cobalt);
    }

    .mono {
      font-family: var(--font-mono);
      font-size: 11px;
    }

    .muted {
      color: var(--muted);
    }

    .nowrap {
      white-space: nowrap;
    }

    .method {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      color: var(--cobalt);
      letter-spacing: 0.02em;
    }

    .status {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-family: var(--font-mono);
      font-size: 11px;
      white-space: nowrap;
    }

    .status i {
      width: 6px;
      height: 6px;
      background: var(--rule-strong);
      border-radius: 1px;
    }

    .status.success i {
      background: var(--green);
    }

    .status.http-error i {
      background: var(--amber);
    }

    .status.network-error i {
      background: var(--red);
    }

    .status.aborted i {
      background: var(--cobalt);
    }

    .note {
      display: inline-block;
      margin: 0 4px 2px 0;
      padding: 1px 5px;
      border: 1px solid var(--amber);
      border-radius: 3px;
      color: var(--amber);
      font-size: 9px;
      line-height: 1.5;
      white-space: nowrap;
    }

    .note.dup {
      border-color: var(--cobalt);
      color: var(--cobalt);
    }

    .empty {
      padding: 26px 8px;
      color: var(--muted);
      font-size: 12px;
      text-align: left;
    }

    .detail-head h2 {
      display: flex;
      align-items: baseline;
      gap: 8px;
      flex-wrap: wrap;
      font: 400 19px/1.2 var(--font-display);
    }

    .detail-head .url {
      margin-top: 4px;
      color: var(--muted);
      font: 11px/1.45 var(--font-mono);
      word-break: break-all;
    }

    .facts {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0;
      margin: 14px 0 16px;
      border-top: 1px solid var(--rule);
    }

    .fact {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      padding: 6px 0;
      border-bottom: 1px solid var(--rule);
    }

    .fact:nth-child(odd) {
      padding-right: 12px;
    }

    .fact:nth-child(even) {
      padding-left: 12px;
      border-left: 1px solid var(--rule);
    }

    .fact span {
      color: var(--muted);
      font-size: 10px;
    }

    .fact b {
      font: 500 11px/1.4 var(--font-mono);
      text-align: right;
    }

    .inspector-section,
    .body-section {
      margin-top: 14px;
    }

    .inspector-section h3,
    .body-section h3 {
      margin-bottom: 6px;
      color: var(--muted);
      font-size: 11px;
      font-weight: 600;
    }

    .headers {
      display: grid;
      gap: 0;
      border-top: 1px solid var(--rule);
    }

    .headers div {
      display: grid;
      grid-template-columns: minmax(86px, 36%) 1fr;
      gap: 8px;
      padding: 5px 0;
      border-bottom: 1px solid var(--rule);
    }

    .headers dt {
      color: var(--muted);
      font-size: 10px;
    }

    .headers dd {
      margin: 0;
      font-family: var(--font-mono);
      font-size: 10px;
      word-break: break-all;
    }

    .body {
      margin: 0;
      padding: 8px;
      max-height: 160px;
      overflow: auto;
      background: var(--surface);
      border: 1px solid var(--rule);
      border-radius: 3px;
      font: 10px/1.5 var(--font-mono);
      white-space: pre-wrap;
      word-break: break-word;
    }

    .endpoints {
      padding-top: 18px;
    }

    @media (max-width: 980px) {
      .instrument {
        grid-template-columns: 1fr;
        gap: 20px;
      }

      .metrics {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .workspace {
        grid-template-columns: 1fr;
      }

      .stream {
        padding-right: 0;
      }

      .detail-panel {
        padding-left: 0;
        border-left: 0;
        border-top: 1px solid var(--rule);
      }
    }

    @media (max-width: 620px) {
      :host {
        padding: 18px 16px 28px;
      }

      .metrics {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .facts {
        grid-template-columns: 1fr;
      }

      .fact:nth-child(odd),
      .fact:nth-child(even) {
        padding: 6px 0;
        border-left: 0;
      }

      .result-count {
        margin-left: 0;
        width: 100%;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      * {
        transition: none !important;
      }
    }
  `;

  declare radar: RadarDashboardSource | undefined;

  private requests: RadarRequest[] = [];
  private stats: RadarStats = EMPTY_STATS;
  private endpoints: EndpointStats[] = [];
  private selectedId: string | null = null;
  private search = '';
  private typeFilter: RadarRequestType | 'all' = 'all';
  private slowOnly = false;
  private duplicatesOnly = false;
  private theme: RadarDashboardTheme = 'light';
  private source: RadarDashboardSource | undefined;
  private unsubscribe: (() => void) | undefined;

  connectedCallback(): void {
    super.connectedCallback();
    const attribute = this.getAttribute('data-theme');
    if (attribute === 'light' || attribute === 'dark') {
      this.theme = attribute;
    } else {
      this.theme = this.prefersDark() ? 'dark' : 'light';
    }
    this.setAttribute('data-theme', this.theme);
    this.subscribe();
    this.requestUpdate();
  }

  disconnectedCallback(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.source = undefined;
    super.disconnectedCallback();
  }

  protected willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('radar')) {
      this.subscribe();
    }
  }

  setTheme(theme: RadarDashboardTheme): void {
    this.theme = theme;
    this.setAttribute('data-theme', theme);
    this.requestUpdate();
  }

  private prefersDark(): boolean {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  }

  private subscribe(): void {
    if (this.radar === this.source && this.unsubscribe) {
      return;
    }
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.source = this.radar;
    if (!this.radar) {
      this.requests = [];
      this.stats = EMPTY_STATS;
      this.endpoints = [];
      return;
    }

    this.unsubscribe = this.radar.on('request', () => this.refresh());
    this.load();
  }

  private load(): void {
    if (!this.radar) {
      return;
    }

    this.requests = this.radar.getRequests();
    this.stats = this.radar.getStats();
    this.endpoints = this.radar.getEndpointStats();

    if (this.selectedId && !this.requests.some((request) => request.id === this.selectedId)) {
      this.selectedId = null;
    }
    if (!this.selectedId && this.requests.length > 0) {
      this.selectedId = this.requests[this.requests.length - 1]!.id;
    }
  }

  private refresh = (): void => {
    this.load();
    this.requestUpdate();
  };

  private toggleTheme = (): void => {
    this.setTheme(this.theme === 'dark' ? 'light' : 'dark');
  };

  private clear = (): void => {
    this.radar?.clear();
    this.selectedId = null;
    this.refresh();
  };

  private resetFilters = (): void => {
    this.search = '';
    this.typeFilter = 'all';
    this.slowOnly = false;
    this.duplicatesOnly = false;
    this.requestUpdate();
  };

  private onSearch = (event: Event): void => {
    this.search = (event.target as HTMLInputElement).value;
    this.requestUpdate();
  };

  private onType = (event: Event): void => {
    this.typeFilter = (event.target as HTMLSelectElement).value as RadarRequestType | 'all';
    this.requestUpdate();
  };

  private onSlow = (event: Event): void => {
    this.slowOnly = (event.target as HTMLInputElement).checked;
    this.requestUpdate();
  };

  private onDuplicates = (event: Event): void => {
    this.duplicatesOnly = (event.target as HTMLInputElement).checked;
    this.requestUpdate();
  };

  private select = (id: string): void => {
    this.selectedId = id;
    this.requestUpdate();
  };

  private onRowKey = (event: KeyboardEvent, id: string): void => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.select(id);
    }
  };

  private threshold(): number {
    return this.radar?.config.detection.slowRequestThreshold ?? 0;
  }

  private visibleRequests(): RadarRequest[] {
    return filterRequests(this.requests, {
      search: this.search,
      type: this.typeFilter,
      slowOnly: this.slowOnly,
      duplicatesOnly: this.duplicatesOnly,
    });
  }

  render(): TemplateResult {
    const running = this.radar?.running ?? false;
    const visible = this.visibleRequests();
    const displayed = [...visible].reverse();

    return html`
      <div class="frame">
        <header class="masthead">
          <div class="identity">
            <span class="mark" aria-hidden="true"><i></i></span>
            <div>
              <h1>API Radar</h1>
              <p>HTTP observability in the runtime.</p>
            </div>
          </div>
          <div class="masthead-actions">
            <span class="state ${running ? 'live' : ''}"
              ><i></i>${running ? 'Capturing' : 'Stopped'}</span
            >
            <button @click=${this.refresh}>Refresh</button>
            <button @click=${this.clear}>Clear history</button>
            <button @click=${this.toggleTheme}>
              ${this.theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
            </button>
          </div>
        </header>

        <section class="instrument" aria-label="Overview">
          <div class="readout">
            <p class="readout-label">Requests observed</p>
            <p class="readout-value">${this.stats.total}</p>
            <p class="readout-note">${this.readoutNote()}</p>
          </div>
          <div class="trace-block">
            <div class="section-head">
              <h2>Duration trace</h2>
              <p>
                Last ${Math.min(60, this.stats.total)} terminal requests, scaled to the slow
                threshold.
              </p>
            </div>
            ${this.renderTrace()}
          </div>
          ${this.renderMetrics()}
        </section>

        ${this.renderRuler()}

        <section class="controls" aria-label="Filters">
          <label class="control grow">
            <span>Filter requests</span>
            <input
              type="search"
              placeholder="method, URL, or status"
              .value=${this.search}
              @input=${this.onSearch}
            />
          </label>
          <label class="control">
            <span>Type</span>
            <select .value=${this.typeFilter} @change=${this.onType}>
              ${REQUEST_TYPES.map(
                (type) =>
                  html`<option value=${type}>
                    ${type === 'all' ? 'All types' : typeLabel(type)}
                  </option>`,
              )}
            </select>
          </label>
          <label class="check">
            <input type="checkbox" .checked=${this.slowOnly} @change=${this.onSlow} />
            Slow only
          </label>
          <label class="check">
            <input type="checkbox" .checked=${this.duplicatesOnly} @change=${this.onDuplicates} />
            Duplicates only
          </label>
          <button @click=${this.resetFilters}>Reset filters</button>
          <span class="result-count">${visible.length} of ${this.requests.length} shown</span>
        </section>

        <div class="workspace">
          <section class="stream" aria-label="Request stream">
            <div class="section-head">
              <h2>Request stream</h2>
              <p>Newest first. Select a row to inspect it.</p>
            </div>
            ${this.renderTable(displayed)}
          </section>

          <aside class="detail-panel" aria-label="Request detail">${this.renderDetail()}</aside>
        </div>

        ${this.renderEndpoints()}
      </div>
    `;
  }

  private readoutNote(): string {
    if (this.stats.total === 0) {
      return 'Start the radar, then exercise the app. The first request will appear here.';
    }
    const endpoints = this.endpoints.length;
    return `${this.stats.success} completed cleanly across ${endpoints} endpoint${
      endpoints === 1 ? '' : 's'
    }.`;
  }

  private renderTrace(): TemplateResult {
    const recent = this.requests.slice(-60);
    if (recent.length === 0) {
      return html`<div class="trace-empty">
        The duration trace appears after the first request.
      </div>`;
    }

    const threshold = this.threshold();
    const max = Math.max(...recent.map((request) => request.duration), threshold, 1);
    const thresholdPct = Math.min(100, (threshold / max) * 100);

    return html`<div class="trace-shell">
      <div class="trace" role="img" aria-label="Durations of the last ${recent.length} requests">
        ${
          threshold > 0
            ? html`<span class="trace-threshold" style="bottom:${thresholdPct}%"
                ><span>slow threshold</span></span
              >`
            : nothing
        }
        ${recent.map(
          (request) =>
            html`<span
              class="trace-bar ${request.type}"
              style="height:${Math.max(2, (request.duration / max) * 100)}%"
              title="${request.method} ${endpointOf(request.url)} — ${formatDuration(request.duration)}"
            ></span>`,
        )}
      </div>
      <div class="trace-axis"><span>older</span><span>now</span></div>
    </div>`;
  }

  private renderMetrics(): TemplateResult {
    const stats = this.stats;
    const items = [
      {
        label: 'Success',
        value: `${Math.round(successRate(stats.success, stats.total) * 100)}%`,
        note: `${stats.success} requests`,
      },
      {
        label: 'Errors',
        value: String(stats.httpError + stats.networkError),
        note: `${stats.httpError} HTTP, ${stats.networkError} network`,
      },
      {
        label: 'Slow',
        value: String(stats.slow),
        note: `over ${formatDuration(this.threshold())}`,
      },
      { label: 'Duplicate', value: String(stats.duplicates), note: 'inside the window' },
      {
        label: 'Latency',
        value: `${formatDuration(stats.p50)} / ${formatDuration(stats.p95)} / ${formatDuration(stats.p99)}`,
        note: 'P50, P95, P99',
      },
    ];

    return html`<dl class="metrics">
      ${items.map(
        (item) =>
          html`<div>
            <dt>${item.label}</dt>
            <dd>${item.value}</dd>
            <small>${item.note}</small>
          </div>`,
      )}
    </dl>`;
  }

  private renderRuler(): TemplateResult {
    const stats = this.stats;
    if (stats.total === 0) {
      return html`<section class="latency-block" aria-label="Latency percentiles">
        <div class="section-head">
          <h2>Percentile ruler</h2>
          <p>Nearest-rank latency across stored history.</p>
        </div>
        <div class="empty">Latency percentiles appear after the first request.</div>
      </section>`;
    }

    const max = Math.max(stats.p99, 1);
    const position = (value: number) => Math.min(100, Math.max(0, (value / max) * 100));

    return html`<section class="latency-block" aria-label="Latency percentiles">
      <div class="section-head">
        <h2>Percentile ruler</h2>
        <p>Nearest-rank latency across stored history.</p>
      </div>
      <div class="ruler">
        <div class="ruler-track" aria-hidden="true">
          <span class="ruler-mark p50" style="left:${position(stats.p50)}%"></span>
          <span class="ruler-mark p95" style="left:${position(stats.p95)}%"></span>
          <span class="ruler-mark p99" style="left:${position(stats.p99)}%"></span>
        </div>
        <div class="ruler-scale"><span>0 ms</span><span>${formatDuration(max)}</span></div>
        <div class="ruler-legend">
          <span><i class="p50"></i>P50 <b>${formatDuration(stats.p50)}</b></span>
          <span><i class="p95"></i>P95 <b>${formatDuration(stats.p95)}</b></span>
          <span><i class="p99"></i>P99 <b>${formatDuration(stats.p99)}</b></span>
        </div>
      </div>
    </section>`;
  }

  private renderTable(displayed: RadarRequest[]): TemplateResult {
    if (displayed.length === 0) {
      return html`<div class="empty">
        No requests match these filters. Reset them to see the full stream.
      </div>`;
    }

    return html`<div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Time</th>
            <th>Method</th>
            <th>Path</th>
            <th>Status</th>
            <th>Duration</th>
            <th>Type</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          ${displayed.map(
            (request) => html`
              <tr
                class="request-row ${this.selectedId === request.id ? 'selected' : ''}"
                data-id=${request.id}
                tabindex="0"
                aria-selected=${this.selectedId === request.id}
                @click=${() => this.select(request.id)}
                @keydown=${(event: KeyboardEvent) => this.onRowKey(event, request.id)}
              >
                <td class="mono nowrap">${formatTimestamp(request.startedAt)}</td>
                <td><span class="method">${request.method}</span></td>
                <td class="mono">${endpointOf(request.url)}</td>
                <td>
                  <span class="status ${request.type}"><i></i>${request.status ?? '—'}</span>
                </td>
                <td class="mono nowrap">${formatDuration(request.duration)}</td>
                <td class="nowrap">${typeLabel(request.type)}</td>
                <td class="nowrap">
                  ${request.isSlow ? html`<span class="note">slow</span>` : nothing}
                  ${request.isDuplicate ? html`<span class="note dup">duplicate</span>` : nothing}
                </td>
              </tr>
            `,
          )}
        </tbody>
      </table>
    </div>`;
  }

  private renderDetail(): TemplateResult {
    const request = this.requests.find((item) => item.id === this.selectedId);
    if (!request) {
      return html`<div class="empty">
        Choose a row to inspect headers, timing, and optional bodies.
      </div>`;
    }

    return html`
      <div class="detail-head">
        <h2><span class="method">${request.method}</span> ${endpointOf(request.url)}</h2>
        <div class="url">${request.url}</div>
      </div>
      <div class="facts">
        <div class="fact"><span>Status</span><b>${request.status ?? '—'}</b></div>
        <div class="fact"><span>Type</span><b>${typeLabel(request.type)}</b></div>
        <div class="fact"><span>Duration</span><b>${formatDuration(request.duration)}</b></div>
        <div class="fact"><span>Started</span><b>${formatTimestamp(request.startedAt)}</b></div>
        <div class="fact"><span>Slow</span><b>${request.isSlow ? 'Yes' : 'No'}</b></div>
        <div class="fact"><span>Duplicate</span><b>${request.isDuplicate ? 'Yes' : 'No'}</b></div>
      </div>
      ${this.renderHeaders('Request headers', request.requestHeaders)}
      ${this.renderHeaders('Response headers', request.responseHeaders)}
      ${this.renderBody('Request body', request.requestBody)}
      ${this.renderBody('Response body', request.responseBody)}
    `;
  }

  private renderHeaders(
    title: string,
    headers: Record<string, string> | undefined,
  ): TemplateResult {
    const entries = headers ? Object.entries(headers) : [];
    return html`<section class="inspector-section">
      <h3>${title}</h3>
      ${
        entries.length === 0
          ? html`<p class="muted">None captured.</p>`
          : html`<dl class="headers">
              ${entries.map(
                ([name, value]) =>
                  html`<div>
                    <dt>${name}</dt>
                    <dd>${value}</dd>
                  </div>`,
              )}
            </dl>`
      }
    </section>`;
  }

  private renderBody(title: string, body: string | undefined): TemplateResult {
    return html`<section class="body-section">
      <h3>${title}</h3>
      ${
        body === undefined
          ? html`<p class="muted">Not captured. Bodies are opt-in and off by default.</p>`
          : html`<pre class="body">${body}</pre>`
      }
    </section>`;
  }

  private renderEndpoints(): TemplateResult {
    return html`<section class="endpoints" aria-label="Endpoint ledger">
      <div class="section-head">
        <h2>Endpoint ledger</h2>
        <p>Grouped by method and path. Query strings do not split groups.</p>
      </div>
      ${
        this.endpoints.length === 0
          ? html`<div class="empty">Endpoint totals appear after the first request.</div>`
          : html`<div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Path</th>
                    <th>Requests</th>
                    <th>Errors</th>
                    <th>Average</th>
                    <th>P95</th>
                  </tr>
                </thead>
                <tbody>
                  ${this.endpoints.map(
                    (endpoint) => html`
                      <tr>
                        <td><span class="method">${endpoint.method}</span></td>
                        <td class="mono">${endpoint.endpoint}</td>
                        <td>${endpoint.total}</td>
                        <td>${endpoint.errors}</td>
                        <td class="mono">${formatDuration(endpoint.averageDuration)}</td>
                        <td class="mono">${formatDuration(endpoint.p95)}</td>
                      </tr>
                    `,
                  )}
                </tbody>
              </table>
            </div>`
      }
    </section>`;
  }
}

export function defineRadarDashboard(tag = RADAR_DASHBOARD_TAG): void {
  if (typeof customElements === 'undefined' || customElements.get(tag)) {
    return;
  }

  // A constructor can only be registered once per registry; subclasses allow aliases.
  customElements.define(
    tag,
    tag === RADAR_DASHBOARD_TAG ? ApiRadarDashboard : class extends ApiRadarDashboard {},
  );
}

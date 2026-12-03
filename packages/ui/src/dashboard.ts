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
      color-scheme: dark;
      --bg: #070b14;
      --panel: #0e1627;
      --panel-2: #111d33;
      --text: #e7eefc;
      --muted: #8ea1c2;
      --border: #223252;
      --accent: #5eead4;
      --accent-2: #818cf8;
      --good: #34d399;
      --warn: #fbbf24;
      --bad: #f87171;
      --info: #60a5fa;
      --shadow: 0 20px 60px rgb(0 0 0 / 28%);
      font:
        14px/1.45 ui-sans-serif,
        system-ui,
        -apple-system,
        'Segoe UI',
        sans-serif;
      color: var(--text);
      background:
        radial-gradient(1200px 600px at 15% -10%, rgb(94 234 212 / 9%), transparent 60%),
        radial-gradient(900px 500px at 95% 0%, rgb(129 140 248 / 10%), transparent 55%), var(--bg);
      padding: 24px;
      min-height: 100%;
      box-sizing: border-box;
    }

    :host([data-theme='light']) {
      color-scheme: light;
      --bg: #f4f7fc;
      --panel: #ffffff;
      --panel-2: #eef3fb;
      --text: #0f172a;
      --muted: #5c6b85;
      --border: #d9e2f0;
      --accent: #0f766e;
      --accent-2: #4f46e5;
      --good: #047857;
      --warn: #b45309;
      --bad: #b91c1c;
      --info: #1d4ed8;
      --shadow: 0 18px 50px rgb(15 23 42 / 10%);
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

    .shell {
      max-width: 1440px;
      margin: 0 auto;
      display: grid;
      gap: 18px;
    }

    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo {
      width: 42px;
      height: 42px;
      display: grid;
      place-items: center;
      border-radius: 13px;
      background: linear-gradient(135deg, var(--accent), var(--accent-2));
      color: #04111b;
      font-size: 20px;
      font-weight: 800;
      box-shadow: 0 0 0 1px rgb(255 255 255 / 15%) inset;
    }

    .brand h1 {
      font-size: 20px;
      letter-spacing: -0.02em;
    }

    .brand p {
      color: var(--muted);
      font-size: 12px;
    }

    .actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    button {
      font: inherit;
      color: var(--text);
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 7px 11px;
      cursor: pointer;
      transition:
        border-color 120ms ease,
        background 120ms ease;
    }

    button:hover {
      border-color: var(--accent);
      background: var(--panel-2);
    }

    .live {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 7px 11px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--panel);
      color: var(--muted);
      font-size: 12px;
      font-weight: 600;
    }

    .live::before {
      content: '';
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--muted);
    }

    .live.on {
      color: var(--good);
    }

    .live.on::before {
      background: var(--good);
      box-shadow: 0 0 0 4px rgb(52 211 153 / 15%);
    }

    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 12px;
    }

    .card,
    .panel {
      background: linear-gradient(180deg, rgb(255 255 255 / 3%), transparent), var(--panel);
      border: 1px solid var(--border);
      border-radius: 16px;
      box-shadow: var(--shadow);
    }

    .card {
      padding: 14px 16px;
      display: grid;
      gap: 4px;
    }

    .card span {
      color: var(--muted);
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.09em;
      font-weight: 700;
    }

    .card strong {
      font-size: 24px;
      letter-spacing: -0.03em;
    }

    .card small {
      color: var(--muted);
      font-size: 11px;
    }

    .panel {
      padding: 16px;
    }

    .panel h2 {
      font-size: 14px;
      letter-spacing: 0.01em;
      margin-bottom: 12px;
    }

    .latency {
      display: grid;
      gap: 10px;
    }

    .latency-row {
      display: grid;
      grid-template-columns: 38px 1fr 78px;
      align-items: center;
      gap: 10px;
      font-size: 12px;
    }

    .latency-row b {
      text-align: right;
      font-variant-numeric: tabular-nums;
      font-weight: 600;
    }

    .track {
      height: 9px;
      border-radius: 999px;
      background: var(--panel-2);
      overflow: hidden;
    }

    .fill {
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, var(--accent), var(--accent-2));
    }

    .controls {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      padding: 12px;
      border: 1px solid var(--border);
      border-radius: 14px;
      background: var(--panel);
    }

    input[type='search'],
    select {
      font: inherit;
      color: var(--text);
      background: var(--panel-2);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 8px 10px;
      outline: none;
    }

    input[type='search'] {
      flex: 1 1 260px;
      min-width: 180px;
    }

    input[type='search']:focus,
    select:focus {
      border-color: var(--accent);
    }

    .check {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--muted);
      font-size: 12px;
      white-space: nowrap;
    }

    .count {
      margin-left: auto;
      color: var(--muted);
      font-size: 12px;
      font-variant-numeric: tabular-nums;
    }

    .workspace {
      display: grid;
      grid-template-columns: minmax(0, 1.7fr) minmax(320px, 1fr);
      gap: 14px;
      align-items: start;
    }

    @media (max-width: 980px) {
      .workspace {
        grid-template-columns: 1fr;
      }
    }

    .table-wrap {
      overflow: auto;
      max-height: 560px;
      border-radius: 12px;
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
      text-align: left;
      padding: 8px 10px;
      color: var(--muted);
      background: var(--panel);
      border-bottom: 1px solid var(--border);
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      white-space: nowrap;
    }

    td {
      padding: 9px 10px;
      border-bottom: 1px solid rgb(34 50 82 / 55%);
      vertical-align: top;
    }

    :host([data-theme='light']) td {
      border-bottom-color: rgb(217 226 240 / 80%);
    }

    .request-row {
      cursor: pointer;
    }

    .request-row:hover {
      background: var(--panel-2);
    }

    .request-row.selected {
      background: rgb(94 234 212 / 9%);
      box-shadow: inset 2px 0 0 var(--accent);
    }

    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
    }

    .muted {
      color: var(--muted);
    }

    .nowrap {
      white-space: nowrap;
    }

    .method {
      font-weight: 700;
      color: var(--accent-2);
      letter-spacing: 0.04em;
    }

    .pill,
    .flag {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.03em;
      white-space: nowrap;
    }

    .pill.success {
      color: var(--good);
      background: rgb(52 211 153 / 12%);
    }

    .pill.http-error {
      color: var(--bad);
      background: rgb(248 113 113 / 14%);
    }

    .pill.network-error {
      color: var(--warn);
      background: rgb(251 191 36 / 14%);
    }

    .pill.aborted {
      color: var(--info);
      background: rgb(96 165 250 / 14%);
    }

    .flag {
      margin-left: 4px;
      color: var(--warn);
      background: rgb(251 191 36 / 12%);
    }

    .flag.dup {
      color: var(--accent-2);
      background: rgb(129 140 248 / 14%);
    }

    .empty {
      padding: 28px 12px;
      text-align: center;
      color: var(--muted);
    }

    .inspector {
      display: grid;
      gap: 14px;
      max-height: 560px;
      overflow: auto;
    }

    .inspector-head .url {
      word-break: break-all;
      color: var(--muted);
      font-size: 11px;
      margin-top: 4px;
    }

    .inspector-head h2 {
      margin: 0;
      display: flex;
      gap: 8px;
      align-items: baseline;
      flex-wrap: wrap;
    }

    .facts {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      margin-top: 12px;
    }

    .fact {
      background: var(--panel-2);
      border-radius: 10px;
      padding: 8px 10px;
    }

    .fact span {
      display: block;
      color: var(--muted);
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.07em;
    }

    .fact b {
      font-size: 12px;
      font-variant-numeric: tabular-nums;
    }

    .inspector-section h3,
    .body-section h3 {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
      margin-bottom: 7px;
    }

    .headers {
      display: grid;
      gap: 1px;
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
    }

    .headers div {
      display: grid;
      grid-template-columns: minmax(90px, 38%) 1fr;
      gap: 8px;
      padding: 6px 8px;
      background: var(--panel-2);
    }

    .headers dt {
      color: var(--muted);
      font-size: 11px;
    }

    .headers dd {
      margin: 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      word-break: break-all;
    }

    .body {
      margin: 0;
      padding: 10px;
      background: var(--panel-2);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: auto;
      max-height: 160px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .endpoints table {
      font-size: 12px;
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
  private theme: RadarDashboardTheme = 'dark';
  private source: RadarDashboardSource | undefined;
  private unsubscribe: (() => void) | undefined;

  connectedCallback(): void {
    super.connectedCallback();
    const attribute = this.getAttribute('data-theme');
    if (attribute === 'light' || attribute === 'dark') {
      this.theme = attribute;
    } else {
      this.theme = this.prefersLight() ? 'light' : 'dark';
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

  private prefersLight(): boolean {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    try {
      return window.matchMedia('(prefers-color-scheme: light)').matches;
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
      <div class="shell">
        <header>
          <div class="brand">
            <span class="logo">R</span>
            <div>
              <h1>API Radar</h1>
              <p>See what your API is really doing.</p>
            </div>
          </div>
          <div class="actions">
            <span class="live ${running ? 'on' : ''}">${running ? 'Live' : 'Stopped'}</span>
            <button @click=${this.refresh}>Refresh</button>
            <button @click=${this.clear}>Clear</button>
            <button @click=${this.toggleTheme}>
              ${this.theme === 'dark' ? 'Light theme' : 'Dark theme'}
            </button>
          </div>
        </header>

        ${this.renderCards()}

        <section class="panel">
          <h2>Latency</h2>
          ${this.renderLatency()}
        </section>

        <section class="controls">
          <input
            type="search"
            placeholder="Search method, URL, status…"
            .value=${this.search}
            @input=${this.onSearch}
          />
          <select .value=${this.typeFilter} @change=${this.onType} aria-label="Request type">
            ${REQUEST_TYPES.map(
              (type) =>
                html`<option value=${type}>
                  ${type === 'all' ? 'All types' : typeLabel(type)}
                </option>`,
            )}
          </select>
          <label class="check">
            <input type="checkbox" .checked=${this.slowOnly} @change=${this.onSlow} />
            Slow only
          </label>
          <label class="check">
            <input type="checkbox" .checked=${this.duplicatesOnly} @change=${this.onDuplicates} />
            Duplicates only
          </label>
          <button @click=${this.resetFilters}>Reset filters</button>
          <span class="count">${visible.length} / ${this.requests.length} requests</span>
        </section>

        <div class="workspace">
          <section class="panel">
            <h2>Live requests</h2>
            ${
              displayed.length === 0
                ? html`<div class="empty">No requests match the current filters.</div>`
                : html`<div class="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Time</th>
                          <th>Method</th>
                          <th>Endpoint</th>
                          <th>Status</th>
                          <th>Duration</th>
                          <th>Type</th>
                          <th>Flags</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${displayed.map(
                          (request) => html`
                            <tr
                              class="request-row ${this.selectedId === request.id ? 'selected' : ''}"
                              data-id=${request.id}
                              @click=${() => this.select(request.id)}
                            >
                              <td class="mono nowrap">${formatTimestamp(request.startedAt)}</td>
                              <td><span class="method">${request.method}</span></td>
                              <td class="mono">${endpointOf(request.url)}</td>
                              <td>
                                <span class="pill ${request.type}">${request.status ?? '—'}</span>
                              </td>
                              <td class="nowrap">${formatDuration(request.duration)}</td>
                              <td class="nowrap">${typeLabel(request.type)}</td>
                              <td class="nowrap">
                                ${request.isSlow ? html`<span class="flag">slow</span>` : nothing}
                                ${
                                  request.isDuplicate
                                    ? html`<span class="flag dup">duplicate</span>`
                                    : nothing
                                }
                              </td>
                            </tr>
                          `,
                        )}
                      </tbody>
                    </table>
                  </div>`
            }
          </section>

          <aside class="panel inspector">${this.renderInspector()}</aside>
        </div>

        ${this.renderEndpoints()}
      </div>
    `;
  }

  private renderCards(): TemplateResult {
    const stats = this.stats;
    const cards = [
      { label: 'Requests', value: String(stats.total), hint: `${this.endpoints.length} endpoints` },
      {
        label: 'Success',
        value: `${Math.round(successRate(stats.success, stats.total) * 100)}%`,
        hint: `${stats.success} successful`,
      },
      {
        label: 'Errors',
        value: String(stats.httpError + stats.networkError),
        hint: `${stats.httpError} HTTP · ${stats.networkError} network`,
      },
      { label: 'Slow', value: String(stats.slow), hint: 'above threshold' },
      { label: 'Duplicates', value: String(stats.duplicates), hint: 'within window' },
      { label: 'P95', value: formatDuration(stats.p95), hint: 'bounded history' },
    ];

    return html`<section class="cards">
      ${cards.map(
        (card) => html`
          <article class="card">
            <span>${card.label}</span>
            <strong>${card.value}</strong>
            <small>${card.hint}</small>
          </article>
        `,
      )}
    </section>`;
  }

  private renderLatency(): TemplateResult {
    const max = Math.max(this.stats.p50, this.stats.p95, this.stats.p99, 1);
    const bars: Array<[string, number]> = [
      ['P50', this.stats.p50],
      ['P95', this.stats.p95],
      ['P99', this.stats.p99],
    ];

    return html`<div class="latency">
      ${bars.map(
        ([label, value]) => html`
          <div class="latency-row">
            <span>${label}</span>
            <div class="track">
              <div class="fill" style="width:${Math.max(2, (value / max) * 100)}%"></div>
            </div>
            <b>${formatDuration(value)}</b>
          </div>
        `,
      )}
    </div>`;
  }

  private renderInspector(): TemplateResult {
    const request = this.requests.find((item) => item.id === this.selectedId);
    if (!request) {
      return html`<div class="empty">Select a request to inspect it.</div>`;
    }

    return html`
      <div class="inspector-head">
        <h2><span class="method">${request.method}</span> ${endpointOf(request.url)}</h2>
        <div class="url">${request.url}</div>
        <div class="facts">
          <div class="fact">
            <span>Status</span>
            <b>${request.status ?? '—'}</b>
          </div>
          <div class="fact">
            <span>Type</span>
            <b>${typeLabel(request.type)}</b>
          </div>
          <div class="fact">
            <span>Duration</span>
            <b>${formatDuration(request.duration)}</b>
          </div>
          <div class="fact">
            <span>Started</span>
            <b>${formatTimestamp(request.startedAt)}</b>
          </div>
          <div class="fact">
            <span>Slow</span>
            <b>${request.isSlow ? 'Yes' : 'No'}</b>
          </div>
          <div class="fact">
            <span>Duplicate</span>
            <b>${request.isDuplicate ? 'Yes' : 'No'}</b>
          </div>
        </div>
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
          ? html`<p class="muted">Not captured (privacy default).</p>`
          : html`<pre class="body">${body}</pre>`
      }
    </section>`;
  }

  private renderEndpoints(): TemplateResult {
    return html`<section class="panel endpoints">
      <h2>Endpoints</h2>
      ${
        this.endpoints.length === 0
          ? html`<div class="empty">No endpoint data yet.</div>`
          : html`<div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Endpoint</th>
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
                        <td>${formatDuration(endpoint.averageDuration)}</td>
                        <td>${formatDuration(endpoint.p95)}</td>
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

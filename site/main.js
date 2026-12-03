const sampleRequests = [
  {
    method: 'GET',
    url: '/api/items?page=1',
    status: 200,
    type: 'success',
    duration: 24,
    startedAt: '14:32:18.041',
    slow: false,
    duplicate: false,
    headers: { accept: 'application/json' },
  },
  {
    method: 'POST',
    url: '/api/orders',
    status: 500,
    type: 'error',
    duration: 312,
    startedAt: '14:32:16.884',
    slow: false,
    duplicate: false,
    headers: { accept: 'application/json', 'content-type': 'application/json' },
  },
  {
    method: 'GET',
    url: '/api/search?q=radar',
    status: 200,
    type: 'slow',
    duration: 1180,
    startedAt: '14:32:15.207',
    slow: true,
    duplicate: false,
    headers: { accept: 'application/json' },
  },
  {
    method: 'GET',
    url: '/api/items?page=1',
    status: 200,
    type: 'success',
    duration: 22,
    startedAt: '14:32:13.902',
    slow: false,
    duplicate: true,
    headers: { accept: 'application/json' },
  },
  {
    method: 'POST',
    url: '/api/session',
    status: 401,
    type: 'error',
    duration: 89,
    startedAt: '14:32:12.516',
    slow: false,
    duplicate: false,
    headers: { accept: 'application/json', 'content-type': 'application/json' },
  },
  {
    method: 'PATCH',
    url: '/api/settings',
    status: 204,
    type: 'success',
    duration: 36,
    startedAt: '14:32:10.331',
    slow: false,
    duplicate: false,
    headers: { accept: 'application/json', 'content-type': 'application/json' },
  },
  {
    method: 'GET',
    url: '/api/feed',
    status: 200,
    type: 'slow',
    duration: 610,
    startedAt: '14:32:08.774',
    slow: true,
    duplicate: false,
    headers: { accept: 'application/json' },
  },
  {
    method: 'GET',
    url: '/api/profile',
    status: 200,
    type: 'success',
    duration: 41,
    startedAt: '14:32:07.142',
    slow: false,
    duplicate: false,
    headers: { accept: 'application/json' },
  },
];

const rows = document.querySelector('#sample-rows');
const detail = document.querySelector('#sample-detail');
const filterButtons = [...document.querySelectorAll('[data-filter]')];
let selectedIndex = 0;
let activeFilter = 'all';

const endpointOf = (url) => {
  try {
    return new URL(url, 'http://localhost').pathname;
  } catch {
    return url.split(/[?#]/, 1)[0] || '/';
  }
};

const visibleRequests = () => {
  if (activeFilter === 'error') return sampleRequests.filter((request) => request.type === 'error');
  if (activeFilter === 'slow') return sampleRequests.filter((request) => request.slow);
  return sampleRequests;
};

const typeLabel = (type) =>
  ({ success: 'Success', error: 'HTTP error', slow: 'Slow request' })[type] ?? type;

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

function renderDetail() {
  const request = sampleRequests[selectedIndex] ?? sampleRequests[0];
  detail.replaceChildren();

  const url = el('p', 'detail-url', `${request.method} ${request.url}`);
  detail.append(url);

  const facts = [
    ['Status', String(request.status)],
    ['Type', typeLabel(request.type)],
    ['Duration', `${request.duration} ms`],
    ['Started', request.startedAt],
    ['Slow', request.slow ? 'Yes' : 'No'],
    ['Duplicate', request.duplicate ? 'Yes' : 'No'],
  ];

  const factList = el('div');
  for (const [label, value] of facts) {
    const row = el('div', 'detail-row');
    row.append(el('span', '', label), el('b', '', value));
    factList.append(row);
  }
  detail.append(factList);

  const headersSection = el('section', 'detail-section');
  headersSection.append(el('h4', '', 'Request headers'));
  const headerList = el('dl', 'header-list');
  for (const [name, value] of Object.entries(request.headers)) {
    const row = el('div');
    row.append(el('dt', '', name), el('dd', '', value));
    headerList.append(row);
  }
  headersSection.append(headerList);
  detail.append(headersSection);

  const bodySection = el('section', 'detail-section');
  bodySection.append(el('h4', '', 'Bodies'));
  bodySection.append(
    el(
      'p',
      'detail-note',
      'Not captured. Runtime interceptors never read request or response bodies.',
    ),
  );
  detail.append(bodySection);
}

function renderRows() {
  const visible = visibleRequests();
  rows.replaceChildren();

  for (const request of visible) {
    const index = sampleRequests.indexOf(request);
    const row = el('tr');
    row.tabIndex = 0;
    row.dataset.index = String(index);
    row.classList.toggle('selected', index === selectedIndex);
    row.setAttribute('aria-selected', String(index === selectedIndex));

    const method = el('td');
    method.append(el('span', 'method', request.method));

    const path = el('td', 'mono', endpointOf(request.url));

    const status = el('td');
    const statusClass = request.type === 'error' ? 'error' : request.slow ? 'slow' : 'success';
    status.append(el('span', `status ${statusClass}`, String(request.status)));

    const time = el('td', 'time', `${request.duration} ms`);

    row.append(method, path, status, time);
    row.addEventListener('click', () => select(index));
    row.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        select(index);
      }
    });
    rows.append(row);
  }
}

function select(index) {
  selectedIndex = index;
  renderRows();
  renderDetail();
}

for (const button of filterButtons) {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    for (const item of filterButtons) {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    }
    const visible = visibleRequests();
    if (!visible.includes(sampleRequests[selectedIndex])) {
      selectedIndex = sampleRequests.indexOf(visible[0]);
    }
    renderRows();
    renderDetail();
  });
}

renderRows();
renderDetail();

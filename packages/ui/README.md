# @dmsandhika/api-radar-ui

Optional Lit dashboard for API Radar. It consumes the public Core API and does not instrument requests itself.

Install alongside `@dmsandhika/api-radar`:

```bash
npm install @dmsandhika/api-radar @dmsandhika/api-radar-ui
```

```html
<radar-dashboard></radar-dashboard>
```

```ts
import { createRadar } from '@dmsandhika/api-radar';
import '@dmsandhika/api-radar-ui';

const radar = createRadar();
const dashboard = document.querySelector('radar-dashboard') as HTMLElement & {
  radar: typeof radar;
};
dashboard.radar = radar;
radar.start();
```

The dashboard reads bounded in-memory history only. Bodies are not captured by runtime interceptors. Body previews can display data supplied to `record()` when Core's privacy options explicitly allow it.

Documentation and examples: [github.com/dmsandhika/Api-Radar](https://github.com/dmsandhika/Api-Radar).

MIT licensed.

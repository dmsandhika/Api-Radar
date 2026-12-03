import { createApp, onBeforeUnmount, onMounted, shallowRef } from 'vue';
import { createRadar } from '@dmsandhika/api-radar';

const radar = createRadar({ privacy: { redactQueryParams: ['token'] } });

createApp({
  setup() {
    // Radar records are immutable snapshots; shallowRef avoids deep proxying.
    const requests = shallowRef([]);
    let unsubscribe = () => {};

    onMounted(() => {
      unsubscribe = radar.on('request', () => {
        requests.value = radar.getRequests();
      });
      radar.start();
    });

    onBeforeUnmount(() => {
      unsubscribe();
      radar.stop();
    });

    async function request() {
      try {
        // This public endpoint may require network access; failures are recorded too.
        await fetch('https://jsonplaceholder.typicode.com/todos/1?token=demo');
      } catch (error) {
        console.error('Demo request failed:', error);
      }
    }

    return { requests, request };
  },
  template: `
    <main>
      <h1>API Radar + Vue</h1>
      <button @click="request">Make a request</button>
      <ul>
        <li v-for="item in requests" :key="item.id">
          {{ item.method }} {{ item.url }} — {{ item.status ?? item.type }}
        </li>
      </ul>
    </main>
  `,
}).mount('#app');

import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createRadar } from '@dmsandhika/api-radar';

// A single instance outside the component prevents duplicate patches on rerender.
const radar = createRadar({ privacy: { redactQueryParams: ['token'] } });

function App() {
  const [requests, setRequests] = useState(() => radar.getRequests());

  useEffect(() => {
    const unsubscribe = radar.on('request', () => setRequests(radar.getRequests()));
    radar.start();
    return () => {
      unsubscribe();
      radar.stop();
    };
  }, []);

  async function request() {
    try {
      // This public endpoint may require network access; failures are recorded too.
      await fetch('https://jsonplaceholder.typicode.com/todos/1?token=demo');
    } catch (error) {
      console.error('Demo request failed:', error);
    }
  }

  return (
    <main>
      <h1>API Radar + React</h1>
      <button onClick={request}>Make a request</button>
      <ul>
        {requests.map(({ id, method, url, status, type }) => (
          <li key={id}>
            {method} {url} — {status ?? type}
          </li>
        ))}
      </ul>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);

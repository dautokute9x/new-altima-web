import { createApp } from './app.js';

const env = process.env;
const app = createApp({
  one: null, // Task 2: createOneClient({ url: env.ONE_API_URL, key: env.PUBLIC_API_KEY })
  corpHost: env.CORP_HOST || 'altima-co.com',
  careerHost: env.CAREER_HOST || 'career.altima-co.com',
  trustProxy: env.TRUST_PROXY === '1',
});
const port = Number(env.PORT) || 4000;
app.listen(port, env.HOST || '127.0.0.1', () => console.log(`listening on ${env.HOST || '127.0.0.1'}:${port}`));

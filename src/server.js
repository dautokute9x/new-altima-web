import { createApp } from './app.js';
import { createOne } from './one.js';

const env = process.env;
const app = createApp({
  one: createOne({ baseUrl: env.ONE_API_URL, apiKey: env.PUBLIC_API_KEY }),
  corpHost: env.CORP_HOST || 'altima-co.com',
  careerHost: env.CAREER_HOST || 'career.altima-co.com',
  trustProxy: env.TRUST_PROXY === '1',
});
const port = Number(env.PORT) || 4000;
app.listen(port, env.HOST || '127.0.0.1', () => console.log(`listening on ${env.HOST || '127.0.0.1'}:${port}`));

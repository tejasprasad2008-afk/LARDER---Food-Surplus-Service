import app from './app.js';
import { config } from './config/env.js';

app.listen(config.port, () => {
  console.warn(`Server listening on http://localhost:${config.port}`);
});

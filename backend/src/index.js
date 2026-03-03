const express = require('express');
const app = express();
const PORT = process.env.PORT || 5001;
const NODE_ENV = process.env.NODE_ENV || 'development';

app.get('/', (req, res) => {
  res.json({
    project: 'test-jenkins-dew',
    env: NODE_ENV,
    message: 'Simple Jenkins multibranch + VPS deploy',
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', env: NODE_ENV });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server listening on port ${PORT} (NODE_ENV=${NODE_ENV})`);
});

const express = require('express');
const router = express.Router();

router.get('/dashboard', (req, res) => {
  res.json({ message: 'Health worker dashboard route placeholder' });
});

module.exports = router;

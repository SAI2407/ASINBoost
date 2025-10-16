const express = require('express');
const router = express.Router();
const { fetchProductByASIN } = require('../services/scraper');
const { optimizeWithAI } = require('../services/ai');
const { Optimization } = require('../models');

router.post('/', async (req, res) => {
  const { asin } = req.body;
  if (!asin) return res.status(400).json({ error: 'ASIN is required' });

  try {
    const original = await fetchProductByASIN(asin);
    const optimized = await optimizeWithAI(original);

    const record = await Optimization.create({ asin, original, optimized });

    res.json({ asin, original, optimized, id: record.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Failed to process ASIN' });
  }
});

module.exports = router;

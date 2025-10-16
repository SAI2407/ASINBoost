const express = require('express');
const router = express.Router();
const { Optimization } = require('../models');

router.get('/', async (req, res) => {
  const items = await Optimization.findAll({ order: [['createdAt', 'DESC']] });
  res.json(items);
});

router.get('/:asin', async (req, res) => {
  const { asin } = req.params;
  const items = await Optimization.findAll({ where: { asin }, order: [['createdAt', 'DESC']] });
  res.json(items);
});

module.exports = router;

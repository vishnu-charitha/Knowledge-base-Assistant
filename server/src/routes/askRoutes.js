const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { askQuestion } = require('../controllers/askController');

const router = express.Router();

router.use(authMiddleware);
router.post('/', askQuestion);

module.exports = router;

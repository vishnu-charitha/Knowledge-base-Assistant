const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const uploadMiddleware = require('../middleware/uploadMiddleware');
const {
  uploadDocument,
  listDocuments,
  getDocumentById,
  deleteDocument,
} = require('../controllers/documentController');

const router = express.Router();

router.use(authMiddleware);

router.post('/', uploadMiddleware, uploadDocument);
router.get('/', listDocuments);
router.get('/:id', getDocumentById);
router.delete('/:id', deleteDocument);

module.exports = router;

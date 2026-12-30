const path = require('path');
const mongoose = require('mongoose');
const Document = require('../models/Document');
const { extractTextFromFile, removeFileIfExists } = require('../services/documentService');

const uploadDocument = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded. Please attach a file.' });
  }

  if (req.file.size === 0) {
    await removeFileIfExists(req.file.path);
    return res.status(400).json({ message: 'Uploaded file is empty.' });
  }

  try {
    const ext = path.extname(req.file.originalname).toLowerCase().slice(1);
    let extractedText = '';

    try {
      extractedText = await extractTextFromFile(req.file.path, req.file.originalname);
    } catch (extractError) {
      await removeFileIfExists(req.file.path);
      return res.status(422).json({ message: 'Failed to extract text from the uploaded file.' });
    }

    const doc = await Document.create({
      name: req.file.filename,
      originalName: req.file.originalname,
      fileType: ext,
      fileSize: req.file.size,
      owner: req.user,
      filePath: req.file.path,
      extractedText,
    });

    return res.status(201).json({
      message: 'Document uploaded successfully',
      document: {
        id: doc._id,
        name: doc.name,
        originalName: doc.originalName,
        fileType: doc.fileType,
        fileSize: doc.fileSize,
        hasText: Boolean(doc.extractedText && doc.extractedText.trim().length > 0),
        createdAt: doc.createdAt,
      },
    });
  } catch (error) {
    await removeFileIfExists(req.file.path);
    console.error('Upload document error:', error.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

const ALLOWED_FILE_TYPES = new Set(['pdf', 'txt', 'md']);
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const listDocuments = async (req, res) => {
  try {
    const { search, fileType } = req.query;
    const filter = { owner: req.user };

    if (fileType && typeof fileType === 'string' && fileType.trim()) {
      const normalizedType = fileType.trim().toLowerCase();
      if (!ALLOWED_FILE_TYPES.has(normalizedType)) {
        return res
          .status(400)
          .json({ message: 'Invalid fileType filter. Allowed values: pdf, txt, md' });
      }
      filter.fileType = normalizedType;
    }

    if (search && typeof search === 'string' && search.trim()) {
      filter.originalName = new RegExp(escapeRegex(search.trim()), 'i');
    }

    const documents = await Document.find(filter)
      .select('-extractedText -filePath')
      .sort({ createdAt: -1 });

    return res.status(200).json({ documents });
  } catch (error) {
    console.error('List documents error:', error.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

const getDocumentById = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid document ID' });
  }

  try {
    const doc = await Document.findOne({ _id: req.params.id, owner: req.user });
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const previewText = doc.extractedText ? doc.extractedText.slice(0, 1000) : '';

    return res.status(200).json({
      document: {
        id: doc._id,
        name: doc.name,
        originalName: doc.originalName,
        fileType: doc.fileType,
        fileSize: doc.fileSize,
        previewText,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
      },
    });
  } catch (error) {
    console.error('Get document error:', error.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

const deleteDocument = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid document ID' });
  }

  try {
    const doc = await Document.findOneAndDelete({ _id: req.params.id, owner: req.user });
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    await removeFileIfExists(doc.filePath);

    return res.status(200).json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Delete document error:', error.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  uploadDocument,
  listDocuments,
  getDocumentById,
  deleteDocument,
};

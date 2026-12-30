const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Document = require('../models/Document');
const {
  extractTextFromBuffer,
  uploadBufferToGridFS,
  openGridFSDownloadStream,
  deleteGridFSFile,
} = require('../services/documentService');

const uploadDocument = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded. Please attach a file.' });
  }

  if (req.file.size === 0) {
    return res.status(400).json({ message: 'Uploaded file is empty.' });
  }

  let gridFsFileId = null;

  try {
    const ext = path.extname(req.file.originalname).toLowerCase();
    const fileType = ext.slice(1);
    const safeFilename = `${crypto.randomUUID()}${ext}`;

    let extractedText = '';
    try {
      extractedText = await extractTextFromBuffer(req.file.buffer, req.file.originalname);
    } catch {
      return res.status(422).json({ message: 'Failed to extract text from the uploaded file.' });
    }

    gridFsFileId = await uploadBufferToGridFS(req.file.buffer, safeFilename, {
      originalName: req.file.originalname,
      contentType: req.file.mimetype,
      owner: req.user,
    });

    const doc = await Document.create({
      name: safeFilename,
      originalName: req.file.originalname,
      fileType,
      fileSize: req.file.size,
      owner: req.user,
      gridFsFileId,
      extractedText,
      metadata: {
        mimeType: req.file.mimetype,
      },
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
    if (gridFsFileId) {
      await deleteGridFSFile(gridFsFileId);
    }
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
      .select('-extractedText')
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

const downloadDocument = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid document ID' });
  }

  try {
    const doc = await Document.findOne({ _id: req.params.id, owner: req.user });
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (!doc.gridFsFileId) {
      return res.status(404).json({ message: 'Stored file not found in GridFS' });
    }

    const result = await openGridFSDownloadStream(doc.gridFsFileId);
    if (!result) {
      return res.status(404).json({ message: 'Stored file not found in GridFS' });
    }

    const contentType =
      (doc.metadata && doc.metadata.mimeType) ||
      (doc.fileType === 'pdf' ? 'application/pdf' : 'text/plain; charset=utf-8');

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.originalName)}"`);

    result.stream.on('error', (err) => {
      console.error('GridFS stream error:', err.message);
      if (!res.headersSent) {
        res.status(500).json({ message: 'Error streaming file' });
      }
    });

    return result.stream.pipe(res);
  } catch (error) {
    console.error('Download document error:', error.message);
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

    await deleteGridFSFile(doc.gridFsFileId);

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
  downloadDocument,
  deleteDocument,
};

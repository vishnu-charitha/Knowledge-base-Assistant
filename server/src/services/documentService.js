const path = require('path');
const { Readable } = require('stream');
const mongoose = require('mongoose');
const { PDFParse } = require('pdf-parse');

const GRIDFS_BUCKET_NAME = 'documents';

const getGridFSBucket = () => {
  if (!mongoose.connection.db) {
    throw new Error('Database connection is not initialized');
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: GRIDFS_BUCKET_NAME,
  });
};

const extractTextFromBuffer = async (buffer, originalName) => {
  const ext = path.extname(originalName).toLowerCase();

  if (ext === '.txt' || ext === '.md') {
    return buffer.toString('utf8');
  }

  if (ext === '.pdf') {
    if (buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      throw new Error('Invalid PDF file signature');
    }
    const parser = new PDFParse({ data: buffer });
    try {
      const pdfData = await parser.getText();
      return pdfData.text || '';
    } finally {
      await parser.destroy();
    }
  }

  throw new Error('Unsupported file extension');
};

const uploadBufferToGridFS = (buffer, filename, metadata = {}) => {
  return new Promise((resolve, reject) => {
    const bucket = getGridFSBucket();
    const uploadStream = bucket.openUploadStream(filename, { metadata });
    const readable = Readable.from(buffer);

    uploadStream.on('finish', () => resolve(uploadStream.id));
    uploadStream.on('error', (err) => reject(err));
    readable.on('error', (err) => reject(err));

    readable.pipe(uploadStream);
  });
};

const openGridFSDownloadStream = async (fileId) => {
  const bucket = getGridFSBucket();
  const objectId = new mongoose.Types.ObjectId(fileId);
  const files = await bucket.find({ _id: objectId }).toArray();
  if (!files || files.length === 0) {
    return null;
  }
  return {
    stream: bucket.openDownloadStream(objectId),
    file: files[0],
  };
};

const deleteGridFSFile = async (fileId) => {
  if (!fileId) return;
  try {
    const bucket = getGridFSBucket();
    await bucket.delete(new mongoose.Types.ObjectId(fileId));
  } catch (err) {
    if (err.message && !err.message.includes('File not found')) {
      console.error('Error deleting GridFS file:', err.message);
    }
  }
};

module.exports = {
  extractTextFromBuffer,
  uploadBufferToGridFS,
  openGridFSDownloadStream,
  deleteGridFSFile,
};

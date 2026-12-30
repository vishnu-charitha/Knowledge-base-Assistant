const fs = require('fs').promises;
const path = require('path');
const { PDFParse } = require('pdf-parse');

const extractTextFromFile = async (filePath, originalName) => {
  const ext = path.extname(originalName).toLowerCase();

  if (ext === '.txt' || ext === '.md') {
    const text = await fs.readFile(filePath, 'utf8');
    return text;
  }

  if (ext === '.pdf') {
    const dataBuffer = await fs.readFile(filePath);
    if (dataBuffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      throw new Error('Invalid PDF file signature');
    }
    const parser = new PDFParse({ data: dataBuffer });
    try {
      const pdfData = await parser.getText();
      return pdfData.text || '';
    } finally {
      await parser.destroy();
    }
  }

  throw new Error('Unsupported file extension');
};

const removeFileIfExists = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error('Error deleting file:', err.message);
    }
  }
};

module.exports = { extractTextFromFile, removeFileIfExists };

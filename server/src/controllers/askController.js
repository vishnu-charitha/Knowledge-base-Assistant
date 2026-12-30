const mongoose = require('mongoose');
const Document = require('../models/Document');
const Conversation = require('../models/Conversation');
const { askAboutDocument } = require('../services/aiService');

const askQuestion = async (req, res) => {
  const { documentId, question } = req.body;

  if (!documentId || !mongoose.Types.ObjectId.isValid(documentId)) {
    return res.status(400).json({ message: 'Valid documentId is required' });
  }

  if (!question || typeof question !== 'string' || !question.trim()) {
    return res.status(400).json({ message: 'A non-empty question is required' });
  }

  try {
    const doc = await Document.findOne({ _id: documentId, owner: req.user });
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (!doc.extractedText || !doc.extractedText.trim()) {
      return res.status(400).json({ message: 'Document has no extractable text to answer from' });
    }

    const trimmedQuestion = question.trim();
    const answer = await askAboutDocument(doc.extractedText, trimmedQuestion);

    const conversation = await Conversation.create({
      user: req.user,
      document: doc._id,
      question: trimmedQuestion,
      response: answer,
    });

    return res.status(200).json({
      answer,
      conversationId: conversation._id,
    });
  } catch (error) {
    console.error('Ask question error:', error.message);
    const statusCode = error.statusCode || 502;
    return res.status(statusCode).json({
      message: statusCode === 500 ? 'AI service is not configured' : 'Failed to generate answer',
    });
  }
};

module.exports = { askQuestion };

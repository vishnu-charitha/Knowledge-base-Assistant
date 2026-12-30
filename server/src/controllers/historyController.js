const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getHistory = async (req, res) => {
  try {
    const { documentId, search } = req.query;

    if (documentId && !mongoose.Types.ObjectId.isValid(documentId)) {
      return res.status(400).json({ message: 'Invalid documentId' });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

    const filter = { user: req.user };
    if (documentId) {
      filter.document = documentId;
    }

    if (search && typeof search === 'string' && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ question: regex }, { response: regex }];
    }

    const [conversations, total] = await Promise.all([
      Conversation.find(filter)
        .populate('document', 'originalName fileType')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Conversation.countDocuments(filter),
    ]);

    const history = conversations.map((conv) => ({
      id: conv._id,
      documentId: conv.document ? conv.document._id : null,
      documentName: conv.document ? conv.document.originalName : 'Deleted Document',
      question: conv.question,
      response: conv.response,
      createdAt: conv.createdAt,
    }));

    return res.status(200).json({
      history,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get history error:', error.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = { getHistory };

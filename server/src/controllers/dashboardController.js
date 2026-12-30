const Document = require('../models/Document');
const Conversation = require('../models/Conversation');

const getDashboard = async (req, res) => {
  try {
    const userId = req.user;

    const [totalDocuments, totalQuestions, recentDocs, recentConvs] = await Promise.all([
      Document.countDocuments({ owner: userId }),
      Conversation.countDocuments({ user: userId }),
      Document.find({ owner: userId })
        .select('originalName fileType fileSize createdAt')
        .sort({ createdAt: -1 })
        .limit(5),
      Conversation.find({ user: userId })
        .populate('document', 'originalName')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const recentDocuments = recentDocs.map((doc) => ({
      id: doc._id,
      originalName: doc.originalName,
      fileType: doc.fileType,
      fileSize: doc.fileSize,
      createdAt: doc.createdAt,
    }));

    const recentConversations = recentConvs.map((conv) => ({
      id: conv._id,
      documentName: conv.document ? conv.document.originalName : 'Deleted Document',
      question: conv.question,
      response: conv.response,
      createdAt: conv.createdAt,
    }));

    return res.status(200).json({
      stats: {
        totalDocuments,
        totalQuestions,
      },
      recentDocuments,
      recentConversations,
    });
  } catch (error) {
    console.error('Dashboard error:', error.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = { getDashboard };

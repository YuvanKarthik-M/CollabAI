const User = require('../models/User');
const { buildUserProfileText, generateEmbedding } = require('../utils/embeddingMatcher');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.name = req.body.name || user.name;
      
      // If skills/interests are passed as strings or arrays, handle them gracefully
      if (req.body.skills !== undefined) {
        user.skills = Array.isArray(req.body.skills) 
          ? req.body.skills 
          : req.body.skills.split(',').map(s => s.trim()).filter(Boolean);
      }

      if (req.body.interests !== undefined) {
        user.interests = Array.isArray(req.body.interests) 
          ? req.body.interests 
          : req.body.interests.split(',').map(i => i.trim()).filter(Boolean);
      }

      if (req.body.skills !== undefined || req.body.interests !== undefined) {
        const profileText = buildUserProfileText({
          skills: user.skills,
          interests: user.interests
        });
        if (profileText) {
          const embedding = await generateEmbedding(profileText);
          if (embedding) {
            user.embedding = embedding;
          }
        } else {
          user.embedding = [];
        }
      }

      if (req.body.password) {
        user.password = req.body.password; // Note: Ensure your User model schema handles pre-save hashing
      }

      const updatedUser = await user.save();

      res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        skills: updatedUser.skills,
        interests: updatedUser.interests,
        token: req.headers.authorization // keep token intact
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { getUserProfile, updateUserProfile };
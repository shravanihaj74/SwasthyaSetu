const express = require('express');
const router = express.Router();

const User = require('../models/User');
const Doctor = require('../models/Doctor');

// @desc    Get all pending verifications
// @route   GET /api/admin/pending
// @access  Public (should be Private/Admin but kept simple for now)
router.get('/pending', async (req, res) => {
  try {
    const pendingUsers = await User.find({ status: 'pending_verification' }).select('-password');
    const pendingDoctors = await Doctor.find({ status: 'pending_verification' }).select('-password');
    
    // Combine and send
    res.json([...pendingUsers, ...pendingDoctors]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @desc    Approve a user
// @route   PUT /api/admin/approve/:id
// @access  Public (should be Private/Admin)
router.put('/approve/:id', async (req, res) => {
  console.log('Approve Request for ID:', req.params.id);
  try {
    // Try User collection first
    let user = await User.findOneAndUpdate(
      { _id: req.params.id },
      { status: 'approved' },
      { new: true }
    );
    
    // If not found, try Doctor collection
    if (!user) {
      user = await Doctor.findOneAndUpdate(
        { _id: req.params.id },
        { status: 'approved' },
        { new: true }
      );
    }
    
    if (!user) {
      console.log('User NOT found for ID:', req.params.id);
      return res.status(404).json({ message: 'User not found' });
    }
    
    console.log('User status updated to APPROVED for:', user.name);
    res.json(user);
  } catch (error) {
    console.error('Approval Error:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @desc    Reject a user
// @route   PUT /api/admin/reject/:id
// @access  Public (should be Private/Admin)
router.put('/reject/:id', async (req, res) => {
  console.log('Reject Request for ID:', req.params.id);
  try {
    let user = await User.findOneAndUpdate(
      { _id: req.params.id },
      { status: 'rejected' },
      { new: true }
    );
    
    if (!user) {
      user = await Doctor.findOneAndUpdate(
        { _id: req.params.id },
        { status: 'rejected' },
        { new: true }
      );
    }
    
    if (!user) {
      console.log('User NOT found for ID:', req.params.id);
      return res.status(404).json({ message: 'User not found' });
    }
    
    console.log('User status updated to REJECTED for:', user.name);
    res.json(user);
  } catch (error) {
    console.error('Rejection Error:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;

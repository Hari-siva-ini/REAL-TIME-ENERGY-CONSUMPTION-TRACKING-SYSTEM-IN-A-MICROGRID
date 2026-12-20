const express = require('express');
const router = express.Router();

// Get all users with their loads
router.get('/', async (req, res) => {
  try {
    const User = require('../models/User');
    const users = await User.find({}).select('userId name loads');
    
    const allLoads = users.flatMap(user => 
      user.loads.map(load => ({
        id: load.loadId,
        user_id: user.userId,
        userName: user.name,
        name: load.loadName,
        isActive: load.isActive,
        power: load.isActive ? Math.random() * 100 : 0,
        scheduledTime: 1
      }))
    );
    
    res.json({ loads: allLoads, users });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch all loads' });
  }
});

// Get all loads for a user (from database)
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const User = require('../models/User');
    
    let user = await User.findOne({ userId });
    
    // If user doesn't exist, create with default loads
    if (!user) {
      const defaultLoads = [
        { loadId: 'load1', loadName: 'LED Bulb', isActive: false },
        { loadId: 'load2', loadName: 'Mobile Charger', isActive: false },
        { loadId: 'load3', loadName: 'Fan', isActive: false },
        { loadId: 'load4', loadName: 'Other Load', isActive: false }
      ];
      
      user = new User({
        userId,
        name: `User ${userId}`,
        email: `${userId}@example.com`,
        loads: defaultLoads
      });
      await user.save();
    }
    
    // Format loads for frontend compatibility
    const formattedLoads = user.loads.map(load => ({
      id: load.loadId,
      name: load.loadName,
      isActive: load.isActive,
      power: load.isActive ? Math.random() * 100 : 0,
      scheduledTime: 1
    }));
    
    res.json({ loads: formattedLoads });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch loads' });
  }
});

// Update load status (in database)
router.patch('/:loadId', async (req, res) => {
  try {
    const { loadId } = req.params;
    const { isActive, userId } = req.body;
    const User = require('../models/User');
    
    const result = await User.updateOne(
      { userId, 'loads.loadId': loadId },
      { $set: { 'loads.$.isActive': isActive } }
    );
    
    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Load not found' });
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update load' });
  }
});

module.exports = router;
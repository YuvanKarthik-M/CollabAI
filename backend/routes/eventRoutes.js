const express = require('express');
const router = express.Router();
const {
  createEvent,
  getMyEvents,
  getActiveEvents,
  getPublicEvents,
  registerTeamForEvent,
  unregisterTeamFromEvent,
  updateEvent,
  deleteEvent
} = require('../controllers/eventController');
const protect = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/authMiddleware');

// Public route (no login required)
router.get('/public', getPublicEvents);

router.use(protect);

router.get('/', getActiveEvents);
router.get('/my', authorize('organisation'), getMyEvents);
router.post('/', authorize('organisation'), createEvent);
router.post('/:id/register-team', registerTeamForEvent);
router.post('/:id/unregister-team', unregisterTeamFromEvent);
router.put('/:id', authorize('organisation'), updateEvent);
router.delete('/:id', authorize('organisation'), deleteEvent);

module.exports = router;

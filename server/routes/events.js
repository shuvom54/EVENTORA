const express = require('express');
const router = express.Router();
const { protect, admin } = require('../middleware/auth');
const { getEvents, getEventById, createEvent, updateEvent, deleteEvent } = require('../controllers/eventController');

//Get all events
router.get('/', getEvents);
//Get event by id
router.get('/:id', getEventById);

//Create new event(Admin only)
router.post('/', protect, admin, createEvent);

//Update event(Admin only)
router.put('/:id', protect, admin, updateEvent);

//Delete event(Admin only)
router.delete('/:id', protect, admin, deleteEvent);

module.exports = router;

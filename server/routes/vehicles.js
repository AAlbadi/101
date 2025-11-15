const express = require('express');
const router = express.Router();
const Vehicle = require('../models/Vehicle');
const { checkJwt, attachUser, requireHost } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// Get all vehicles (public)
router.get('/', async (req, res) => {
  try {
    const { type, city, location, minPrice, maxPrice, sleeps, page = 1, limit = 20, lat, lng, radius = 100 } = req.query;

    const query = {
      isActive: true,
      approvalStatus: 'approved' // Only show approved vehicles to public
    };

    let sortOptions = { createdAt: -1 };
    let useProximitySearch = false;

    if (type) query.type = type;

    // Proximity-based search if coordinates are provided
    if (lat && lng) {
      useProximitySearch = true;
      const radiusInKm = Number(radius);
      const radiusInRadians = radiusInKm / 6378.1; // Earth's radius in km

      query['location.coordinates'] = {
        $geoWithin: {
          $centerSphere: [[Number(lng), Number(lat)], radiusInRadians]
        }
      };
    }
    // Flexible location text search - search across city, state, country, or formattedAddress
    else if (location || city) {
      const searchTerm = location || city;
      query.$or = [
        { 'location.city': new RegExp(searchTerm, 'i') },
        { 'location.state': new RegExp(searchTerm, 'i') },
        { 'location.country': new RegExp(searchTerm, 'i') },
        { 'location.formattedAddress': new RegExp(searchTerm, 'i') },
      ];
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }
    if (sleeps) query.sleeps = { $gte: Number(sleeps) };

    // Use aggregation pipeline for proximity-based sorting when coordinates are provided
    let vehicles;
    let total;

    if (useProximitySearch && lat && lng) {
      // Use aggregation to sort by distance
      const aggregationPipeline = [
        { $match: query },
        {
          $addFields: {
            distance: {
              $sqrt: {
                $add: [
                  {
                    $pow: [
                      { $subtract: ['$location.coordinates.lng', Number(lng)] },
                      2
                    ]
                  },
                  {
                    $pow: [
                      { $subtract: ['$location.coordinates.lat', Number(lat)] },
                      2
                    ]
                  }
                ]
              }
            }
          }
        },
        { $sort: { distance: 1, createdAt: -1 } },
        { $skip: (Number(page) - 1) * Number(limit) },
        { $limit: Number(limit) },
        {
          $lookup: {
            from: 'users',
            localField: 'hostId',
            foreignField: '_id',
            as: 'hostInfo'
          }
        },
        {
          $addFields: {
            hostId: {
              $arrayElemAt: [
                {
                  $map: {
                    input: '$hostInfo',
                    as: 'host',
                    in: {
                      _id: '$$host._id',
                      name: '$$host.name',
                      picture: '$$host.picture',
                      rating: '$$host.rating'
                    }
                  }
                },
                0
              ]
            }
          }
        },
        { $project: { hostInfo: 0 } }
      ];

      vehicles = await Vehicle.aggregate(aggregationPipeline);
      total = await Vehicle.countDocuments(query);
    } else {
      // Regular query without proximity sorting
      vehicles = await Vehicle.find(query)
        .populate('hostId', 'name picture rating')
        .limit(Number(limit))
        .skip((Number(page) - 1) * Number(limit))
        .sort(sortOptions);

      total = await Vehicle.countDocuments(query);
    }

    res.json({
      vehicles,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
      proximitySearch: useProximitySearch,
    });
  } catch (error) {
    console.error('Get vehicles error:', error);
    res.status(500).json({ error: 'Failed to fetch vehicles' });
  }
});

// Get single vehicle (public)
router.get('/:id', async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id)
      .populate('hostId', 'name picture email hostProfile');

    if (!vehicle) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }

    res.json({ vehicle });
  } catch (error) {
    console.error('Get vehicle error:', error);
    res.status(500).json({ error: 'Failed to fetch vehicle' });
  }
});

// Create new vehicle (host only)
router.post(
  '/',
  checkJwt,
  attachUser,
  requireHost,
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('type').isIn(['Class A', 'Class B', 'Class C', 'Travel Trailer', 'Fifth Wheel', 'Camper Van', 'Toy Hauler', 'Pop-up Camper']),
    body('year').isInt({ min: 1950, max: new Date().getFullYear() + 1 }),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('sleeps').isInt({ min: 1 }).withMessage('Sleeps must be at least 1'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const vehicleData = {
        ...req.body,
        hostId: req.user._id,
      };

      const vehicle = new Vehicle(vehicleData);
      await vehicle.save();

      res.status(201).json({
        message: 'Vehicle listed successfully',
        vehicle,
      });
    } catch (error) {
      console.error('Create vehicle error:', error);
      res.status(500).json({ error: 'Failed to create vehicle listing' });
    }
  }
);

// Update vehicle (host only, own vehicles)
router.put('/:id', checkJwt, attachUser, requireHost, async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);

    if (!vehicle) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }

    // Check if user owns this vehicle
    if (vehicle.hostId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only update your own vehicles' });
    }

    const updatedVehicle = await Vehicle.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    res.json({
      message: 'Vehicle updated successfully',
      vehicle: updatedVehicle,
    });
  } catch (error) {
    console.error('Update vehicle error:', error);
    res.status(500).json({ error: 'Failed to update vehicle' });
  }
});

// Delete vehicle (host only, own vehicles)
router.delete('/:id', checkJwt, attachUser, requireHost, async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);

    if (!vehicle) {
      return res.status(404).json({ error: 'Vehicle not found' });
    }

    // Check if user owns this vehicle
    if (vehicle.hostId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only delete your own vehicles' });
    }

    // Soft delete - just mark as inactive
    vehicle.isActive = false;
    await vehicle.save();

    res.json({ message: 'Vehicle deleted successfully' });
  } catch (error) {
    console.error('Delete vehicle error:', error);
    res.status(500).json({ error: 'Failed to delete vehicle' });
  }
});

// Get host's vehicles
router.get('/host/my-vehicles', checkJwt, attachUser, requireHost, async (req, res) => {
  try {
    const vehicles = await Vehicle.find({ hostId: req.user._id })
      .sort({ createdAt: -1 });

    res.json({ vehicles });
  } catch (error) {
    console.error('Get host vehicles error:', error);
    res.status(500).json({ error: 'Failed to fetch your vehicles' });
  }
});

module.exports = router;

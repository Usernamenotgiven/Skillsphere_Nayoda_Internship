import Gig from '../models/Gig.js';

// @desc    Create a new Gig
// @route   POST /api/gigs
// @access  Private (Client only)
export const createGig = async (req, res, next) => {
  try {
    const { title, description, location, skillsRequired, budgetMin, budgetMax, milestones } = req.body;

    if (!title || !description || !location || !skillsRequired || !budgetMin || !budgetMax) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    const gig = await Gig.create({
      client: req.user.id,
      title,
      description,
      location,
      skillsRequired: Array.isArray(skillsRequired) 
        ? skillsRequired 
        : skillsRequired.split(',').map(s => s.trim()),
      budgetMin,
      budgetMax,
      milestones: milestones || [],
    });

    res.status(201).json({ success: true, gig });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all Gigs with filters (Search Engine)
// @route   GET /api/gigs
// @access  Public
export const getGigs = async (req, res, next) => {
  try {
    const { search, location, skills, budgetMin, budgetMax, status } = req.query;

    const query = {};

    // Filter by open status by default
    query.status = status || 'open';

    // Search text filter (title or description)
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    // Hyperlocal Location filter
    if (location) {
      query.location = { $regex: location, $options: 'i' };
    }

    // Skills filter
    if (skills) {
      const skillsArray = Array.isArray(skills) 
        ? skills 
        : skills.split(',').map(s => s.trim());
      query.skillsRequired = { $in: skillsArray };
    }

    // Budget range filters
    if (budgetMin) {
      query.budgetMin = { $gte: Number(budgetMin) };
    }

    if (budgetMax) {
      query.budgetMax = { $lte: Number(budgetMax) };
    }

    const gigs = await Gig.find(query)
      .populate('client', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: gigs.length, gigs });
  } catch (error) {
    next(error);
  }
};

// @desc    Get detailed Gig description
// @route   GET /api/gigs/:id
// @access  Public
export const getGigById = async (req, res, next) => {
  try {
    const gig = await Gig.findById(req.params.id).populate('client', 'name email');

    if (!gig) {
      return res.status(404).json({ success: false, message: 'Gig post not found' });
    }

    res.status(200).json({ success: true, gig });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Gig post details
// @route   PUT /api/gigs/:id
// @access  Private (Client only)
export const updateGig = async (req, res, next) => {
  try {
    let gig = await Gig.findById(req.params.id);

    if (!gig) {
      return res.status(404).json({ success: false, message: 'Gig post not found' });
    }

    // Make sure user is client owner
    if (gig.client.toString() !== req.user.id) {
      return res.status(453).json({ success: false, message: 'Not authorized to edit this gig' });
    }

    const { title, description, location, skillsRequired, budgetMin, budgetMax, status, milestones } = req.body;

    const updateFields = {};
    if (title) updateFields.title = title;
    if (description) updateFields.description = description;
    if (location) updateFields.location = location;
    if (status) updateFields.status = status;
    if (budgetMin) updateFields.budgetMin = budgetMin;
    if (budgetMax) updateFields.budgetMax = budgetMax;
    if (milestones) updateFields.milestones = milestones;
    if (skillsRequired) {
      updateFields.skillsRequired = Array.isArray(skillsRequired) 
        ? skillsRequired 
        : skillsRequired.split(',').map(s => s.trim());
    }

    gig = await Gig.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    res.status(200).json({ success: true, gig });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete Gig post
// @route   DELETE /api/gigs/:id
// @access  Private (Client only)
export const deleteGig = async (req, res, next) => {
  try {
    const gig = await Gig.findById(req.params.id);

    if (!gig) {
      return res.status(404).json({ success: false, message: 'Gig post not found' });
    }

    // Make sure user is client owner
    if (gig.client.toString() !== req.user.id) {
      return res.status(453).json({ success: false, message: 'Not authorized to delete this gig' });
    }

    await gig.deleteOne();

    res.status(200).json({ success: true, message: 'Gig post removed successfully' });
  } catch (error) {
    next(error);
  }
};

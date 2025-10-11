// const express = require('express');
// const router = express.Router();
// const User = require('../models/UserModel');
// const asyncHandler = require('express-async-handler');
// const { body, param, query, validationResult } = require('express-validator');
// const xss = require('xss'); // optional for XSS protection

// // ========== 🔍 Validation ==========
// const validateUserInput = [
//   body('name').optional().isString().trim().notEmpty().withMessage('Name is required'),
//   body('email').optional().isEmail().normalizeEmail().withMessage('Invalid email'),
//   body('roles').optional().isArray().withMessage('Roles must be an array'),
//   body('status').optional().isObject().withMessage('Status must be an object'),
// ];

// // ========== GET /api/users ==========
// router.get(
//   '/',
//   [
//     query('search').optional().isString(),
//     query('page').optional().isInt({ min: 1 }),
//     query('limit').optional().isInt({ min: 1 }),
//   ],
//   asyncHandler(async (req, res) => {
//     const { search = '', page = 1, limit = 10 } = req.query;

//     const filter = {
//       $or: [
//         { name: { $regex: search, $options: 'i' } },
//         { email: { $regex: search, $options: 'i' } },
//       ],
//     };

//     const users = await User.find(filter)
//       .select('-passwordHash -salt')
//       .skip((page - 1) * limit)
//       .limit(parseInt(limit))
//       .sort({ createdAt: -1 });

//     const total = await User.countDocuments(filter);

//     res.json({
//       users,
//       total,
//       page: Number(page),
//       pages: Math.ceil(total / limit),
//     });
//   })
// );

// // ========== GET /api/users/:id ==========
// router.get(
//   '/:id',
//   param('id').isMongoId(),
//   asyncHandler(async (req, res) => {
//     const user = await User.findById(req.params.id).select('-passwordHash -salt');
//     if (!user) return res.status(404).json({ message: 'User not found' });
//     res.json(user);
//   })
// );

// // ========== POST /api/users ==========
// router.post(
//   '/',
//   validateUserInput,
//   asyncHandler(async (req, res) => {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

//     const { name, email, roles = ['user'], status = {} } = req.body;

//     const existing = await User.findOne({ email });
//     if (existing) return res.status(409).json({ message: 'Email already exists' });

//     const newUser = new User({
//       name: xss(name),
//       email,
//       roles,
//       status,
//     });

//     await newUser.save();
//     res.status(201).json({ message: 'User created', user: newUser });
//   })
// );

// // ========== PUT /api/users/:id ==========
// router.put(
//   '/:id',
//   param('id').isMongoId(),
//   validateUserInput,
//   asyncHandler(async (req, res) => {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

//     const safeFields = ['name', 'email', 'roles', 'status', 'localization'];
//     const updateData = {};

//     safeFields.forEach((field) => {
//       if (req.body[field] !== undefined) {
//         updateData[field] = typeof req.body[field] === 'string' ? xss(req.body[field]) : req.body[field];
//       }
//     });

//     const user = await User.findByIdAndUpdate(
//       req.params.id,
//       { $set: updateData },
//       { new: true, runValidators: true }
//     );

//     if (!user) return res.status(404).json({ message: 'User not found' });

//     res.json({ message: 'User updated', user });
//   })
// );

// // ========== DELETE (Soft) /api/users/:id ==========
// router.delete(
//   '/:id',
//   param('id').isMongoId(),
//   asyncHandler(async (req, res) => {
//     const user = await User.findById(req.params.id);
//     if (!user) return res.status(404).json({ message: 'User not found' });

//     user.status.deleted = true;
//     await user.save();

//     res.json({ message: 'User soft-deleted' });
//   })
// );

// // ========== DELETE (Hard) /api/users/:id/hard ==========
// router.delete(
//   '/:id/hard',
//   param('id').isMongoId(),
//   asyncHandler(async (req, res) => {
//     const deleted = await User.findByIdAndDelete(req.params.id);
//     if (!deleted) return res.status(404).json({ message: 'User not found or already deleted' });

//     res.json({ message: 'User permanently deleted' });
//   })
// );

// // ========== PATCH /api/users/:id/status ==========
// router.patch(
//   '/:id/status',
//   param('id').isMongoId(),
//   body('status').isObject().withMessage('Status must be an object'),
//   asyncHandler(async (req, res) => {
//     const user = await User.findById(req.params.id);
//     if (!user) return res.status(404).json({ message: 'User not found' });

//     user.status = { ...user.status, ...req.body.status };
//     await user.save();

//     res.json({ message: 'User status updated', status: user.status });
//   })
// );

// module.exports = router;
const express = require('express');
const User = require('../models/UserModel');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();

router.get('/', asyncHandler(async (req, res) => {
  const users = await User.find();
  res.json(users);
}));

module.exports = router;

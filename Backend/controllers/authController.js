const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Helper: Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// Helper: shape the user object returned to the client
const toUserResponse = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    businessName: user.businessName || '',
    address: user.address || '',
    phone: user.phone || '',
});

// @desc Register new user
// @route POST /api/auth/register
// @access Public
exports.registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Please fill all fields' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        const userExists = await User.findOne({ email: email.toLowerCase() });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const user = await User.create({ name, email, password });

        return res.status(201).json({
            ...toUserResponse(user),
            token: generateToken(user._id),
        });
    } catch (error) {
        console.error('Register error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};

// @desc Login user
// @route POST /api/auth/login
// @access Public
exports.loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

        if (user && (await user.matchPassword(password))) {
            return res.json({
                ...toUserResponse(user),
                token: generateToken(user._id),
            });
        }

        return res.status(401).json({ message: 'Invalid credentials' });
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};

// @desc Get current logged-in user
// @route GET /api/auth/me
// @access Private
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        return res.json(toUserResponse(user));
    } catch (error) {
        console.error('Get profile error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};

// @desc Update user profile
// @route PUT /api/auth/me
// @access Private
exports.updateUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const { name, businessName, address, phone } = req.body;

        // Name cannot be blank; the other fields may be cleared.
        if (typeof name === 'string' && name.trim()) user.name = name.trim();
        if (businessName !== undefined) user.businessName = businessName;
        if (address !== undefined) user.address = address;
        if (phone !== undefined) user.phone = phone;

        const updatedUser = await user.save();

        return res.json(toUserResponse(updatedUser));
    } catch (error) {
        console.error('Update profile error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};

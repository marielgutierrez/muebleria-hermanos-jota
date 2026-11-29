const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const getJwtSecret = () =>
  process.env.JWT_SECRET || 'hermanos_jota_jwt_secret_key_2026';

const getJwtExpiresIn = () => process.env.JWT_EXPIRES_IN || '24h';

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Validar datos obligatorios y longitud mínima antes de hashear
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Todos los campos son obligatorios' });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: 'La contraseña debe tener al menos 6 caracteres',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // 2. Validar que el email no esté registrado previamente
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'El email ya está registrado' });
    }

    // 3. Hashear la contraseña con bcrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 4. Guardar el usuario forzando role: 'user' (evita escalada de privilegios)
    const newUser = new User({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'user',
    });
    await newUser.save();

    const token = jwt.sign(
      { id: newUser._id, email: newUser.email, role: newUser.role },
      getJwtSecret(),
      { expiresIn: getJwtExpiresIn() }
    );

    // 5. Devolver respuesta sin exponer la contraseña
    return res.status(201).json({
      message: 'Usuario registrado exitosamente',
      token,
      user: {
        _id: newUser._id,
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    if (error.code === 11000) {
      return res.status(400).json({ message: 'El email ya está registrado' });
    }
    return res.status(500).json({
      message: 'Error en el servidor al registrar usuario',
      error: error.message,
    });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validar datos obligatorios
    if (!email || !password) {
      return res.status(400).json({ message: 'Email y contraseña obligatorios' });
    }

    // 2. Buscar al usuario
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    // 3. Comparar contraseña ingresada con el hash guardado
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    const userRole = user.role || 'user';

    // 4. Generar JWT incluyendo id, email y role
    const token = jwt.sign(
      { id: user._id, email: user.email, role: userRole },
      getJwtSecret(),
      { expiresIn: getJwtExpiresIn() }
    );

    // 5. Devolver token e información pública del usuario con su rol
    return res.status(200).json({
      message: 'Login exitoso',
      token,
      user: {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        role: userRole,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Error en el servidor al iniciar sesión',
      error: error.message,
    });
  }
};

// GET /api/auth/me y GET /api/auth/profile
const getMe = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    return res.status(200).json({
      user: {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role || 'user',
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Error al obtener perfil del usuario',
      error: error.message,
    });
  }
};

module.exports = { register, login, getMe };
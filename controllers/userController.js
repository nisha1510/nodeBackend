import fs from 'fs';
import path from 'path';
import { createObjectCsvWriter } from 'csv-writer';
import { v4 as uuid } from 'uuid';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const filePath = path.join('data', 'users.csv');
const JWT_SECRET = 'nisha@123$';
const JWT_REFRESH_TOKEN = "nisha@123$refreshToken";

const csvWriter = createObjectCsvWriter({
  path: filePath,
  header: [
    { id: 'id', title: 'ID' },
    { id: 'fullName', title: 'Full Name' },
    { id: 'email', title: 'Email' },
    { id: 'password', title: 'Password' }
  ],
  append: true
});

let users = [];

if (fs.existsSync(filePath)) {
  const data = fs.readFileSync(filePath, 'utf8');
  const lines = data.trim().split('\n').slice(1);
  users = lines.map(line => {
    const [id, fullName, email, password] = line.split(',');
    return { id, fullName, email, password };
  });
}

// Signup
export const createUser = async (req, res) => {
  const { fullName, email, password } = req.body;
  const exists = users.find(u => u.email === email);
  if (exists) return res.status(400).json({ message: 'Email already registered' });

  const id = uuid();
  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = { id, fullName, email, password: hashedPassword };

  users.push(newUser);
  await csvWriter.writeRecords([newUser]);

  const accessToken = jwt.sign({ id, email }, JWT_SECRET, { expiresIn: '15m' });
  
  res.cookie('refreshToken', jwt.sign({ id, email }, JWT_REFRESH_TOKEN, { expiresIn: '7h' }), {
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
    maxAge: 7 * 60 * 60 * 1000
  });

  res.status(201).json({ accessToken, user: { id, fullName, email } });
};

// Login
export const loginUser = async (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email);
  if (!user) return res.status(404).json({ message: 'User not found' });

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

  const accessToken = jwt.sign({ id: user.id, email }, JWT_SECRET, { expiresIn: '15m' });
  // const refreshToken = jwt.sign({ id: user.id, email }, JWT_REFRESH_TOKEN, { expiresIn: '7h' });
  
  res.cookie('refreshToken', jwt.sign({ id: user.id, email }, JWT_REFRESH_TOKEN, { expiresIn: '7h' }), {
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
    maxAge: 7 * 60 * 60 * 1000
  });

  res.json({accessToken});
};


export const refreshAccessToken = (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) return res.status(401).json({ message: 'No refresh token provided' });

  try {
    const decoded = jwt.verify(refreshToken, JWT_REFRESH_TOKEN);
    const newAccessToken = jwt.sign({ id: decoded.id, email: decoded.email }, JWT_SECRET, { expiresIn: '15m' });
    res.json({ accessToken: newAccessToken });
  } catch (err) {
    res.status(403).json({ message: 'Invalid or expired refresh token' });
  }
};

// Get All Users
export const getAllUsers = (req, res) => {
  const safeUsers = users.map(({ password, ...rest }) => rest);
  res.json(safeUsers);
};

// Get User by ID
export const getUserById = (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });

  const { password, ...safeUser } = user;
  res.json(safeUser);
};

// Update User Info
export const updateUser = (req, res) => {
  const index = users.findIndex(u => u.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: 'User not found' });

  const { fullName, email } = req.body;
  users[index] = { ...users[index], fullName, email };
  res.json({ message: 'User updated', user: users[index] });
};

// Update Password
export const updatePassword = async (req, res) => {
  const index = users.findIndex(u => u.id === req.params.id);
  if (index === -1) return res.status(404).json({ message: 'User not found' });

  const { password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  users[index].password = hashedPassword;
  res.json({ message: 'Password updated' });
};
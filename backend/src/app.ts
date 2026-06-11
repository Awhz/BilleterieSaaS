import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth';
import familyRoutes from './routes/families';
import productRoutes from './routes/products';
import saleRoutes from './routes/sales';
import paymentModeRoutes from './routes/paymentModes';
import roomRoutes from './routes/rooms';
import sessionRoutes from './routes/sessions';
import contactRoutes from './routes/contacts';
import reservationFolderRoutes from './routes/reservationFolders';
import userRoutes from './routes/users';
import { errorHandler } from './middlewares/errorHandler';

const app = express();

// Standard middlewares
app.use(cors());
app.use(express.json());

// Healthy probe endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// API Routes routing
app.use('/api/auth', authRoutes);
app.use('/api/families', familyRoutes);
app.use('/api/products', productRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/payment-modes', paymentModeRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/reservation-folders', reservationFolderRoutes);
app.use('/api/users', userRoutes);

// Global Error Handler
app.use(errorHandler);

export default app;

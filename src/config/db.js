const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);

    console.log(`Noice, MongoDB Connected Successfully: ${conn.connection.host}`);
    
    mongoose.connection.on('error', (err) => {
      console.error(`Sorri but there was a MongoDB connection error: ${err}`);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('OHO MongoDB disconnected');
    });

    return conn;
  } catch (error) {
    console.error(`Sorri but there was an error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;

let io;

module.exports = {
  setIO: (socketIO) => {
    io = socketIO;
  },
  
  getIO: () => {
    if (!io) {
      throw new Error('Socket.io not initialized');
    }
    return io;
  }
};
